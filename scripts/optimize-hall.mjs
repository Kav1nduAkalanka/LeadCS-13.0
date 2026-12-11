/**
 * Shrinks the Sketchfab models in /Svgs into web-ready files in public/assets/hall/.
 * Strips the parts the About fly-through never sees, resizes textures to WebP and
 * compresses geometry with meshopt (three's GLTFLoader decodes it via setMeshoptDecoder).
 *
 * The tools aren't project dependencies. Install them in a scratch folder, copy this
 * script there and run it with the project path:
 *   npm i @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer sharp
 *   node optimize-hall.mjs "<path to leadcs-13>"
 */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, simplify, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const project = process.argv[2] ?? '.';
const src = path.join(project, 'Svgs');
const out = path.join(project, 'public/assets/hall');
fs.mkdirSync(out, { recursive: true });

await MeshoptEncoder.ready;
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });

/** Parts of the Egypt Chamber outside the walk (dig site, back room, far side rooms). */
const CHAMBER_DROP = [
  'ground near', 'stair', 'wall stair', 'wood side', 'wood ground near', 'shovel', 'eagle lobby',
  'main room', 'vaze main room', 'glass003', 'luys003', 'tudu main', 'Ramses', 'Plane014', 'Box001', 'sand 1',
  'closed door', 'lines', 'cube1', 'cube2', 'cube3', 'cube4', 'cube5',
  'left room', 'right room', 'Nefertiti', 'left stand', 'right stand', 'left vaze', 'right vaze', 'sand5', 'sand4',
  'glass021', 'luys021', 'tudu left', 'glass020', 'luys020', 'tudu right',
];

const JOBS = [
  { file: 'egypt_chamber_for_ar__vr_games', name: 'chamber', size: 1024, drop: (n) => CHAMBER_DROP.some((d) => n.startsWith(d) && !n.startsWith('left room hallway') && !n.startsWith('right room hallway') && !n.startsWith('left  room hallway')) },
  { file: 'egyptian_door', name: 'door', size: 1024, simplify: 0.35 },
  { file: 'egyptian_temple_torch', name: 'torch', size: 1024 },
];

for (const job of JOBS) {
  const doc = await io.read(path.join(src, `${job.file}.glb`));
  const meshName = (node) => node.getMesh()?.getName() ?? '';
  for (const node of doc.getRoot().listNodes()) {
    if (!node.getMesh()) continue;
    const n = `${node.getName()}|${meshName(node)}`;
    const name = node.getName() || meshName(node);
    if ((job.drop && job.drop(name)) || (job.keep && !job.keep(n))) node.dispose();
  }
  await doc.transform(prune(), dedup());
  if (job.simplify) await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: job.simplify, error: 0.002 }));
  await doc.transform(
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [job.size, job.size], quality: 90 }),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
  );
  const dest = path.join(out, `${job.name}.glb`);
  await io.write(dest, doc);
  const meshes = doc.getRoot().listMeshes().map((m) => m.getName());
  console.log(`${job.name}.glb  ${(fs.statSync(dest).size / 1e6).toFixed(2)} MB  meshes ${meshes.length}  textures ${doc.getRoot().listTextures().length}`);
}
