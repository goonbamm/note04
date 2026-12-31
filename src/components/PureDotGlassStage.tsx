import React, { useEffect, useRef } from 'react';

export type ThemeMode = 'light' | 'dark';

export type GlassLensKind =
  | 'header-pill'
  | 'theme-orb'
  | 'mobile-dock'
  | 'mobile-fab'
  | 'editor-slab'
  | 'feedback-slab'
  | 'archive-row';

interface LensEntry {
  host: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  kind: GlassLensKind;
  desktopOnly?: boolean;
  cssW: number;
  cssH: number;
  lastPw: number;
  lastPh: number;
}

const PAD_CSS = 24;
const MAX_BUFFER_DIM = 2048;

/**
 * Calibrated directly against Apple iOS 26 / macOS 26 Tahoe Liquid Glass:
 * - Floating chrome (nav pills, circular orbs, bottom dock, FAB): ultra-clear crystal center
 *   (10%–20% alpha) with crisp white specular rim + lens-edge refraction depth + subtle spectral glint.
 * - Elevated cards (desktop editor/feedback/archive): clean neutral crystal glass with refined
 *   concentric specular edge — never thick neon pastel rainbow frames.
 */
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
    bevelMax: 15.0,
    glassTint: 0.24,
    prismScale: 0.34,
    centerAlphaLight: 0.14,
    centerAlphaDark: 0.22,
    backdropBlur: true,
  },
  'theme-orb': {
    radius: 999,
    bevelMax: 14.0,
    glassTint: 0.26,
    prismScale: 0.36,
    centerAlphaLight: 0.16,
    centerAlphaDark: 0.24,
    backdropBlur: true,
  },
  'mobile-dock': {
    radius: 999,
    bevelMax: 15.0,
    glassTint: 0.22,
    prismScale: 0.34,
    centerAlphaLight: 0.13,
    centerAlphaDark: 0.22,
    backdropBlur: true,
  },
  'mobile-fab': {
    radius: 999,
    bevelMax: 14.0,
    glassTint: 0.26,
    prismScale: 0.38,
    centerAlphaLight: 0.16,
    centerAlphaDark: 0.24,
    backdropBlur: true,
  },
  'editor-slab': {
    radius: 26,
    bevelMax: 24.0,
    glassTint: 0.56,
    prismScale: 0.24,
    centerAlphaLight: 0.72,
    centerAlphaDark: 0.68,
    backdropBlur: false,
  },
  'feedback-slab': {
    radius: 26,
    bevelMax: 22.0,
    glassTint: 0.42,
    prismScale: 0.28,
    centerAlphaLight: 0.46,
    centerAlphaDark: 0.52,
    backdropBlur: true,
  },
  'archive-row': {
    radius: 18,
    bevelMax: 16.0,
    glassTint: 0.34,
    prismScale: 0.26,
    centerAlphaLight: 0.48,
    centerAlphaDark: 0.46,
    backdropBlur: true,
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
uniform vec2 uMouse;         // normalized pointer/gyro/scroll light (0..1)
uniform float uTime;
uniform float uDark;         // 0 = Apple Pure Light, 1 = Apple Pure Dark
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

  // Soft physical iOS 26 floating elevation shadow (subtle in light, grounded in dark)
  float lightShadow = exp(-max(d, 0.0) / (13.0 * uDpr)) * 0.068 + exp(-max(d, 0.0) / (2.8 * uDpr)) * 0.042;
  float darkShadow = exp(-max(d, 0.0) / (13.0 * uDpr)) * 0.52;
  float shadowA = mix(lightShadow, darkShadow, uDark) * smoothstep(pad, 0.0, d);
  vec3 shadowCol = mix(vec3(0.04, 0.05, 0.09), vec3(0.0), uDark);

  if (d > 0.0) {
    outColor = vec4(shadowCol * shadowA, shadowA);
    return;
  }

  float edgeDist = -d;
  float bevelMax = uParams.y;
  float glassTint = uParams.z;
  float prismScale = uParams.w;

  // Compact realistic iOS 26 lens bevel thickness
  float bevelPx = min(min(halfSize.x, halfSize.y) * 0.62, bevelMax * uDpr);
  float t = clamp(edgeDist / max(bevelPx, 1.0), 0.0, 1.0);
  float h = squircleHeight(t);

  vec2 grad = normalize(vec2(
    sdRoundedBox(p + vec2(1.0, 0.0), halfSize, radius) - sdRoundedBox(p - vec2(1.0, 0.0), halfSize, radius),
    sdRoundedBox(p + vec2(0.0, 1.0), halfSize, radius) - sdRoundedBox(p - vec2(0.0, 1.0), halfSize, radius)
  ) + vec2(1e-5));

  vec2 normP = p / max(halfSize, vec2(1.0));
  vec2 lightDir = normalize(vec2(-0.52, -0.85));
  vec2 mouseLocal = (uMouse - vec2(0.5)) * 2.0;
  vec2 toPointer = normalize(mouseLocal - normP * 0.55 + vec2(0.001));

  // Apple iOS 26 Optical Signatures:
  // 1) Razor-sharp outer glass lip (defines the physical cut edge)
  float outerLip = exp(-edgeDist / (1.05 * uDpr));
  // 2) Crisp 85% pure white specular highlight ribbon at 1.4px inside edge
  float specBand = exp(-abs(edgeDist - 1.45 * uDpr) / (1.05 * uDpr));
  // 3) Subtle secondary internal reflection ring (gives real glass thickness)
  float innerRing = exp(-abs(edgeDist - 4.4 * uDpr) / (1.35 * uDpr));
  // 4) Soft internal refraction darkening just inside the bevel (physical glass lensing cue!)
  float lensDepth = exp(-abs(edgeDist - 2.9 * uDpr) / (2.4 * uDpr));

  // Directional light concentration (brightest top-left + secondary bottom-right bounce + dynamic pointer/gyro)
  float topSpec = pow(max(0.0, dot(grad, lightDir)), 1.75);
  float botBounce = pow(max(0.0, dot(grad, -lightDir)), 2.5) * 0.55;
  float ptrSpec = pow(max(0.0, dot(grad, toPointer)), 3.2) * 0.58;
  float specEnergy = clamp(0.22 + topSpec * 0.72 + botBounce * 0.48 + ptrSpec * 0.52, 0.0, 1.0);

  // Delicate, authentic thin-film chromatic dispersion ONLY concentrated at high-curvature corners & specular peaks
  float angle = atan(grad.y, grad.x);
  float cornerPeak = pow(abs(grad.x * grad.y) * 2.0, 1.45);
  float specPhase = angle * 1.45 + dot(normP, vec2(1.2, -0.95)) + uTime * 0.28 + (uMouse.x - 0.5) * 2.2;
  vec3 prism = vec3(
    0.58 + 0.42 * cos(specPhase + 0.15),
    0.60 + 0.40 * cos(specPhase + 2.25),
    0.66 + 0.34 * cos(specPhase + 4.18)
  );
  vec3 subtlePrism = mix(vec3(1.0), prism, 0.62);

  float iridGlint = exp(-abs(edgeDist - 2.5 * uDpr) / (1.85 * uDpr)) * (0.28 + 0.72 * cornerPeak) * specEnergy;
  float bevelCurve = pow(1.0 - t, 2.65) * (0.18 + 0.42 * cornerPeak) * specEnergy;
  float bevelShade = (1.0 - h) * dot(grad, -lightDir);

  // ================= PURE LIGHT MODE CRYSTAL LIQUID GLASS =================
  vec3 lightGlass = vec3(1.0);
  // Subtle cool optical tint inside the refractive bevel band (like real optical glass, NOT neon!)
  lightGlass -= vec3(0.048, 0.052, 0.068) * lensDepth * (0.55 + 0.45 * (1.0 - topSpec));
  lightGlass -= vec3(clamp(bevelShade, 0.0, 1.0) * 0.042);
  lightGlass += vec3(clamp(-bevelShade, 0.0, 1.0) * 0.025);
  // Whisper-thin iridescent optical glint (strictly restrained so glass looks 100% pure Apple iOS 26!)
  lightGlass = mix(lightGlass, lightGlass * subtlePrism, clamp(bevelCurve * 0.55 * prismScale, 0.0, 0.26));
  lightGlass = mix(lightGlass, subtlePrism, clamp(iridGlint * 0.52 * prismScale, 0.0, 0.30));
  // Hairline neutral dark-silver physical edge contour (defines clear glass on pure white!)
  float lightEdgeLine = outerLip * (0.16 + (1.0 - topSpec) * 0.14);
  lightGlass = mix(lightGlass, vec3(0.18, 0.20, 0.26), lightEdgeLine);
  // Signature Apple 85%+ crisp pure white specular highlight on top/left & bounce edges
  float lightSpecWhite = clamp(specBand * (0.38 + topSpec * 0.62 + botBounce * 0.36 + ptrSpec * 0.38), 0.0, 0.96);
  lightGlass = mix(lightGlass, vec3(1.0), lightSpecWhite);
  // Subtle inner optical ring + top-surface glossy sheen
  lightGlass = mix(lightGlass, vec3(1.0), clamp(innerRing * (0.26 + topSpec * 0.38), 0.0, 0.65));
  lightGlass = mix(lightGlass, vec3(1.0), smoothstep(0.15, -halfSize.y, p.y) * (0.08 + glassTint * 0.06));

  // ================= PURE DARK MODE SMOKED CRYSTAL LIQUID GLASS =================
  vec3 darkGlass = mix(vec3(0.085, 0.090, 0.105), vec3(0.145, 0.152, 0.172), glassTint * 0.55);
  darkGlass += vec3(clamp(-bevelShade, 0.0, 1.0) * 0.07);
  darkGlass -= vec3(clamp(bevelShade, 0.0, 1.0) * 0.035);
  // Crisp white/silver specular rim (Apple Dark Mode Liquid Glass signature!)
  float darkOuterWhite = outerLip * (0.22 + topSpec * 0.56 + botBounce * 0.34 + ptrSpec * 0.36);
  darkGlass += mix(vec3(1.0), subtlePrism, 0.24 * prismScale) * darkOuterWhite;
  float darkSpecRibbon = specBand * (0.18 + topSpec * 0.44 + botBounce * 0.26 + ptrSpec * 0.28);
  darkGlass += vec3(1.0) * darkSpecRibbon;
  // Whisper-thin prismatic dispersion only at specular corners
  darkGlass += prism * clamp(iridGlint * 0.26 * prismScale, 0.0, 0.18);
  darkGlass += prism * clamp(bevelCurve * 0.16 * prismScale, 0.0, 0.12);
  darkGlass += vec3(1.0) * (innerRing * (0.08 + topSpec * 0.16));
  darkGlass += vec3(smoothstep(0.2, -halfSize.y, p.y) * 0.075);

  vec3 glass = clamp(mix(lightGlass, darkGlass, uDark), 0.0, 1.0);

  // Ultra-clear crystal center alpha + crisp high-visibility specular rim alpha!
  float centerA = mix(uCenterAlpha.x, uCenterAlpha.y, uDark);
  float rimOpacity = clamp(
    outerLip * 0.88 +
    specBand * (0.52 + 0.46 * specEnergy) +
    lensDepth * 0.34 +
    innerRing * 0.32 +
    iridGlint * 0.35 * prismScale,
    0.0,
    0.96
  );
  float glassA = clamp(mix(centerA, 0.96, rimOpacity), centerA, 0.98);

  float aa = smoothstep(0.0, 1.25 * uDpr, edgeDist);
  vec3 finalRgb = mix(shadowCol, glass, aa);
  float finalA = mix(shadowA, glassA, aa);

  outColor = vec4(finalRgb * finalA, finalA);
}`;

/**
 * Shared singleton offscreen WebGL2 Apple iOS 26 Crystal Liquid Glass renderer.
 * Draws each glass lens into its own DOM-locked child <canvas> so iOS Safari
 * scrolling stays 100% locked (0.000px drift) while responding to pointer, touch,
 * scroll reflection shift, and iPhone device tilt!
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
  private targetMx = 0.38;
  private targetMy = 0.24;
  private smoothMx = 0.38;
  private smoothMy = 0.24;
  private impulse = 0;
  private t = 0;
  private lastNow = 0;
  private lastActiveMs = 0;
  private raf = 0;
  private idleTimer = 0;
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

  private onScroll = () => {
    // Subtle iOS 26 specular light travel along glass rims as content glides underneath
    const y = window.scrollY || 0;
    this.targetMx = 0.5 + Math.sin(y * 0.0085) * 0.34;
    this.targetMy = 0.3 + Math.cos(y * 0.0065) * 0.24;
    this.wake();
  };

  private onDeviceOrientation = (e: DeviceOrientationEvent) => {
    if (e.gamma == null || e.beta == null) return;
    const gx = Math.max(-35, Math.min(35, e.gamma)) / 70 + 0.5;
    const gy = Math.max(-35, Math.min(35, e.beta - 35)) / 70 + 0.5;
    this.targetMx = gx;
    this.targetMy = gy;
    this.wake();
  };

  private onResize = () => {
    this.entries.forEach((entry) => this.measureEntry(entry));
    this.wake();
  };

  private attachListeners() {
    if (this.listening || typeof window === 'undefined') return;
    this.listening = true;
    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    window.addEventListener('touchmove', this.onTouchMove, { passive: true });
    window.addEventListener('scroll', this.onScroll, { passive: true });
    window.addEventListener('deviceorientation', this.onDeviceOrientation, { passive: true });
    window.addEventListener('resize', this.onResize, { passive: true });
  }

  setTheme(theme: ThemeMode, immediate = false) {
    this.targetTheme = theme;
    if (immediate || this.reducedMotion) {
      this.darkMix = theme === 'dark' ? 1 : 0;
    }
    this.wake();
  }

  pulse(amount = 0.65) {
    this.impulse = Math.min(2.2, this.impulse + amount);
    this.wake();
  }

  measureEntry(entry: LensEntry) {
    const w = entry.host.offsetWidth;
    const h = entry.host.offsetHeight;
    if (w !== entry.cssW || h !== entry.cssH) {
      entry.cssW = w;
      entry.cssH = h;
      this.wake();
    }
  }

  register(entry: LensEntry) {
    this.entries.add(entry);
    this.measureEntry(entry);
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
      if (entry.desktopOnly && window.innerWidth < 1024) return;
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
      this.t += dt * 0.55 + this.impulse * dt * 1.1;
    }
    this.impulse *= Math.exp(-dt * 4.5);

    this.renderAll();

    const settling =
      Math.abs(targetDark - this.darkMix) > 0.002 ||
      Math.abs(this.targetMx - this.smoothMx) > 0.0015 ||
      Math.abs(this.targetMy - this.smoothMy) > 0.0015 ||
      this.impulse > 0.03;

    const focused = document.hasFocus();
    const active = focused && (settling || now - this.lastActiveMs < 1000);

    if (active) {
      this.raf = requestAnimationFrame(this.tick);
    } else if (!this.reducedMotion) {
      this.idleTimer = window.setTimeout(() => {
        this.idleTimer = 0;
        if (this.entries.size > 0) this.raf = requestAnimationFrame(this.tick);
      }, focused ? 140 : 480);
    }
  };
}

export const liquidGlassEngine = new SharedLiquidGlassEngine();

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
    if (motionKey) liquidGlassEngine.pulse(0.6);
  }, [motionKey]);

  return null;
};

export const GlassSurface: React.FC<{ kind: GlassLensKind; desktopOnly?: boolean }> = ({
  kind,
  desktopOnly = false,
}) => {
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
      desktopOnly,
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
  }, [kind, desktopOnly]);

  const visClass = desktopOnly ? 'hidden lg:block' : '';

  return (
    <>
      {cfg.backdropBlur && (
        <span aria-hidden="true" className={`glass-backdrop-layer ${visClass}`} />
      )}
      <canvas ref={canvasRef} aria-hidden="true" className={`glass-webgl-layer ${visClass}`} />
    </>
  );
};
