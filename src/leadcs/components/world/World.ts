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
import { Life } from './life';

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
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * How far under the temple's roofs the camera is, 0–1: the light moods follow it.
 * Outside 0; the unroofed open court is half way; the hypostyle and sanctuary are 1;
 * after the flash, back out in the evening.
 */
export function insideAt(p: number) {
  if (p >= FLASH.cut) return 0;
  return 0.45 * smooth(win(p, [0.19, 0.25])) + 0.55 * smooth(win(p, [0.4, 0.45]));
}

/** Light moods: outside at dusk, and under the roofs (darker, the braziers carry the light). */
const MOOD = {
  out: { hemi: 1.45, sun: 3.1, bounce: 0.9, exposure: 1.0, fog: new THREE.Color('#bb7954') },
  in: { hemi: 0.42, sun: 2.4, bounce: 0.15, exposure: 1.22, fog: new THREE.Color('#2a170c') },
};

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
  private life?: Life;
  private lights: { hemi?: THREE.HemisphereLight; sun?: THREE.DirectionalLight; bounce?: THREE.DirectionalLight; lamps: THREE.PointLight[] } = { lamps: [] };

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

    // dusk: a cool sky above, warm sand below, a low amber sun
    const hemi = new THREE.HemisphereLight('#c8d3f0', '#b98d5f', MOOD.out.hemi);
    s.add(hemi);
    // A low sun over the pyramid; everything is static, so its shadow is drawn once.
    const sun = new THREE.DirectionalLight('#ffc98a', MOOD.out.sun);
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
    const bounce = new THREE.DirectionalLight('#ffd9b0', MOOD.out.bounce);
    bounce.position.set(8, 9, 24);
    s.add(bounce);
    this.lights.hemi = hemi;
    this.lights.sun = sun;
    this.lights.bounce = bounce;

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
    // soft fill high under the roofs, so the painted ceilings don't go black
    const lamp = (at: readonly number[], power: number, reach: number) => {
      const l = new THREE.PointLight('#ffb468', power, reach, 1.8);
      l.position.set(at[0], at[1], at[2]);
      this.scene.add(l);
      this.lights.lamps.push(l);
      (l.userData as { base: number }).base = power;
    };
    lamp(M(0, 18, -1), 40, 34); // hypostyle
    lamp(M(0, 13, -7.5), 26, 26); // sanctuary hall

    // what moves: braziers, light shafts, dust, birds, pennants
    this.life = new Life(this.mobile, temple);
    this.scene.add(this.life.group);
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
    const k = insideAt(p);
    const { hemi, sun, bounce, lamps } = this.lights;
    if (hemi) hemi.intensity = lerp(MOOD.out.hemi, MOOD.in.hemi, k);
    if (sun) sun.intensity = lerp(MOOD.out.sun, MOOD.in.sun, k);
    if (bounce) bounce.intensity = lerp(MOOD.out.bounce, MOOD.in.bounce, k);
    lamps.forEach((l) => (l.intensity = (l.userData as { base: number }).base * k));
    (this.scene.fog as THREE.Fog | null)?.color.copy(MOOD.out.fog).lerp(MOOD.in.fog, k);
    this.renderer.toneMappingExposure = lerp(MOOD.out.exposure, MOOD.in.exposure, k) * (1 + 2.5 * this.flash(p) ** 2);
    const time = this.clock.getElapsedTime();
    if (this.waterTime) this.waterTime.value = time;
    this.life?.update(time, k);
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
    this.life?.dispose();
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
