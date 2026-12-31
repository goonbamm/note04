import React, { useEffect, useRef } from 'react';
import type { AppView } from '../types';

export type ThemeMode = 'light' | 'dark';

interface PureDotGlassStageProps {
  view: AppView;
  theme: ThemeMode;
  impulseRef: React.MutableRefObject<number>;
}

const MAX_LENSES = 10;

/**
 * Pure Clean Light / Dark Studio Canvas + Real-Time WebGL2 Apple iOS 26 Iridescent Liquid Glass Engine:
 *   - ZERO dot-matrix clutter: spotless studio white (Light Mode) or spotless obsidian black (Dark Mode)
 *   - Preserves the exact iOS 26 Convex-Squircle Liquid Glass feel:
 *       * Soft studio elevation & contact shadow
 *       * Sculpted 3D convex bevel shading & cut-crystal outer lip
 *       * Thin-film iridescent rainbow prism sheen around curved edges & squircle corners
 *       * Wet double specular bevel rims reacting live to pointer / touch / motion
 *   - 100% pure fragment shader (zero 2D canvas uploads) -> effortless 60/120fps on iOS Safari.
 */
export const PureDotGlassStage: React.FC<PureDotGlassStageProps> = ({ view, theme, impulseRef }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewRef = useRef(view);
  const themeRef = useRef<ThemeMode>(theme);

  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    const glCanvas = canvasRef.current;
    if (!glCanvas) return;

    const gl = glCanvas.getContext('webgl2', {
      alpha: false,
      antialias: true,
      powerPreference: 'high-performance',
    });
    if (!gl) return;

    const vsSrc = `#version 300 es
in vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

    const fsSrc = `#version 300 es
precision highp float;

#define MAX_LENSES ${MAX_LENSES}

uniform vec2 uRes;
uniform float uDpr;
uniform vec2 uMouse;
uniform float uTime;
uniform float uDark;
uniform int uCount;
uniform vec4 uRects[MAX_LENSES];    // cx, cy, halfW, halfH (canvas px, top-left origin)
uniform vec4 uParams[MAX_LENSES];   // radiusPx, bevelMaxPx, glassTint, prismScale

out vec4 outColor;

float sdRoundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

float squircleHeight(float t) {
  float u = 1.0 - clamp(t, 0.0, 1.0);
  return pow(max(0.0001, 1.0 - u * u * u * u), 0.25);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 uv = px / uRes;

  // Spotless Pure Light (Studio White) or Pure Dark (Obsidian Black) canvas — ZERO dots, ZERO clutter
  vec3 lightBg = mix(vec3(0.955, 0.962, 0.975), vec3(0.990, 0.992, 0.997), uv.y);
  vec3 darkBg = mix(vec3(0.022, 0.023, 0.030), vec3(0.042, 0.045, 0.058), uv.y);
  vec3 col = mix(lightBg, darkBg, uDark);

  vec2 lightDir = normalize(vec2(-0.55, -0.83));
  vec2 mousePx = uMouse * uRes;
  float pad = 42.0 * uDpr;

  for (int i = 0; i < MAX_LENSES; i++) {
    if (i >= uCount) break;

    vec2 center = uRects[i].xy;
    vec2 halfSize = uRects[i].zw;
    vec2 p = px - center;

    if (abs(p.x) > halfSize.x + pad || abs(p.y) > halfSize.y + pad) continue;

    float radius = min(uParams[i].x, min(halfSize.x, halfSize.y));
    float d = sdRoundedBox(p, halfSize, radius);
    if (d > pad) continue;

    // Soft studio elevation shadow beneath floating glass slab/pill
    if (d > 0.0) {
      if (uDark < 0.5) {
        float diffuse = exp(-d / (16.0 * uDpr)) * 0.085;
        float contact = exp(-d / (3.4 * uDpr)) * 0.052;
        col *= (1.0 - diffuse - contact);
      } else {
        float sh = exp(-d / (14.0 * uDpr)) * 0.55;
        col *= (1.0 - sh);
      }
      continue;
    }

    float edgeDist = -d;
    float bevelMax = uParams[i].y;
    float glassTint = uParams[i].z;
    float prismScale = uParams[i].w;

    float bevelPx = min(min(halfSize.x, halfSize.y) * 0.78, bevelMax * uDpr);
    float t = clamp(edgeDist / max(bevelPx, 1.0), 0.0, 1.0);
    float h = squircleHeight(t);

    vec2 grad = normalize(vec2(
      sdRoundedBox(p + vec2(1.0, 0.0), halfSize, radius) - sdRoundedBox(p - vec2(1.0, 0.0), halfSize, radius),
      sdRoundedBox(p + vec2(0.0, 1.0), halfSize, radius) - sdRoundedBox(p - vec2(0.0, 1.0), halfSize, radius)
    ) + vec2(1e-5));

    vec2 normP = p / max(halfSize, vec2(1.0));
    vec2 toPointer = normalize(mousePx - px + vec2(0.001));

    float outerLip = exp(-edgeDist / (1.45 * uDpr));
    float specBand = exp(-abs(edgeDist - 2.0 * uDpr) / (1.35 * uDpr));
    float innerRing = exp(-abs(edgeDist - 5.8 * uDpr) / (1.45 * uDpr));
    float topSpec = pow(max(0.0, dot(grad, lightDir)), 1.65);
    float botBounce = pow(max(0.0, dot(grad, -lightDir)), 2.35) * 0.58;
    float ptrSpec = pow(max(0.0, dot(grad, toPointer)), 3.0) * 0.55;

    // Continuous Apple iOS 26 thin-film optical spectrum phase along bevel normal, corners & pointer
    float angle = atan(grad.y, grad.x);
    float cornerBoost = 1.0 + 0.65 * pow(abs(grad.x * grad.y) * 2.0, 1.35);
    float specPhase = angle * 1.55 + dot(normP, vec2(1.45, -1.15)) + uTime * 0.35 + (uMouse.x - 0.5) * 2.4;

    vec3 prism = vec3(
      0.54 + 0.46 * cos(specPhase + 0.15),
      0.56 + 0.44 * cos(specPhase + 2.25),
      0.62 + 0.38 * cos(specPhase + 4.20)
    );
    vec3 crystalPrism = mix(vec3(0.98), prism, 0.82);

    // Subtle 3D convex bevel volume shading (gives authentic curved glass lens depth even on solid backgrounds!)
    float bevelCurve = pow(1.0 - t, 2.30) * (0.36 + 0.38 * topSpec + 0.30 * botBounce + 0.30 * ptrSpec) * cornerBoost;
    float iridRim = exp(-abs(edgeDist - 3.6 * uDpr) / (2.7 * uDpr)) * (0.42 + 0.48 * topSpec + 0.38 * botBounce + 0.36 * ptrSpec) * cornerBoost;
    float bevelShade = (1.0 - h) * dot(grad, -lightDir);

    vec3 glass;
    if (uDark < 0.5) {
      // === LIGHT MODE: Ultra-Clean Crystal Water Glass on Pure Studio White ===
      glass = mix(col, vec3(0.996, 0.998, 1.0), glassTint);
      // Subtle 3D convex optical thickness depth along bevel slope
      glass -= vec3(clamp(bevelShade, 0.0, 1.0) * 0.035);
      glass += vec3(clamp(-bevelShade, 0.0, 1.0) * 0.025);

      // 1. Thin-film rainbow sheen across curved bevel & squircle corners
      glass = mix(glass, glass * mix(vec3(1.0), crystalPrism, 0.86), clamp(bevelCurve * 0.72 * prismScale, 0.0, 0.60));

      // 2. Luminous iridescent prism ribbon nestled inside the specular rim
      glass = mix(glass, mix(crystalPrism, vec3(1.0), 0.16), clamp(iridRim * 0.64 * prismScale, 0.0, 0.60));

      // 3. Delicate prismatic cut-crystal outer lip (defines glass cleanly on pure white)
      float lipShade = outerLip * (0.18 + (1.0 - topSpec) * 0.12);
      vec3 lipCol = mix(vec3(0.14, 0.18, 0.28), prism * 0.62, 0.60);
      glass = mix(glass, lipCol, lipShade);

      // 4. Wet pure-white specular catch-light peak & secondary inner bevel ring
      float whiteSpec = clamp(specBand * (0.48 + topSpec * 0.46 + botBounce * 0.28 + ptrSpec * 0.32), 0.0, 0.92);
      glass = mix(glass, vec3(1.0), whiteSpec);
      glass = mix(glass, mix(vec3(1.0), crystalPrism, 0.44), clamp(innerRing * (0.30 + topSpec * 0.36), 0.0, 0.70));

      // Gentle upper dome gloss sheen
      float topGloss = smoothstep(0.25, -halfSize.y, p.y) * 0.06;
      glass = mix(glass, vec3(1.0), topGloss);
    } else {
      // === DARK MODE: Pure Obsidian Liquid Glass with Iridescent Specular Bevel ===
      glass = mix(col, vec3(0.105, 0.115, 0.148), 0.48 + glassTint * 0.32);
      // Subtle 3D convex bevel contour lighting
      glass += vec3(clamp(-bevelShade, 0.0, 1.0) * 0.06);
      glass -= vec3(clamp(bevelShade, 0.0, 1.0) * 0.025);

      // 1. Luminous thin-film iridescent rainbow glow along curved bevel & squircle corners
      glass += prism * clamp(bevelCurve * 0.28 * prismScale, 0.0, 0.26);

      // 2. Iridescent prism rim ribbon inside the crystal edge
      glass += mix(prism, vec3(1.0), 0.22) * clamp(iridRim * 0.36 * prismScale, 0.0, 0.38);

      // 3. Crisp double crystal specular bevel highlight (matching Apple Vision Pro / iOS 26 Dark Mode)
      float outerBright = outerLip * (0.28 + topSpec * 0.48 + botBounce * 0.35 + ptrSpec * 0.38);
      glass += mix(vec3(1.0), prism, 0.42) * outerBright;
      glass += mix(vec3(1.0), prism, 0.35) * (innerRing * (0.14 + topSpec * 0.24));

      // Gentle overhead glass dome sheen
      float topGloss = smoothstep(0.2, -halfSize.y, p.y) * 0.085;
      glass += vec3(topGloss);
    }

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

    const uRes = gl.getUniformLocation(prog, 'uRes');
    const uDpr = gl.getUniformLocation(prog, 'uDpr');
    const uMouse = gl.getUniformLocation(prog, 'uMouse');
    const uTime = gl.getUniformLocation(prog, 'uTime');
    const uDark = gl.getUniformLocation(prog, 'uDark');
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
      gl.viewport(0, 0, pw, ph);
    };

    const rectsData = new Float32Array(MAX_LENSES * 4);
    const paramsData = new Float32Array(MAX_LENSES * 4);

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
        }, focused ? 180 : 450);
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

      // Collect all `[data-glass-lens]` elements (Header pill + Editor slab + Feedback Lens + Archive rows + Mobile pill)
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
          paramsData[idx + 2] = 0.42;  // clean subtle crystal body lift
          paramsData[idx + 3] = 1.0;   // full iridescent prism sheen
        } else if (kind === 'editor-slab') {
          paramsData[idx] = 26 * dpr;
          paramsData[idx + 1] = 42.0;  // wide sculpted optical bezel
          paramsData[idx + 2] = 0.52;
          paramsData[idx + 3] = 0.96;
        } else if (kind === 'feedback-slab') {
          paramsData[idx] = 26 * dpr;
          paramsData[idx + 1] = 40.0;
          paramsData[idx + 2] = 0.48;
          paramsData[idx + 3] = 0.96;
        } else if (kind === 'archive-row-active') {
          paramsData[idx] = 20 * dpr;
          paramsData[idx + 1] = 28.0;
          paramsData[idx + 2] = 0.54;
          paramsData[idx + 3] = 1.0;
        } else {
          paramsData[idx] = 18 * dpr;
          paramsData[idx + 1] = 26.0;
          paramsData[idx + 2] = 0.36;
          paramsData[idx + 3] = 0.88;
        }
        count++;
      }

      gl.useProgram(prog);
      gl.uniform2f(uRes, glCanvas.width, glCanvas.height);
      gl.uniform1f(uDpr, dpr);
      gl.uniform2f(uMouse, mx, my);
      gl.uniform1f(uTime, t);
      gl.uniform1f(uDark, themeRef.current === 'dark' ? 1.0 : 0.0);
      gl.uniform1i(uCount, count);
      gl.uniform4fv(uRects, rectsData);
      gl.uniform4fv(uParams, paramsData);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      scheduleNext(now);
    };

    // Immediately re-render whenever theme or view changes
    wake();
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
