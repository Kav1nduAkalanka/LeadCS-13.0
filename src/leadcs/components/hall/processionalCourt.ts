import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { seeded, stoneTexture } from './textures';

export type Pyramid = { half: number; height: number; z: number };
const PYRAMID: Pyramid = { half: 38, height: 42, z: -71 };

/** `pylon: false` leaves the gate out (the journey puts the temple model there);
 * `pyramid` moves the stepped pyramid (and the sun behind it). */
export type CourtOptions = { pylon?: boolean; pyramid?: Pyramid };

/** Painted panels on the pylon. The falcon faces inward on both wings. */
function falconPanel(relief?: HTMLCanvasElement) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 640;
  const g = canvas.getContext('2d')!;
  g.scale(2, 2);
  const ochre = '#d69b52';
  const teal = '#488482';
  const cobalt = '#40504b';
  const red = '#a64d39';
  const path = (d: string, fill: string) => {
    g.fillStyle = fill;
    g.fill(new Path2D(d));
  };
  g.fillStyle = '#8e795e';
  g.fillRect(0, 0, 384, 320);
  // A register of lotus buds between fine horizontal rules.
  for (const y of [8, 277]) {
    g.fillStyle = ochre;
    g.fillRect(0, y, 384, 2);
    for (let x = -4; x < 384; x += 24) {
      g.save();
      g.translate(x, y + 5);
      path('M0 0 Q9 4 11 15 Q13 4 22 0 L15 17 L7 17Z', teal);
      path('M11 0 L15 8 L11 14 L7 8Z', ochre);
      g.restore();
    }
    g.fillRect(0, y + 25, 384, 1);
  }
  g.strokeStyle = '#8a744e';
  g.lineWidth = 1;
  g.strokeRect(15, 44, 354, 222);
  g.strokeRect(19, 48, 346, 214);
  // Narrow side registers: reeds, water and the rising sun.
  for (const x of [48, 308]) {
    g.save();
    g.translate(x, 69);
    g.strokeStyle = '#927b54';
    g.strokeRect(-4, -4, 32, 167);
    for (let row = 0; row < 3; row++) {
      path('M1 7 Q12 18 23 7 L20 14 Q12 19 4 14Z M10 1 L14 1 L12 11Z', ochre);
      path('M2 26 L6 23 L11 26 L16 23 L22 26 L22 28 L16 26 L11 29 L6 26 L2 29Z', teal);
      path('M4 44 Q1 38 8 35 L10 44Z M11 44 L13 32 L16 44Z M17 44 Q20 33 23 34 L20 44Z', ochre);
      g.translate(0, 55);
    }
    g.restore();
  }
  // Wing, bent legs and curved beak are separate spots of printed colour.
  g.save();
  g.translate(83, 25);
  path('M73 195 L64 222 L85 222 L88 226 L53 226 L60 195Z M102 190 L111 221 L132 221 L135 225 L104 225 L90 195Z', ochre);
  path('M28 214 Q50 173 62 123 Q69 91 101 87 Q112 66 134 72 Q151 74 156 87 L169 91 Q169 101 160 107 L157 97 L144 98 Q137 109 144 136 Q151 166 125 187 Q110 201 89 202 L69 194 L46 222Z', ochre);
  path('M41 211 Q61 165 72 124 Q80 99 108 99 Q130 111 121 140 Q107 167 41 211Z', teal);
  for (let i = 0; i < 6; i++) {
    g.save();
    g.translate(4 * i, -5 * i);
    path('M46 199 Q75 162 80 137 Q78 166 51 198Z', cobalt);
    g.restore();
  }
  path('M116 84 Q130 77 149 85 L157 90 L140 89 L128 96 L129 88Z', cobalt);
  g.fillStyle = '#f5ca7c';
  g.beginPath(); g.arc(140, 85, 2.3, 0, Math.PI * 2); g.fill();
  g.fillStyle = red;
  g.beginPath(); g.arc(128, 54, 16, 0, Math.PI * 2); g.fill();
  g.strokeStyle = ochre;
  g.stroke();
  g.restore();
  // Exposed limestone interrupts the paint in chips and hairline bed joints.
  g.setTransform(1, 0, 0, 1, 0, 0);
  const rnd = seeded(420);
  for (let i = 0; i < 16000; i++) {
    g.fillStyle = i % 3 ? 'rgba(201,176,134,0.35)' : 'rgba(73,55,36,0.24)';
    g.fillRect(rnd() * canvas.width, rnd() * canvas.height, 0.4 + rnd() ** 3 * 5, 0.5 + rnd() * 2);
  }
  for (let y = 63; y < canvas.height; y += 81) {
    g.fillStyle = 'rgba(57,46,35,0.28)';
    g.fillRect(0, y, canvas.width, 1.4);
    for (let x = rnd() * 160; x < canvas.width; x += 120 + rnd() * 70) g.fillRect(x, y, 1, 81);
  }
  if (relief) {
    g.globalCompositeOperation = 'soft-light';
    g.globalAlpha = 0.83;
    g.drawImage(relief, 0, 0, canvas.width, canvas.height);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Sample the complete carved wall face in first_hallway's packed colour atlas.
 * Regrade the baked interior shade for daylight while retaining its chisel marks. */
function corridorRelief(room: THREE.Object3D) {
  let atlas: CanvasImageSource | undefined;
  room.traverse(node => {
    if (node instanceof THREE.Mesh && node.material.name === 'first_hallway') atlas = node.material.map?.image;
  });
  if (!atlas) {
    console.warn('[hall] chamber.glb has no "first_hallway" material: the pylon panels use plain stone.');
    return;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 260;
  const ctx = canvas.getContext('2d')!;
  const image = atlas as ImageBitmap;
  ctx.drawImage(image, image.width * 0.019, image.height * 0.263, image.width * 0.461, image.height * 0.252,
    0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const level = pixels.data[i] * 0.30 + pixels.data[i + 1] * 0.59 + pixels.data[i + 2] * 0.11;
    pixels.data[i] = 72 + level * 1.65;
    pixels.data[i + 1] = 63 + level * 1.43;
    pixels.data[i + 2] = 52 + level * 1.16;
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

/** The GLB packs a whole row into one mesh. Extract the middle shaft, keeping
 * its authored UVs, normals and stone painting, then instance it along the canal. */
function courtColumn(room: THREE.Object3D) {
  let row: THREE.Mesh | undefined;
  room.traverse(node => {
    if (node instanceof THREE.Mesh && node.material.name === 'colum_left') row = node;
  });
  if (!row) {
    console.warn('[hall] chamber.glb has no "colum_left" mesh: the court uses code-built columns.');
    return null;
  }
  const geo = row.geometry;
  const points = geo.getAttribute('position'), uv = geo.getAttribute('uv'), normals = geo.getAttribute('normal');
  const bounds = new THREE.Box3().setFromObject(row, true);
  const middle = (bounds.min.z + bounds.max.z) * 0.5;
  const reach = (bounds.max.z - bounds.min.z) * 0.115;
  const world = row.matrixWorld;
  const normalMatrix = new THREE.Matrix3().getNormalMatrix(world);
  const vertices = Array.from({ length: points.count }, (_, i) =>
    new THREE.Vector3().fromBufferAttribute(points, i).applyMatrix4(world));
  const positions: number[] = [], texcoords: number[] = [], directions: number[] = [];
  const normal = new THREE.Vector3();
  const count = geo.index?.count ?? points.count;
  for (let i = 0; i < count; i += 3) {
    const tri = [i, i + 1, i + 2].map(k => geo.index?.getX(k) ?? k);
    if (tri.some(k => Math.abs(vertices[k].z - middle) > reach)) continue;
    for (const k of tri) {
      positions.push(...vertices[k].toArray());
      texcoords.push(uv.getX(k), uv.getY(k));
      normal.fromBufferAttribute(normals, k).applyNormalMatrix(normalMatrix);
      directions.push(normal.x, normal.y, normal.z);
    }
  }
  if (!positions.length) return null;
  const shaft = new THREE.BufferGeometry();
  shaft.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  shaft.setAttribute('normal', new THREE.Float32BufferAttribute(directions, 3));
  shaft.setAttribute('uv', new THREE.Float32BufferAttribute(texcoords, 2));
  shaft.computeBoundingBox();
  const box = shaft.boundingBox!;
  const center = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  shaft.translate(-center.x, -box.min.y, -center.z);
  shaft.scale(3.3 / size.x, 8.9 / size.y, 3.3 / size.z);
  return new THREE.InstancedMesh(shaft, row.material, 14);
}

/** Batch architecture and foliage by finish. Colours are baked per facet
 * so the silhouettes and warm edge-light stay readable through the camera move. */
export function buildProcessionalCourt(scene: THREE.Scene, doorWidth: number, doorHeight: number, room: THREE.Object3D, aniso: number, opts: CourtOptions = {}) {
  const withPylon = opts.pylon ?? true;
  const columns = courtColumn(room);
  let columnIndex = 0;
  if (columns) {
    columns.castShadow = columns.receiveShadow = true;
    scene.add(columns);
  }
  const masonry = stoneTexture(aniso);
  const stone: THREE.BufferGeometry[] = [];
  const plain: THREE.BufferGeometry[] = [];
  const pose = new THREE.Object3D();
  const sunward = new THREE.Vector3(-0.65, 0.65, -0.4).normalize();
  const tint = new THREE.Color();
  const normal = new THREE.Vector3();
  function place(source: THREE.BufferGeometry, x: number, y: number, z: number, color: string, yaw = 0, batch = stone) {
    const geo = source.index ? source.toNonIndexed() : source;
    if (geo !== source) source.dispose();
    pose.position.set(x, y, z);
    pose.rotation.set(0, yaw, 0);
    pose.updateMatrix();
    geo.applyMatrix4(pose.matrix);
    const positions = geo.attributes.position;
    const uv: number[] = [];
    const round = source.type === 'CylinderGeometry';
    const base = new THREE.Color(color);
    const colors = [];
    for (let i = 0; i < geo.attributes.position.count; i++) {
      normal.fromBufferAttribute(geo.attributes.normal, i);
      if (batch === stone) {
        const px = positions.getX(i), py = positions.getY(i), pz = positions.getZ(i);
        // Use a continuous wrap on shafts and planar cuts in metres on masonry.
        if (round && Math.abs(normal.y) < 0.98) {
          const { radiusBottom, radiusTop } = (source as THREE.CylinderGeometry).parameters;
          uv.push(geo.attributes.uv.getX(i) * 2 * Math.PI * (radiusBottom + radiusTop) / 2 + x + z, py);
        } else if (Math.abs(normal.y) > 0.9) {
          uv.push(px, -pz);
        } else {
          const horizontal = Math.hypot(normal.x, normal.z);
          uv.push((px * normal.z - pz * normal.x) / horizontal, py);
        }
      }
      tint.copy(base).multiplyScalar(0.86 + 0.14 * Math.max(0, normal.dot(sunward)));
      colors.push(tint.r, tint.g, tint.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    if (batch === stone) geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    else geo.deleteAttribute('uv');
    batch.push(geo);
  }
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, c: string) =>
    place(new THREE.BoxGeometry(w, h, d), x, y, z, c);
  function drum(x: number, y: number, z: number, top: number, bottom: number, height: number, c: string) {
    place(new THREE.CylinderGeometry(top, bottom, height, 12, 1, false), x, y, z, c);
  }

  // A stepped pyramid catches a raking light. Every course shares the apex silhouette.
  const courses = 38;
  const { half, height, z: pyramidZ } = opts.pyramid ?? PYRAMID;
  const h = height / courses;
  const masonryCourses = courses - 3;
  // One gold pyramidion meets the final blue course on the same square footprint.
  for (let i = 0; i <= masonryCourses; i++) {
    const cap = i === masonryCourses;
    const lower = half * (1 - i / courses);
    const upper = cap ? 0 : half * (1 - (i + 1) / courses);
    const pieceHeight = cap ? height - i * h : h;
    const radius = (cap ? lower : lower - 0.18) * Math.SQRT2;
    const cylinder = new THREE.CylinderGeometry(upper * Math.SQRT2, radius, pieceHeight, 4);
    const block = cylinder.toNonIndexed();
    cylinder.dispose();
    block.computeVertexNormals();
    place(block, 0, i * h + pieceHeight / 2, pyramidZ,
      cap ? '#efb860' : ['#ab9174', '#a38b71', '#b29a7c'][i % 3], 0, cap ? plain : stone);
  }

  const gold = '#c6a271', teal = '#62776a', brick = '#a26948';
  const water = canalWater();
  const surface = new THREE.PlaneGeometry(5.85, 85).rotateX(-Math.PI / 2);
  const relief = withPylon ? corridorRelief(room) : undefined;
  const inner = doorWidth / 2;
  if (withPylon) {
  const panelMap = falconPanel(relief);
  const panelMat = new THREE.MeshStandardMaterial({ map: panelMap, roughness: 0.96, side: THREE.DoubleSide });
  const panelGeo = new THREE.PlaneGeometry(13.5, 11.25);
  for (const side of [-1, 1]) {
    // Sloping outer walls framing the lower lintel. A recessed painted panel
    // and a stacked cavetto cornice break up each face at close range.
    const tower = new THREE.Shape();
    tower.moveTo(0, 0); tower.lineTo(19, 0); tower.lineTo(17.1, 19); tower.lineTo(0, 19); tower.closePath();
    const geometry = new THREE.ExtrudeGeometry(tower, { depth: 5, bevelEnabled: false });
    if (side < 0) geometry.rotateY(Math.PI).translate(0, 0, 5);
    place(geometry, side * inner, 0, -5, '#ad9577');
    const x = side * (inner + 8.65);
    const panel = new THREE.Mesh(panelGeo, panelMat);
    panel.position.set(x, 9.05, 0.035);
    panel.scale.x = -side;
    scene.add(panel);
    box(x, 16.6, -2.45, 17.6, 0.34, 5.4, gold);
    box(x, 17.34, -2.45, 17.8, 1.1, 5.6, teal);
    box(x, 18.05, -2.45, 18, 0.22, 5.8, brick);
    box(x, 19.15, -2.45, 18.5, 0.65, 6.15, gold);
    box(side * (inner + 0.38), doorHeight / 2, 0.06, 0.5, doorHeight, 0.32, gold);
  }
  box(0, doorHeight + 0.95, -2.45, doorWidth + 1, 1.9, 5, teal);
  box(0, doorHeight + 2, -2.45, doorWidth + 1.5, 0.28, 5.5, gold);
  const seal = new THREE.CylinderGeometry(0.66, 0.66, 0.18, 32).rotateX(Math.PI / 2);
  place(seal, 0, doorHeight + 1, 0.2, gold);
  }

  const rnd = seeded(1213);
  for (const side of [-1, 1]) {
    for (const z of [4, 14, 24, 34, 44, 54, 64]) {
      const x = side * 13.5;
      if (columns) {
        pose.position.set(x, 0, z);
        pose.rotation.set(0, side < 0 ? 0 : Math.PI, 0);
        pose.updateMatrix();
        columns.setMatrixAt(columnIndex++, pose.matrix);
        box(x, 8.99, z, 2.65, 0.26, 2.65, '#9c886d');
      } else {
        box(x, 0.28, z, 2.8, 0.56, 2.8, '#9c7956');
        drum(x, 3.95, z, 0.82, 1.04, 6.85, '#b88b5f');
        drum(x, 1.15, z, 1.05, 1.05, 0.14, brick);
        drum(x, 1.36, z, 1.04, 1.04, 0.11, gold);
        drum(x, 6.7, z, 0.87, 0.88, 0.5, teal);
        drum(x, 7.12, z, 0.89, 0.88, 0.17, gold);
        drum(x, 7.92, z, 1.49, 0.82, 1.16, '#b4804d');
        drum(x, 8.48, z, 1.49, 1.49, 0.18, teal);
        box(x, 8.82, z, 2.6, 0.52, 2.6, '#c0915e');
      }
      if (z !== 64) box(x, 9.45, z + 5, 2.15, 0.85, 10.08, '#80624c');
    }

    for (const z of [8, 23, 38, 53, 68]) {
      const x = side * (16.7 + rnd() * 1.4);
      const h = 13 + rnd() * 3.3;
      const trunk = new THREE.CylinderGeometry(0.26, 0.56, h, 9);
      const lean = side * (rnd() - 0.12) * 0.12;
      trunk.rotateZ(lean);
      place(trunk, x, h / 2, z, '#70563d', 0, plain);
      const crown = x - Math.sin(lean) * h / 2;
      for (let j = 0; j < 15; j++) {
        const angle = j * 2.4 + rnd() * 0.32;
        const length = 4 + rnd() * 2.7;
        const lift = j % 3 === 0 ? 4.2 : 2.3;
        const sag = 2.8 + rnd() * 2.6;
        const verts: number[] = [];
        const point = (u: number) => [u * length, lift * Math.sin(u * 2.2) - sag * u * u, 0];
        // Tapered pairs of leaflets follow an arched central rib.
        const segments = 24;
        for (let k = 0; k < segments; k++) {
          const u = k / segments;
          const a = point(u), b = point((k + 1) / segments);
          const breadth = 0.08 + 0.72 * Math.sin(Math.PI * (u + 0.025)) ** 0.7;
          for (const edge of [-1, 1]) {
            const tip = [b[0] + breadth * 0.63, b[1] - breadth * 0.50, edge * breadth];
            verts.push(...a, ...b, ...tip, ...a, ...tip, a[0] + 0.18, a[1] - breadth * 0.12, edge * breadth * 0.55);
          }
        }
        const leaf = new THREE.BufferGeometry();
        leaf.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
        leaf.computeVertexNormals();
        place(leaf, crown, h - 0.12, z, ['#275053', '#346466', '#213c46'][j % 3], angle, plain);
      }
    }
    // Low stone coping around narrow pools flanking the central causeway.
    for (const edge of [4.5, 10.6]) box(side * edge, 0.18, 43, 0.25, 0.36, 85.5, '#bd925e');
    const pool = new THREE.Mesh(surface, water);
    pool.position.set(side * 7.55, 0.19, 43);
    scene.add(pool);
  }
  // The threshold continues into a recessed passage with repeated stone reveals.
  if (withPylon) for (const side of [-1, 1]) {
    box(side * (inner + 0.55), doorHeight / 2, -8.6, 1.15, doorHeight, 8, '#9d8262');
    for (const z of [-5.6, -8.6, -11.6]) {
      box(side * (inner - 0.02), doorHeight / 2, z, 0.34, doorHeight, 0.48, '#b99c74');
    }
  }
  if (withPylon) box(0, doorHeight + 0.3, -8.6, doorWidth + 1, 0.65, 8, '#9b805e');
  if (relief) {
    const map = new THREE.CanvasTexture(relief);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = aniso;
    const carved = new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.065, roughness: 0.94 });
    const wallPanel = new THREE.PlaneGeometry(8.9, doorHeight * 0.87);
    const architrave = new THREE.PlaneGeometry(9.98, 0.74);
    const registerUV = architrave.attributes.uv;
    for (let i = 0; i < registerUV.count; i++) registerUV.setY(i, 0.34 + registerUV.getY(i) * 0.15);
    const bands = new THREE.InstancedMesh(architrave, carved, 12);
    bands.receiveShadow = true;
    let bandIndex = 0;
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(wallPanel, carved);
      wall.rotation.y = -side * Math.PI / 2;
      wall.position.set(side * (inner - 0.055), doorHeight * 0.49, -8.0);
      wall.receiveShadow = true;
      scene.add(wall);
      for (let z = 9; z <= 59; z += 10) {
        pose.rotation.set(0, -side * Math.PI / 2, 0);
        pose.position.set(side * 12.41, 9.45, z);
        pose.updateMatrix();
        bands.setMatrixAt(bandIndex++, pose.matrix);
      }
    }
    scene.add(bands);
  }
  // Laid stone runs beneath the portal. A graded warm wash lets the stone
  // read through the spill and the colonnade cast shadows across the path.
  const paving = new THREE.PlaneGeometry(8.85, 96, 18, 36).rotateX(-Math.PI / 2).translate(0, 0.04, 35);
  const p = paving.attributes.position, uv = paving.attributes.uv, colors: number[] = [];
  const dusk = new THREE.Color('#a89274'), lit = new THREE.Color('#efd098');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    uv.setXY(i, x * 0.9, z * 0.72);
    const edge = Math.abs(x + Math.max(z, 0) * 0.009);
    const light = 1 - THREE.MathUtils.smoothstep(edge, 1.15, 3.8 + Math.max(0, z) * 0.009);
    tint.copy(dusk).lerp(lit, light);
    colors.push(tint.r, tint.g, tint.b);
  }
  paving.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const path = new THREE.Mesh(paving, new THREE.MeshStandardMaterial({ map: masonry, bumpMap: masonry, bumpScale: 0.14, vertexColors: true, roughness: 0.96 }));
  path.receiveShadow = true;
  scene.add(path);
  function addBatch(parts: THREE.BufferGeometry[], map: THREE.Texture | null) {
    const merged = mergeGeometries(parts)!;
    parts.forEach(part => part.dispose());
    const mesh = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({
      map, bumpMap: map, bumpScale: 0.09, vertexColors: true, roughness: 0.96, side: THREE.DoubleSide,
    }));
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }
  addBatch(plain, null);
  addBatch(stone, masonry);
  return water.uniforms.uTime;
}

/** The water reflects the colonnade in a single pass. Intersect the reflected
 * sightline with the row of shafts and break up its edges with shallow ripples. */
function canalWater() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
      }`,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vWorld;
      void main() {
        vec3 ray = normalize(vWorld - cameraPosition);
        ray.y = -ray.y;
        float w = sin(vWorld.z * 5.4 + uTime * 0.85 + sin(vWorld.x * 0.9));
        float ripple = w + 0.5 * sin(vWorld.z * 9.2 - uTime + vWorld.x * 1.8);
        float travel = (sign(vWorld.x) * 13.5 - vWorld.x) / max(abs(ray.x), 0.001) * sign(ray.x);
        vec3 hit = vWorld + travel * ray;
        float column = abs(mod(hit.z - 4.0 + ripple * 0.6 + 5.0, 10.0) - 5.0);
        float radius = mix(1.0, 1.5, smoothstep(6.7, 8.5, hit.y));
        float shadow = (1.0 - smoothstep(radius, radius + 0.18, column)) * step(hit.y, 8.9);
        shadow = max(shadow, step(8.9, hit.y) * step(hit.y, 9.95));
        shadow *= step(0.0, travel) * step(3.0, hit.z) * step(hit.z, 65.0);
        vec3 color = mix(vec3(0.037, 0.12, 0.132), vec3(0.023, 0.042, 0.043), shadow);
        float gleam = smoothstep(1.17, 1.44, ripple) * (1.0 - smoothstep(0.03, 0.5, abs(ray.x)));
        float grazing = pow(1.0 - clamp(ray.y, 0.0, 1.0), 4.0);
        color += (1.0 - shadow) * grazing * vec3(0.12, 0.076, 0.035);
        color += gleam * vec3(0.25, 0.15, 0.07) + w * 0.004;
        gl_FragColor = vec4(color, 1.0);
      }`,
  });
}

/** A world-space matte behind the architecture. Painting the sun and high clouds
 * together gives crisp print-like edges and keeps their parallax at the horizon. */
export function buildEveningSky(scene: THREE.Scene, openingEye: THREE.Vector3, pyramid: Pyramid = PYRAMID) {
  const canvas = document.createElement('canvas');
  canvas.width = 3072;
  canvas.height = 1024;
  const g = canvas.getContext('2d')!;
  const W = canvas.width, H = canvas.height;
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#131e33');
  sky.addColorStop(0.36, '#25465a');
  sky.addColorStop(0.61, '#777476');
  sky.addColorStop(0.79, '#e89b68');
  sky.addColorStop(0.95, '#f7c77c');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  const rnd = seeded(73);
  for (let i = 0; i < 190; i++) {
    g.fillStyle = 'rgba(255,227,177,' + (0.2 + rnd() * 0.5) + ')';
    g.fillRect(rnd() * W, rnd() * H * 0.55, 1.6, 1.6);
  }
  // Project the summit onto the sky matte from the opening camera. Its lower
  // 400 metres contain the painting and the upper half extends the zenith.
  const skyZ = -410, paintedHeight = 400, skyTop = 355;
  const distanceRatio = (skyZ - openingEye.z) / (pyramid.z - openingEye.z);
  const sunHeight = openingEye.y + (pyramid.height - openingEye.y) * distanceRatio;
  const cx = W / 2, cy = H * (skyTop - sunHeight) / paintedHeight;
  const halo = g.createRadialGradient(cx, cy, 84, cx, cy, 258);
  halo.addColorStop(0, 'rgba(255,200,118,0.86)');
  halo.addColorStop(0.48, 'rgba(255,184,103,0.35)');
  halo.addColorStop(1, 'rgba(246,151,79,0)');
  g.fillStyle = halo;
  g.fillRect(cx - 260, cy - 260, 520, 520);
  const disc = g.createLinearGradient(0, cy - 91, 0, cy + 91);
  disc.addColorStop(0, '#fff2d5');
  disc.addColorStop(1, '#ffd18d');
  g.fillStyle = disc;
  g.beginPath();
  g.arc(cx, cy, 91, 0, Math.PI * 2);
  g.fill();
  g.globalAlpha = 0.48;
  g.filter = 'blur(2px)';
  // Tapered, broken strokes cross the disk and continue into the sky.
  for (let i = 0; i < 80; i++) {
    const x = rnd() * W, y = 480 + rnd() * 382;
    const width = 18 + rnd() ** 2 * 220, height = 1.5 + rnd() * 7;
    g.fillStyle = y < 605 ? '#817c7b' : y < 716 ? '#d59065' : '#e4a06e';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + width * 0.25, y - height * 0.24);
    g.lineTo(x + width * 0.40, y - height);
    g.lineTo(x + width * 0.64, y - height * 0.72);
    g.lineTo(x + width, y);
    g.closePath();
    g.fill();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const matte = new THREE.Mesh(new THREE.PlaneGeometry(1200, paintedHeight * 2), new THREE.MeshBasicMaterial({ map, fog: false }));
  map.repeat.y = 2;
  matte.position.set(0, skyTop, skyZ);
  scene.add(matte);
  return matte.material;
}
