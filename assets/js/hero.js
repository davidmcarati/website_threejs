/* Hero background — domain-warped silk in warm gold, raw WebGL.
   Degrades to the CSS gradient when WebGL is unavailable. */
(function () {
    const canvas = document.getElementById('hero-canvas');
    if (!canvas) return;

    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return; // CSS gradient fallback stays visible

    const VERT = `
        attribute vec2 aPos;
        void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
    `;

    const FRAG = `
        precision highp float;
        uniform vec2  uRes;
        uniform float uTime;
        uniform vec2  uMouse;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }

        float noise(vec2 p) {
            vec2 i = floor(p), f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                       mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }

        float fbm(vec2 p) {
            float v = 0.0, a = 0.5;
            mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
            for (int i = 0; i < 5; i++) {
                v += a * noise(p);
                p = rot * p * 2.03;
                a *= 0.5;
            }
            return v;
        }

        void main() {
            vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
            float t = uTime * 0.035;

            // mouse parallax, already smoothed on the CPU side
            vec2 m = uMouse * 0.18;

            vec2 q = vec2(fbm(uv * 1.6 + m + vec2(0.0, t)),
                          fbm(uv * 1.6 + m + vec2(5.2, t * 1.3)));

            vec2 r = vec2(fbm(uv * 1.6 + q * 1.9 + vec2(1.7, 9.2) + t * 0.6),
                          fbm(uv * 1.6 + q * 1.9 + vec2(8.3, 2.8) - t * 0.4));

            float f = fbm(uv * 1.6 + r * 2.2);

            // layered warm palette: near-black -> ember -> amber -> pale gold
            vec3 col = vec3(0.043, 0.039, 0.031);                       // base #0b0a08
            col = mix(col, vec3(0.16, 0.10, 0.05),  smoothstep(0.15, 0.65, f));
            col = mix(col, vec3(0.55, 0.38, 0.16),  smoothstep(0.45, 0.85, f) * 0.75);
            col = mix(col, vec3(0.91, 0.79, 0.54),  smoothstep(0.70, 0.98, f * f * 1.4) * 0.55);

            // faint cool counterpoint in the troughs
            col += vec3(0.05, 0.07, 0.10) * smoothstep(0.35, 0.0, f) * 0.4;

            // vignette
            float vig = smoothstep(1.25, 0.35, length(uv * vec2(0.85, 1.1)));
            col *= 0.35 + 0.65 * vig;

            // fine grain so gradients never band
            col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) * 0.015;

            gl_FragColor = vec4(col, 1.0);
        }
    `;

    function compile(type, src) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
            console.error(gl.getShaderInfoLog(s));
            return null;
        }
        return s;
    }

    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, 'uRes');
    const uTime = gl.getUniformLocation(prog, 'uTime');
    const uMouse = gl.getUniformLocation(prog, 'uMouse');

    const DPR = Math.min(window.devicePixelRatio || 1, 1.75);

    function resize() {
        const w = Math.floor(canvas.clientWidth * DPR);
        const h = Math.floor(canvas.clientHeight * DPR);
        if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
            gl.viewport(0, 0, w, h);
        }
    }
    resize();
    window.addEventListener('resize', resize);

    let mx = 0, my = 0, tmx = 0, tmy = 0;
    window.addEventListener('pointermove', (e) => {
        tmx = (e.clientX / window.innerWidth) * 2 - 1;
        tmy = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let running = true;
    document.addEventListener('visibilitychange', () => { running = !document.hidden; });

    const start = performance.now();

    function frame() {
        if (running) {
            // ease the mouse so the silk lags elegantly
            mx += (tmx - mx) * 0.03;
            my += (tmy - my) * 0.03;

            resize();
            gl.uniform2f(uRes, canvas.width, canvas.height);
            gl.uniform1f(uTime, (performance.now() - start) / 1000);
            gl.uniform2f(uMouse, mx, -my);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        if (!reduceMotion) requestAnimationFrame(frame);
    }

    frame(); // reduced motion: renders exactly one elegant still frame
})();
