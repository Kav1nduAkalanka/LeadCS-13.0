import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { buildEveningSky, buildProcessionalCourt, type Pyramid } from '../hall/processionalCourt';
import { sandTexture } from '../hall/textures';
import { FLASH, KEYS, M, TEMPLE, type Key } from './route';

/* ------------------------------------------------------------------
   The journey: one world for the whole page.
   The evening court (code-built, from hall/processionalCourt.ts) leads
   down its canal to the Egyptian Temple model, which stands where the
   court's old code-built pylon was: pylon with colossi → open court →
   hypostyle hall → sanctuary. One camera follows the route in route.ts;
   setProgress(p) is the only input. The cut from the shrine to the sky
   hides in a flash of light (FLASH), the same trick as the opening.
   Models: public/assets/world/*.glb and public/assets/hall/chamber.glb
   (the court reuses its columns), see scripts/optimize-hall.mjs.
------------------------------------------------------------------- */

/** The pyramid, pushed back behind the temple so the sun still sets over it. */
const PYRAMID: Pyramid = { half: 90, height: 108, z: -250 };
const DOOR = { w: 5.6, h: 10.5 };

export type WorldOptions = { canvas: HTMLCanvasElement; onReady?: () => void; onError?: (e: unknown) => void };

type Leg = { keys: Key[]; pos: THREE.CatmullRomCurve3; look: THREE.CatmullRomCurve3 };

const v3 = (a: readonly number[]) => new THREE.Vector3(a[0], a[1], a[2]);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const win = (p: number, w: readonly number[]) => clamp01((p - w[0]) / (w[1] - w[0]));

/** Cubic Hermite from 0 to 1: speed 0 at a stop, 1 when the camera flows through a key. */
function hermite(t: number, v0: number, v1: number) {
  const t2 = t * t, t3 = t2 * t;
  return (t3 - 2 * t2 + t) * v0 + (-2 * t3 + 3 * t2) + (t3 - t2) * v1;
}

/** Split the keys at each cut into separate smooth legs. */
function buildLegs(keys: Key[]): Leg[] {
  const legs: Key[][] = [[]];
  keys.forEach((k) => {
    if (k.cut && legs[legs.length - 1].length) legs.push([]);
    legs[legs.length - 1].push(k);
  });
  return legs.map((ks) => ({
    keys: ks,
    pos: new THREE.CatmullRomCurve3(ks.map((k) => v3(k.pos)), false, 'centripetal'),
    look: new THREE.CatmullRomCurve3(ks.map((k) => v3(k.look)), false, 'centripetal'),
  }));
}

export class World {
  readonly renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(50, 1, 0.1, 2000);
  private composer: EffectComposer;
  private target: THREE.WebGLRenderTarget;
  private legs = buildLegs(KEYS);
  private progress = 0;
  private raf = 0;
  private running = false;
  private ready = false;
  private disposed = false;
  private mobile: boolean;
  private aniso: number;
  private clock = new THREE.Clock();
  private waterTime?: { value: number };
  private textures: THREE.Texture[] = [];
  private canvas: HTMLCanvasElement;

  constructor({ canvas, onReady, onError }: WorldOptions) {
    this.canvas = canvas;
    this.mobile = window.matchMedia('(max-width: 767px)').matches;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.mobile ? 1.5 : 2));
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.aniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    this.target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: this.mobile ? 2 : 4 });
    this.composer = new EffectComposer(this.renderer, this.target);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.45, 0.3, 1.05));
    this.composer.addPass(new OutputPass());
    this.resize();

    this.load()
      .then(() => {
        if (this.disposed) return;
        this.ready = true;
        this.renderer.compile(this.scene, this.camera);
        this.renderFrame();
        onReady?.();
      })
      .catch((e) => {
        if (!this.disposed) onError?.(e);
      });
  }

  /* ------------------------------------------------------------- building */

  private async load() {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const get = (url: string) =>
      loader.loadAsync(url).then((g) => {
        g.scene.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (!mesh.isMesh) return;
          if (!mesh.geometry.attributes.normal) mesh.geometry.computeVertexNormals();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => {
            const map = (m as THREE.MeshStandardMaterial).map;
            if (map) map.anisotropy = this.aniso;
          });
        });
        return g.scene;
      });
    const [chamber, temple] = await Promise.all([get('/assets/hall/chamber.glb'), get('/assets/world/temple.glb')]);
    if (this.disposed) return;
    chamber.scale.setScalar(0.01); // the court cuts its columns out of the chamber, in metres
    chamber.updateMatrixWorld(true);
    this.buildCourt(chamber);
    this.buildTemple(temple);
  }

  private buildCourt(chamber: THREE.Object3D) {
    const s = this.scene;
    s.background = new THREE.Color('#131e33');
    s.fog = new THREE.Fog('#bb7954', 160, 900);
    buildEveningSky(s, v3(KEYS[0].pos), PYRAMID);

    s.add(new THREE.HemisphereLight('#e5eafa', '#bfaa87', 1.85));
    // A low sun over the pyramid; everything is static, so its shadow is drawn once.
    const sun = new THREE.DirectionalLight('#ffdcaa', 2.8);
    sun.position.set(-60, 52, -60);
    sun.target.position.set(0, 0, -5);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -95, right: 95, top: 130, bottom: -130, near: 1, far: 300 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.setScalar(this.mobile ? 1024 : 2048);
    sun.shadow.normalBias = 0.05;
    sun.shadow.bias = -0.0003;
    sun.shadow.autoUpdate = false;
    sun.shadow.needsUpdate = true;
    s.add(sun, sun.target);
    const bounce = new THREE.DirectionalLight('#ffe7c9', 1.05);
    bounce.position.set(8, 9, 24);
    s.add(bounce);

    const sand = sandTexture(this.aniso);
    this.textures.push(sand);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#a38869', map: sand, roughness: 1 })
    );
    ground.position.y = -0.02;
    ground.receiveShadow = true;
    s.add(ground);
    this.waterTime = buildProcessionalCourt(s, DOOR.w, DOOR.h, chamber, this.aniso, { pylon: false, pyramid: PYRAMID });
  }

  private buildTemple(temple: THREE.Object3D) {
    const T = TEMPLE;
    temple.scale.setScalar(T.scale);
    temple.position.set(T.x * T.scale, 0.07 * T.scale, -T.front * T.scale);
    temple.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true;
    });
    this.scene.add(temple);

    // inside, under the roofs: warm lamp light down the axis
    const lamp = (at: readonly number[], power: number, reach: number) => {
      const l = new THREE.PointLight('#ffbf73', power, reach, 1.8);
      l.position.set(at[0], at[1], at[2]);
      this.scene.add(l);
    };
    lamp(M(0, 18, -1), 70, 34); // hypostyle, high under the roof
    lamp(M(0, 12, -7.5), 45, 26); // sanctuary hall
    lamp(M(0, 6, -9.4), 14, 10); // over the shrine
  }

  /* ------------------------------------------------------------- camera */

  private place(p: number) {
    let leg = this.legs[0];
    for (const l of this.legs) if (p >= l.keys[0].p) leg = l;
    const ks = leg.keys;
    let i = 0;
    while (i < ks.length - 2 && p >= ks[i + 1].p) i++;
    const a = ks[i], b = ks[Math.min(i + 1, ks.length - 1)];
    const t = b.p > a.p ? clamp01((p - a.p) / (b.p - a.p)) : 1;
    const s = hermite(t, a.stop ? 0 : 1, b.stop ? 0 : 1);
    const u = ks.length > 1 ? (i + s) / (ks.length - 1) : 0;
    this.camera.position.copy(leg.pos.getPoint(u));
    this.camera.lookAt(leg.look.getPoint(u));
    this.camera.updateMatrixWorld();
  }

  /** How much of the screen the cut's light covers, 0–1 (the page draws the overlay). */
  flash(p = this.progress) {
    return Math.max(win(p, FLASH.in), 0) * (p < FLASH.cut ? 1 : 1 - win(p, FLASH.out));
  }

  private renderFrame() {
    if (!this.ready || this.disposed) return;
    const p = this.progress;
    this.place(p);
    this.renderer.toneMappingExposure = 1.02 * (1 + 2.5 * this.flash(p) ** 2);
    if (this.waterTime) this.waterTime.value = this.clock.getElapsedTime();
    this.composer.render();
  }

  /* ------------------------------------------------------------- control */

  setProgress(p: number) {
    this.progress = clamp01(p);
    if (!this.running) this.renderFrame();
  }

  start() {
    if (this.running || this.disposed) return;
    this.running = true;
    const tick = () => {
      if (!this.running) return;
      this.renderFrame();
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    // phones are tall: widen the lens so the rooms still read
    this.camera.fov = w / h < 0.8 ? 68 : 50;
    this.camera.updateProjectionMatrix();
    this.renderFrame();
  }

  dispose() {
    this.disposed = true;
    this.stop();
    const seen = new Set<unknown>();
    this.scene.traverse((o) => {
      if (o instanceof THREE.DirectionalLight) o.shadow.dispose();
      if (o instanceof THREE.InstancedMesh) o.dispose();
      const m = o as THREE.Mesh;
      if (m.geometry && !seen.has(m.geometry)) {
        seen.add(m.geometry);
        m.geometry.dispose();
      }
      const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
      mats.forEach((mat) => {
        if (seen.has(mat)) return;
        seen.add(mat);
        Object.values(mat).forEach((v) => v instanceof THREE.Texture && v.dispose());
        mat.dispose();
      });
    });
    this.textures.forEach((t) => t.dispose());
    this.composer.dispose();
    this.target.dispose();
    this.renderer.dispose();
  }

  /** Dev helper: jump to global progress p and draw. */
  debug(p: number) {
    this.setProgress(p);
    this.renderFrame();
  }
}
