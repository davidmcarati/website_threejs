import * as THREE from 'three';
import { scene, ROOM_W, ROOM_D, ROOM_H } from './scene.js';

// --- plants ---

const plantLeaves = [];

function createPlant(x, z, scale = 1) {
    const group = new THREE.Group();

    const potMat = new THREE.MeshStandardMaterial({ color: 0xc47840, roughness: 0.7 });
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.14 * scale, 0.3 * scale, 12, 1, true), potMat);
    pot.position.y = 0.15 * scale; pot.castShadow = true;
    group.add(pot);

    const potBottom = new THREE.Mesh(new THREE.CircleGeometry(0.14 * scale, 12), potMat);
    potBottom.rotation.x = -Math.PI / 2;
    potBottom.position.y = 0.001 * scale;
    group.add(potBottom);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.18 * scale, 0.02 * scale, 8, 16), potMat);
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.3 * scale;
    group.add(rim);

    const soil = new THREE.Mesh(
        new THREE.CircleGeometry(0.16 * scale, 12),
        new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.9 })
    );
    soil.rotation.x = -Math.PI / 2;
    soil.position.y = 0.26 * scale;
    group.add(soil);

    const stemMat = new THREE.MeshStandardMaterial({ color: 0x3a6a2a, roughness: 0.7 });
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015 * scale, 0.02 * scale, 0.35 * scale, 6), stemMat);
    stem.position.y = 0.43 * scale;
    group.add(stem);

    const leafColors = [0x4a8a3a, 0x5a9a4a, 0x3d7a2d, 0x68a858];
    for (let i = 0; i < 7; i++) {
        const lsize = (0.1 + Math.random() * 0.12) * scale;
        const leafMat = new THREE.MeshStandardMaterial({
            color: leafColors[i % leafColors.length],
            roughness: 0.65, metalness: 0.0, side: THREE.DoubleSide,
        });
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(lsize, 8, 6), leafMat);
        const lx = (Math.random() - 0.5) * 0.25 * scale;
        const ly = (0.45 + Math.random() * 0.3) * scale;
        const lz = (Math.random() - 0.5) * 0.25 * scale;
        leaf.position.set(lx, ly, lz);
        leaf.scale.set(1, 0.7 + Math.random() * 0.3, 1);
        leaf.castShadow = true;
        group.add(leaf);

        plantLeaves.push({
            mesh: leaf,
            baseX: lx, baseY: ly, baseZ: lz,
            phase: Math.random() * Math.PI * 2,
            speed: 0.5 + Math.random() * 0.8,
            ampX: 0.015 * scale,
            ampZ: 0.01 * scale,
        });
    }

    group.position.set(x, 0, z);
    scene.add(group);
    return group;
}

createPlant(-9.2, -13, 1.3);
createPlant(9.2, -13, 1.1);
createPlant(-9.2, 13, 1.2);
createPlant(9.2, 13, 1.4);
createPlant(-9.2, 0, 1.0);
createPlant(9.2, 0, 1.0);
createPlant(-3, -14, 0.9);
createPlant(3, -14, 0.9);
createPlant(-9.2, 7, 1.1);
createPlant(9.2, 7, 1.2);

// --- sunshafts ---

const sunshaftVertexShader = `
    varying vec2 vUv;
    void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

const sunshaftFragmentShader = `
    uniform vec3 uColor;
    uniform float uOpacity;
    uniform float uTime;
    varying vec2 vUv;
    void main() {
        float fadeBottom = smoothstep(0.0, 0.35, vUv.y);
        float fadeTop    = smoothstep(1.0, 0.7, vUv.y);
        float cx = abs(vUv.x - 0.5) * 2.0;
        float fadeEdge = smoothstep(1.0, 0.5, cx);
        float shimmer = 0.85 + 0.15 * sin(uTime * 0.3 + vUv.y * 4.0);
        float alpha = uOpacity * fadeBottom * fadeTop * fadeEdge * shimmer;
        gl_FragColor = vec4(uColor, alpha);
    }
`;

const shaftGeo = new THREE.CylinderGeometry(0.5, 6, 18, 32, 16, true);
const shaftMat = new THREE.ShaderMaterial({
    uniforms: {
        uColor:   { value: new THREE.Color(0xfff5d0) },
        uOpacity: { value: 0.045 },
        uTime:    { value: 0 },
    },
    vertexShader: sunshaftVertexShader,
    fragmentShader: sunshaftFragmentShader,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
});
const sunshaft = new THREE.Mesh(shaftGeo, shaftMat);
sunshaft.position.set(3, 7, -2);
sunshaft.rotation.x = 0.15;
sunshaft.rotation.z = -0.25;
scene.add(sunshaft);

const shaft2Geo = new THREE.CylinderGeometry(0.3, 5, 16, 32, 16, true);
const shaft2Mat = new THREE.ShaderMaterial({
    uniforms: {
        uColor:   { value: new THREE.Color(0xfff0c0) },
        uOpacity: { value: 0.03 },
        uTime:    { value: 0 },
    },
    vertexShader: sunshaftVertexShader,
    fragmentShader: sunshaftFragmentShader,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
});
const sunshaft2 = new THREE.Mesh(shaft2Geo, shaft2Mat);
sunshaft2.position.set(-4, 7.5, 3);
sunshaft2.rotation.x = -0.1;
sunshaft2.rotation.z = 0.3;
scene.add(sunshaft2);

// --- dust ---

const dustSpriteTex = (() => {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.6)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
})();

// ambient
const AMBIENT_DUST = 150;
const ambDustGeo = new THREE.BufferGeometry();
const ambDustPos = new Float32Array(AMBIENT_DUST * 3);
const ambDustVel = [];
for (let i = 0; i < AMBIENT_DUST; i++) {
    ambDustPos[i * 3]     = (Math.random() - 0.5) * ROOM_W * 0.9;
    ambDustPos[i * 3 + 1] = Math.random() * ROOM_H;
    ambDustPos[i * 3 + 2] = (Math.random() - 0.5) * ROOM_D * 0.9;
    ambDustVel.push({
        x: (Math.random() - 0.5) * 0.1,
        y: (Math.random() - 0.5) * 0.05,
        z: (Math.random() - 0.5) * 0.1,
        phase: Math.random() * Math.PI * 2,
    });
}
ambDustGeo.setAttribute('position', new THREE.BufferAttribute(ambDustPos, 3));
const ambDustMat = new THREE.PointsMaterial({
    color: 0xfff5dd, size: 0.06, transparent: true, opacity: 0.35,
    sizeAttenuation: true, depthWrite: false,
    map: dustSpriteTex, alphaMap: dustSpriteTex,
    blending: THREE.AdditiveBlending,
});
scene.add(new THREE.Points(ambDustGeo, ambDustMat));

// sunbeam
const BEAM_DUST = 500;
const beamDustGeo = new THREE.BufferGeometry();
const beamDustPos = new Float32Array(BEAM_DUST * 3);
const beamDustSizes = new Float32Array(BEAM_DUST);
const beamDustVel = [];

for (let i = 0; i < BEAM_DUST; i++) {
    const t = Math.random();
    const spread = 0.5 + t * 5.5;
    const cx = 3 + (Math.random() - 0.5) * spread * 0.5;
    const cy = 15 - t * 16;
    const cz = -2 + (Math.random() - 0.5) * spread * 0.5;
    beamDustPos[i * 3]     = cx;
    beamDustPos[i * 3 + 1] = Math.max(0.1, cy);
    beamDustPos[i * 3 + 2] = cz;
    beamDustSizes[i] = 0.02 + Math.random() * 0.06;
    beamDustVel.push({
        x: (Math.random() - 0.5) * 0.3,
        y: -0.02 - Math.random() * 0.05,
        z: (Math.random() - 0.5) * 0.3,
        phase: Math.random() * Math.PI * 2,
        drift: 0.3 + Math.random() * 0.5,
    });
}
beamDustGeo.setAttribute('position', new THREE.BufferAttribute(beamDustPos, 3));
beamDustGeo.setAttribute('size', new THREE.BufferAttribute(beamDustSizes, 1));

const beamDustMat = new THREE.ShaderMaterial({
    uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(0xffeebb) },
    },
    vertexShader: `
        attribute float size;
        uniform float uTime;
        varying float vAlpha;
        void main() {
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            float dist = length(mvPosition.xyz);
            vAlpha = smoothstep(20.0, 2.0, dist) * (0.4 + 0.3 * sin(uTime * 0.5 + position.x * 3.0));
            gl_PointSize = size * (300.0 / dist);
            gl_Position = projectionMatrix * mvPosition;
        }
    `,
    fragmentShader: `
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
            float r = distance(gl_PointCoord, vec2(0.5));
            if (r > 0.5) discard;
            float soft = 1.0 - smoothstep(0.0, 0.5, r);
            gl_FragColor = vec4(uColor, vAlpha * soft * 0.6);
        }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
});
scene.add(new THREE.Points(beamDustGeo, beamDustMat));

// --- butterflies ---

const butterflies = [];
const butterflyColors = [0xE8963C, 0xCC6622, 0x6EA8D0, 0xE0C040, 0xCC8855];

function createButterfly(x, y, z) {
    const group = new THREE.Group();
    const color = butterflyColors[Math.floor(Math.random() * butterflyColors.length)];

    const fwShape = new THREE.Shape();
    fwShape.moveTo(0, 0);
    fwShape.bezierCurveTo(0.04, 0.05, 0.13, 0.09, 0.17, 0.06);
    fwShape.bezierCurveTo(0.20, 0.03, 0.18, -0.005, 0.13, -0.015);
    fwShape.lineTo(0, 0);

    const hwShape = new THREE.Shape();
    hwShape.moveTo(0, 0);
    hwShape.bezierCurveTo(0.03, -0.01, 0.12, -0.03, 0.14, -0.06);
    hwShape.bezierCurveTo(0.13, -0.09, 0.07, -0.09, 0.04, -0.07);
    hwShape.bezierCurveTo(0.01, -0.05, 0, -0.02, 0, 0);

    const fwGeo = new THREE.ShapeGeometry(fwShape, 8);
    const hwGeo = new THREE.ShapeGeometry(hwShape, 8);

    const fwMat = new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.05, side: THREE.DoubleSide });
    const hwMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(color).multiplyScalar(0.85),
        roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide,
    });

    const rightPivot = new THREE.Group();
    const rFw = new THREE.Mesh(fwGeo, fwMat);
    rFw.rotation.x = -Math.PI / 2;
    const rHw = new THREE.Mesh(hwGeo, hwMat);
    rHw.rotation.x = -Math.PI / 2;
    rightPivot.add(rFw);
    rightPivot.add(rHw);
    group.add(rightPivot);

    const leftPivot = new THREE.Group();
    const lFw = new THREE.Mesh(fwGeo, fwMat);
    lFw.rotation.x = -Math.PI / 2;
    lFw.scale.x = -1;
    const lHw = new THREE.Mesh(hwGeo, hwMat);
    lHw.rotation.x = -Math.PI / 2;
    lHw.scale.x = -1;
    leftPivot.add(lFw);
    leftPivot.add(lHw);
    group.add(leftPivot);

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1a0e04, roughness: 0.7 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.003, 0.12, 4), bodyMat);
    body.rotation.x = Math.PI / 2;
    body.position.z = -0.01;
    group.add(body);

    const antMat = new THREE.MeshBasicMaterial({ color: 0x1a0e04 });
    for (let side = -1; side <= 1; side += 2) {
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.001, 0.001, 0.06, 3), antMat);
        ant.position.set(side * 0.012, 0.008, 0.055);
        ant.rotation.x = -0.5;
        ant.rotation.z = side * 0.5;
        group.add(ant);
    }

    group.position.set(x, y, z);
    scene.add(group);

    butterflies.push({
        group, leftPivot, rightPivot,
        centerX: x, centerY: y, centerZ: z,
        radiusX: 1.5 + Math.random() * 2.5,
        radiusZ: 1.5 + Math.random() * 2.5,
        heightVar: 0.3 + Math.random() * 1.0,
        speed: 0.3 + Math.random() * 0.4,
        wingSpeed: 7 + Math.random() * 5,
        phase: Math.random() * Math.PI * 2,
        phaseY: Math.random() * Math.PI * 2,
    });
}

createButterfly(1, 3.0, 2);
createButterfly(-2, 3.5, -4);
createButterfly(3, 2.8, -7);
createButterfly(-4, 3.2, 5);
createButterfly(0, 3.6, 8);

// --- pollen / sparkles ---

const POLLEN_COUNT = 80;
const pollenGeo = new THREE.BufferGeometry();
const pollenPos = new Float32Array(POLLEN_COUNT * 3);
const pollenVel = [];

for (let i = 0; i < POLLEN_COUNT; i++) {
    pollenPos[i * 3]     = (Math.random() - 0.5) * ROOM_W * 0.7;
    pollenPos[i * 3 + 1] = 0.5 + Math.random() * 3;
    pollenPos[i * 3 + 2] = (Math.random() - 0.5) * ROOM_D * 0.7;
    pollenVel.push({
        phase: Math.random() * Math.PI * 2,
        speedX: (Math.random() - 0.5) * 0.2,
        speedY: 0.02 + Math.random() * 0.04,
        speedZ: (Math.random() - 0.5) * 0.15,
    });
}
pollenGeo.setAttribute('position', new THREE.BufferAttribute(pollenPos, 3));
const pollenMat = new THREE.PointsMaterial({
    color: 0xfff8e0, size: 0.08, transparent: true, opacity: 0.6,
    sizeAttenuation: true, depthWrite: false,
    blending: THREE.AdditiveBlending,
    map: dustSpriteTex, alphaMap: dustSpriteTex,
});
scene.add(new THREE.Points(pollenGeo, pollenMat));

// --- per-frame update ---

export function updateEffects(elapsed, delta) {
    for (const leaf of plantLeaves) {
        leaf.mesh.position.x = leaf.baseX + Math.sin(elapsed * leaf.speed + leaf.phase) * leaf.ampX;
        leaf.mesh.position.z = leaf.baseZ + Math.cos(elapsed * leaf.speed * 0.8 + leaf.phase) * leaf.ampZ;
        leaf.mesh.rotation.z = Math.sin(elapsed * leaf.speed * 0.6 + leaf.phase) * 0.05;
    }

    for (const b of butterflies) {
        const t = elapsed * b.speed + b.phase;
        b.group.position.x = b.centerX + Math.sin(t) * b.radiusX;
        b.group.position.z = b.centerZ + Math.cos(t * 0.7) * b.radiusZ;
        b.group.position.y = b.centerY + Math.sin(t * 0.5 + b.phaseY) * b.heightVar;

        const wingAngle = Math.sin(elapsed * b.wingSpeed) * 0.9;
        b.leftPivot.rotation.z  = -wingAngle;
        b.rightPivot.rotation.z =  wingAngle;

        const dx = Math.cos(t) * b.radiusX * b.speed;
        const dz = -Math.sin(t * 0.7) * b.radiusZ * b.speed * 0.7;
        b.group.rotation.y = Math.atan2(dx, dz);
        b.group.rotation.z = Math.sin(t * 1.5) * 0.1;
        b.group.rotation.x = Math.sin(t * 0.8 + 1) * 0.06;
    }

    const ambPos = ambDustGeo.attributes.position.array;
    for (let i = 0; i < AMBIENT_DUST; i++) {
        const v = ambDustVel[i];
        ambPos[i * 3]     += Math.sin(elapsed * 0.3 + v.phase) * v.x * delta;
        ambPos[i * 3 + 1] += Math.sin(elapsed * 0.2 + v.phase * 1.5) * v.y * delta + delta * 0.015;
        ambPos[i * 3 + 2] += Math.cos(elapsed * 0.25 + v.phase) * v.z * delta;
        if (ambPos[i * 3 + 1] > ROOM_H) ambPos[i * 3 + 1] = 0.1;
        if (ambPos[i * 3 + 1] < 0) ambPos[i * 3 + 1] = ROOM_H - 0.1;
    }
    ambDustGeo.attributes.position.needsUpdate = true;

    const beamPos = beamDustGeo.attributes.position.array;
    for (let i = 0; i < BEAM_DUST; i++) {
        const v = beamDustVel[i];
        beamPos[i * 3]     += Math.sin(elapsed * v.drift + v.phase) * v.x * delta;
        beamPos[i * 3 + 1] += v.y * delta + Math.sin(elapsed * 0.3 + v.phase) * 0.01 * delta;
        beamPos[i * 3 + 2] += Math.cos(elapsed * v.drift * 0.8 + v.phase) * v.z * delta;

        if (beamPos[i * 3 + 1] < 0.05) {
            const t = Math.random();
            const spread = 0.5 + t * 5.5;
            beamPos[i * 3]     = 3 + (Math.random() - 0.5) * spread * 0.5;
            beamPos[i * 3 + 1] = 12 + Math.random() * 3;
            beamPos[i * 3 + 2] = -2 + (Math.random() - 0.5) * spread * 0.5;
        }
    }
    beamDustGeo.attributes.position.needsUpdate = true;
    beamDustMat.uniforms.uTime.value = elapsed;

    const pPos = pollenGeo.attributes.position.array;
    for (let i = 0; i < POLLEN_COUNT; i++) {
        const v = pollenVel[i];
        pPos[i * 3]     += Math.sin(elapsed * 0.4 + v.phase) * v.speedX * delta;
        pPos[i * 3 + 1] += v.speedY * delta;
        pPos[i * 3 + 2] += Math.cos(elapsed * 0.35 + v.phase) * v.speedZ * delta;
        if (pPos[i * 3 + 1] > 4.5) {
            pPos[i * 3 + 1] = 0.3;
            pPos[i * 3]     = (Math.random() - 0.5) * ROOM_W * 0.7;
            pPos[i * 3 + 2] = (Math.random() - 0.5) * ROOM_D * 0.7;
        }
    }
    pollenGeo.attributes.position.needsUpdate = true;
    pollenMat.opacity = 0.4 + Math.sin(elapsed * 0.6) * 0.2;

    shaftMat.uniforms.uTime.value = elapsed;
    shaftMat.uniforms.uOpacity.value = 0.035 + Math.sin(elapsed * 0.3) * 0.012;
    shaft2Mat.uniforms.uTime.value = elapsed;
    shaft2Mat.uniforms.uOpacity.value = 0.025 + Math.sin(elapsed * 0.4 + 1) * 0.008;
    sunshaft.rotation.y = elapsed * 0.01;
    sunshaft2.rotation.y = -elapsed * 0.008;
}
