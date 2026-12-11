import * as THREE from 'three';
import { seeded } from '../hall/textures';
import { M } from './route';

/* ------------------------------------------------------------------
   What moves in the world, so it never feels like a still:
   - braziers: bronze stands with flickering flames and their own light
   - light shafts slanting down through the temple's roof, dust turning in them
   - a flock of birds wheeling over the pylon at dusk
   - the pylon's pennants stirring in the wind
   update(time) animates all of it; everything is cheap (a handful of draw calls).
------------------------------------------------------------------- */

function glow(stops: [number, string][], w = 128, h = 128) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.min(w, h) / 2);
  stops.forEach(([o, col]) => grd.addColorStop(o, col));
  g.fillStyle = grd;
  g.fillRect(0, 0, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A soft vertical beam: bright at the top, fading down and at both edges. */
function shaftTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const g = c.getContext('2d')!;
  const down = g.createLinearGradient(0, 0, 0, 256);
  down.addColorStop(0, 'rgba(255,226,170,0.95)');
  down.addColorStop(0.65, 'rgba(255,205,140,0.35)');
  down.addColorStop(1, 'rgba(255,190,120,0)');
  g.fillStyle = down;
  g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = 'destination-in';
  const side = g.createLinearGradient(0, 0, 64, 0);
  side.addColorStop(0, 'rgba(0,0,0,0)');
  side.addColorStop(0.5, 'rgba(0,0,0,1)');
  side.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = side;
  g.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

type Flame = { core: THREE.Sprite; halo: THREE.Sprite; light: THREE.PointLight; base: number; size: number; phase: number };

/** Where the braziers stand: x, z in temple-model units (the stand is in metres). */
const BRAZIERS: [number, number][] = [
  [-1.7, 16.5], [1.7, 16.5], // before the gate
  [-2.4, 8.6], [2.4, 8.6], [-2.4, 4.4], [2.4, 4.4], // down the open court
  [-1.05, 1.9], [1.05, 1.9], [-1.05, -2.0], [1.05, -2.0], // between the hypostyle columns
  [-1.6, -5.6], [1.6, -5.6], [-1.5, -9.0], [1.5, -9.0], // the sanctuary, either side of the shrine
];

export class Life {
  readonly group = new THREE.Group();
  private flames: Flame[] = [];
  private dust: { pts: THREE.Points; base: Float32Array; phase: Float32Array };
  private birds: { mesh: THREE.Mesh; n: number; params: { r: number; h: number; speed: number; phase: number; cx: number; cz: number }[] };
  private shafts: THREE.Mesh[] = [];
  private flags: { node: THREE.Object3D; rest: THREE.Euler; phase: number }[] = [];
  private textures: THREE.Texture[] = [];

  constructor(mobile: boolean, temple: THREE.Object3D) {
    const rnd = seeded(808);

    /* braziers */
    const core = glow([[0, 'rgba(255,250,225,1)'], [0.25, 'rgba(255,200,110,0.95)'], [0.6, 'rgba(240,120,40,0.35)'], [1, 'rgba(200,80,20,0)']]);
    const halo = glow([[0, 'rgba(255,170,80,0.34)'], [0.5, 'rgba(255,140,60,0.1)'], [1, 'rgba(255,120,40,0)']]);
    this.textures.push(core, halo);
    const bronze = new THREE.MeshStandardMaterial({ color: '#6b4a26', metalness: 0.7, roughness: 0.45 });
    const stand = new THREE.CylinderGeometry(0.05, 0.09, 1.05, 8).translate(0, 0.525, 0);
    const foot = new THREE.CylinderGeometry(0.26, 0.3, 0.08, 12).translate(0, 0.04, 0);
    const bowl = new THREE.CylinderGeometry(0.34, 0.12, 0.22, 14, 1, true).translate(0, 1.15, 0);
    const parts = [stand, foot, bowl];
    BRAZIERS.forEach(([mx, mz], i) => {
      const at = M(mx, 0, mz);
      for (const g of parts) {
        const m = new THREE.Mesh(g, bronze);
        m.position.set(at[0], 0, at[2]);
        m.castShadow = false;
        this.group.add(m);
      }
      const spriteMat = (map: THREE.Texture, boost: number) =>
        new THREE.SpriteMaterial({ map, color: new THREE.Color(boost, boost * 0.8, boost * 0.55), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
      const c = new THREE.Sprite(spriteMat(core, 2.6));
      const h = new THREE.Sprite(spriteMat(halo, 1));
      const y = 1.42;
      c.position.set(at[0], y, at[2]);
      h.position.set(at[0], y, at[2]);
      h.scale.setScalar(2.4);
      // the outdoor pair needs less: the evening is still bright
      const power = i < 2 ? 18 : 32;
      const light = new THREE.PointLight('#ffa24d', power, 15, 2);
      light.position.set(at[0], y + 0.35, at[2]);
      this.group.add(c, h, light);
      this.flames.push({ core: c, halo: h, light, base: power, size: 0.62, phase: rnd() * 10 });
    });

    /* light shafts slanting down through the roofs (hypostyle and sanctuary) */
    const beam = shaftTexture();
    this.textures.push(beam);
    const shaftMat = new THREE.MeshBasicMaterial({ map: beam, color: new THREE.Color(1.15, 0.95, 0.72), transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const shafts: [number, number, number, number][] = [
      // x, z (model), width m, height m
      [-1.0, 0.0, 2.6, 22],
      [1.0, -1.9, 2.6, 22],
      [0.0, -7.2, 3.4, 16],
      [0.0, -10.0, 2.2, 12],
    ];
    shafts.forEach(([mx, mz, w, hgt]) => {
      const at = M(mx, 0, mz);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hgt).translate(0, -hgt / 2, 0), shaftMat.clone());
      m.position.set(at[0], hgt - 0.5, at[2]);
      m.rotation.set(0, 0, -0.32); // lean with the low sun
      this.group.add(m);
      this.shafts.push(m);
    });

    /* dust turning in the light inside the temple */
    const n = mobile ? 260 : 600;
    const base = new Float32Array(n * 3);
    const phase = new Float32Array(n);
    const z0 = M(0, 0, 10)[2], z1 = M(0, 0, -12)[2];
    for (let i = 0; i < n; i++) {
      base[i * 3] = (rnd() - 0.5) * 18;
      base[i * 3 + 1] = 0.3 + rnd() * 9;
      base[i * 3 + 2] = z0 + rnd() * (z1 - z0);
      phase[i] = rnd() * Math.PI * 2;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.Float32BufferAttribute(base.slice(), 3));
    const mote = glow([[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,0.45)'], [1, 'rgba(255,255,255,0)']], 32, 32);
    this.textures.push(mote);
    const pts = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({ map: mote, color: '#ffd9a0', size: 0.07, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    pts.frustumCulled = false;
    this.group.add(pts);
    this.dust = { pts, base, phase };

    /* a flock of birds over the court and the pylon: two wings each, flapped in update() */
    const count = mobile ? 9 : 14;
    const birdGeo = new THREE.BufferGeometry();
    birdGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(count * 6 * 3), 3));
    const birdMesh = new THREE.Mesh(birdGeo, new THREE.MeshBasicMaterial({ color: '#2b1d17', side: THREE.DoubleSide }));
    birdMesh.frustumCulled = false;
    this.group.add(birdMesh);
    this.birds = {
      mesh: birdMesh,
      n: count,
      params: Array.from({ length: count }, (_, i) => ({
        r: 26 + rnd() * 34,
        h: 22 + rnd() * 11, // below the camera at the summit, above it over the court
        speed: (0.1 + rnd() * 0.06) * (i % 3 === 0 ? -1 : 1),
        phase: rnd() * Math.PI * 2,
        cx: (rnd() - 0.5) * 20,
        cz: 10 + rnd() * 30,
      })),
    };

    /* the pylon's pennants: find them by name in the temple model */
    temple.traverse((o) => {
      if (/^pilono_bandera_izq\d*$/.test(o.name)) {
        this.flags.push({ node: o, rest: o.rotation.clone(), phase: rnd() * 6 });
      }
    });
  }

  update(time: number, inside: number) {
    // flames flicker; inside the temple they carry the light, outside they are accents
    this.flames.forEach((f) => {
      const k = 0.82 + 0.1 * Math.sin(time * 9.1 + f.phase) + 0.08 * Math.sin(time * 23.7 + f.phase * 2.3);
      f.core.scale.set(f.size * k, f.size * 1.7 * k, 1);
      f.halo.material.opacity = 0.75 + 0.25 * k;
      f.light.intensity = f.base * k * (0.55 + 0.45 * inside);
    });

    // shafts breathe a little and only show inside
    this.shafts.forEach((s, i) => {
      (s.material as THREE.MeshBasicMaterial).opacity = inside * (0.26 + 0.06 * Math.sin(time * 0.35 + i * 1.7));
      s.visible = inside > 0.01;
    });

    // dust drifts upward and turns slowly
    const { pts, base, phase } = this.dust;
    pts.visible = inside > 0.01;
    if (pts.visible) {
      const pos = pts.geometry.attributes.position as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      for (let i = 0; i < phase.length; i++) {
        const ph = phase[i];
        arr[i * 3] = base[i * 3] + Math.sin(time * 0.17 + ph) * 0.6;
        arr[i * 3 + 1] = base[i * 3 + 1] + ((time * 0.12 + ph) % 3) - 1.5;
        arr[i * 3 + 2] = base[i * 3 + 2] + Math.cos(time * 0.13 + ph * 1.3) * 0.6;
      }
      pos.needsUpdate = true;
    }

    // birds wheel in wide circles, wings beating, gliding now and then
    const { mesh, n, params } = this.birds;
    mesh.visible = inside < 0.99;
    if (mesh.visible) {
      const arr = (mesh.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array;
      for (let i = 0; i < n; i++) {
        const b = params[i];
        const a = b.phase + time * b.speed;
        const x = b.cx + Math.cos(a) * b.r, z = b.cz + Math.sin(a) * b.r, y = b.h + Math.sin(time * 0.4 + b.phase) * 2;
        const dir = Math.sign(b.speed);
        const fx = -Math.sin(a) * dir, fz = Math.cos(a) * dir; // forward
        const sx = -fz, sz = fx; // to the side
        const glide = Math.sin(time * 0.6 + b.phase) > 0.55;
        const flap = glide ? 0.15 : Math.sin(time * 9 + b.phase * 3) * 0.9;
        const span = 1.3, chord = 0.55;
        const o = i * 18;
        // left wing: root front, root back, tip
        arr.set([x + fx * chord, y, z + fz * chord, x - fx * chord * 0.4, y, z - fz * chord * 0.4, x - sx * span, y + flap, z - sz * span], o);
        arr.set([x + fx * chord, y, z + fz * chord, x - fx * chord * 0.4, y, z - fz * chord * 0.4, x + sx * span, y + flap, z + sz * span], o + 9);
      }
      (mesh.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    // pennants stir
    this.flags.forEach((f) => {
      f.node.rotation.set(f.rest.x, f.rest.y + Math.sin(time * 1.3 + f.phase) * 0.12, f.rest.z + Math.sin(time * 2.1 + f.phase) * 0.03);
    });
  }

  dispose() {
    this.textures.forEach((t) => t.dispose());
  }
}
