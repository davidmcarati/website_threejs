import * as THREE from 'three';

const canvas = document.getElementById('museum-canvas');

export const scene = new THREE.Scene();

// sky gradient
const bgCanvas = document.createElement('canvas');
bgCanvas.width = 2; bgCanvas.height = 512;
const bgCtx = bgCanvas.getContext('2d');
const bgGrad = bgCtx.createLinearGradient(0, 0, 0, 512);
bgGrad.addColorStop(0, '#87CEEB');
bgGrad.addColorStop(0.3, '#B8DCF0');
bgGrad.addColorStop(0.55, '#F5E6C8');
bgGrad.addColorStop(1, '#F0D8A8');
bgCtx.fillStyle = bgGrad;
bgCtx.fillRect(0, 0, 2, 512);
const bgTex = new THREE.CanvasTexture(bgCanvas);
bgTex.mapping = THREE.EquirectangularReflectionMapping;
scene.background = bgTex;

scene.fog = new THREE.FogExp2(0xf5e6c8, 0.008);

export const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.5, 200);

export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
renderer.outputColorSpace = THREE.SRGBColorSpace;

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

export const ROOM_W = 20;
export const ROOM_D = 30;
export const ROOM_H = 5.0;

export function createProceduralTexture(w, h, paintFn) {
    const cvs = document.createElement('canvas');
    cvs.width = w; cvs.height = h;
    const ctx = cvs.getContext('2d');
    paintFn(ctx, w, h);
    return new THREE.CanvasTexture(cvs);
}
