import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { H, clamp01, easeInOut, win } from './timeline';
import { sandMaps, seeded, stoneMaps } from './textures';

/* ------------------------------------------------------------------
   "Into the pyramid": the intro's 3D walk.
   Two worlds share one camera. Outside (built here in code): night
   dunes and a monumental dark pylon with one tall doorway pouring
   gold light, a lone figure standing in it. The camera pushes into
   the door until the gold blinds. Inside (the Egypt Chamber model,
   in metres): a corridor, a hall of columns and the painted door.
   The cut between them hides in the golden blind.
   A bloom pass makes the doorway, flames and dust shine.
   Models: public/assets/hall/*.glb (see scripts/optimize-hall.mjs).
------------------------------------------------------------------- */

const ASSETS = '/assets/hall/';
const C = {
  night: '#120c08',
  sky: ['#050407', '#170e0a', '#5c2c14'],
  gold: '#e8b243',
  flame: '#ffb35c',
  papyrus: '#f2e6cc',
};

type Key = [number, number, number, number, number, number];
type Rail = { pos: THREE.CatmullRomCurve3; look: THREE.CatmullRomCurve3 };
const rail = (keys: Key[]): Rail => ({
  pos: new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(k[0], k[1], k[2])), false, 'centripetal'),
  look: new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(k[3], k[4], k[5])), false, 'centripetal'),
});

/* The door of light (metres): a battered pylon facing +z, its front face at z = 0, one tall doorway. */
const DOOR = { w: 4.4, h: 15, depth: 7, wallW0: 92, wallW1: 80, wallH: 52 };
const FIGURE_Z = 21;

/** Outside: from far out in the dunes, past the lone figure, into the light of the door. */
const OUTSIDE = rail([
  [0, 2.4, 118, 0, 9.5, 0],
  [0, 2.2, 72, 0, 8, 0],
  [0, 1.7, 34, 0, 6.6, 0], // low behind the figure: its silhouette against the door
  [0, 3.8, 13, 0, 7, -4],
  [0, 6.4, 3.5, 0, 7.3, -12],
  [0, 7.2, -1, 0, 7.3, -20],
]);

/** Inside the Egypt Chamber: corridor → hall of columns → the painted door. */
const INSIDE = rail([
  [-24.4, 7.6, 37, -24.4, 7.7, 20],
  [-24.4, 7.6, 27, -24.5, 7.8, 8],
  [-24.5, 7.6, 15, -24.8, 7.9, -4],
  [-24.9, 7.6, 3, -25.2, 8.1, -14],
  [-25.2, 7.7, -5, -25.4, 8.6, -20],
  [-25.4, 7.6, -10.4, -25.5, 9.1, -21],
]);

/** Wall torches inside: [z, side (-1 = wall towards -x, 1 = towards +x), light]. Each finds its wall by raycast. */
const WALL_TORCHES: [number, number, number][] = [
  [30, -1, 50],
  [23, 1, 50],
  [9.5, -1, 56],
  [1.5, 1, 56],
  [-6, -1, 0],
];

/** The torch model's wall plate sits 0.2 × its height behind its centre; the cup top is just in front. */
const SCONCE = { plate: 0.2, cupZ: 0.061, cupY: 1.06 };

type Flame = { core: THREE.Sprite; halo: THREE.Sprite; light?: THREE.PointLight; base: number; size: number; phase: number };

function glowTexture(stops: [number, string][]) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([o, col]) => grd.addColorStop(o, col));
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function skyTexture() {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 512;
  const g = c.getContext('2d')!;
  const grd = g.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, C.sky[0]);
  grd.addColorStop(0.55, C.sky[1]);
  grd.addColorStop(1, C.sky[2]);
  g.fillStyle = grd;
  g.fillRect(0, 0, 4, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Square pyramid on y = 0. UVs in metres: u along each face's base, v up, so stone courses run level. */
function pyramidGeometry(half: number, height: number) {
  const A = new THREE.Vector3(-half, 0, half);
  const B = new THREE.Vector3(half, 0, half);
  const Cc = new THREE.Vector3(half, 0, -half);
  const D = new THREE.Vector3(-half, 0, -half);
  const T = new THREE.Vector3(0, height, 0);
  const pos: number[] = [];
  const uv: number[] = [];
  // [corner a, corner b, u of a point]
  const faces: [THREE.Vector3, THREE.Vector3, (p: THREE.Vector3) => number][] = [
    [A, B, (p) => p.x],
    [B, Cc, (p) => -p.z],
    [Cc, D, (p) => -p.x],
    [D, A, (p) => p.z],
  ];
  faces.forEach(([a, b, u]) => {
    [a, b, T].forEach((p) => {
      pos.push(p.x, p.y, p.z);
      uv.push(u(p), p.y);
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** Sand with dunes; flat around the pyramid and along the approach. UVs in metres. */
function duneGeometry(size = 2600, seg = 220) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const dx = Math.max(0, Math.abs(x) - 110);
    const dz = Math.max(0, z - 300, -150 - z);
    const mask = THREE.MathUtils.smoothstep(Math.hypot(dx, dz), 0, 220);
    const h = 9 * Math.sin(x * 0.011 + 1.3) * Math.sin(z * 0.0095 + 0.4) + 4 * Math.sin(x * 0.027 - z * 0.019 + 2.1) + 1.6 * Math.sin(x * 0.063 + z * 0.047);
    pos.setY(i, (h + 6) * mask);
    uv.setXY(i, x, -z);
  }
  g.computeVertexNormals();
  return g;
}

/** Scale an object so its bounding box is `size` tall (or wide), and rest it on y = 0 at x/z = 0. */
function fit(obj: THREE.Object3D, size: number, axis: 'x' | 'y' | 'z' = 'y') {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const s = size / box.getSize(new THREE.Vector3())[axis];
  obj.scale.multiplyScalar(s);
  obj.updateMatrixWorld(true);
  box.setFromObject(obj);
  const c = box.getCenter(new THREE.Vector3());
  obj.position.x -= c.x;
  obj.position.z -= c.z;
  obj.position.y -= box.min.y;
  const holder = new THREE.Group();
  holder.add(obj);
  return holder;
}

const shadows = (o: THREE.Object3D, cast: boolean, receive: boolean) =>
  o.traverse((m) => {
    if ((m as THREE.Mesh).isMesh) {
      m.castShadow = cast;
      m.receiveShadow = receive;
    }
  });

export type HallSceneOptions = { canvas: HTMLCanvasElement; onReady?: () => void; onError?: (e: unknown) => void };

export class HallScene {
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer;
  private renderPass: RenderPass;
  private target: THREE.WebGLRenderTarget;
  private camera = new THREE.PerspectiveCamera(50, 1, 0.1, 2000);
  private lantern = new THREE.PointLight('#ffc27a', 34, 36, 1.5);
  private outside = new THREE.Scene();
  private inside = new THREE.Scene();
  private flames: { outside: Flame[]; inside: Flame[] } = { outside: [], inside: [] };
  private progress = 0;
  private running = false;
  private raf = 0;
  private clock = new THREE.Clock();
  private ready = false;
  private disposed = false;
  private shadowsDrawn = false;
  private textures: THREE.Texture[] = [];
  private canvas: HTMLCanvasElement;
  private mobile = false;
  private aniso = 1;
  /* life: blowing sand, dust in the door's light and in the torchlight */
  private sand: { pts: THREE.Points; speed: Float32Array }[] = [];
  private beam?: { pts: THREE.Points; speed: Float32Array };
  private doorGlow: THREE.Material[] = [];
  private dust?: { pts: THREE.Points; speed: Float32Array };
  private lastTime = 0;

  constructor({ canvas, onReady, onError }: HallSceneOptions) {
    this.canvas = canvas;
    this.mobile = window.matchMedia('(max-width: 767px)').matches;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.mobile ? 1.5 : 2));
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.localClippingEnabled = true;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false; // the outside is static: draw its shadows once
    this.aniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    // render → bloom → tone map; the multisampled target keeps edges smooth
    this.target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: this.mobile ? 2 : 4 });
    this.composer = new EffectComposer(this.renderer, this.target);
    this.renderPass = new RenderPass(this.outside, this.camera);
    this.composer.addPass(this.renderPass);
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.5, 0.32, 1.05));
    this.composer.addPass(new OutputPass());

    this.resize();
    this.buildInsideLights();
    this.load()
      .then(() => {
        if (this.disposed) return;
        this.ready = true;
        // compile both worlds up front so the cut doesn't stutter
        this.renderer.compile(this.outside, this.camera);
        this.renderer.compile(this.inside, this.camera);
        this.setProgress(this.progress);
        this.renderFrame();
        onReady?.();
      })
      .catch((e) => {
        if (!this.disposed) onError?.(e);
      });
  }

  /* ---------------------------------------------------------------- outside */

  private buildOutside() {
    const s = this.outside;
    const sky = skyTexture();
    this.textures.push(sky);
    s.background = sky;
    s.fog = new THREE.Fog('#2a160c', 140, 700);

    // a dim night: just enough to read the dunes and the pylon's edges
    s.add(new THREE.HemisphereLight('#3d3038', '#140b06', 0.35));
    const moon = new THREE.DirectionalLight('#d8c4a8', 0.4);
    moon.position.set(-160, 120, 120);
    s.add(moon);

    // sand, dark except where the door's light falls
    const sand = sandMaps(this.aniso);
    this.textures.push(sand.map, sand.bump);
    const ground = new THREE.Mesh(duneGeometry(), new THREE.MeshStandardMaterial({ map: sand.map, bumpMap: sand.bump, bumpScale: 1.4, roughness: 1, color: '#8a6a50' }));
    ground.receiveShadow = true;
    s.add(ground);

    // the pylon: dark stone, battered sides, a cornice, one doorway
    const stone = stoneMaps(this.aniso);
    this.textures.push(stone.map, stone.bump);
    const stoneMat = new THREE.MeshStandardMaterial({ map: stone.map, bumpMap: stone.bump, bumpScale: 2.2, roughness: 0.95, color: '#3a2c22' });
    const d = DOOR;
    const outline = new THREE.Shape();
    outline.moveTo(-d.wallW0 / 2, 0);
    outline.lineTo(-d.w / 2, 0);
    outline.lineTo(-d.w / 2, d.h);
    outline.lineTo(d.w / 2, d.h);
    outline.lineTo(d.w / 2, 0);
    outline.lineTo(d.wallW0 / 2, 0);
    outline.lineTo(d.wallW1 / 2, d.wallH);
    outline.lineTo(-d.wallW1 / 2, d.wallH);
    outline.closePath();
    const wallGeo = new THREE.ExtrudeGeometry(outline, { depth: d.depth, bevelEnabled: false });
    wallGeo.translate(0, 0, -d.depth);
    const wall = new THREE.Mesh(wallGeo, stoneMat);
    shadows(wall, true, true);
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(d.wallW1 + 3, 2.4, d.depth + 2), stoneMat);
    cornice.position.set(0, d.wallH + 1.2, -d.depth / 2 + 0.6);
    s.add(wall, cornice);

    // the doorway pours light: a blazing back plane, warm jambs and a beam out over the sand
    const blaze = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 6.2, 3), fog: false });
    this.doorGlow.push(blaze);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.h), blaze);
    back.position.set(0, d.h / 2, -d.depth + 0.05);
    s.add(back);
    // a grazing light over the face of the pylon, so the stone around the door reads
    const graze = new THREE.PointLight('#ffb25c', 28, 30, 1.6);
    graze.position.set(0, d.h * 0.62, 2.2);
    s.add(graze);
    const jambLight = new THREE.PointLight('#ffc46b', 120, 14, 1.6);
    jambLight.position.set(0, d.h * 0.55, -d.depth * 0.45);
    s.add(jambLight);

    const spill = new THREE.SpotLight('#ffcb7a', 2600, 140, 0.42, 0.55, 1.3);
    spill.position.set(0, d.h * 0.5, -d.depth + 0.4);
    spill.target.position.set(0, 0, 45);
    spill.castShadow = true;
    const map = this.mobile ? 1024 : 2048;
    spill.shadow.mapSize.set(map, map);
    spill.shadow.bias = -0.0002;
    spill.shadow.camera.near = 1;
    spill.shadow.camera.far = 140;
    s.add(spill, spill.target);

    // the light on the sand: a long glowing wedge from the threshold
    const wedge = document.createElement('canvas');
    wedge.width = 256;
    wedge.height = 512;
    const g = wedge.getContext('2d')!;
    g.filter = 'blur(10px)';
    const grd = g.createLinearGradient(0, 0, 0, 512);
    grd.addColorStop(0, 'rgba(255,214,140,0.95)');
    grd.addColorStop(0.35, 'rgba(255,180,90,0.45)');
    grd.addColorStop(1, 'rgba(255,150,60,0)');
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(128 - 20, 0);
    g.lineTo(128 + 20, 0);
    g.lineTo(256 - 24, 512);
    g.lineTo(24, 512);
    g.closePath();
    g.fill();
    const wedgeTex = new THREE.CanvasTexture(wedge);
    wedgeTex.colorSpace = THREE.SRGBColorSpace;
    this.textures.push(wedgeTex);
    const floorGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 70),
      new THREE.MeshBasicMaterial({ map: wedgeTex, color: new THREE.Color(1.6, 1.35, 1), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    floorGlow.rotation.x = -Math.PI / 2;
    floorGlow.position.set(0, 0.06, 35);
    s.add(floorGlow);

    // a faint shaft of light in the air: a widening wedge out of the doorway
    const shaftTex = glowTexture([
      [0, 'rgba(255,220,150,0.9)'],
      [1, 'rgba(255,200,120,0)'],
    ]);
    this.textures.push(shaftTex);
    const far = 46;
    const n0 = [d.w / 2, d.h];
    const n1 = [9, 20];
    const shaftGeo = new THREE.BufferGeometry();
    // three quads (left, right, top), v = 0 at the door, 1 out on the sand
    const q = (a: number[], b: number[], c: number[], e: number[]) => [...a, ...b, ...c, ...a, ...c, ...e];
    const L0 = [-n0[0], 0, 0], L0t = [-n0[0], n0[1], 0], L1 = [-n1[0], 0, far], L1t = [-n1[0], n1[1], far];
    const R0 = [n0[0], 0, 0], R0t = [n0[0], n0[1], 0], R1 = [n1[0], 0, far], R1t = [n1[0], n1[1], far];
    shaftGeo.setAttribute('position', new THREE.Float32BufferAttribute([...q(L0, L1, L1t, L0t), ...q(R0, R1, R1t, R0t), ...q(L0t, L1t, R1t, R0t)], 3));
    const shaft = new THREE.Mesh(
      shaftGeo,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: { uColor: { value: new THREE.Color(1, 0.72, 0.36) }, uStrength: { value: 0.1 } },
        vertexShader: 'varying float vD; void main(){ vD = position.z / ' + far.toFixed(1) + '; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform vec3 uColor; uniform float uStrength; varying float vD; void main(){ gl_FragColor = vec4(uColor * uStrength * pow(clamp(1.0 - vD, 0.0, 1.0), 1.6), 1.0); }',
      })
    );
    s.add(shaft);

    // the lone figure in the light, facing the door, its shadow stretching back towards us
    const fig = new THREE.Group();
    const figMat = new THREE.MeshStandardMaterial({ color: '#0e0906', roughness: 1 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.62, 4, 10), figMat);
    body.position.y = 1.2;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), figMat);
    head.position.y = 1.72;
    const legGeo = new THREE.CapsuleGeometry(0.075, 0.72, 4, 8);
    const legL = new THREE.Mesh(legGeo, figMat);
    legL.position.set(-0.1, 0.44, 0);
    const legR = new THREE.Mesh(legGeo, figMat);
    legR.position.set(0.1, 0.44, 0.06);
    legR.rotation.x = -0.12;
    fig.add(body, head, legL, legR);
    fig.scale.setScalar(1.15);
    fig.position.set(0.35, 0, FIGURE_Z);
    shadows(fig, true, false);
    s.add(fig);

    // far pyramids, dark against the horizon glow
    const farMat = new THREE.MeshStandardMaterial({ color: '#1d130d', roughness: 1 });
    [
      [-260, -420, 90, 110],
      [170, -520, 70, 84],
      [330, -380, 40, 50],
    ].forEach(([x, z, half, h]) => {
      const p = new THREE.Mesh(pyramidGeometry(half, h), farMat);
      p.position.set(x, 0, z);
      s.add(p);
    });

    // stars (not fogged)
    const rnd = seeded(13);
    const pts: number[] = [];
    for (let i = 0; i < 700; i++) {
      const a = rnd() * Math.PI * 2;
      const e = 0.08 + rnd() * 1.35;
      pts.push(Math.cos(a) * Math.cos(e) * 900, Math.sin(e) * 900, Math.sin(a) * Math.cos(e) * 900 - 100);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    s.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: C.papyrus, size: 1.5, sizeAttenuation: false, transparent: true, opacity: 0.7, fog: false })));
  }

  /* ----------------------------------------------------------------- inside */

  private buildInsideLights() {
    const s = this.inside;
    s.background = new THREE.Color('#1c120b');
    s.fog = new THREE.Fog('#1c120b', 24, 110);
    s.add(new THREE.HemisphereLight('#ffe2b8', '#4a2c18', 2.6));
    // the visitor's own lantern keeps the nearby walls readable
    this.lantern.position.set(0.4, 0.6, 0.5);
    this.camera.add(this.lantern);
    s.add(this.camera);
  }

  /* ------------------------------------------------------------- torches */

  private flameTextures() {
    const core = glowTexture([
      [0, 'rgba(255,250,225,1)'],
      [0.25, 'rgba(255,200,110,0.95)'],
      [0.6, 'rgba(240,120,40,0.35)'],
      [1, 'rgba(200,80,20,0)'],
    ]);
    const halo = glowTexture([
      [0, 'rgba(255,170,80,0.32)'],
      [0.5, 'rgba(255,140,60,0.1)'],
      [1, 'rgba(255,120,40,0)'],
    ]);
    this.textures.push(core, halo);
    return { core, halo };
  }

  private addFlame(scene: THREE.Scene, list: Flame[], at: THREE.Vector3, size: number, light: number, tex: { core: THREE.Texture; halo: THREE.Texture }) {
    const mat = (map: THREE.Texture, boost: number) =>
      new THREE.SpriteMaterial({ map, color: new THREE.Color(boost, boost * 0.8, boost * 0.55), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
    const core = new THREE.Sprite(mat(tex.core, 2.6));
    core.position.copy(at);
    const halo = new THREE.Sprite(mat(tex.halo, 1));
    halo.position.copy(at);
    halo.scale.setScalar(size * 3.2);
    scene.add(core, halo);
    let pl: THREE.PointLight | undefined;
    if (light > 0) {
      pl = new THREE.PointLight(C.flame, light, 26, 2);
      pl.position.copy(at).add(new THREE.Vector3(0, 0.3, 0));
      scene.add(pl);
    }
    list.push({ core, halo, light: pl, base: light, size, phase: list.length * 1.7 });
  }

  /** Mount a sconce with its plate flat on a wall at `wall` (facing along `normal`), and light it. */
  private mount(
    scene: THREE.Scene,
    list: Flame[],
    sconce: THREE.Object3D,
    height: number,
    wall: THREE.Vector3,
    normal: THREE.Vector3,
    flame: number,
    light: number,
    tex: { core: THREE.Texture; halo: THREE.Texture }
  ) {
    const n = new THREE.Vector3(normal.x, 0, normal.z).normalize();
    const t = sconce.clone();
    t.rotation.y = Math.atan2(n.x, n.z);
    t.position.copy(wall).addScaledVector(n, SCONCE.plate * height);
    shadows(t, true, false);
    scene.add(t);
    t.updateMatrixWorld(true);
    const at = t.localToWorld(new THREE.Vector3(0, height * SCONCE.cupY, height * SCONCE.cupZ));
    this.addFlame(scene, list, at, flame, light, tex);
  }

  /* ------------------------------------------------------------------ life */

  private buildLife() {
    const rnd = seeded(91);
    const dot = glowTexture([
      [0, 'rgba(255,255,255,1)'],
      [0.4, 'rgba(255,255,255,0.5)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    this.textures.push(dot);

    // blowing sand: low haze drifting across the dunes, with brighter grains inside it
    const drift = (n: number, yMax: number, vMin: number, vVar: number, mat: THREE.PointsMaterial) => {
      const pos = new Float32Array(n * 3);
      const speed = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        pos[i * 3] = -90 + rnd() * 180;
        pos[i * 3 + 1] = 0.2 + Math.pow(rnd(), 2) * yMax;
        pos[i * 3 + 2] = 2 + rnd() * 175;
        speed[i] = vMin + rnd() * vVar;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const pts = new THREE.Points(geo, mat);
      pts.frustumCulled = false;
      this.outside.add(pts);
      return { pts, speed };
    };
    this.sand = [
      drift(this.mobile ? 120 : 220, 2.2, 5, 4, new THREE.PointsMaterial({ map: dot, color: '#c9a37a', size: 9, transparent: true, opacity: 0.03, depthWrite: false })),
      drift(this.mobile ? 500 : 1000, 3, 4, 6, new THREE.PointsMaterial({ map: dot, color: '#d8b688', size: 0.16, transparent: true, opacity: 0.45, depthWrite: false })),
    ];

    // dust hanging in the door's light: it glints gold
    const b = this.mobile ? 300 : 600;
    const bpos = new Float32Array(b * 3);
    const bspeed = new Float32Array(b);
    for (let i = 0; i < b; i++) {
      const z = rnd() * 40;
      const w = 2.2 + z * 0.16;
      bpos[i * 3] = (rnd() - 0.5) * 2 * w;
      bpos[i * 3 + 1] = rnd() * (15 + z * 0.12);
      bpos[i * 3 + 2] = z;
      bspeed[i] = 0.1 + rnd() * 0.25;
    }
    const beamGeo = new THREE.BufferGeometry();
    beamGeo.setAttribute('position', new THREE.BufferAttribute(bpos, 3));
    const beamPts = new THREE.Points(
      beamGeo,
      new THREE.PointsMaterial({ map: dot, color: new THREE.Color(2.2, 1.6, 0.8), size: 0.09, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    beamPts.frustumCulled = false;
    this.outside.add(beamPts);
    this.beam = { pts: beamPts, speed: bspeed };

    // dust motes in the chamber, drifting up through the light
    const m = this.mobile ? 250 : 450;
    const dpos = new Float32Array(m * 3);
    const dspeed = new Float32Array(m);
    for (let i = 0; i < m; i++) {
      dpos[i * 3] = -29.5 + rnd() * 9.5;
      dpos[i * 3 + 1] = 6 + rnd() * 6.5;
      dpos[i * 3 + 2] = -18 + rnd() * 56;
      dspeed[i] = 0.05 + rnd() * 0.12;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
    const dustPts = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({ map: dot, color: new THREE.Color(1.6, 1.25, 0.8), size: 0.045, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    dustPts.frustumCulled = false;
    this.inside.add(dustPts);
    this.dust = { pts: dustPts, speed: dspeed };
  }

  private animateLife(time: number, dt: number, outside: boolean) {
    if (outside) {
      if (this.beam) {
        const attr = this.beam.pts.geometry.attributes.position as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        for (let i = 0; i < this.beam.speed.length; i++) {
          arr[i * 3] += Math.sin(time * 0.5 + i) * dt * 0.08;
          arr[i * 3 + 1] += this.beam.speed[i] * dt * 0.4;
          arr[i * 3 + 2] += Math.cos(time * 0.4 + i * 1.3) * dt * 0.1;
          if (arr[i * 3 + 1] > 18) arr[i * 3 + 1] = 0.2;
        }
        attr.needsUpdate = true;
      }
      this.sand.forEach((layer) => {
        const attr = layer.pts.geometry.attributes.position as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        for (let i = 0; i < layer.speed.length; i++) {
          arr[i * 3] += dt * layer.speed[i];
          arr[i * 3 + 1] += Math.sin(time * 2.1 + i) * dt * 0.35;
          if (arr[i * 3] > 90) arr[i * 3] = -90;
          if (arr[i * 3 + 1] < 0.1) arr[i * 3 + 1] = 0.1;
        }
        attr.needsUpdate = true;
      });
    } else if (this.dust) {
      const attr = this.dust.pts.geometry.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < this.dust.speed.length; i++) {
        arr[i * 3] += Math.sin(time * 0.4 + i) * dt * 0.06;
        arr[i * 3 + 1] += this.dust.speed[i] * dt;
        arr[i * 3 + 2] += Math.cos(time * 0.3 + i * 1.7) * dt * 0.05;
        if (arr[i * 3 + 1] > 12.5) arr[i * 3 + 1] = 6;
      }
      attr.needsUpdate = true;
    }
  }

  /* ------------------------------------------------------------------ load */

  private async load() {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    // some models ship unlit, without normals: lit materials would turn those pixels into NaN (black bloom)
    const get = (name: string) =>
      loader.loadAsync(`${ASSETS}${name}.glb`).then((g) => {
        g.scene.traverse((o) => {
          const geo = (o as THREE.Mesh).isMesh ? (o as THREE.Mesh).geometry : null;
          if (geo && !geo.attributes.normal) geo.computeVertexNormals();
        });
        return g.scene;
      });
    const [chamber, door, torch] = await Promise.all(['chamber', 'door', 'torch'].map(get));
    if (this.disposed) return;
    this.buildOutside();
    const tex = this.flameTextures();

    /* inside: the Egypt Chamber, in metres */
    const room = chamber;
    room.scale.setScalar(0.01);
    room.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        const map = (m as THREE.MeshStandardMaterial).map;
        if (map) map.anisotropy = this.aniso;
      });
    });
    this.inside.add(room);
    room.updateMatrixWorld(true);

    // the painted door at the far end
    this.buildLife();

    const painted = fit(door, 6.6);
    painted.position.set(-25.5, 5.8, -20.0);
    this.inside.add(painted);
    const spot = new THREE.SpotLight('#ffd08a', 220, 24, 0.66, 0.85, 1.5);
    spot.position.set(-25.5, 13, -12.5);
    spot.target.position.set(-25.5, 8.6, -20);
    this.inside.add(spot, spot.target);

    // torches: cast a ray from the walkway to find the wall, then mount flat on it
    const wallSconce = fit(torch.clone(), 1.5);
    const ray = new THREE.Raycaster();
    ray.far = 14;
    WALL_TORCHES.forEach(([z, side, light]) => {
      const dir = new THREE.Vector3(side, 0, 0);
      ray.set(new THREE.Vector3(-24.6, 9.0, z), dir);
      const hit = ray.intersectObject(room, true)[0];
      if (!hit?.face) return;
      const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
      if (n.dot(dir) > 0) n.negate();
      this.mount(this.inside, this.flames.inside, wallSconce, 1.5, new THREE.Vector3(hit.point.x, 8.25, hit.point.z), n, 0.5, light, tex);
    });
  }

  /* ------------------------------------------------------------- per frame */

  setProgress(p: number) {
    this.progress = clamp01(p);
    if (!this.running) this.renderFrame();
  }

  private place(r: Rail, t: number) {
    this.camera.position.copy(r.pos.getPoint(t));
    this.camera.lookAt(r.look.getPoint(t));
    this.camera.updateMatrixWorld();
  }

  private renderFrame() {
    if (!this.ready || this.disposed) return;
    const p = this.progress;
    const time = this.clock.getElapsedTime();
    const outside = p < H.cut;
    let exposure = 1;
    if (outside) {
      // a slow push towards the door, gathering speed as its light swallows us
      const t = win(p, H.approach);
      this.place(OUTSIDE, t); // the rail's keys get closer together: the push slows as the door nears
      // the doorway dims a little as it fills the view, so its jambs and the figure stay readable
      const near = clamp01((this.camera.position.z - 4) / 60);
      (this.doorGlow[0] as THREE.MeshBasicMaterial).color.setRGB(9, 6.2, 3).multiplyScalar(0.3 + 0.7 * near);
      exposure = 1.05 * (1 + 6 * win(p, H.blind) ** 2);
      this.camera.far = 1500;
    } else {
      // ease in from the cut, glide to a stop at the door
      const t = win(p, H.walk);
      const u = 1 - Math.pow(1 - t, 2.2) * (1 - t * 0.35);
      // at the door the camera rises and tilts up to the winged sun on the lintel
      const k = easeInOut(win(p, H.rise));
      this.camera.position.copy(INSIDE.pos.getPoint(u));
      this.camera.position.y += 2.2 * k;
      const look = INSIDE.look.getPoint(u);
      look.y += 3.6 * k;
      this.camera.lookAt(look);
      this.camera.updateMatrixWorld();
      // …and the light blooms gold as the door is reached
      // the chamber starts gold-bright (we came through the light) and settles as our eyes adjust
      exposure = 1.25 * (1 + 2.2 * (1 - easeInOut(win(p, H.eyes)))) * (1 + 3 * win(p, H.flash) ** 2);
      this.camera.far = 80;
    }
    this.camera.updateProjectionMatrix();
    this.renderer.toneMappingExposure = exposure;

    const dt = Math.min(0.1, Math.max(0, time - this.lastTime));
    this.lastTime = time;
    this.animateLife(time, dt, outside);

    (outside ? this.flames.outside : this.flames.inside).forEach((f) => {
      const n = 0.82 + 0.1 * Math.sin(time * 9.1 + f.phase) + 0.08 * Math.sin(time * 23.7 + f.phase * 2.3);
      f.core.scale.set(f.size * n, f.size * 1.6 * n, 1);
      f.halo.material.opacity = 0.75 + 0.25 * n;
      if (f.light) f.light.intensity = f.base * n;
    });

    if (outside && !this.shadowsDrawn) {
      this.renderer.shadowMap.needsUpdate = true;
      this.shadowsDrawn = true;
    }
    this.renderPass.scene = outside ? this.outside : this.inside;
    this.composer.render();
  }

  /* --------------------------------------------------------------- control */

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
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.setSize(w, h);
    const aspect = w / h;
    this.camera.aspect = aspect;
    // keep at least ~48° across on portrait screens, without going fish-eye
    const keepH = (2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(24)) / aspect) * 180) / Math.PI;
    this.camera.fov = Math.min(78, Math.max(50, keepH));
    this.camera.updateProjectionMatrix();
    if (!this.running) this.renderFrame();
  }

  dispose() {
    this.disposed = true;
    this.stop();
    const seen = new Set<unknown>();
    [this.outside, this.inside].forEach((scene) =>
      scene.traverse((o) => {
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
      })
    );
    this.textures.forEach((t) => t.dispose());
    this.composer.dispose();
    this.target.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  /** Dev helper: jump the camera and draw one frame. */
  debug(p: number) {
    this.progress = clamp01(p);
    this.renderFrame();
  }
}
