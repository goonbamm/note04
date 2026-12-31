import React, { useEffect, useRef } from 'react';
import type { AppView } from '../types';

export type ThemeMode = 'light' | 'dark';

interface PureDotGlassStageProps {
  view: AppView;
  theme: ThemeMode;
  motionKey?: string;
  impulseRef: React.MutableRefObject<number>;
}

const MAX_LENSES = 10;

/**
 * Pure Clean Light / Dark Studio Canvas + Real-Time WebGL2 Apple iOS 26 Iridescent Liquid Glass Engine:
 *   - Liquid-inertia spring smoothing on pointer/touch light (`smoothMx`, `smoothMy`)
 *   - Silky real-time crossfade interpolation (`darkMix`) when toggling Light <-> Dark Mode
 *   - Instant 60/120fps wake on view, note, theme, touch, scroll, or DOM layout transitions so
 *     WebGL2 glass rims stay locked 1:1 with Framer Motion springs at all times
 *   - Respects `prefers-reduced-motion: reduce`.
 */
export const PureDotGlassStage: React.FC<PureDotGlassStageProps> = ({
  view,
  theme,
  motionKey,
  impulseRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewRef = useRef(view);
  const themeRef = useRef<ThemeMode>(theme);
  const wakeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    viewRef.current = view;
    wakeRef.current?.();
  }, [view, motionKey]);

  useEffect(() => {
    themeRef.current = theme;
    wakeRef.current?.();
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

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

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

  // Spotless Pure Light (Studio White) or Pure Dark (Obsidian Black) canvas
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

    // Smoothly interpolated elevation shadow across Light <-> Dark morph
    if (d > 0.0) {
      float lightShadow = exp(-d / (16.0 * uDpr)) * 0.085 + exp(-d / (3.4 * uDpr)) * 0.052;
      float darkShadow = exp(-d / (14.0 * uDpr)) * 0.55;
      col *= (1.0 - mix(lightShadow, darkShadow, uDark));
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

    // Continuous Apple iOS 26 thin-film optical spectrum phase
    float angle = atan(grad.y, grad.x);
    float cornerBoost = 1.0 + 0.65 * pow(abs(grad.x * grad.y) * 2.0, 1.35);
    float specPhase = angle * 1.55 + dot(normP, vec2(1.45, -1.15)) + uTime * 0.32 + (uMouse.x - 0.5) * 2.4;

    vec3 prism = vec3(
      0.54 + 0.46 * cos(specPhase + 0.15),
      0.56 + 0.44 * cos(specPhase + 2.25),
      0.62 + 0.38 * cos(specPhase + 4.20)
    );
    vec3 crystalPrism = mix(vec3(0.98), prism, 0.82);

    float bevelCurve = pow(1.0 - t, 2.30) * (0.36 + 0.38 * topSpec + 0.30 * botBounce + 0.30 * ptrSpec) * cornerBoost;
    float iridRim = exp(-abs(edgeDist - 3.6 * uDpr) / (2.7 * uDpr)) * (0.42 + 0.48 * topSpec + 0.38 * botBounce + 0.36 * ptrSpec) * cornerBoost;
    float bevelShade = (1.0 - h) * dot(grad, -lightDir);

    // Compute Light Glass and Dark Glass smoothly and blend by uDark for seamless liquid theme morphing!
    vec3 lightGlass = mix(lightBg, vec3(0.996, 0.998, 1.0), glassTint);
    lightGlass -= vec3(clamp(bevelShade, 0.0, 1.0) * 0.035);
    lightGlass += vec3(clamp(-bevelShade, 0.0, 1.0) * 0.025);
    lightGlass = mix(lightGlass, lightGlass * mix(vec3(1.0), crystalPrism, 0.86), clamp(bevelCurve * 0.72 * prismScale, 0.0, 0.60));
    lightGlass = mix(lightGlass, mix(crystalPrism, vec3(1.0), 0.16), clamp(iridRim * 0.64 * prismScale, 0.0, 0.60));
    float lipShade = outerLip * (0.18 + (1.0 - topSpec) * 0.12);
    vec3 lipCol = mix(vec3(0.14, 0.18, 0.28), prism * 0.62, 0.60);
    lightGlass = mix(lightGlass, lipCol, lipShade);
    float whiteSpec = clamp(specBand * (0.48 + topSpec * 0.46 + botBounce * 0.28 + ptrSpec * 0.32), 0.0, 0.92);
    lightGlass = mix(lightGlass, vec3(1.0), whiteSpec);
    lightGlass = mix(lightGlass, mix(vec3(1.0), crystalPrism, 0.44), clamp(innerRing * (0.30 + topSpec * 0.36), 0.0, 0.70));
    lightGlass = mix(lightGlass, vec3(1.0), smoothstep(0.25, -halfSize.y, p.y) * 0.06);

    vec3 darkGlass = mix(darkBg, vec3(0.105, 0.115, 0.148), 0.48 + glassTint * 0.32);
    darkGlass += vec3(clamp(-bevelShade, 0.0, 1.0) * 0.06);
    darkGlass -= vec3(clamp(bevelShade, 0.0, 1.0) * 0.025);
    darkGlass += prism * clamp(bevelCurve * 0.28 * prismScale, 0.0, 0.26);
    darkGlass += mix(prism, vec3(1.0), 0.22) * clamp(iridRim * 0.36 * prismScale, 0.0, 0.38);
    float outerBright = outerLip * (0.28 + topSpec * 0.48 + botBounce * 0.35 + ptrSpec * 0.38);
    darkGlass += mix(vec3(1.0), prism, 0.42) * outerBright;
    darkGlass += mix(vec3(1.0), prism, 0.35) * (innerRing * (0.14 + topSpec * 0.24));
    darkGlass += vec3(smoothstep(0.2, -halfSize.y, p.y) * 0.085);

    vec3 glass = mix(lightGlass, darkGlass, uDark);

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
    let targetMx = 0.5;
    let targetMy = 0.35;
    let smoothMx = 0.5;
    let smoothMy = 0.35;
    let darkMix = themeRef.current === 'dark' ? 1.0 : 0.0;
    let lastActiveMs = 0;
    let lastNow = performance.now();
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

    const scheduleNext = (now: number, settling: boolean) => {
      if (disposed) return;
      const focused = document.hasFocus();
      const active =
        focused && (settling || now - lastActiveMs < 1400 || impulseRef.current > 0.03);
      if (active) {
        raf = requestAnimationFrame(drawFrame);
      } else {
        idleTimer = window.setTimeout(() => {
          idleTimer = 0;
          if (!disposed) raf = requestAnimationFrame(drawFrame);
        }, focused ? (reducedMotion ? 500 : 120) : 450);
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
    wakeRef.current = wake;

    const onPointerMove = (e: PointerEvent) => {
      if (window.innerWidth > 0 && window.innerHeight > 0) {
        targetMx = e.clientX / window.innerWidth;
        targetMy = e.clientY / window.innerHeight;
        wake();
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (touch && window.innerWidth > 0 && window.innerHeight > 0) {
        targetMx = touch.clientX / window.innerWidth;
        targetMy = touch.clientY / window.innerHeight;
        wake();
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('pointerdown', wake, { passive: true });
    window.addEventListener('keydown', wake, { passive: true });
    window.addEventListener('resize', () => {
      syncSize();
      wake();
    });
    syncSize();

    const drawFrame = (now: number) => {
      if (disposed) return;
      if (document.hidden) {
        lastNow = now;
        scheduleNext(now, false);
        return;
      }

      // Frame-rate independent exponential smoothing (silky identical feel on 60Hz & 120Hz ProMotion!)
      const dt = Math.min(0.05, Math.max(0.004, (now - lastNow) / 1000));
      lastNow = now;
      const pointerEase = 1 - Math.exp(-dt * 9.5);
      const themeEase = reducedMotion ? 1 : 1 - Math.exp(-dt * 10.5);

      smoothMx += (targetMx - smoothMx) * pointerEase;
      smoothMy += (targetMy - smoothMy) * pointerEase;

      const targetDark = themeRef.current === 'dark' ? 1.0 : 0.0;
      darkMix += (targetDark - darkMix) * themeEase;
      if (Math.abs(targetDark - darkMix) < 0.002) darkMix = targetDark;

      const settling =
        Math.abs(targetDark - darkMix) > 0.002 ||
        Math.abs(targetMx - smoothMx) > 0.0015 ||
        Math.abs(targetMy - smoothMy) > 0.0015;

      syncSize();
      if (!reducedMotion) {
        t += dt * 0.72 + impulseRef.current * dt * 1.15;
      }
      impulseRef.current *= Math.exp(-dt * 4.5);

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
          paramsData[idx + 1] = 22.0;
          paramsData[idx + 2] = 0.42;
          paramsData[idx + 3] = 1.0;
        } else if (kind === 'editor-slab') {
          paramsData[idx] = 26 * dpr;
          paramsData[idx + 1] = 42.0;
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
      gl.uniform2f(uMouse, smoothMx, smoothMy);
      gl.uniform1f(uTime, t);
      gl.uniform1f(uDark, darkMix);
      gl.uniform1i(uCount, count);
      gl.uniform4fv(uRects, rectsData);
      gl.uniform4fv(uParams, paramsData);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      scheduleNext(now, settling);
    };

    raf = requestAnimationFrame(drawFrame);
    return () => {
      disposed = true;
      wakeRef.current = null;
      cancelAnimationFrame(raf);
      window.clearTimeout(idleTimer);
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
