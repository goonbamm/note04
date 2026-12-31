import React, { useEffect, useRef } from 'react';

export type ThemeMode = 'light' | 'dark';

export type GlassLensKind =
  | 'header-pill'
  | 'theme-orb'
  | 'mobile-pill'
  | 'editor-slab'
  | 'feedback-slab'
  | 'archive-row';

interface LensEntry {
  host: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  kind: GlassLensKind;
  cssW: number;
  cssH: number;
  lastPw: number;
  lastPh: number;
}

const PAD_CSS = 28;
const MAX_BUFFER_DIM = 2048;

const LENS_CONFIG: Record<
  GlassLensKind,
  {
    radius: number;
    bevelMax: number;
    glassTint: number;
    prismScale: number;
    centerAlphaLight: number;
    centerAlphaDark: number;
    backdropBlur: boolean;
  }
> = {
  'header-pill': {
    radius: 999,
    bevelMax: 22.0,
    glassTint: 0.42,
    prismScale: 1.0,
    centerAlphaLight: 0.44,
    centerAlphaDark: 0.48,
    backdropBlur: true,
  },
  'theme-orb': {
    radius: 999,
    bevelMax: 20.0,
    glassTint: 0.44,
    prismScale: 1.0,
    centerAlphaLight: 0.46,
    centerAlphaDark: 0.5,
    backdropBlur: true,
  },
  'mobile-pill': {
    radius: 999,
    bevelMax: 22.0,
    glassTint: 0.42,
    prismScale: 1.0,
    centerAlphaLight: 0.4,
    centerAlphaDark: 0.48,
    backdropBlur: true,
  },
  'editor-slab': {
    radius: 26,
    bevelMax: 42.0,
    glassTint: 0.52,
    prismScale: 0.96,
    centerAlphaLight: 0.82,
    centerAlphaDark: 0.78,
    backdropBlur: false,
  },
  'feedback-slab': {
    radius: 26,
    bevelMax: 40.0,
    glassTint: 0.48,
    prismScale: 0.96,
    centerAlphaLight: 0.8,
    centerAlphaDark: 0.76,
    backdropBlur: false,
  },
  'archive-row': {
    radius: 18,
    bevelMax: 26.0,
    glassTint: 0.38,
    prismScale: 0.92,
    centerAlphaLight: 0.76,
    centerAlphaDark: 0.74,
    backdropBlur: false,
  },
};

const VS_SRC = `#version 300 es
in vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FS_SRC = `#version 300 es
precision highp float;

uniform vec2 uRes;           // canvas pixel dimensions (pw, ph)
uniform vec2 uHalfSize;      // card half-size in canvas pixels
uniform float uDpr;
uniform vec2 uMouse;         // normalized global pointer (0..1)
uniform float uTime;
uniform float uDark;         // 0 = pure light, 1 = pure dark
uniform vec4 uParams;        // radiusPx, bevelMaxPx, glassTint, prismScale
uniform vec2 uCenterAlpha;   // (lightCenterAlpha, darkCenterAlpha)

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
  // Top-left pixel origin inside this lens's own canvas
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 center = uRes * 0.5;
  vec2 p = px - center;
  vec2 halfSize = uHalfSize;

  float radius = min(uParams.x, min(halfSize.x, halfSize.y));
  float d = sdRoundedBox(p, halfSize, radius);
  float pad = ${PAD_CSS}.0 * uDpr;

  if (d > pad) {
    outColor = vec4(0.0);
    return;
  }

  // Smooth transparent elevation drop shadow outside the glass boundary
  float lightShadow = exp(-max(d, 0.0) / (15.0 * uDpr)) * 0.088 + exp(-max(d, 0.0) / (3.4 * uDpr)) * 0.055;
  float darkShadow = exp(-max(d, 0.0) / (14.0 * uDpr)) * 0.58;
  float shadowA = mix(lightShadow, darkShadow, uDark) * smoothstep(pad, 0.0, d);
  vec3 shadowCol = mix(vec3(0.05, 0.08, 0.16), vec3(0.0), uDark);

  if (d > 0.0) {
    outColor = vec4(shadowCol * shadowA, shadowA);
    return;
  }

  float edgeDist = -d;
  float bevelMax = uParams.y;
  float glassTint = uParams.z;
  float prismScale = uParams.w;

  float bevelPx = min(min(halfSize.x, halfSize.y) * 0.78, bevelMax * uDpr);
  float t = clamp(edgeDist / max(bevelPx, 1.0), 0.0, 1.0);
  float h = squircleHeight(t);

  vec2 grad = normalize(vec2(
    sdRoundedBox(p + vec2(1.0, 0.0), halfSize, radius) - sdRoundedBox(p - vec2(1.0, 0.0), halfSize, radius),
    sdRoundedBox(p + vec2(0.0, 1.0), halfSize, radius) - sdRoundedBox(p - vec2(0.0, 1.0), halfSize, radius)
  ) + vec2(1e-5));

  vec2 normP = p / max(halfSize, vec2(1.0));
  vec2 lightDir = normalize(vec2(-0.55, -0.83));
  vec2 mouseLocal = (uMouse - vec2(0.5)) * 2.2;
  vec2 toPointer = normalize(mouseLocal - normP * 0.65 + vec2(0.001));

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
  vec3 crystalPrism = mix(vec3(0.98), prism, 0.84);

  float bevelCurve = pow(1.0 - t, 2.30) * (0.36 + 0.38 * topSpec + 0.30 * botBounce + 0.30 * ptrSpec) * cornerBoost;
  float iridRim = exp(-abs(edgeDist - 3.6 * uDpr) / (2.7 * uDpr)) * (0.42 + 0.48 * topSpec + 0.38 * botBounce + 0.36 * ptrSpec) * cornerBoost;
  float bevelShade = (1.0 - h) * dot(grad, -lightDir);

  // Pure Studio Light reference + 3D Curved Liquid Glass optics
  vec3 lightBase = vec3(0.975, 0.980, 0.990);
  vec3 lightGlass = mix(lightBase, vec3(0.996, 0.998, 1.0), glassTint);
  lightGlass -= vec3(clamp(bevelShade, 0.0, 1.0) * 0.036);
  lightGlass += vec3(clamp(-bevelShade, 0.0, 1.0) * 0.026);
  lightGlass = mix(lightGlass, lightGlass * mix(vec3(1.0), crystalPrism, 0.88), clamp(bevelCurve * 0.74 * prismScale, 0.0, 0.62));
  lightGlass = mix(lightGlass, mix(crystalPrism, vec3(1.0), 0.14), clamp(iridRim * 0.66 * prismScale, 0.0, 0.62));
  float lipShade = outerLip * (0.19 + (1.0 - topSpec) * 0.12);
  vec3 lipCol = mix(vec3(0.14, 0.18, 0.28), prism * 0.62, 0.60);
  lightGlass = mix(lightGlass, lipCol, lipShade);
  float whiteSpec = clamp(specBand * (0.48 + topSpec * 0.46 + botBounce * 0.28 + ptrSpec * 0.32), 0.0, 0.94);
  lightGlass = mix(lightGlass, vec3(1.0), whiteSpec);
  lightGlass = mix(lightGlass, mix(vec3(1.0), crystalPrism, 0.44), clamp(innerRing * (0.30 + topSpec * 0.36), 0.0, 0.72));
  lightGlass = mix(lightGlass, vec3(1.0), smoothstep(0.25, -halfSize.y, p.y) * 0.06);

  // Pure Obsidian Dark reference + 3D Curved Liquid Glass optics
  vec3 darkBase = vec3(0.032, 0.034, 0.044);
  vec3 darkGlass = mix(darkBase, vec3(0.108, 0.118, 0.152), 0.48 + glassTint * 0.32);
  darkGlass += vec3(clamp(-bevelShade, 0.0, 1.0) * 0.06);
  darkGlass -= vec3(clamp(bevelShade, 0.0, 1.0) * 0.025);
  darkGlass += prism * clamp(bevelCurve * 0.29 * prismScale, 0.0, 0.27);
  darkGlass += mix(prism, vec3(1.0), 0.22) * clamp(iridRim * 0.37 * prismScale, 0.0, 0.39);
  float outerBright = outerLip * (0.28 + topSpec * 0.48 + botBounce * 0.35 + ptrSpec * 0.38);
  darkGlass += mix(vec3(1.0), prism, 0.42) * outerBright;
  darkGlass += mix(vec3(1.0), prism, 0.35) * (innerRing * (0.14 + topSpec * 0.24));
  darkGlass += vec3(smoothstep(0.2, -halfSize.y, p.y) * 0.085);

  vec3 glass = clamp(mix(lightGlass, darkGlass, uDark), 0.0, 1.0);

  // High-opacity crisp 3D bevel/rim + crystal-translucent center (lets scrolled content frost through pills!)
  float centerA = mix(uCenterAlpha.x, uCenterAlpha.y, uDark);
  float opticalEdge = clamp(
    pow(1.0 - t, 1.45) * 0.96 +
    outerLip * 0.92 +
    specBand * 0.95 +
    iridRim * 0.85 +
    innerRing * 0.65,
    0.0,
    1.0
  );
  float glassA = mix(centerA, 0.99, opticalEdge);

  float aa = smoothstep(0.0, 1.35 * uDpr, edgeDist);
  vec3 finalRgb = mix(shadowCol, glass, aa);
  float finalA = mix(shadowA, glassA, aa);

  // Premultiplied alpha output for exact GPU-to-2D compositing
  outColor = vec4(finalRgb * finalA, finalA);
}`;

/**
 * Shared singleton offscreen WebGL2 3D Liquid Glass renderer.
 * Draws each glass lens into its own DOM-locked child <canvas> so iOS Safari
 * compositor scrolling has literally 0.000px text/glass drift!
 */
class SharedLiquidGlassEngine {
  private entries = new Set<LensEntry>();
  private glCanvas: HTMLCanvasElement | null = null;
  private gl: WebGL2RenderingContext | null = null;
  private prog: WebGLProgram | null = null;
  private uniforms: {
    uRes: WebGLUniformLocation | null;
    uHalfSize: WebGLUniformLocation | null;
    uDpr: WebGLUniformLocation | null;
    uMouse: WebGLUniformLocation | null;
    uTime: WebGLUniformLocation | null;
    uDark: WebGLUniformLocation | null;
    uParams: WebGLUniformLocation | null;
    uCenterAlpha: WebGLUniformLocation | null;
  } | null = null;

  private targetTheme: ThemeMode = 'light';
  private darkMix = 0;
  private targetMx = 0.5;
  private targetMy = 0.35;
  private smoothMx = 0.5;
  private smoothMy = 0.35;
  private impulse = 0;
  private t = 0;
  private lastNow = 0;
  private lastActiveMs = 0;
  private raf = 0;
  private idleTimer = 0;
  private dirty = true;
  private listening = false;
  private reducedMotion = false;

  private initGl(): boolean {
    if (this.gl && this.prog) return true;
    if (typeof document === 'undefined') return false;

    this.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    if (!gl) return false;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.error('LiquidGlass shader error:', gl.getShaderInfoLog(sh));
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VS_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FS_SRC);
    if (!vs || !fs) return false;

    const prog = gl.createProgram();
    if (!prog) return false;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error('LiquidGlass link error:', gl.getProgramInfoLog(prog));
      return false;
    }

    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    gl.disable(gl.BLEND);
    gl.enable(gl.SCISSOR_TEST);

    this.glCanvas = canvas;
    this.gl = gl;
    this.prog = prog;
    this.uniforms = {
      uRes: gl.getUniformLocation(prog, 'uRes'),
      uHalfSize: gl.getUniformLocation(prog, 'uHalfSize'),
      uDpr: gl.getUniformLocation(prog, 'uDpr'),
      uMouse: gl.getUniformLocation(prog, 'uMouse'),
      uTime: gl.getUniformLocation(prog, 'uTime'),
      uDark: gl.getUniformLocation(prog, 'uDark'),
      uParams: gl.getUniformLocation(prog, 'uParams'),
      uCenterAlpha: gl.getUniformLocation(prog, 'uCenterAlpha'),
    };
    this.lastNow = performance.now();
    this.attachListeners();
    return true;
  }

  private onPointerMove = (e: PointerEvent) => {
    if (window.innerWidth > 0 && window.innerHeight > 0) {
      this.targetMx = e.clientX / window.innerWidth;
      this.targetMy = e.clientY / window.innerHeight;
      this.wake();
    }
  };

  private onTouchMove = (e: TouchEvent) => {
    const touch = e.touches[0];
    if (touch && window.innerWidth > 0 && window.innerHeight > 0) {
      this.targetMx = touch.clientX / window.innerWidth;
      this.targetMy = touch.clientY / window.innerHeight;
      this.wake();
    }
  };

  private onResize = () => {
    this.entries.forEach((entry) => this.measureEntry(entry));
    this.dirty = true;
    this.wake();
  };

  private attachListeners() {
    if (this.listening || typeof window === 'undefined') return;
    this.listening = true;
    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    window.addEventListener('touchmove', this.onTouchMove, { passive: true });
    window.addEventListener('resize', this.onResize, { passive: true });
  }

  setTheme(theme: ThemeMode, immediate = false) {
    this.targetTheme = theme;
    if (immediate || this.reducedMotion) {
      this.darkMix = theme === 'dark' ? 1 : 0;
    }
    this.dirty = true;
    this.wake();
  }

  pulse(amount = 0.65) {
    this.impulse = Math.min(2.2, this.impulse + amount);
    this.dirty = true;
    this.wake();
  }

  measureEntry(entry: LensEntry) {
    const w = entry.host.offsetWidth;
    const h = entry.host.offsetHeight;
    if (w !== entry.cssW || h !== entry.cssH) {
      entry.cssW = w;
      entry.cssH = h;
      this.dirty = true;
      this.wake();
    }
  }

  register(entry: LensEntry) {
    this.entries.add(entry);
    this.measureEntry(entry);
    this.dirty = true;
    if (this.initGl()) {
      this.wake();
    }
  }

  unregister(entry: LensEntry) {
    this.entries.delete(entry);
  }

  wake() {
    this.lastActiveMs = performance.now();
    if (this.idleTimer) {
      window.clearTimeout(this.idleTimer);
      this.idleTimer = 0;
    }
    if (!this.raf && this.entries.size > 0 && this.initGl()) {
      this.raf = requestAnimationFrame(this.tick);
    }
  }

  private ensureOffscreenSize(pw: number, ph: number) {
    if (!this.glCanvas) return;
    const nextW = Math.max(this.glCanvas.width, pw);
    const nextH = Math.max(this.glCanvas.height, ph);
    if (nextW !== this.glCanvas.width || nextH !== this.glCanvas.height) {
      this.glCanvas.width = Math.min(MAX_BUFFER_DIM, nextW);
      this.glCanvas.height = Math.min(MAX_BUFFER_DIM, nextH);
    }
  }

  private renderAll() {
    const gl = this.gl;
    const glCanvas = this.glCanvas;
    const prog = this.prog;
    const u = this.uniforms;
    if (!gl || !glCanvas || !prog || !u) return;

    const baseDpr =
      window.innerWidth >= 1200
        ? Math.min(window.devicePixelRatio || 1, 1.5)
        : Math.min(window.devicePixelRatio || 1, 2);

    gl.useProgram(prog);
    gl.uniform2f(u.uMouse, this.smoothMx, this.smoothMy);
    gl.uniform1f(u.uTime, this.t);
    gl.uniform1f(u.uDark, this.darkMix);

    this.entries.forEach((entry) => {
      const cssW = entry.host.offsetWidth;
      const cssH = entry.host.offsetHeight;
      if (cssW < 8 || cssH < 8) return;
      entry.cssW = cssW;
      entry.cssH = cssH;

      const totalCssW = cssW + PAD_CSS * 2;
      const totalCssH = cssH + PAD_CSS * 2;
      const maxDim = Math.max(totalCssW, totalCssH);
      const dpr = Math.min(baseDpr, MAX_BUFFER_DIM / Math.max(1, maxDim));

      const pw = Math.max(1, Math.round(totalCssW * dpr));
      const ph = Math.max(1, Math.round(totalCssH * dpr));

      this.ensureOffscreenSize(pw, ph);

      if (entry.lastPw !== pw || entry.lastPh !== ph) {
        entry.canvas.width = pw;
        entry.canvas.height = ph;
        entry.lastPw = pw;
        entry.lastPh = ph;
      }

      const cfg = LENS_CONFIG[entry.kind];
      gl.viewport(0, 0, pw, ph);
      gl.scissor(0, 0, pw, ph);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.uniform2f(u.uRes, pw, ph);
      gl.uniform2f(u.uHalfSize, cssW * 0.5 * dpr, cssH * 0.5 * dpr);
      gl.uniform1f(u.uDpr, dpr);
      gl.uniform4f(u.uParams, cfg.radius * dpr, cfg.bevelMax, cfg.glassTint, cfg.prismScale);
      gl.uniform2f(u.uCenterAlpha, cfg.centerAlphaLight, cfg.centerAlphaDark);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      entry.ctx.clearRect(0, 0, pw, ph);
      entry.ctx.drawImage(glCanvas, 0, glCanvas.height - ph, pw, ph, 0, 0, pw, ph);
    });
  }

  private tick = (now: number) => {
    this.raf = 0;
    if (this.entries.size === 0) return;

    if (document.hidden) {
      this.lastNow = now;
      this.idleTimer = window.setTimeout(() => {
        this.idleTimer = 0;
        if (this.entries.size > 0) this.raf = requestAnimationFrame(this.tick);
      }, 450);
      return;
    }

    const dt = Math.min(0.05, Math.max(0.004, (now - this.lastNow) / 1000));
    this.lastNow = now;

    const pointerEase = 1 - Math.exp(-dt * 9.5);
    const themeEase = this.reducedMotion ? 1 : 1 - Math.exp(-dt * 10.5);

    this.smoothMx += (this.targetMx - this.smoothMx) * pointerEase;
    this.smoothMy += (this.targetMy - this.smoothMy) * pointerEase;

    const targetDark = this.targetTheme === 'dark' ? 1.0 : 0.0;
    this.darkMix += (targetDark - this.darkMix) * themeEase;
    if (Math.abs(targetDark - this.darkMix) < 0.002) this.darkMix = targetDark;

    if (!this.reducedMotion) {
      this.t += dt * 0.72 + this.impulse * dt * 1.15;
    }
    this.impulse *= Math.exp(-dt * 4.5);

    this.renderAll();
    this.dirty = false;

    const settling =
      Math.abs(targetDark - this.darkMix) > 0.002 ||
      Math.abs(this.targetMx - this.smoothMx) > 0.0015 ||
      Math.abs(this.targetMy - this.smoothMy) > 0.0015 ||
      this.impulse > 0.03;

    const focused = document.hasFocus();
    const active = focused && (settling || now - this.lastActiveMs < 1100);

    if (active) {
      this.raf = requestAnimationFrame(this.tick);
    } else if (!this.reducedMotion) {
      this.idleTimer = window.setTimeout(() => {
        this.idleTimer = 0;
        if (this.entries.size > 0) this.raf = requestAnimationFrame(this.tick);
      }, focused ? 130 : 480);
    }
  };
}

export const liquidGlassEngine = new SharedLiquidGlassEngine();

/**
 * Keeps the shared WebGL2 3D Liquid Glass engine synchronized with React theme & motion impulses.
 * Renders no fixed full-screen canvas (so iOS Safari scroll drift is mathematically impossible).
 */
export const PureDotGlassStage: React.FC<{
  theme: ThemeMode;
  motionKey?: string;
  impulseRef?: React.MutableRefObject<number>;
}> = ({ theme, motionKey }) => {
  const initializedRef = useRef(false);

  useEffect(() => {
    liquidGlassEngine.setTheme(theme, !initializedRef.current);
    initializedRef.current = true;
  }, [theme]);

  useEffect(() => {
    if (motionKey) liquidGlassEngine.pulse(0.65);
  }, [motionKey]);

  return null;
};

/**
 * DOM-locked 3D WebGL2 Liquid Glass surface rendered directly inside its parent card or pill.
 * Moves with the parent as one native GPU compositor layer at 120Hz (0px scroll drift!).
 */
export const GlassSurface: React.FC<{ kind: GlassLensKind }> = ({ kind }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cfg = LENS_CONFIG[kind];

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const entry: LensEntry = {
      host,
      canvas,
      ctx,
      kind,
      cssW: host.offsetWidth,
      cssH: host.offsetHeight,
      lastPw: 0,
      lastPh: 0,
    };

    liquidGlassEngine.register(entry);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        liquidGlassEngine.measureEntry(entry);
      });
      ro.observe(host);
    }

    return () => {
      ro?.disconnect();
      liquidGlassEngine.unregister(entry);
    };
  }, [kind]);

  return (
    <>
      {cfg.backdropBlur && (
        <span
          aria-hidden="true"
          className="glass-backdrop-layer"
        />
      )}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="glass-webgl-layer"
      />
    </>
  );
};
