/* ==========================================================================
   BLACK HOLE RENDERER — WebGL fragment-shader singularity for VIDYA × SPACE
   API: createRenderer({ canvas }) → { ready: Promise, dispose() }
   Gravitational lensing · accretion disk · photon ring · procedural stars
   ========================================================================== */

(function () {
  "use strict";

  const VERT = `
    attribute vec2 a_pos;
    void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
  `;

  const FRAG = `
    precision highp float;
    uniform vec2  u_res;
    uniform float u_time;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }

    /* procedural star layer */
    float stars(vec2 uv, float density) {
      vec2 g = floor(uv * density);
      vec2 f = fract(uv * density);
      float h = hash(g);
      if (h < 0.92) return 0.0;
      float star = smoothstep(0.12, 0.0, length(f - vec2(hash(g + 1.3), hash(g + 2.7))));
      float tw = 0.55 + 0.45 * sin(u_time * (0.6 + h * 2.0) + h * 40.0);
      return star * tw;
    }

    void main() {
      vec2 uv = (gl_FragCoord.xy * 2.0 - u_res) / min(u_res.x, u_res.y);

      vec3 col = vec3(0.968, 0.949, 0.906);

      /* ── gravitational lensing: bend the sampled sky around the hole ── */
      float r = length(uv);
      vec2 dir = uv / max(r, 1e-4);
      float bend = 0.14 / (r * r + 0.015);
      vec2 warped = uv + dir * bend;

      /* lensed starfield (two densities for depth) */
      float s1 = stars(warped + vec2(u_time * 0.004, 0.0), 14.0);
      float s2 = stars(warped * 0.6 - vec2(u_time * 0.002, 0.0), 7.0);
      col -= vec3(0.72, 0.72, 0.70) * s1 * 0.85;
      col -= vec3(0.45) * s2 * 0.5;

      /* faint lensed glow band near the horizon */
      col -= vec3(0.30) * 0.045 / (r * r * 6.0 + 0.05);

      /* ── accretion disk: tilted ellipse, rotating plasma ── */
      vec2 diskUV = vec2(uv.x, uv.y * 3.1);           /* perspective tilt */
      float dr = length(diskUV);
      float angle = atan(diskUV.y, diskUV.x);

      float diskInner = 0.34, diskOuter = 0.78;
      float band = smoothstep(diskInner, diskInner + 0.06, dr) *
                   smoothstep(diskOuter, diskOuter - 0.16, dr);
      if (band > 0.0) {
        float swirl = angle * 2.0 + u_time * 0.55 + dr * 9.0;
        float plasma = 0.5 + 0.5 * sin(swirl * 3.0);
        plasma *= 0.55 + 0.45 * sin(swirl * 7.0 + 1.7);
        float heat = smoothstep(diskOuter, diskInner, dr);   /* hotter inside */
        float doppler = 0.65 + 0.55 * cos(angle + 0.6);       /* brighter leading edge */
        vec3 diskCol = mix(vec3(1.0, 0.55, 0.18), vec3(1.0, 0.9, 0.65), heat);
        col += diskCol * band * (0.32 + 0.5 * plasma) * heat * doppler;
      }

      /* ── event horizon: pure black + thin photon ring ── */
      float horizon = 0.24;
      float ring = smoothstep(horizon + 0.035, horizon + 0.012, r) *
                   smoothstep(horizon - 0.008, horizon + 0.008, r);
      col = mix(col, vec3(0.06), ring * 0.9);
      if (r < horizon) col = vec3(0.0);

      /* gentle vignette so the panel melts into the page */
      float vig = smoothstep(1.5, 0.35, r);
      col = clamp(col, vec3(0.0), vec3(1.0));
      gl_FragColor = vec4(mix(vec3(0.968, 0.949, 0.906), col, vig), 1.0);
    }
  `;

  function compile(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(sh) || "shader compile failed");
    }
    return sh;
  }

  window.createBlackHoleRenderer = function createRenderer({ canvas }) {
    let gl = null;
    let raf = 0;
    let disposed = false;
    let uniformLoc = null;
    const started = performance.now();

    const ready = new Promise((resolve, reject) => {
      try {
        gl = canvas.getContext("webgl", { antialias: true, alpha: false }) ||
             canvas.getContext("experimental-webgl", { antialias: true, alpha: false });
        if (!gl) throw new Error("WebGL unavailable");

        const prog = gl.createProgram();
        gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
        gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          throw new Error(gl.getProgramInfoLog(prog) || "link failed");
        }
        gl.useProgram(prog);

        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, "a_pos");
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

        uniformLoc = {
          res: gl.getUniformLocation(prog, "u_res"),
          time: gl.getUniformLocation(prog, "u_time"),
        };

        const resize = () => {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const w = canvas.clientWidth || canvas.parentElement?.clientWidth || window.innerWidth;
          const h = canvas.clientHeight || canvas.parentElement?.clientHeight || window.innerHeight;
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
          gl.viewport(0, 0, canvas.width, canvas.height);
        };
        resize();
        window.addEventListener("resize", resize);

        const frame = () => {
          if (disposed) return;
          if (document.hidden) {
            setTimeout(frame, 350);
            return;
          }
          gl.uniform2f(uniformLoc.res, canvas.width, canvas.height);
          gl.uniform1f(uniformLoc.time, (performance.now() - started) / 1000);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          raf = requestAnimationFrame(frame);
        };

        resolve();
        frame();
      } catch (err) {
        reject(err);
      }
    });

    return {
      ready,
      dispose() {
        disposed = true;
        if (raf) cancelAnimationFrame(raf);
        if (gl) {
          const ext = gl.getExtension("WEBGL_lose_context");
          if (ext) ext.loseContext();
        }
        gl = null;
      },
    };
  };
})();
