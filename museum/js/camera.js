import * as THREE from 'three';
import { camera } from './scene.js';

export const cameraState = {
    currentPos:    new THREE.Vector3(0, 4.0, 13),
    currentTarget: new THREE.Vector3(0, 1.8, 0),
    transitioning: false,
    progress: 0,
    duration: 2.5,
    fromPos:    new THREE.Vector3(),
    toPos:      new THREE.Vector3(),
    toTarget:   new THREE.Vector3(),
    fromQuat:    new THREE.Quaternion(),   // slerp avoids roll on 180° turns
    toQuat:      new THREE.Quaternion(),
    currentQuat: new THREE.Quaternion(),
    easing: (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
};

camera.position.copy(cameraState.currentPos);
camera.lookAt(cameraState.currentTarget);

// offset so paintings land in the left ~60%, right 40% stays free for the text overlay
const PO = 1.0;

export const CAMERA_VIEWS = {
    home: {
        pos:    new THREE.Vector3(0, 4.0, 13),
        target: new THREE.Vector3(0, 1.8, 0),
    },
    about: {
        pos:    new THREE.Vector3(-6, 1.9, 11 - PO),
        target: new THREE.Vector3(-9.85, 2.0, 11 - PO),
    },
    hire: {
        pos:    new THREE.Vector3(6, 1.9, -11 + PO),
        target: new THREE.Vector3(9.85, 2.0, -11 + PO),
    },
    discuss: {
        pos:    new THREE.Vector3(-6.5 + PO, 2.1, -10),
        target: new THREE.Vector3(-6.5 + PO, 2.2, -14.85),
    },
    blog: {
        pos:    new THREE.Vector3(0, 2.8, 6),
        target: new THREE.Vector3(0, 2.5, 14.85),
    },
};

// per-wall painting positions, ordered entrance → back
export const PAINTING_VIEWS = {
    about: [
        { pos: new THREE.Vector3(-6, 1.9, 11 - PO),    target: new THREE.Vector3(-9.85, 2.0, 11 - PO) },
        { pos: new THREE.Vector3(-6, 1.9, 5.5 - PO),   target: new THREE.Vector3(-9.85, 2.0, 5.5 - PO) },
        { pos: new THREE.Vector3(-6, 1.9, 0 - PO),     target: new THREE.Vector3(-9.85, 2.0, 0 - PO) },
        { pos: new THREE.Vector3(-6, 1.9, -5.5 - PO),  target: new THREE.Vector3(-9.85, 2.0, -5.5 - PO) },
        { pos: new THREE.Vector3(-6, 1.9, -11 - PO),   target: new THREE.Vector3(-9.85, 2.0, -11 - PO) },
    ],
    hire: [
        { pos: new THREE.Vector3(6, 1.9, -11 + PO),  target: new THREE.Vector3(9.85, 2.0, -11 + PO) },
        { pos: new THREE.Vector3(6, 1.9, -5.5 + PO), target: new THREE.Vector3(9.85, 2.0, -5.5 + PO) },
        { pos: new THREE.Vector3(6, 1.9, 0 + PO),    target: new THREE.Vector3(9.85, 2.0, 0 + PO) },
        { pos: new THREE.Vector3(6, 1.9, 5.5 + PO),  target: new THREE.Vector3(9.85, 2.0, 5.5 + PO) },
        { pos: new THREE.Vector3(6, 1.9, 11 + PO),   target: new THREE.Vector3(9.85, 2.0, 11 + PO) },
    ],
    discuss: [
        { pos: new THREE.Vector3(-6.5 + PO, 2.1, -10), target: new THREE.Vector3(-6.5 + PO, 2.2, -14.85) },
        { pos: new THREE.Vector3(-2.5 + PO, 2.1, -10), target: new THREE.Vector3(-2.5 + PO, 2.2, -14.85) },
        { pos: new THREE.Vector3(2.5 + PO, 2.1, -10),  target: new THREE.Vector3(2.5 + PO, 2.2, -14.85) },
        { pos: new THREE.Vector3(6.5 + PO, 2.1, -10),  target: new THREE.Vector3(6.5 + PO, 2.2, -14.85) },
    ],
};

export let currentPaintingIndex = 0;

function flyToRaw(pos, target, duration = 1.5) {
    cameraState.fromPos.copy(camera.position);
    cameraState.fromQuat.copy(camera.quaternion);
    cameraState.toPos.copy(pos);
    cameraState.toTarget.copy(target);

    // compute destination orientation without touching the real camera
    const tmpCam = new THREE.PerspectiveCamera();
    tmpCam.position.copy(pos);
    tmpCam.lookAt(target);
    cameraState.toQuat.copy(tmpCam.quaternion);

    cameraState.progress = 0;
    cameraState.duration = duration;
    cameraState.transitioning = true;
}

const _tmpVec = new THREE.Vector3(); // reused each frame

export function flyTo(viewName, duration = 2.5) {
    const view = CAMERA_VIEWS[viewName];
    if (!view) return;
    flyToRaw(view.pos, view.target, duration);
}

const PAINTING_DIR = { about: 1, hire: 1, discuss: 1 };

export function navigateToPainting(screenDirection) {
    const views = PAINTING_VIEWS[currentView];
    if (!views) return;

    const dir = (PAINTING_DIR[currentView] || 1) * screenDirection;
    currentPaintingIndex += dir;
    if (currentPaintingIndex < 0) currentPaintingIndex = views.length - 1;
    if (currentPaintingIndex >= views.length) currentPaintingIndex = 0;

    const view = views[currentPaintingIndex];
    flyToRaw(view.pos, view.target, 1.5);
    updateGalleryCounter();
}

export function updateGalleryCounter() {
    const views = PAINTING_VIEWS[currentView];
    const counter = document.getElementById('gallery-counter');
    if (views && counter) {
        counter.textContent = `${currentPaintingIndex + 1} / ${views.length}`;
    }
}

export function showGalleryNav(visible) {
    const nav = document.getElementById('gallery-nav');
    if (nav) {
        if (visible) nav.classList.remove('hidden');
        else nav.classList.add('hidden');
    }
}

export const idleDrift = { angle: 0, radius: 0.3, speed: 0.12, amplitude: 1.0 };

export function updateCamera(delta) {
    idleDrift.angle += idleDrift.speed * delta;

    if (cameraState.transitioning) {
        cameraState.progress += delta / cameraState.duration;
        if (cameraState.progress >= 1) {
            cameraState.progress = 1;
            cameraState.transitioning = false;
            cameraState.currentPos.copy(cameraState.toPos);
            cameraState.currentTarget.copy(cameraState.toTarget);
            idleDrift.amplitude = 0; // fade in from zero so there's no snap
        }
        const t = cameraState.easing(cameraState.progress);

        _tmpVec.lerpVectors(cameraState.fromPos, cameraState.toPos, t);
        camera.position.copy(_tmpVec);

        cameraState.currentQuat.slerpQuaternions(cameraState.fromQuat, cameraState.toQuat, t);
        camera.quaternion.copy(cameraState.currentQuat);
    } else {
        idleDrift.amplitude = Math.min(idleDrift.amplitude + delta * 1.0, 1.0);
        const amp = idleDrift.amplitude;

        // subtle breathing motion
        const driftX = Math.sin(idleDrift.angle) * idleDrift.radius * 0.25 * amp;
        const driftY = Math.cos(idleDrift.angle * 0.7) * idleDrift.radius * 0.12 * amp;
        const driftZ = Math.sin(idleDrift.angle * 0.4) * idleDrift.radius * 0.08 * amp;

        camera.position.set(
            cameraState.currentPos.x + driftX,
            cameraState.currentPos.y + driftY,
            cameraState.currentPos.z + driftZ
        );
        camera.lookAt(
            cameraState.currentTarget.x,
            cameraState.currentTarget.y,
            cameraState.currentTarget.z
        );
    }
}

export let currentView = 'home';

export function applyView(viewName) {
    currentView = viewName;
    const duration = viewName === 'blog' ? 3.2 : 2.5;
    flyTo(viewName, duration);
    currentPaintingIndex = 0;

    const mainMenu = document.getElementById('main-menu');
    const backBtn  = document.getElementById('back-btn');

    const hasPaintings = !!PAINTING_VIEWS[viewName];
    if (hasPaintings) {
        setTimeout(() => {
            if (currentView === viewName) {
                showGalleryNav(true);
                updateGalleryCounter();
            }
        }, viewName === 'blog' ? 1800 : 1400);
    } else {
        showGalleryNav(false);
    }

    if (viewName === 'home') {
        mainMenu.classList.remove('hidden');
        backBtn.classList.add('hidden');
        showGalleryNav(false);
        document.querySelectorAll('.section-overlay').forEach(el => el.classList.add('hidden'));
    } else {
        mainMenu.classList.add('hidden');
        backBtn.classList.remove('hidden');
        document.querySelectorAll('.section-overlay').forEach(el => el.classList.add('hidden'));
        const overlay = document.getElementById(`overlay-${viewName}`);
        if (overlay) {
            const revealDelay = viewName === 'blog' ? 1800 : 1400;
            setTimeout(() => {
                if (currentView === viewName) overlay.classList.remove('hidden');
            }, revealDelay);
        }
    }
}

export function navigateTo(viewName) {
    applyView(viewName);
    history.pushState({ view: viewName }, '', viewName === 'home' ? location.pathname : `#${viewName}`);
}
