import * as THREE from 'three';
import { scene, camera, renderer } from './scene.js';
import { updateCamera, navigateTo, applyView, navigateToPainting } from './camera.js';
import { updateMuseum, labelMeshes } from './museum.js';
import { updateEffects } from './effects.js';
import { loadArticles } from './blog.js';

const loadingScreen = document.getElementById('loading-screen');
const progressFill  = document.getElementById('progress-fill');
const mainMenu      = document.getElementById('main-menu');
const backBtn       = document.getElementById('back-btn');

document.getElementById('btn-about').addEventListener('click',   () => navigateTo('about'));
document.getElementById('btn-hire').addEventListener('click',    () => navigateTo('hire'));
document.getElementById('btn-discuss').addEventListener('click', () => navigateTo('discuss'));
document.getElementById('btn-blog').addEventListener('click',   () => { navigateTo('blog'); loadArticles(); });
backBtn.addEventListener('click', () => history.back());

document.getElementById('arrow-left').addEventListener('click',  () => navigateToPainting(-1));
document.getElementById('arrow-right').addEventListener('click', () => navigateToPainting(1));

window.addEventListener('popstate', (e) => {
    const viewName = (e.state && e.state.view) ? e.state.view : 'home';
    applyView(viewName);
    if (viewName === 'blog') loadArticles();
});

history.replaceState({ view: 'home' }, '');

// --- tooltip raycasting on painting labels ---

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
const tooltip      = document.getElementById('painting-tooltip');
const tooltipTitle = document.getElementById('tooltip-title');
const tooltipDesc  = document.getElementById('tooltip-desc');
const tooltipGD    = document.getElementById('tooltip-gamedev');

let hoveredLabel = null;

window.addEventListener('pointermove', (e) => {
    mouse.x =  (e.clientX / window.innerWidth)  * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const hits = raycaster.intersectObjects(labelMeshes, false);

    if (hits.length > 0) {
        const label = hits[0].object;
        const data  = label.userData;

        if (hoveredLabel !== label) {
            hoveredLabel = label;
            tooltipTitle.textContent = data.title;
            tooltipDesc.textContent  = data.desc;
            tooltipGD.textContent    = data.gamedev;
        }

        // clamp to viewport
        const pad = 16;
        let tx = e.clientX + pad;
        let ty = e.clientY + pad;
        const tw = tooltip.offsetWidth;
        const th = tooltip.offsetHeight;
        if (tx + tw > window.innerWidth  - pad) tx = e.clientX - tw - pad;
        if (ty + th > window.innerHeight - pad) ty = e.clientY - th - pad;
        tooltip.style.left = `${tx}px`;
        tooltip.style.top  = `${ty}px`;
        tooltip.classList.add('visible');
        document.body.style.cursor = 'pointer';
    } else {
        if (hoveredLabel) {
            hoveredLabel = null;
            tooltip.classList.remove('visible');
            document.body.style.cursor = '';
        }
    }
});

// --- render loop ---

const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), 0.1);
    const elapsed = clock.getElapsedTime();

    updateCamera(delta);
    updateMuseum(elapsed);
    updateEffects(elapsed, delta);

    renderer.render(scene, camera);
}

// fake loading bar, then reveal menu
setTimeout(() => {
    progressFill.style.width = '100%';
    setTimeout(() => {
        loadingScreen.classList.add('hidden');
        mainMenu.classList.remove('hidden');
    }, 600);
}, 800);

animate();
