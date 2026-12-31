import React, { useEffect, useRef } from 'react';
import type { AppView } from '../types';

interface PureDotGlassStageProps {
  view: AppView;
  impulseRef: React.MutableRefObject<number>;
}

const MAX_LENSES = 10;

/**
 * Full-Viewport Pure Optical White Canvas + 3D Undulating Ink-Black Dot-Matrix Waves
 * + Real-Time Light-Mode Apple iOS 26 Liquid Glass WebGL2 Engine:
 *   - Pure studio white background (#F6F7FA -> #FAFBFD) so #FFFFFF glass specular highlights truly shine
 *   - Crisp 3D undulating black/graphite dot-matrix waves sweeping continuously behind all surfaces
 *   - Convex-Squircle Snell's Law refraction (IOR 1.52), ultra-clear bevel edge with prism dispersion,
 *     cut-crystal glass thickness lip, bright pure-white double specular rims, and silky mipmap frost.
 */
export const PureDotGlassStage: React.FC<PureDotGlassStageProps> = ({ view, impulseRef }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewRef = useRef(view);

  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  useEffect(() => {
    const glCanvas = canvasRef.current;
    if (!glCanvas) return;

    const gl = glCanvas.getContext('webgl2', {
      alpha: false,
      antialias: true,
      powerPreference: 'high-performance',
    });

    const srcCanvas = document.createElement('canvas');
    const ctx = srcCanvas.getContext('2d');
    if (!ctx || !gl) return;

    const vsSrc = `#version 300 es
in vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

    const fsSrc = `#version 300 es
precision highp float;

#define MAX_LENSES ${MAX_LENSES}

uniform sampler2D uTex;
uniform vec2 uRes;
uniform float uDpr;
uniform vec2 uMouse;
uniform float uTime;
uniform int uCount;
uniform vec4 uRects[MAX_LENSES];    // cx, cy, halfW, halfH (canvas px, top-left origin)
uniform vec4 uParams[MAX_LENSES];   // radiusPx, bevelMaxPx, frostPx, bodyTint

out vec4 outColor;

float sdRoundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

float squircleHeight(float t) {
  float u = 1.0 - clamp(t, 0.0, 1.0);
  return pow(max(0.0001, 1.0 - u * u * u * u), 0.25);
}

vec3 sampleSoft(vec2 uv, float rPx) {
  float lod = log2(max(1.0, rPx));
  return textureLod(uTex, clamp(uv, 0.001, 0.999), lod).rgb;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 uv = px / uRes;
  vec3 col = texture(uTex, uv).rgb;

  vec2 lightDir = normalize(vec2(-0.55, -0.83));
  vec2 mousePx = uMouse * uRes;
  float pad = 38.0 * uDpr;

  for (int i = 0; i < MAX_LENSES; i++) {
    if (i >= uCount) break;

    vec2 center = uRects[i].xy;
    vec2 halfSize = uRects[i].zw;
    vec2 p = px - center;

    if (abs(p.x) > halfSize.x + pad || abs(p.y) > halfSize.y + pad) continue;

    float radius = min(uParams[i].x, min(halfSize.x, halfSize.y));
    float d = sdRoundedBox(p, halfSize, radius);
    if (d > pad) continue;

    // Whisper-soft studio elevation shadow beneath floating clear crystal glass on white canvas
    if (d > 0.0) {
      float diffuse = exp(-d / (14.0 * uDpr)) * 0.09;
      float contact = exp(-d / (3.0 * uDpr)) * 0.055;
      col *= (1.0 - diffuse - contact);
      continue;
    }

    float edgeDist = -d;
    float bevelMax = uParams[i].y;
    float baseFrost = uParams[i].z;
    float bodyTint = uParams[i].w;

    float bevelPx = min(min(halfSize.x, halfSize.y) * 0.78, bevelMax * uDpr);
    float t = clamp(edgeDist / max(bevelPx, 1.0), 0.0, 1.0);

    vec2 grad = normalize(vec2(
      sdRoundedBox(p + vec2(1.0, 0.0), halfSize, radius) - sdRoundedBox(p - vec2(1.0, 0.0), halfSize, radius),
      sdRoundedBox(p + vec2(0.0, 1.0), halfSize, radius) - sdRoundedBox(p - vec2(0.0, 1.0), halfSize, radius)
    ) + vec2(1e-5));

    // Exact Convex-Squircle Snell's Law refraction (air 1.0 -> optical crystal glass 1.52)
    float ts = clamp(t, 0.012, 0.992);
    float slope = ((squircleHeight(ts + 0.006) - squircleHeight(ts - 0.006)) / 0.012) * (1.0 - smoothstep(0.84, 1.0, t));
    float sin1 = clamp(slope / sqrt(1.0 + slope * slope), 0.0, 0.985);
    float deflect = asin(sin1) - asin(sin1 / 1.52);
    float shiftPx = tan(deflect) * bevelPx * 1.80;

    // Gentle continuous convex-lens magnification across the whole glass surface
    vec2 normP = p / max(halfSize, vec2(1.0));
    vec2 magShift = normP * (13.5 * uDpr);
    vec2 baseUV = uv - (magShift / uRes);

    // Crisp chromatic dispersion on refracted content along the curved bevel edge
    float aberr = 0.24;
    float frostPx = (baseFrost * uDpr) * (0.28 + 0.72 * smoothstep(0.0, 0.80, t));

    vec3 refracted;
    if (shiftPx < 0.06) {
      refracted = sampleSoft(baseUV, frostPx);
    } else {
      refracted.r = sampleSoft(baseUV - grad * (shiftPx * (1.0 - aberr)) / uRes, frostPx).r;
      refracted.g = sampleSoft(baseUV - grad * shiftPx / uRes, frostPx).g;
      refracted.b = sampleSoft(baseUV - grad * (shiftPx * (1.0 + aberr * 1.22)) / uRes, frostPx).b;
    }

    // Water-clear optical glass body (minimal white glaze, zero milky fog)
    float interiorMask = smoothstep(0.14, 0.92, t);
    vec3 glass = mix(refracted, vec3(0.995, 0.997, 1.0), bodyTint * interiorMask);

    // Apple iOS 26 Thin-Film Iridescent Prism Sheen + Cut-Crystal Specular Bevel
    vec2 toPointer = normalize(mousePx - px + vec2(0.001));
    float outerLip = exp(-edgeDist / (1.45 * uDpr));
    float specBand = exp(-abs(edgeDist - 2.0 * uDpr) / (1.35 * uDpr));
    float innerRing = exp(-abs(edgeDist - 5.8 * uDpr) / (1.45 * uDpr));
    float topSpec = pow(max(0.0, dot(grad, lightDir)), 1.65);
    float botBounce = pow(max(0.0, dot(grad, -lightDir)), 2.35) * 0.58;
    float ptrSpec = pow(max(0.0, dot(grad, toPointer)), 3.0) * 0.55;

    // Continuous optical spectrum phase along bevel normal, squircle corners & pointer light
    float angle = atan(grad.y, grad.x);
    float cornerBoost = 1.0 + 0.65 * pow(abs(grad.x * grad.y) * 2.0, 1.35);
    float specPhase = angle * 1.55 + dot(normP, vec2(1.45, -1.15)) + uTime * 0.35 + (uMouse.x - 0.5) * 2.4;

    // High-key Apple Liquid Glass spectral dispersion palette (icy cyan -> periwinkle/violet -> rose -> champagne gold)
    vec3 prism = vec3(
      0.54 + 0.46 * cos(specPhase + 0.15),
      0.56 + 0.44 * cos(specPhase + 2.25),
      0.62 + 0.38 * cos(specPhase + 4.20)
    );
    vec3 crystalPrism = mix(vec3(0.98), prism, 0.82);

    // 1. Soft thin-film rainbow sheen across the curved bevel lip (strongest at rounded squircle corners)
    float bevelCurve = pow(1.0 - t, 2.35) * (0.36 + 0.38 * topSpec + 0.30 * botBounce + 0.30 * ptrSpec) * cornerBoost;
    glass = mix(glass, glass * mix(vec3(1.0), crystalPrism, 0.88), clamp(bevelCurve * 0.78, 0.0, 0.65));

    // 2. Luminous iridescent prism ribbon nestled right inside the specular glass rim (edgeDist ~ 3.5px)
    float iridRim = exp(-abs(edgeDist - 3.6 * uDpr) / (2.7 * uDpr)) * (0.42 + 0.48 * topSpec + 0.38 * botBounce + 0.36 * ptrSpec) * cornerBoost;
    glass = mix(glass, mix(crystalPrism, vec3(1.0), 0.16), clamp(iridRim * 0.68, 0.0, 0.64));

    // 3. Delicate prismatic outer cut-crystal lip (defines glass thickness cleanly on white with subtle color split)
    float lipShade = outerLip * (0.19 + (1.0 - topSpec) * 0.12);
    vec3 lipCol = mix(vec3(0.14, 0.18, 0.28), prism * 0.62, 0.62);
    glass = mix(glass, lipCol, lipShade);

    // 4. Wet pure-white specular catch-light peak & secondary inner prism-white bevel ring
    float whiteSpec = clamp(specBand * (0.45 + topSpec * 0.45 + botBounce * 0.28 + ptrSpec * 0.32), 0.0, 0.90);
    glass = mix(glass, vec3(1.0), whiteSpec);
    glass = mix(glass, mix(vec3(1.0), crystalPrism, 0.45), clamp(innerRing * (0.28 + topSpec * 0.36), 0.0, 0.68));

    // Whisper-light overhead dome sheen (6% max so center stays water-clear)
    float topGloss = smoothstep(0.2, -halfSize.y, p.y) * 0.06;
    glass = mix(glass, vec3(1.0), topGloss);

    float aa = smoothstep(0.0, 1.35 * uDpr, edgeDist);
    col = mix(col, clamp(glass, 0.0, 1.0), aa);
  }

  outColor = vec4(col, 1.0);
}`;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.error('PureDotGlassStage shader error:', gl.getShaderInfoLog(sh));
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

    const uTex = gl.getUniformLocation(prog, 'uTex');
    const uRes = gl.getUniformLocation(prog, 'uRes');
    const uDpr = gl.getUniformLocation(prog, 'uDpr');
    const uMouse = gl.getUniformLocation(prog, 'uMouse');
    const uTime = gl.getUniformLocation(prog, 'uTime');
    const uCount = gl.getUniformLocation(prog, 'uCount');
    const uRects = gl.getUniformLocation(prog, 'uRects');
    const uParams = gl.getUniformLocation(prog, 'uParams');

    let cw = 1;
    let ch = 1;
    let dpr = 1;
    let mx = 0.5;
    let my = 0.35;
    let lastActiveMs = 0;
    let t = 0;
    let raf = 0;
    let idleTimer = 0;
    let disposed = false;

    const syncSize = () => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      dpr = w >= 1200 ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      const pw = Math.floor(w * dpr);
      const ph = Math.floor(h * dpr);
      if (w === cw && h === ch && glCanvas.width === pw && glCanvas.height === ph) return;
      cw = w;
      ch = h;
      glCanvas.width = pw;
      glCanvas.height = ph;
      srcCanvas.width = pw;
      srcCanvas.height = ph;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gl.viewport(0, 0, pw, ph);
    };

    const rectsData = new Float32Array(MAX_LENSES * 4);
    const paramsData = new Float32Array(MAX_LENSES * 4);

    const INK_BUCKETS = 5;
    const inkDots: number[][] = Array.from({ length: INK_BUCKETS }, () => []);

    const scheduleNext = (now: number) => {
      if (disposed) return;
      const focused = document.hasFocus();
      const active = focused && (now - lastActiveMs < 900 || impulseRef.current > 0.08);
      if (active) {
        raf = requestAnimationFrame(drawFrame);
      } else {
        idleTimer = window.setTimeout(() => {
          idleTimer = 0;
          if (!disposed) raf = requestAnimationFrame(drawFrame);
        }, focused ? 200 : 450);
      }
    };

    const wake = () => {
      lastActiveMs = performance.now();
      if (idleTimer) {
        window.clearTimeout(idleTimer);
        idleTimer = 0;
        if (!disposed) raf = requestAnimationFrame(drawFrame);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (window.innerWidth > 0 && window.innerHeight > 0) {
        mx = e.clientX / window.innerWidth;
        my = e.clientY / window.innerHeight;
        wake();
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (touch && window.innerWidth > 0 && window.innerHeight > 0) {
        mx = touch.clientX / window.innerWidth;
        my = touch.clientY / window.innerHeight;
        wake();
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('pointerdown', wake, { passive: true });
    window.addEventListener('keydown', wake, { passive: true });
    window.addEventListener('resize', syncSize);
    syncSize();

    const drawFrame = (now: number) => {
      if (disposed) return;
      if (document.hidden) {
        scheduleNext(now);
        return;
      }

      const active = document.hasFocus() && (now - lastActiveMs < 900 || impulseRef.current > 0.08);
      syncSize();
      t += (active ? 0.011 : 0.020) + impulseRef.current * 0.012;
      impulseRef.current *= 0.90;

      const isMobile = cw < 540;
      const isFocus = viewRef.current === 'focus';

      // Pure Optical Studio White Canvas (slightly cooler #F4F6FA -> #FAFBFD so #FFFFFF glass rims glow!)
      const bgGrad = ctx.createLinearGradient(0, 0, 0, ch);
      bgGrad.addColorStop(0, '#F2F4F8');
      bgGrad.addColorStop(0.45, '#F6F8FB');
      bgGrad.addColorStop(1, '#F9FAFC');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, cw, ch);

      for (let b = 0; b < INK_BUCKETS; b++) inkDots[b].length = 0;

      // 1. Crisp Deep-Ink 3D Undulating Dot-Matrix Wave (Upper Kinetic Horizon behind Header Pill)
      const cols = isMobile ? 72 : 128;
      const rows = isFocus ? 14 : 32;
      const topH = isMobile ? 220 : 270;
      const amp = (isFocus ? 12 : 30) + impulseRef.current * 12;

      for (let r = 0; r < rows; r++) {
        const depth = r / Math.max(1, rows - 1);
        const yBase = topH * (0.19 + depth * 0.88);
        const perspective = 0.56 + depth * 0.72;

        for (let c = 0; c < cols; c++) {
          const u = c / Math.max(1, cols - 1);
          const x = (u - 0.5) * cw * (1.02 + depth * 0.34) + cw * 0.5;
          const diagonalLift = -Math.sin(u * Math.PI * 0.92) * (topH * 0.14) * (1.0 - depth * 0.45);
          const ridge1 = Math.sin(u * 5.6 + t + depth * 2.8) * amp * perspective;
          const ridge2 =
            Math.cos(u * 3.3 - t * 0.6 + depth * 4.0 + (mx - 0.5) * 0.95) * (amp * 0.68) * perspective;
          const ridge3 = Math.sin(u * 10.5 + depth * 1.9 - t * 0.32) * (amp * 0.18) * perspective;
          const y = yBase + diagonalLift + ridge1 + ridge2 + ridge3;

          if (y < -4 || y > ch + 4) continue;

          const elevation = clamp01((-(ridge1 + ridge2) / Math.max(1, amp * 1.55 * perspective) + 1) * 0.5);
          const radius = (0.68 + depth * 1.02) * (0.76 + elevation * 0.56);
          const alpha = (0.14 + depth * 0.42 + elevation * 0.44) * (0.45 + depth * 0.55);
          const bIdx = Math.min(INK_BUCKETS - 1, Math.floor(clamp01(alpha) * INK_BUCKETS));
          inkDots[bIdx].push(x, y, radius);
        }
      }

      // 2. Seamless Lower 3D Ink Dot-Wave with matching richness so Editor, Feedback Lens & Archive
      //    show the EXACT same vivid crystal transparency as the top header pill!
      const lowCols = isMobile ? 68 : 122;
      const lowRows = 34;
      const lowAmp = 36 + impulseRef.current * 12;

      for (let r = 0; r < lowRows; r++) {
        const depth = r / (lowRows - 1);
        const yBase = ch * (0.31 + depth * 0.72);
        const perspective = 0.56 + depth * 0.74;

        for (let c = 0; c < lowCols; c++) {
          const u = c / (lowCols - 1);
          const x = (u - 0.5) * cw * (1.02 + depth * 0.32) + cw * 0.5;
          const diag = Math.sin(u * Math.PI * 1.15 - 0.3) * (ch * 0.08) * (1.0 - depth * 0.35);
          const r1 = Math.sin(u * 5.2 - t * 0.78 + depth * 2.8) * lowAmp * perspective;
          const r2 =
            Math.cos(u * 3.0 + t * 0.48 + depth * 3.7 - (mx - 0.5) * 0.85) * (lowAmp * 0.64) * perspective;
          const y = yBase + diag + r1 + r2;

          if (y < topH * 0.70 || y > ch + 4) continue;

          const topFeather = clamp01((y - topH * 0.70) / (topH * 0.36));
          const elevation = clamp01((-(r1 + r2) / Math.max(1, lowAmp * 1.5 * perspective) + 1) * 0.5);
          const radius = (0.66 + depth * 1.00) * (0.76 + elevation * 0.54);
          const alpha = (0.14 + depth * 0.40 + elevation * 0.42) * (0.44 + depth * 0.56) * topFeather;
          if (alpha < 0.035) continue;
          const bIdx = Math.min(INK_BUCKETS - 1, Math.floor(clamp01(alpha) * INK_BUCKETS));
          inkDots[bIdx].push(x, y, radius);
        }
      }

      // Flush batched crisp obsidian-ink dots on pure white (5 fill calls total)
      for (let b = 0; b < INK_BUCKETS; b++) {
        const arr = inkDots[b];
        if (!arr.length) continue;
        const a = ((b + 0.70) / INK_BUCKETS) * 0.90;
        ctx.fillStyle = `rgba(10, 12, 18, ${a.toFixed(2)})`;
        ctx.beginPath();
        for (let j = 0; j < arr.length; j += 3) {
          const dx = arr[j];
          const dy = arr[j + 1];
          const dr = arr[j + 2];
          ctx.moveTo(dx + dr, dy);
          ctx.arc(dx, dy, dr, 0, Math.PI * 2);
        }
        ctx.fill();
      }

      // 3. Collect all `[data-glass-lens]` elements — ALL calibrated to the EXACT water-clear header-pill transparency!
      const nodes = document.querySelectorAll<HTMLElement>('[data-glass-lens]');
      let count = 0;
      for (let i = 0; i < nodes.length && count < MAX_LENSES; i++) {
        const el = nodes[i];
        const r = el.getBoundingClientRect();
        if (r.width < 12 || r.height < 12 || r.bottom < 0 || r.top > ch) continue;

        const kind = el.dataset.glassLens || 'slab';
        const idx = count * 4;
        rectsData[idx] = (r.left + r.width * 0.5) * dpr;
        rectsData[idx + 1] = (r.top + r.height * 0.5) * dpr;
        rectsData[idx + 2] = r.width * 0.5 * dpr;
        rectsData[idx + 3] = r.height * 0.5 * dpr;

        if (kind === 'header-pill' || kind === 'mobile-pill') {
          paramsData[idx] = 999 * dpr;
          paramsData[idx + 1] = 22.0;  // curved iOS pill bezel
          paramsData[idx + 2] = 1.65;  // crisp water-clear crystal frost
          paramsData[idx + 3] = 0.08;  // pure crystal water transparency
        } else if (kind === 'editor-slab') {
          paramsData[idx] = 26 * dpr;
          paramsData[idx + 1] = 42.0;  // wide sculpted optical bezel matching pill curvature feel!
          paramsData[idx + 2] = 1.75;  // crisp water-clear transparency (dots remain clearly visible!)
          paramsData[idx + 3] = 0.09;  // identical clear water-glass tint (zero milky fog!)
        } else if (kind === 'feedback-slab') {
          paramsData[idx] = 26 * dpr;
          paramsData[idx + 1] = 40.0;
          paramsData[idx + 2] = 1.70;
          paramsData[idx + 3] = 0.08;
        } else if (kind === 'archive-row-active') {
          paramsData[idx] = 20 * dpr;
          paramsData[idx + 1] = 28.0;
          paramsData[idx + 2] = 1.65;
          paramsData[idx + 3] = 0.09;
        } else {
          // archive-row / ultra-clear crystal bar
          paramsData[idx] = 18 * dpr;
          paramsData[idx + 1] = 26.0;
          paramsData[idx + 2] = 1.60;
          paramsData[idx + 3] = 0.07;
        }
        count++;
      }

      gl.useProgram(prog);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, srcCanvas);
      gl.generateMipmap(gl.TEXTURE_2D);

      gl.uniform1i(uTex, 0);
      gl.uniform2f(uRes, glCanvas.width, glCanvas.height);
      gl.uniform1f(uDpr, dpr);
      gl.uniform2f(uMouse, mx, my);
      gl.uniform1f(uTime, t);
      gl.uniform1i(uCount, count);
      gl.uniform4fv(uRects, rectsData);
      gl.uniform4fv(uParams, paramsData);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      scheduleNext(now);
    };

    raf = requestAnimationFrame(drawFrame);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(idleTimer);
      window.removeEventListener('resize', syncSize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('scroll', wake);
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
    };
  }, [impulseRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-0 block"
    />
  );
};

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}
