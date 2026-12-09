import { useEffect, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';

export type Rect = { left: number; top: number; width: number; height: number };

export type ReelState = {
  /** 0.0 (docked in left column) -> 1.0 (settled full-width center). */
  progress: number;
  /** Cached docked left-column card bounds in stage px (measured only on mount/resize). */
  startRect: Rect;
  /** Cached expanded centered player bounds in stage px (measured only on mount/resize). */
  endRect: Rect;
};

type Props = {
  videoSrc?: string;
  posterSrc: string;
  fallbackPosterSrc?: string;
  stateRef: MutableRefObject<ReelState>;
  active: boolean;
  onUnsupported: () => void;
  onBeforeFrame?: () => void;
};

/* ============================================================================
   Adapted directly from canxerian/lusion-reverse-engineered:
   - src/videoPanelShader.js (32×32 subdivisions, static cached startRect/endRect)
   - src/shaders/videoPanelVert.glsl (corner-weighted localProgress, cosine X-swing, bell rotation)
   - src/shaders/videoPanelFrag.glsl + common.glsl (aspect-preserving UV crop, roundedCornerMask, tint)
   ============================================================================ */

const VERTEX_SHADER = /* glsl */ `
  #define PI 3.14159265358979

  uniform float uProgress;
  uniform vec2 uResolution;
  uniform vec4 uStartRect; // x: left, y: top, z: width, w: height (stage px)
  uniform vec4 uEndRect;   // x: left, y: top, z: width, w: height (stage px)

  varying vec2 vUv;

  vec2 rotateAround(vec2 pos, vec2 anchor, float angle) {
    float s = sin(angle);
    float c = cos(angle);
    vec2 p = pos - anchor;
    return vec2(p.x * c - p.y * s, p.x * s + p.y * c) + anchor;
  }

  vec2 getRectPos(vec4 rect, vec2 uvCoord) {
    // uv.x: 0 (left) -> 1 (right), uv.y: 0 (bottom) -> 1 (top)
    return vec2(
      mix(rect.x, rect.x + rect.z, uvCoord.x),
      mix(rect.y + rect.w, rect.y, uvCoord.y)
    );
  }

  void main() {
    vUv = uv;

    // Normalize warp so panel settles flat by progress = 0.94 (smooth continuous motion)
    float p = clamp(uProgress / 0.94, 0.0, 1.0);

    // Exact Lusion corner-weight formula from videoPanelVert.glsl:
    // Top-right corner leads (transitionWeight ~ 0), bottom-left lags (transitionWeight ~ 1)
    float transitionWeight = 1.0 - (pow(uv.x * uv.x, 0.75) + pow(uv.y, 1.5)) * 0.5;
    float localProgress = smoothstep(transitionWeight * 0.3, 0.7 + transitionWeight * 0.3, p);

    vec2 startPos = getRectPos(uStartRect, uv);
    vec2 endPos = getRectPos(uEndRect, uv);
    vec2 posXY = mix(startPos, endPos, localProgress);

    // Horizontal cosine swing during expansion (videoPanelVert.glsl line 34)
    float width = mix(uStartRect.z, uEndRect.z, localProgress);
    posXY.x += mix(width, 0.0, cos(localProgress * PI * 2.0) * 0.5 + 0.5) * 0.085;

    // Bell-curve tilt around the current panel center (0 at start, peaks mid-flight, 0 at end)
    vec2 startCenter = vec2(uStartRect.x + uStartRect.z * 0.5, uStartRect.y + uStartRect.w * 0.5);
    vec2 endCenter = vec2(uEndRect.x + uEndRect.z * 0.5, uEndRect.y + uEndRect.w * 0.5);
    vec2 center = mix(startCenter, endCenter, p);

    // Screen Y points downward, so positive angle tilts counter-clockwise like Lusion
    float rot = (smoothstep(0.0, 1.0, localProgress) - localProgress) * 0.42;
    posXY = rotateAround(posXY, center, rot);

    // Convert stage pixel coordinates to orthographic clip coordinates
    vec2 worldXY = vec2(posXY.x - uResolution.x * 0.5, uResolution.y * 0.5 - posXY.y);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(worldXY, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMedia;
  uniform float uMediaAspect;
  uniform float uProgress;
  uniform vec4 uStartRect;
  uniform vec4 uEndRect;

  varying vec2 vUv;

  float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  }

  void main() {
    float p = clamp(uProgress / 0.94, 0.0, 1.0);
    vec2 size = mix(uStartRect.zw, uEndRect.zw, p);
    float radius = mix(22.0, 18.0, p);

    // Crisp anti-aliased rounded corner mask
    vec2 localPx = (vUv - 0.5) * size;
    float d = sdRoundedBox(localPx, size * 0.5, radius);
    float alpha = 1.0 - smoothstep(-1.0, 1.0, d);
    if (alpha <= 0.002) discard;

    // Aspect-preserving object-cover UV mapping
    float planeAspect = max(0.01, size.x / max(1.0, size.y));
    vec2 scale = planeAspect > uMediaAspect
      ? vec2(1.0, uMediaAspect / planeAspect)
      : vec2(planeAspect / uMediaAspect, 1.0);
    vec2 sampleUv = (vUv - 0.5) * scale + 0.5;

    vec3 rgb = texture2D(uMedia, sampleUv).rgb;

    // Warm gold/copper tint when docked (videoPanelFrag.glsl tintCurve), dissolving quickly on expansion
    float duoAmt = 1.0 - smoothstep(0.08, 0.45, p);
    float lum = dot(rgb, vec3(0.299, 0.587, 0.114));
    vec3 duo = mix(vec3(0.09, 0.055, 0.03), vec3(0.92, 0.70, 0.33), clamp(lum * 1.15, 0.0, 1.0));
    rgb = mix(rgb, duo, duoAmt * 0.55);

    // Gentle exposure lift so dark areas stay clear and bright like Lusion
    rgb = min(vec3(1.0), rgb * 1.05 + vec3(0.015) * p);

    // Smooth, box-free horizontal band behind center PLAY [ ▶ ] AFTER MOVIE when settled
    float settledAmt = smoothstep(0.72, 0.98, p);
    float band = exp(-pow((vUv.y - 0.5) * 6.5, 2.0));
    rgb = mix(rgb, vec3(0.04, 0.025, 0.015), settledAmt * band * 0.48);

    gl_FragColor = vec4(rgb, alpha);
  }
`;

/**
 * High-performance WebGL video/poster panel:
 * - Zero RAF work when offscreen (`active === false`)
 * - On-demand rendering when showing a static poster texture (0 GPU frames when scroll is idle)
 * - 32×32 subdivisions matching canxerian/lusion-reverse-engineered
 */
export default function WebGLReelCanvas({
  videoSrc,
  posterSrc,
  fallbackPosterSrc,
  stateRef,
  active,
  onUnsupported,
  onBeforeFrame,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wakeRef = useRef<(() => void) | null>(null);
  const onUnsupportedRef = useRef(onUnsupported);
  const onBeforeFrameRef = useRef(onBeforeFrame);
  const activeRef = useRef(active);
  onUnsupportedRef.current = onUnsupported;
  onBeforeFrameRef.current = onBeforeFrame;
  activeRef.current = active;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch {
      onUnsupportedRef.current();
      return;
    }

    const w0 = container.clientWidth || window.innerWidth;
    const h0 = container.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w0, h0);
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;pointer-events:none;';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-w0 / 2, w0 / 2, h0 / 2, -h0 / 2, -100, 100);
    camera.position.z = 10;

    const fallbackTex = new THREE.DataTexture(new Uint8Array([26, 17, 11, 255]), 1, 1);
    fallbackTex.needsUpdate = true;

    const st0 = stateRef.current;
    const uniforms = {
      uMedia: { value: fallbackTex as THREE.Texture },
      uMediaAspect: { value: 16 / 9 },
      uProgress: { value: st0.progress },
      uResolution: { value: new THREE.Vector2(w0, h0) },
      uStartRect: { value: new THREE.Vector4(st0.startRect.left, st0.startRect.top, st0.startRect.width, st0.startRect.height) },
      uEndRect: { value: new THREE.Vector4(st0.endRect.left, st0.endRect.top, st0.endRect.width, st0.endRect.height) },
    };

    let video: HTMLVideoElement | null = null;
    let videoTex: THREE.VideoTexture | null = null;
    let loadedPosterTex: THREE.Texture | null = null;
    let forceDirty = true;

    if (videoSrc) {
      video = document.createElement('video');
      video.src = videoSrc;
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.crossOrigin = 'anonymous';
      video.preload = 'metadata';
      videoTex = new THREE.VideoTexture(video);
      videoTex.minFilter = THREE.LinearFilter;
      videoTex.magFilter = THREE.LinearFilter;
      video.addEventListener('loadeddata', () => {
        if (!video || !videoTex) return;
        uniforms.uMedia.value = videoTex;
        if (video.videoWidth && video.videoHeight) {
          uniforms.uMediaAspect.value = video.videoWidth / video.videoHeight;
        }
        forceDirty = true;
        wakeRef.current?.();
      });
    } else {
      const loader = new THREE.TextureLoader();
      loader.setCrossOrigin('anonymous');
      const applyTex = (tex: THREE.Texture) => {
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        loadedPosterTex = tex;
        uniforms.uMedia.value = tex;
        const img = tex.image as { width?: number; height?: number } | undefined;
        if (img?.width && img?.height) {
          uniforms.uMediaAspect.value = img.width / img.height;
        }
        forceDirty = true;
        wakeRef.current?.();
      };
      loader.load(
        posterSrc,
        applyTex,
        undefined,
        () => {
          if (fallbackPosterSrc) loader.load(fallbackPosterSrc, applyTex);
        }
      );
    }

    const geometry = new THREE.PlaneGeometry(1, 1, 32, 32);
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      transparent: true,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);

    let lastProgress = -1;
    const lastStart = { left: -1, top: -1, width: -1, height: -1 };
    const lastEnd = { left: -1, top: -1, width: -1, height: -1 };
    let raf = 0;
    let running = false;

    const rectChanged = (a: Rect, b: Rect) =>
      Math.abs(a.left - b.left) > 0.5 ||
      Math.abs(a.top - b.top) > 0.5 ||
      Math.abs(a.width - b.width) > 0.5 ||
      Math.abs(a.height - b.height) > 0.5;

    const drawFrame = () => {
      const st = stateRef.current;
      if (!st?.startRect || !st?.endRect) return;

      const hasLiveVideo = Boolean(video && !video.paused && video.readyState >= 2);
      const changed =
        forceDirty ||
        hasLiveVideo ||
        Math.abs(st.progress - lastProgress) > 0.00015 ||
        rectChanged(st.startRect, lastStart) ||
        rectChanged(st.endRect, lastEnd);

      if (changed) {
        forceDirty = false;
        lastProgress = st.progress;
        Object.assign(lastStart, st.startRect);
        Object.assign(lastEnd, st.endRect);
        uniforms.uProgress.value = st.progress;
        uniforms.uStartRect.value.set(st.startRect.left, st.startRect.top, st.startRect.width, st.startRect.height);
        uniforms.uEndRect.value.set(st.endRect.left, st.endRect.top, st.endRect.width, st.endRect.height);
        renderer.render(scene, camera);
      }
    };

    const tick = () => {
      if (!running) return;
      onBeforeFrameRef.current?.();
      drawFrame();
      raf = requestAnimationFrame(tick);
    };

    wakeRef.current = () => {
      forceDirty = true;
      if (!running) {
        drawFrame();
      }
    };

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.left = -w / 2;
      camera.right = w / 2;
      camera.top = h / 2;
      camera.bottom = -h / 2;
      camera.updateProjectionMatrix();
      uniforms.uResolution.value.set(w, h);
      renderer.setSize(w, h);
      forceDirty = true;
      drawFrame();
    };
    window.addEventListener('resize', onResize, { passive: true });

    // Expose start/stop controller on container dataset/ref via closure
    const setRunning = (v: boolean) => {
      if (v === running) return;
      running = v;
      if (running) {
        if (video && video.readyState >= 2) video.play().catch(() => {});
        onBeforeFrameRef.current?.();
        forceDirty = true;
        drawFrame();
        raf = requestAnimationFrame(tick);
      } else {
        cancelAnimationFrame(raf);
        if (video && !video.paused) video.pause();
        renderer.clear();
      }
    };
    (container as HTMLDivElement & { __setRunning?: (v: boolean) => void }).__setRunning = setRunning;

    if (activeRef.current) {
      setRunning(true);
    } else {
      drawFrame();
    }

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      if (video) {
        video.pause();
        video.src = '';
      }
      videoTex?.dispose();
      loadedPosterTex?.dispose();
      fallbackTex.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [videoSrc, posterSrc, fallbackPosterSrc, stateRef]);

  // Start/stop RAF cleanly based on IntersectionObserver `active`
  useEffect(() => {
    const el = containerRef.current as (HTMLDivElement & { __setRunning?: (v: boolean) => void }) | null;
    el?.__setRunning?.(active);
  }, [active]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-[15] transition-opacity duration-200 ${
        active ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
}
