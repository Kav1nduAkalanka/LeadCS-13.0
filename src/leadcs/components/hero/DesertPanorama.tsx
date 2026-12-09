import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, RawShaderMaterial, Scene, Texture, Vector2, WebGLRenderer } from 'three';

// Depth is painted in the original poster's coordinates, so the mobile crop
// follows the same horizon, temples and dunes as the desktop composition.
const fragmentShader = `
  precision highp float;
  uniform sampler2D poster;
  uniform vec2 crop;
  uniform float travel;
  varying vec2 positionUV;

  void main() {
    vec2 uv = positionUV * crop + vec2((1.0 - crop.x) * 0.5, 0.0);
    float dunes = 1.0 - smoothstep(0.11, 0.29, uv.y);
    float temples = max(1.0 - smoothstep(0.24, 0.34, uv.x),
                        smoothstep(0.72, 0.84, uv.x));
    float depth = max(dunes, temples * (1.0 - smoothstep(0.66, 0.90, uv.y)));
    float edges = smoothstep(0.0, 0.08, min(uv.x, 1.0 - uv.x));
    uv.x += travel * edges * (0.004 + 0.033 * depth) * crop.x;
    uv.y -= travel * 0.026 * (1.0 - depth) * crop.y * smoothstep(0.0, 0.16, uv.y);
    gl_FragColor = texture2D(poster, uv);
  }`;

export default function DesertPanorama({ src }: { src: string }) {
  const photo = useRef<HTMLImageElement>(null);
  const surface = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const img = photo.current!;
    const canvas = surface.current!;
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      let dispose: (() => void) | undefined;
      function initialize() {
        if (!img.naturalWidth || dispose) return;
        let renderer: WebGLRenderer;
        try {
          renderer = new WebGLRenderer({ canvas, alpha: false, antialias: false });
        } catch {
          return;
        }
        const texture = new Texture(img);
        texture.minFilter = LinearFilter;
        texture.generateMipmaps = false;
        texture.needsUpdate = true;
        const uniforms = { poster: { value: texture }, crop: { value: new Vector2() }, travel: { value: 0 } };
        const material = new RawShaderMaterial({
          uniforms, fragmentShader,
          vertexShader: `
            precision highp float;
            attribute vec3 position;
            attribute vec2 uv;
            varying vec2 positionUV;
            void main() {
              positionUV = uv;
              gl_Position = vec4(position.xy, 0.0, 1.0);
            }`,
        });
        const geometry = new PlaneGeometry(2, 2);
        const scene = new Scene();
        scene.add(new Mesh(geometry, material));
        const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
        const draw = () => renderer.render(scene, camera);
        const resize = () => {
          const { clientWidth: w, clientHeight: h } = canvas;
          if (!w || !h) return;
          const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
          uniforms.crop.value.set(w / (img.naturalWidth * scale), h / (img.naturalHeight * scale));
          renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
          renderer.setSize(w, h, false);
          draw();
        };
        const trigger = ScrollTrigger.create({
          trigger: canvas, start: 'top top', end: 'bottom top',
          onUpdate: self => {
            uniforms.travel.value = self.progress;
            draw();
          },
        });
        uniforms.travel.value = trigger.progress;
        resize();
        canvas.style.visibility = 'visible';
        const observer = new ResizeObserver(resize);
        observer.observe(canvas);
        dispose = () => {
          canvas.style.visibility = 'hidden';
          observer.disconnect();
          trigger.kill();
          geometry.dispose();
          material.dispose();
          texture.dispose();
          renderer.dispose();
        };
      }
      if (img.complete) initialize();
      else img.addEventListener('load', initialize, { once: true });
      return () => {
        img.removeEventListener('load', initialize);
        dispose?.();
      };
    });
    return () => media.revert();
  }, [src]);

  return (
    <>
      <img ref={photo} src={src} alt="" className="absolute inset-0 h-full w-full object-cover object-bottom" />
      <canvas ref={surface} style={{ visibility: 'hidden' }} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
    </>
  );
}
