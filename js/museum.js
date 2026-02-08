import * as THREE from 'three';
import { scene, renderer, createProceduralTexture, ROOM_W, ROOM_D, ROOM_H } from './scene.js';

// --- materials ---

const floorTex = createProceduralTexture(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#c9a06c';
    ctx.fillRect(0, 0, w, h);
    const plankH = 64;
    for (let y = 0; y < h; y += plankH) {
        const hue = 28 + Math.random() * 8;
        const light = 62 + Math.random() * 12;
        ctx.fillStyle = `hsl(${hue}, 45%, ${light}%)`;
        ctx.fillRect(0, y, w, plankH - 2);
        ctx.fillStyle = 'rgba(80, 50, 20, 0.3)';
        ctx.fillRect(0, y + plankH - 2, w, 2);
        for (let g = 0; g < 12; g++) {
            const gy = y + Math.random() * plankH;
            ctx.strokeStyle = `rgba(100, 65, 25, ${0.05 + Math.random() * 0.08})`;
            ctx.lineWidth = 0.5 + Math.random();
            ctx.beginPath();
            ctx.moveTo(0, gy);
            for (let gx = 0; gx < w; gx += 20) {
                ctx.lineTo(gx, gy + Math.sin(gx * 0.02 + g) * 3);
            }
            ctx.stroke();
        }
        if (Math.random() > 0.7) {
            const kx = Math.random() * w;
            const ky = y + Math.random() * plankH;
            ctx.beginPath();
            ctx.ellipse(kx, ky, 8 + Math.random() * 6, 5 + Math.random() * 4, Math.random() * Math.PI, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(90, 55, 20, ${0.15 + Math.random() * 0.1})`;
            ctx.fill();
        }
    }
    for (let i = 0; i < 15000; i++) {
        const v = Math.random() * 30 + 160;
        ctx.fillStyle = `rgba(${v}, ${v - 20}, ${v - 50}, 0.03)`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 1, 1);
    }
});
floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
floorTex.repeat.set(5, 8);
floorTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.45,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
});

const wallTex = createProceduralTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f5efe5';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 8000; i++) {
        const v = 225 + Math.random() * 28;
        ctx.fillStyle = `rgba(${v}, ${v - 5}, ${v - 15}, 0.4)`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random(), 1 + Math.random());
    }
    const wash = ctx.createRadialGradient(w/2, h/2, 0, w/2, h/2, w * 0.7);
    wash.addColorStop(0, 'rgba(255, 245, 220, 0.1)');
    wash.addColorStop(1, 'rgba(230, 215, 190, 0.08)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, h);
});

const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.8, metalness: 0.0 });

// --- geometry ---

const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), floorMat);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

function createWall(w, h, pos, rotY = 0) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat);
    wall.position.copy(pos);
    wall.rotation.y = rotY;
    wall.receiveShadow = true;
    scene.add(wall);
}

createWall(ROOM_W, ROOM_H, new THREE.Vector3(0, ROOM_H / 2, -ROOM_D / 2), 0);
createWall(ROOM_W, ROOM_H, new THREE.Vector3(0, ROOM_H / 2, ROOM_D / 2), Math.PI);
createWall(ROOM_D, ROOM_H, new THREE.Vector3(-ROOM_W / 2, ROOM_H / 2, 0), Math.PI / 2);
createWall(ROOM_D, ROOM_H, new THREE.Vector3(ROOM_W / 2, ROOM_H / 2, 0), -Math.PI / 2);

const baseboardMat = new THREE.MeshStandardMaterial({ color: 0x8b6f47, roughness: 0.5, metalness: 0.05 });
function addBaseboard(length, pos, rotY = 0) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(length, 0.14, 0.04), baseboardMat);
    mesh.position.copy(pos);
    mesh.rotation.y = rotY;
    scene.add(mesh);
}
addBaseboard(ROOM_W, new THREE.Vector3(0, 0.07, -ROOM_D / 2 + 0.02));
addBaseboard(ROOM_W, new THREE.Vector3(0, 0.07, ROOM_D / 2 - 0.02));
addBaseboard(ROOM_D, new THREE.Vector3(-ROOM_W / 2 + 0.02, 0.07, 0), Math.PI / 2);
addBaseboard(ROOM_D, new THREE.Vector3(ROOM_W / 2 - 0.02, 0.07, 0), Math.PI / 2);

// --- columns (corners only) ---

const columnMat = new THREE.MeshStandardMaterial({ color: 0xf0e8dc, roughness: 0.35, metalness: 0.02 });
const columnCapMat = new THREE.MeshStandardMaterial({ color: 0xece4d4, roughness: 0.3, metalness: 0.03 });

function createColumn(x, z) {
    const group = new THREE.Group();
    const shaftRadius = 0.22;
    const shaftHeight = ROOM_H - 0.6;
    const flutes = 12;
    const shaftGeo = new THREE.CylinderGeometry(shaftRadius, shaftRadius * 1.05, shaftHeight, flutes * 2);
    const posAttr = shaftGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
        const px = posAttr.getX(i);
        const pz = posAttr.getZ(i);
        const angle = Math.atan2(pz, px);
        const fluteDepth = Math.cos(angle * flutes) * 0.03;
        const r = Math.sqrt(px * px + pz * pz);
        const newR = r + fluteDepth;
        posAttr.setX(i, Math.cos(angle) * newR);
        posAttr.setZ(i, Math.sin(angle) * newR);
    }
    shaftGeo.computeVertexNormals();
    const shaft = new THREE.Mesh(shaftGeo, columnMat);
    shaft.position.y = shaftHeight / 2 + 0.2;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    group.add(shaft);

    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 0.1, 16), columnCapMat);
    base1.position.y = 0.05;
    group.add(base1);
    const base2 = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.1, 16), columnCapMat);
    base2.position.y = 0.15;
    group.add(base2);

    const cap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.08, 16), columnCapMat);
    cap1.position.y = ROOM_H - 0.36;
    group.add(cap1);
    const cap2 = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.12, 16), columnCapMat);
    cap2.position.y = ROOM_H - 0.26;
    group.add(cap2);
    const cap3 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.5), columnCapMat);
    cap3.position.y = ROOM_H - 0.16;
    group.add(cap3);

    group.position.set(x, 0, z);
    scene.add(group);
    return group;
}

createColumn(-ROOM_W / 2 + 0.5, -ROOM_D / 2 + 0.5);
createColumn(ROOM_W / 2 - 0.5, -ROOM_D / 2 + 0.5);
createColumn(-ROOM_W / 2 + 0.5, ROOM_D / 2 - 0.5);
createColumn(ROOM_W / 2 - 0.5, ROOM_D / 2 - 0.5);

// --- wainscoting ---

const wainscotTex = createProceduralTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#a88a60';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
        const gy = Math.random() * h;
        ctx.strokeStyle = `rgba(120, 80, 40, ${0.08 + Math.random() * 0.06})`;
        ctx.lineWidth = 0.5 + Math.random();
        ctx.beginPath();
        ctx.moveTo(0, gy);
        for (let gx = 0; gx < w; gx += 15) {
            ctx.lineTo(gx, gy + Math.sin(gx * 0.01 + i) * 2);
        }
        ctx.stroke();
    }
    const panelW = w / 3;
    for (let p = 0; p < 3; p++) {
        const px = p * panelW + 12;
        const py = 14;
        const pw = panelW - 24;
        const ph = h - 28;
        ctx.strokeStyle = 'rgba(200, 170, 120, 0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, py + ph); ctx.lineTo(px, py); ctx.lineTo(px + pw, py);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(60, 40, 20, 0.3)';
        ctx.beginPath();
        ctx.moveTo(px + pw, py); ctx.lineTo(px + pw, py + ph); ctx.lineTo(px, py + ph);
        ctx.stroke();
        ctx.fillStyle = 'rgba(180, 150, 100, 0.15)';
        ctx.fillRect(px + 4, py + 4, pw - 8, ph - 8);
    }
});
wainscotTex.wrapS = THREE.RepeatWrapping;
wainscotTex.repeat.set(3, 1);

const wainscotMat = new THREE.MeshStandardMaterial({ map: wainscotTex, roughness: 0.5, metalness: 0.05 });
const WAINSCOT_H = 1.1;

function addWainscoting(width, pos, rotY = 0) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, WAINSCOT_H), wainscotMat);
    mesh.position.copy(pos);
    mesh.position.y = WAINSCOT_H / 2;
    mesh.rotation.y = rotY;
    mesh.receiveShadow = true;
    scene.add(mesh);
    const rail = new THREE.Mesh(
        new THREE.BoxGeometry(width, 0.04, 0.035),
        new THREE.MeshStandardMaterial({ color: 0x8b6f47, roughness: 0.4, metalness: 0.05 })
    );
    rail.position.copy(pos);
    rail.position.y = WAINSCOT_H + 0.02;
    rail.rotation.y = rotY;
    scene.add(rail);
}

addWainscoting(ROOM_W, new THREE.Vector3(0, 0, -ROOM_D / 2 + 0.025), 0);
addWainscoting(ROOM_W, new THREE.Vector3(0, 0, ROOM_D / 2 - 0.025), Math.PI);
addWainscoting(ROOM_D, new THREE.Vector3(-ROOM_W / 2 + 0.025, 0, 0), Math.PI / 2);
addWainscoting(ROOM_D, new THREE.Vector3(ROOM_W / 2 - 0.025, 0, 0), -Math.PI / 2);

// --- crown molding ---

const moldingMat = new THREE.MeshStandardMaterial({ color: 0xf0e8dc, roughness: 0.4, metalness: 0.03 });

function addCrownMolding(length, pos, rotY = 0) {
    const group = new THREE.Group();
    const beam = new THREE.Mesh(new THREE.BoxGeometry(length, 0.12, 0.15), moldingMat);
    beam.position.y = ROOM_H - 0.06;
    group.add(beam);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(length, 0.04, 0.08), moldingMat);
    lip.position.set(0, ROOM_H - 0.14, 0.04);
    group.add(lip);
    const dentilMat = new THREE.MeshStandardMaterial({ color: 0xe8dcc8, roughness: 0.4 });
    const dentilCount = Math.floor(length / 0.3);
    for (let i = 0; i < dentilCount; i++) {
        const d = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.04), dentilMat);
        d.position.set(-length / 2 + 0.15 + i * 0.3, ROOM_H - 0.19, 0.06);
        group.add(d);
    }
    group.position.copy(pos);
    group.rotation.y = rotY;
    scene.add(group);
}

addCrownMolding(ROOM_W, new THREE.Vector3(0, 0, -ROOM_D / 2 + 0.08), 0);
addCrownMolding(ROOM_W, new THREE.Vector3(0, 0, ROOM_D / 2 - 0.08), Math.PI);
addCrownMolding(ROOM_D, new THREE.Vector3(-ROOM_W / 2 + 0.08, 0, 0), Math.PI / 2);
addCrownMolding(ROOM_D, new THREE.Vector3(ROOM_W / 2 - 0.08, 0, 0), -Math.PI / 2);

// --- chandelier ---

function createChandelier(x, y, z) {
    const group = new THREE.Group();
    const brassM = new THREE.MeshStandardMaterial({ color: 0xd4a850, roughness: 0.25, metalness: 0.8 });
    const crystalM = new THREE.MeshStandardMaterial({
        color: 0xffffff, roughness: 0.05, metalness: 0.4,
        transparent: true, opacity: 0.7,
        emissive: 0xfff5dd, emissiveIntensity: 0.3,
    });

    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 6), brassM);
    rod.position.y = 0.6;
    group.add(rod);

    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.06, 12), brassM);
    canopy.position.y = 1.2;
    group.add(canopy);

    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), brassM);
    orb.position.y = 0;
    group.add(orb);

    const armCount = 8;
    for (let i = 0; i < armCount; i++) {
        const angle = (i / armCount) * Math.PI * 2;
        const armGroup = new THREE.Group();

        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.7, 5), brassM);
        arm.rotation.z = Math.PI / 2 - 0.3;
        arm.position.set(0.3, 0.08, 0);
        armGroup.add(arm);

        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.06, 8), brassM);
        cup.position.set(0.6, 0.2, 0);
        armGroup.add(cup);

        const candle = new THREE.Mesh(
            new THREE.CylinderGeometry(0.015, 0.018, 0.12, 6),
            new THREE.MeshStandardMaterial({ color: 0xfff8e8, roughness: 0.8, emissive: 0xfff0c0, emissiveIntensity: 0.2 })
        );
        candle.position.set(0.6, 0.29, 0);
        armGroup.add(candle);

        const flame = new THREE.Mesh(
            new THREE.SphereGeometry(0.02, 6, 4),
            new THREE.MeshStandardMaterial({
                color: 0xffaa33, emissive: 0xff8800, emissiveIntensity: 2.0,
                transparent: true, opacity: 0.9,
            })
        );
        flame.position.set(0.6, 0.37, 0);
        armGroup.add(flame);

        armGroup.rotation.y = angle;
        group.add(armGroup);
    }

    for (let ring = 0; ring < 2; ring++) {
        const rr = 0.25 + ring * 0.2;
        const count = 8 + ring * 4;
        for (let i = 0; i < count; i++) {
            const a = (i / count) * Math.PI * 2;
            const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.025, 0), crystalM);
            crystal.position.set(Math.cos(a) * rr, -0.1 - ring * 0.08, Math.sin(a) * rr);
            crystal.scale.y = 1.5;
            group.add(crystal);
        }
    }

    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 6), brassM);
    finial.position.y = -0.2;
    finial.rotation.x = Math.PI;
    group.add(finial);

    group.position.set(x, y, z);
    scene.add(group);

    const cLight = new THREE.PointLight(0xffe8c0, 3.0, 18, 1.5);
    cLight.position.set(x, y - 0.1, z);
    cLight.castShadow = false;
    scene.add(cLight);

    return group;
}

export const chandelier = createChandelier(0, ROOM_H - 0.05, -2);

// --- rope barriers ---

const stanchionBrassMat = new THREE.MeshStandardMaterial({ color: 0xd4a850, roughness: 0.2, metalness: 0.85 });
const velvetRopeMat = new THREE.MeshStandardMaterial({ color: 0x8b1a2b, roughness: 0.8, metalness: 0.0 });

function createRopeBarrier(x1, z1, x2, z2) {
    const s1 = new THREE.Group();
    const pole1 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 8), stanchionBrassMat);
    pole1.position.y = 0.425;
    s1.add(pole1);
    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.06, 12), stanchionBrassMat);
    base1.position.y = 0.03;
    s1.add(base1);
    const top1 = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), stanchionBrassMat);
    top1.position.y = 0.88;
    s1.add(top1);
    s1.position.set(x1, 0, z1);
    scene.add(s1);

    const s2 = new THREE.Group();
    const pole2 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 8), stanchionBrassMat);
    pole2.position.y = 0.425;
    s2.add(pole2);
    const base2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.06, 12), stanchionBrassMat);
    base2.position.y = 0.03;
    s2.add(base2);
    const top2 = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), stanchionBrassMat);
    top2.position.y = 0.88;
    s2.add(top2);
    s2.position.set(x2, 0, z2);
    scene.add(s2);

    const ropePoints = [];
    const segments = 20;
    for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const lx = x1 + (x2 - x1) * t;
        const lz = z1 + (z2 - z1) * t;
        const sag = Math.sin(t * Math.PI) * -0.12;
        const ly = 0.78 + sag;
        ropePoints.push(new THREE.Vector3(lx, ly, lz));
    }
    const ropeCurve = new THREE.CatmullRomCurve3(ropePoints);
    const ropeGeo = new THREE.TubeGeometry(ropeCurve, 20, 0.015, 6, false);
    const rope = new THREE.Mesh(ropeGeo, velvetRopeMat);
    rope.castShadow = true;
    scene.add(rope);
}

// left wall
createRopeBarrier(-7.5, -12.5, -7.5, -9.5);
createRopeBarrier(-7.5, -7, -7.5, -4);
createRopeBarrier(-7.5, -1.5, -7.5, 1.5);
createRopeBarrier(-7.5, 4, -7.5, 7);
createRopeBarrier(-7.5, 9.5, -7.5, 12.5);
// right wall
createRopeBarrier(7.5, -12.5, 7.5, -9.5);
createRopeBarrier(7.5, -7, 7.5, -4);
createRopeBarrier(7.5, -1.5, 7.5, 1.5);
createRopeBarrier(7.5, 4, 7.5, 7);
createRopeBarrier(7.5, 9.5, 7.5, 12.5);
// back wall
createRopeBarrier(-8, -13, -5, -13);
createRopeBarrier(-4, -13, -1, -13);
createRopeBarrier(1, -13, 4, -13);
createRopeBarrier(5, -13, 8, -13);

// --- animated shader paintings ---

const frameMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.35, metalness: 0.1 });

const paintingVert = `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

const glslNoise = `
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
                   mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
    }
    float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for(int i = 0; i < 5; i++) { v += a * noise(p); p = rot * p * 2.0; a *= 0.5; }
        return v;
    }
`;

// lorenz attractor
const fragLorenz = `
    uniform float uTime; varying vec2 vUv;
    void main() {
        vec2 uv = vUv * 2.0 - 1.0; float t = uTime * 0.3;
        vec3 col = vec3(0.04, 0.03, 0.07);
        for(int i = 0; i < 60; i++) {
            float p = float(i) * 0.126 + t;
            float lobe = sign(sin(p * 0.31));
            float x = sin(p) * 0.45 * (1.0 + 0.3 * sin(p * 0.5)) + lobe * 0.25;
            float y = cos(p * 0.73) * 0.35 + sin(p * 1.3) * 0.2;
            float d = length(uv - vec2(x, y));
            float bright = smoothstep(0.06, 0.0, d);
            col += bright * mix(vec3(1.0,0.4,0.1), vec3(0.2,0.5,1.0), float(i)/60.0) * 0.18;
        }
        gl_FragColor = vec4(col, 1.0);
    }
`;

// wave superposition
const fragWaves = `
    uniform float uTime; varying vec2 vUv;
    void main() {
        vec2 uv = vUv * 2.0 - 1.0; float t = uTime * 0.8;
        float v = 0.0;
        for(int i = 0; i < 5; i++) {
            float fi = float(i);
            vec2 src = vec2(cos(fi*1.256+t*0.1), sin(fi*1.256+t*0.15)) * 0.5;
            float d = length(uv - src);
            v += sin(d * 15.0 - t) / (1.0 + d * 2.0);
        }
        v = v * 0.35 + 0.5;
        vec3 col = mix(vec3(0.02,0.12,0.35), vec3(0.3,0.7,1.0), v);
        col = mix(col, vec3(1.0,0.98,0.9), pow(max(v,0.0), 3.0) * 0.6);
        col += vec3(0.05,0.15,0.3) * (1.0 - v) * 0.5;
        gl_FragColor = vec4(col, 1.0);
    }
`;

// mandelbrot
const fragMandelbrot = `
    uniform float uTime; varying vec2 vUv;
    void main() {
        float t = uTime * 0.05;
        float zoom = pow(2.0, -mod(t, 12.0)) * 2.0;
        vec2 center = vec2(-0.7436, 0.1319);
        vec2 c = center + (vUv - 0.5) * zoom;
        vec2 z = vec2(0.0); float iter = 0.0;
        for(int i = 0; i < 80; i++) {
            z = vec2(z.x*z.x - z.y*z.y, 2.0*z.x*z.y) + c;
            if(dot(z,z) > 4.0) break; iter += 1.0;
        }
        float t2 = iter / 80.0;
        vec3 col = 0.5 + 0.5 * cos(6.2832 * t2 * 1.5 + vec3(0.0, 0.6, 1.0));
        col *= 1.2;
        if(iter >= 79.0) col = vec3(0.03, 0.01, 0.05);
        gl_FragColor = vec4(col, 1.0);
    }
`;

// fourier epicycles
const fragFourier = `
    uniform float uTime; varying vec2 vUv;
    void main() {
        vec2 uv = vUv * 2.0 - 1.0; float t = uTime * 0.4;
        vec3 col = vec3(0.05, 0.04, 0.08);
        // trail
        for(int trail = 0; trail < 60; trail++) {
            float phase = t - float(trail) * 0.05;
            vec2 pos = vec2(0.0);
            for(int h = 0; h < 5; h++) {
                float fh = float(h) + 1.0;
                float radius = 0.3 / fh;
                float speed = fh * (mod(fh, 2.0) < 0.5 ? 1.0 : -1.0);
                pos += radius * vec2(cos(phase * speed), sin(phase * speed));
            }
            float d = length(uv - pos); float age = float(trail) / 60.0;
            col += smoothstep(0.04, 0.0, d) * (1.0 - age) * vec3(1.0,0.7,0.2) * 0.2;
        }
        // circles
        vec2 cen = vec2(0.0);
        for(int h = 0; h < 5; h++) {
            float fh = float(h)+1.0; float radius = 0.3/fh;
            float speed = fh * (mod(fh,2.0)<0.5 ? 1.0 : -1.0);
            float circle = abs(length(uv - cen) - radius);
            col += vec3(0.3,0.4,0.7) * smoothstep(0.015, 0.0, circle) * 0.5;
            cen += radius * vec2(cos(t*speed), sin(t*speed));
        }
        float tip = length(uv - cen);
        col += vec3(1.0,0.9,0.5) * smoothstep(0.04, 0.0, tip);
        gl_FragColor = vec4(col, 1.0);
    }
`;

// flow field
const fragFlowField = `
    uniform float uTime; varying vec2 vUv;
    ${glslNoise}
    void main() {
        vec2 uv = vUv; float t = uTime * 0.15;
        float n1 = fbm(uv * 3.0 + vec2(t, 0.0));
        float n2 = fbm(uv * 3.0 + vec2(0.0, t));
        vec2 d = uv + vec2(n1, n2) * 0.35;
        float f1 = fbm(d * 4.0 + t * 0.3);
        float f2 = fbm(d * 5.0 - t * 0.2);
        float f3 = fbm(d * 6.0 + t * 0.1);
        vec3 col = vec3(0.06, 0.04, 0.1);
        col += vec3(0.4,0.6,1.0) * f1 * 0.8;
        col += vec3(1.0,0.35,0.5) * f2 * 0.45;
        col += vec3(0.3,0.9,0.5) * f3 * 0.35;
        float lines = sin((d.x+d.y)*18.0+t*2.0)*0.5+0.5;
        col += pow(lines,6.0) * vec3(1.0,1.0,1.0) * 0.35;
        gl_FragColor = vec4(col, 1.0);
    }
`;

// julia set
const fragJulia = `
    uniform float uTime; varying vec2 vUv;
    void main() {
        float t = uTime * 0.15;
        vec2 c = vec2(0.355 + 0.1*sin(t), 0.355 + 0.1*cos(t*0.7));
        vec2 z = (vUv - 0.5) * 3.0; float iter = 0.0;
        for(int i = 0; i < 60; i++) {
            z = vec2(z.x*z.x - z.y*z.y, 2.0*z.x*z.y) + c;
            if(dot(z,z) > 4.0) break; iter += 1.0;
        }
        float t2 = iter / 60.0;
        vec3 col = 0.5 + 0.5 * cos(6.2832*(t2*1.5+uTime*0.02) + vec3(0.3,0.6,1.0));
        col *= 1.3;
        if(iter >= 59.0) col = vec3(0.03, 0.01, 0.06);
        gl_FragColor = vec4(col, 1.0);
    }
`;

// turing patterns
const fragTuring = `
    uniform float uTime; varying vec2 vUv;
    ${glslNoise}
    void main() {
        vec2 uv = vUv; float t = uTime * 0.1;
        float n1 = fbm(uv*5.0+t*0.3);
        float n2 = fbm(uv*5.0+n1*2.0+t*0.1);
        float n3 = fbm(uv*8.0+n2*1.5-t*0.2);
        float pattern = smoothstep(0.42, 0.58, n3);
        vec3 col = mix(vec3(0.18,0.08,0.32), vec3(0.95,0.88,0.6), pattern);
        float edge = abs(n3 - fbm((uv+0.002)*8.0+n2*1.5-t*0.2)) * 50.0;
        col += vec3(0.3,0.5,0.8) * edge * 0.25;
        col *= 1.15;
        gl_FragColor = vec4(col, 1.0);
    }
`;

// double pendulum
const fragPendulum = `
    uniform float uTime; varying vec2 vUv;
    void main() {
        vec2 uv = vUv * 2.0 - 1.0; float t = uTime * 0.3;
        vec3 col = vec3(0.04, 0.03, 0.07);
        for(int i = 0; i < 6; i++) {
            float fi = float(i); float offset = fi * 0.025;
            for(int j = 0; j < 50; j++) {
                float p = float(j)*0.07+t;
                float a1 = sin(p+offset)*0.8 + sin(p*2.3+offset*3.0)*0.3;
                float a2 = sin(p*1.7+offset*2.0)*0.6 + cos(p*0.8+offset*5.0)*0.5;
                float x = sin(a1)*0.4 + sin(a1+a2)*0.35;
                float y = -cos(a1)*0.4 - cos(a1+a2)*0.35;
                float d = length(uv - vec2(x, y+0.2));
                float age = float(j)/50.0;
                col += smoothstep(0.045, 0.0, d) * (1.0-age*0.7) * mix(vec3(1.0,0.3,0.15),vec3(0.15,0.5,1.0),fi/6.0) * 0.12;
            }
        }
        gl_FragColor = vec4(col, 1.0);
    }
`;

// electromagnetic waves
const fragEM = `
    uniform float uTime; varying vec2 vUv;
    void main() {
        vec2 uv = vUv * 2.0 - 1.0; float t = uTime * 0.6;
        vec3 col = vec3(0.04, 0.04, 0.08);
        float eWave = sin(uv.x*8.0-t) * exp(-uv.y*uv.y*1.5) * 0.45;
        float bWave = cos(uv.x*8.0-t) * exp(-uv.y*uv.y*1.5) * 0.45;
        // E-field
        col += vec3(1.0,0.3,0.15) * smoothstep(0.025, 0.0, abs(uv.y-eWave)) * 0.9;
        col += vec3(0.4,0.1,0.05) * smoothstep(0.08, 0.0, abs(uv.y-eWave)) * 0.4;
        // B-field
        col += vec3(0.15,0.4,1.0) * smoothstep(0.02, 0.0, abs(uv.y-bWave*0.7)) * 0.7;
        col += vec3(0.05,0.15,0.4) * smoothstep(0.06, 0.0, abs(uv.y-bWave*0.7)) * 0.3;
        // axis
        col += vec3(0.3,0.3,0.35) * smoothstep(0.008, 0.0, abs(uv.y)) * 0.5;
        for(int i = 0; i < 8; i++) {
            float x = -1.0+float(i)*0.285;
            float eY = sin(x*8.0-t)*0.45;
            col += vec3(1.0,0.7,0.3) * smoothstep(0.05, 0.0, length(uv-vec2(x,eY)));
        }
        gl_FragColor = vec4(col, 1.0);
    }
`;

// voronoi
const fragVoronoi = `
    uniform float uTime; varying vec2 vUv;
    float h(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
    float h2(vec2 p){ return fract(sin(dot(p, vec2(269.5,183.3)))*43758.5453); }
    void main() {
        vec2 uv = vUv; float t = uTime * 0.15;
        float minD = 1.0, secD = 1.0; vec2 nid = vec2(0.0);
        for(int y = -1; y <= 1; y++) {
            for(int x = -1; x <= 1; x++) {
                vec2 grid = floor(uv*5.0)+vec2(float(x),float(y));
                vec2 rnd = vec2(h(grid), h2(grid));
                vec2 cc = (grid + 0.5 + 0.35*sin(t*(0.4+rnd*0.6)+rnd*6.28)) / 5.0;
                float d = length(uv-cc);
                if(d<minD){secD=minD;minD=d;nid=rnd;}else if(d<secD){secD=d;}
            }
        }
        float edge = secD - minD;
        float hue = nid.x + nid.y * 0.7 + t * 0.2;
        vec3 cellCol = 0.55 + 0.35 * cos(hue * 6.28 + vec3(0.0, 1.2, 2.4));
        vec3 col = cellCol * 0.85;
        col *= 0.6 + 0.4 * smoothstep(0.0, 0.08, edge);
        col = mix(col, vec3(1.0), smoothstep(0.015, 0.005, edge));
        gl_FragColor = vec4(col, 1.0);
    }
`;

// gravitational lensing
const fragGravLens = `
    uniform float uTime; varying vec2 vUv;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main() {
        vec2 uv = vUv*2.0-1.0; float t = uTime*0.1;
        float r = length(uv);
        float deflection = 0.15/(r+0.05);
        vec2 warped = uv + normalize(uv+0.001)*deflection;
        vec3 col = vec3(0.03,0.03,0.06);
        vec2 sUv = floor(warped*15.0+t*0.5);
        float star = step(0.92, h(sUv));
        float twinkle = 0.6+0.4*sin(t*2.0+sUv.x*3.0);
        col += star*twinkle*vec3(0.85,0.9,1.0);
        vec2 gUv = warped*5.0;
        float gx = smoothstep(0.06,0.0,abs(fract(gUv.x)-0.5));
        float gy = smoothstep(0.06,0.0,abs(fract(gUv.y)-0.5));
        col += (gx+gy)*vec3(0.25,0.4,0.7)*0.5;
        float ring = abs(r - 0.375);
        col += vec3(1.0,0.8,0.3) * smoothstep(0.04, 0.0, ring) * 0.8;
        col *= smoothstep(0.04,0.12,r);
        gl_FragColor = vec4(col, 1.0);
    }
`;

// quantum states
const fragQuantum = `
    uniform float uTime; varying vec2 vUv;
    void main() {
        vec2 uv = vUv*2.0-1.0; float t = uTime*0.5;
        vec3 col = vec3(0.04,0.03,0.07);
        for(int n = 1; n <= 5; n++) {
            float fn = float(n); float k = fn*3.14159; float omega = fn*fn*0.5;
            float psi = sin(k*(uv.x*0.5+0.5))*exp(-uv.y*uv.y*1.5);
            float psiR = psi*cos(omega*t); float psiI = psi*sin(omega*t);
            float prob = psiR*psiR + psiI*psiI;
            vec3 wc = mix(vec3(0.2,0.4,1.0),vec3(1.0,0.3,0.6),fn/5.0);
            col += wc * prob * 0.7;
            col += wc * (0.5+0.5*sin(k*uv.x*2.0-omega*t)) * 0.05;
        }
        float wL = smoothstep(0.03,0.0,abs(uv.x+1.0));
        float wR = smoothstep(0.03,0.0,abs(uv.x-1.0));
        col += (wL+wR)*vec3(0.6,0.6,0.7)*0.5;
        gl_FragColor = vec4(col, 1.0);
    }
`;

// clifford attractor
const fragClifford = `
    uniform float uTime; varying vec2 vUv;
    void main() {
        vec2 uv = vUv*4.0-2.0; float t = uTime*0.1;
        float a = -1.4+0.2*sin(t); float b = 1.6+0.2*cos(t*0.7);
        float c = 1.0+0.15*sin(t*0.5); float d = 0.7+0.15*cos(t*0.3);
        vec3 col = vec3(0.04,0.02,0.06);
        vec2 p = vec2(0.1,0.1);
        for(int i = 0; i < 100; i++) {
            float nx = sin(a*p.y)+c*cos(a*p.x);
            float ny = sin(b*p.x)+d*cos(b*p.y);
            p = vec2(nx,ny);
            float dist = length(uv-p);
            float bright = smoothstep(0.08, 0.0, dist);
            col += bright * mix(vec3(1.0,0.5,0.15),vec3(0.15,0.6,1.0),float(i)/100.0) * 0.1;
        }
        gl_FragColor = vec4(col, 1.0);
    }
`;

// normal modes / standing waves
const fragOscillator = `
    uniform float uTime; varying vec2 vUv;
    void main() {
        vec2 uv = vUv; float t = uTime*0.5;
        vec3 col = vec3(0.05,0.04,0.08);
        for(int mode = 1; mode <= 6; mode++) {
            float fm = float(mode); float omega = fm*1.5; float amp = 0.12/fm;
            float y = amp*sin(fm*3.14159*uv.x)*cos(t*omega);
            float line = abs(uv.y - 0.5 - y);
            vec3 mc = 0.5+0.5*cos(fm*1.2+vec3(0.0,2.0,4.0));
            col += mc * smoothstep(0.015, 0.0, line) * 0.45;
            col += mc * smoothstep(0.05, 0.0, line) * 0.15;
        }
        for(int m = 1; m <= 12; m++) {
            float mx = float(m)/13.0; float my = 0.0;
            for(int mode = 1; mode <= 6; mode++) {
                float fm = float(mode);
                my += (0.12/fm)*sin(fm*3.14159*mx)*cos(t*fm*1.5);
            }
            float d = length(uv-vec2(mx,0.5+my));
            col += vec3(1.0,0.9,0.5) * smoothstep(0.03, 0.0, d) * 0.8;
        }
        gl_FragColor = vec4(col, 1.0);
    }
`;

const paintingShaders = [
    fragLorenz,   fragWaves,      fragMandelbrot, fragFourier,    fragFlowField,  // left wall (about)
    fragJulia,    fragTuring,     fragPendulum,   fragEM,         fragVoronoi,    // right wall (hire)
    fragGravLens, fragQuantum,    fragClifford,   fragOscillator,                 // back wall (discuss)
];

const paintings = [
    // left wall — z = -11, -5.5, 0, 5.5, 11
    { pos: [-9.85, 2.3, -11],   rot: Math.PI / 2,  title: 'Lorenz Attractor',
      desc: 'A chaotic dynamical system where tiny differences in initial conditions lead to wildly divergent trajectories — the essence of the "butterfly effect".',
      gamedev: 'Procedural weather systems, unpredictable AI patrol paths, and chaos-driven particle trail effects.' },
    { pos: [-9.85, 2.3, -5.5],  rot: Math.PI / 2,  title: 'Wave Superposition',
      desc: 'Multiple waves combining through constructive and destructive interference to form complex composite patterns.',
      gamedev: 'Ocean and water surface rendering, audio mixing engines, and ripple-on-impact shader effects.' },
    { pos: [-9.85, 2.3, 0],     rot: Math.PI / 2,  title: 'Mandelbrot Set',
      desc: 'An infinitely complex fractal boundary generated by iterating z² + c in the complex plane.',
      gamedev: 'Procedural terrain heightmaps, infinite zoom effects, and psychedelic visual backgrounds.' },
    { pos: [-9.85, 2.3, 5.5],   rot: Math.PI / 2,  title: 'Fourier Epicycles',
      desc: 'Any shape decomposed into a sum of rotating circles at different frequencies and radii.',
      gamedev: 'Animation curve smoothing, rhythm-game audio analysis, and controller input signal filtering.' },
    { pos: [-9.85, 2.3, 11],    rot: Math.PI / 2,  title: 'Flow Field',
      desc: 'A vector field assigning a direction at every point in space, guiding movement along smooth streamlines.',
      gamedev: 'Crowd and flock AI steering, wind-driven particle systems, and procedural fluid simulations.' },
    // right wall — z = -11, -5.5, 0, 5.5, 11
    { pos: [9.85, 2.3, -11],    rot: -Math.PI / 2, title: 'Julia Set',
      desc: 'A family of fractals related to the Mandelbrot set, producing mesmerizing symmetrical shapes that shift with each parameter.',
      gamedev: 'Procedural texture generation, portal and warp-zone effects, and magic-spell visualizations.' },
    { pos: [9.85, 2.3, -5.5],   rot: -Math.PI / 2, title: 'Turing Patterns',
      desc: 'Reaction-diffusion systems that spontaneously produce organic stripes, spots, and labyrinth patterns.',
      gamedev: 'Procedural animal skins, organic terrain biome blending, and growth or infection simulations.' },
    { pos: [9.85, 2.3, 0],      rot: -Math.PI / 2, title: 'Double Pendulum',
      desc: 'A deceptively simple mechanical system whose second arm traces wildly chaotic, unpredictable arcs.',
      gamedev: 'Ragdoll physics, rope and chain simulation, and procedural flail-weapon animation.' },
    { pos: [9.85, 2.3, 5.5],    rot: -Math.PI / 2, title: 'EM Waves',
      desc: 'Oscillating electric and magnetic fields propagating perpendicular to each other through space.',
      gamedev: 'Laser-beam rendering, shield and force-field effects, and energy-weapon trail visuals.' },
    { pos: [9.85, 2.3, 11],     rot: -Math.PI / 2, title: 'Voronoi Cells',
      desc: 'Space partitioned into regions based on proximity to a set of seed points, creating natural-looking cell structures.',
      gamedev: 'Destructible environments, territory and influence maps, and crystal or glass shattering.' },
    // back wall — x = -6.5, -2.5, 2.5, 6.5
    { pos: [-6.5, 2.5, -14.85], rot: 0,             title: 'Gravitational Lens',
      desc: 'Massive objects bend spacetime, causing light to curve, magnify, and distort around them.',
      gamedev: 'Black-hole rendering, gravity-based puzzle mechanics, and screen-distortion post-processing.' },
    { pos: [-2.5, 2.5, -14.85], rot: 0,             title: 'Quantum States',
      desc: 'Probability wavefunctions of particles confined in a potential well, quantized into discrete energy levels.',
      gamedev: 'Teleportation effects, probability-based gameplay mechanics, and energy-field visuals.' },
    { pos: [2.5, 2.5, -14.85],  rot: 0,             title: 'Clifford Attractor',
      desc: 'A strange attractor defined by simple trigonometric equations that traces intricate, dense orbital patterns.',
      gamedev: 'Procedural nebula and galaxy generation, magic-circle effects, and ambient particle art.' },
    { pos: [6.5, 2.5, -14.85],  rot: 0,             title: 'Normal Modes',
      desc: 'Standing wave patterns that emerge in coupled oscillating systems at their natural resonant frequencies.',
      gamedev: 'String and rope physics, musical instrument simulation, and resonance-based puzzle mechanics.' },
];

const paintingMaterials = [];
export const labelMeshes = [];

function createLabelTexture(title) {
    const cvs = document.createElement('canvas');
    cvs.width = 512; cvs.height = 80;
    const ctx = cvs.getContext('2d');
    ctx.fillStyle = 'rgba(255, 252, 245, 0.95)';
    ctx.fillRect(0, 0, 512, 80);
    ctx.fillStyle = '#3a2a18';
    ctx.font = 'bold 26px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 42);
    return new THREE.CanvasTexture(cvs);
}

paintings.forEach((p, idx) => {
    const group = new THREE.Group();
    const cW = 3.2, cH = 2.2, fT = 0.08, fD = 0.06;

    const frameMesh = new THREE.Mesh(new THREE.BoxGeometry(cW + fT * 2, cH + fT * 2, fD), frameMat);
    frameMesh.position.z = fD / 2;
    frameMesh.castShadow = false;
    group.add(frameMesh);

    const matMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(cW + 0.02, cH + 0.02),
        new THREE.MeshStandardMaterial({ color: 0xfaf5eb, roughness: 0.9 })
    );
    matMesh.position.z = fD + 0.0005;
    group.add(matMesh);

    const shaderMat = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        vertexShader: paintingVert,
        fragmentShader: paintingShaders[idx],
    });
    paintingMaterials.push(shaderMat);

    const paintingMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(cW - 0.06, cH - 0.06),
        shaderMat
    );
    paintingMesh.position.z = fD + 0.001;
    group.add(paintingMesh);

    const labelMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.2, 0.2),
        new THREE.MeshStandardMaterial({ map: createLabelTexture(p.title), roughness: 0.7, transparent: true })
    );
    labelMesh.position.set(0, -(cH / 2) - 0.22, 0.01);
    labelMesh.userData = { title: p.title, desc: p.desc, gamedev: p.gamedev };
    group.add(labelMesh);
    labelMeshes.push(labelMesh);

    group.position.set(...p.pos);
    group.rotation.y = p.rot;
    scene.add(group);
});

// --- benches ---

const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0xa07840, roughness: 0.55, metalness: 0.05 });
const benchLegMat  = new THREE.MeshStandardMaterial({ color: 0x3a3530, roughness: 0.4, metalness: 0.3 });

function createBench(x, z, rotY = 0) {
    const group = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.07, 0.55), benchWoodMat);
    seat.position.y = 0.48; seat.castShadow = true; seat.receiveShadow = true;
    group.add(seat);
    const legGeo = new THREE.CylinderGeometry(0.025, 0.03, 0.48, 8);
    [[-0.78, 0.24, -0.22], [-0.78, 0.24, 0.22], [0.78, 0.24, -0.22], [0.78, 0.24, 0.22]].forEach(pos => {
        const leg = new THREE.Mesh(legGeo, benchLegMat);
        leg.position.set(...pos); leg.castShadow = true;
        group.add(leg);
    });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.5, 8), benchLegMat);
    bar.rotation.z = Math.PI / 2; bar.position.set(0, 0.15, 0);
    group.add(bar);
    group.position.set(x, 0, z); group.rotation.y = rotY;
    scene.add(group);
}
createBench(-4, -2, 0);
createBench(4, 4, 0);
createBench(0, 10, 0);

// --- pedestals ---

const pedestalMat = new THREE.MeshStandardMaterial({ color: 0xf0e8dc, roughness: 0.4, metalness: 0.05 });
export const animatedSpheres = [];

function createPedestal(x, z) {
    const group = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.0, 16), pedestalMat);
    base.position.y = 0.5; base.castShadow = true; base.receiveShadow = true;
    group.add(base);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 16), pedestalMat);
    top.position.y = 1.025;
    group.add(top);
    const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 16), pedestalMat);
    basePlate.position.y = 0.025;
    group.add(basePlate);
    const sphere = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.15, 3),
        new THREE.MeshStandardMaterial({ color: 0xd4a850, roughness: 0.15, metalness: 0.9 })
    );
    sphere.position.y = 1.22; sphere.castShadow = true;
    group.add(sphere);
    group.position.set(x, 0, z);
    scene.add(group);
    return sphere;
}
animatedSpheres.push(createPedestal(-4, -10));
animatedSpheres.push(createPedestal(4, -10));
animatedSpheres.push(createPedestal(0, 5));

// --- rug ---

const rugTex = createProceduralTexture(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#6b2030';
    ctx.fillRect(0, 0, w, h);

    const bw = 50;
    ctx.strokeStyle = '#d4a850';
    ctx.lineWidth = 4;
    ctx.strokeRect(bw, bw, w - bw * 2, h - bw * 2);
    ctx.strokeRect(bw + 15, bw + 15, w - (bw + 15) * 2, h - (bw + 15) * 2);

    ctx.fillStyle = '#8b3040';
    ctx.fillRect(bw + 2, bw + 2, w - (bw + 2) * 2, 13);
    ctx.fillRect(bw + 2, h - bw - 13, w - (bw + 2) * 2, 13);
    ctx.fillRect(bw + 2, bw + 2, 13, h - (bw + 2) * 2);
    ctx.fillRect(w - bw - 13, bw + 2, 13, h - (bw + 2) * 2);

    const corners = [[bw + 8, bw + 8], [w - bw - 8, bw + 8], [bw + 8, h - bw - 8], [w - bw - 8, h - bw - 8]];
    corners.forEach(([cx, cy]) => {
        ctx.beginPath();
        ctx.arc(cx, cy, 20, 0, Math.PI * 2);
        ctx.fillStyle = '#d4a850';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, cy, 12, 0, Math.PI * 2);
        ctx.fillStyle = '#6b2030';
        ctx.fill();
    });

    const mcx = w / 2, mcy = h / 2;
    const medR = 160;

    ctx.beginPath();
    ctx.arc(mcx, mcy, medR, 0, Math.PI * 2);
    ctx.fillStyle = '#d4a850';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mcx, mcy, medR - 8, 0, Math.PI * 2);
    ctx.fillStyle = '#7a2838';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mcx, mcy, medR - 15, 0, Math.PI * 2);
    ctx.fillStyle = '#c09040';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mcx, mcy, medR - 22, 0, Math.PI * 2);
    ctx.fillStyle = '#6b2030';
    ctx.fill();

    ctx.save();
    ctx.translate(mcx, mcy);
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a - 0.15) * (medR - 30), Math.sin(a - 0.15) * (medR - 30));
        ctx.lineTo(Math.cos(a + 0.15) * (medR - 30), Math.sin(a + 0.15) * (medR - 30));
        ctx.closePath();
        ctx.fillStyle = '#c09040';
        ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 40, 0, Math.PI * 2);
    ctx.fillStyle = '#d4a850';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fillStyle = '#5a1825';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fillStyle = '#c09040';
    ctx.fill();
    ctx.restore();

    for (let side = 0; side < 4; side++) {
        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.rotate((side / 4) * Math.PI * 2);
        ctx.translate(-w / 2, -h / 2);
        for (let i = 0; i < 12; i++) {
            const vx = bw + 30 + i * ((w - bw * 2 - 60) / 12);
            const vy = bw + 30;
            ctx.beginPath();
            ctx.arc(vx, vy, 5, 0, Math.PI * 2);
            ctx.fillStyle = '#d4a850';
            ctx.fill();
        }
        ctx.restore();
    }

    for (let i = 0; i < 20000; i++) {
        const rx = Math.random() * w;
        const ry = Math.random() * h;
        ctx.fillStyle = `rgba(${100 + Math.random() * 40}, ${20 + Math.random() * 20}, ${30 + Math.random() * 20}, 0.03)`;
        ctx.fillRect(rx, ry, 1, 1);
    }
});

const rugMat = new THREE.MeshStandardMaterial({
    map: rugTex, roughness: 0.92, metalness: 0.0,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
});
const rug = new THREE.Mesh(new THREE.PlaneGeometry(8, 12), rugMat);
rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.005, 0);
rug.receiveShadow = true;
scene.add(rug);

// --- lighting ---

const ambient = new THREE.AmbientLight(0xfff5e0, 0.4);
scene.add(ambient);

const hemiLight = new THREE.HemisphereLight(0x87CEEB, 0xf5deb3, 0.45);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffd89b, 3.0);
sunLight.position.set(6, 15, 8);
sunLight.target.position.set(-2, 0, -3);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.left = -18;
sunLight.shadow.camera.right = 18;
sunLight.shadow.camera.top = 22;
sunLight.shadow.camera.bottom = -22;
sunLight.shadow.camera.near = 0.1;
sunLight.shadow.camera.far = 45;
sunLight.shadow.bias = -0.0003;
sunLight.shadow.normalBias = 0.04;
scene.add(sunLight);
scene.add(sunLight.target);

const fillSun = new THREE.DirectionalLight(0xc8dff0, 0.6);
fillSun.position.set(-8, 10, -6);
scene.add(fillSun);

const rimLight = new THREE.DirectionalLight(0xffe0a0, 0.5);
rimLight.position.set(0, 8, -15);
scene.add(rimLight);

function addSpotlight(x, z, targetX, targetZ, intensity = 8, color = 0xfff8ee) {
    const light = new THREE.SpotLight(color, intensity, 14, Math.PI / 5, 0.6, 1.2);
    light.position.set(x, ROOM_H + 1.5, z);
    light.target.position.set(targetX, 1.8, targetZ);
    scene.add(light);
    scene.add(light.target);
}

// left wall
addSpotlight(-8, -11, -9.9, -11);
addSpotlight(-8, -5.5, -9.9, -5.5);
addSpotlight(-8, 0, -9.9, 0);
addSpotlight(-8, 5.5, -9.9, 5.5);
addSpotlight(-8, 11, -9.9, 11);
// right wall
addSpotlight(8, -11, 9.9, -11);
addSpotlight(8, -5.5, 9.9, -5.5);
addSpotlight(8, 0, 9.9, 0);
addSpotlight(8, 5.5, 9.9, 5.5);
addSpotlight(8, 11, 9.9, 11);
// back wall
addSpotlight(-6.5, -13, -6.5, -14.9, 12);
addSpotlight(-2.5, -13, -2.5, -14.9, 12);
addSpotlight(2.5, -13, 2.5, -14.9, 12);
addSpotlight(6.5, -13, 6.5, -14.9, 12);
// pedestals
addSpotlight(-4, -10, -4, -10, 10, 0xfff0dd);
addSpotlight(4, -10, 4, -10, 10, 0xfff0dd);
addSpotlight(0, 5, 0, 5, 10, 0xfff0dd);

// --- per-frame update ---

export function updateMuseum(elapsed) {
    animatedSpheres.forEach((sphere, i) => {
        sphere.position.y = 1.22 + Math.sin(elapsed * 0.8 + i * 2.1) * 0.06;
        sphere.rotation.y = elapsed * 0.3 + i;
        sphere.rotation.x = Math.sin(elapsed * 0.5 + i) * 0.1;
    });

    chandelier.rotation.y = Math.sin(elapsed * 0.15) * 0.02;
    chandelier.position.x = Math.sin(elapsed * 0.1) * 0.03;

    for (const mat of paintingMaterials) {
        mat.uniforms.uTime.value = elapsed;
    }
}
