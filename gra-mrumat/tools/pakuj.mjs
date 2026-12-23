// Odchudza modele GLB (normalne, wagi i kolory w 8/16 bitach) i zapisuje je jako JSON,
// bo nie każdy hosting serwuje binaria. Użycie: node pakuj.mjs <katalog z .glb> ../assets
// Wymaga: npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions
import fs from 'node:fs'; import path from 'node:path';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { quantize, dedup, prune, weld } from '@gltf-transform/functions';

const [, , from, to] = process.argv, io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const f of fs.readdirSync(from).filter((x) => x.endsWith('.glb'))) {
  const doc = await io.read(path.join(from, f));
  // Pozycje zostają w jednostkach sceny: shader futra liczy na nich wprost.
  await doc.transform(dedup(), weld(), quantize({ pattern: /^(NORMAL|TEXCOORD|COLOR|JOINTS|WEIGHTS)(_\d+)?$/, quantizeNormal: 8, quantizeColor: 8, quantizeWeight: 8, quantizeTexcoord: 14 }), prune({ keepLeaves: true, keepAttributes: true }));
  const glb = await io.writeBinary(doc), out = path.join(to, f.replace('.glb', '.json'));
  fs.writeFileSync(out, JSON.stringify({ format: 'glb', data: Buffer.from(glb).toString('base64') }));
  console.log(f, fs.statSync(path.join(from, f)).size >> 10, 'KB ->', glb.length >> 10, 'KB, JSON', fs.statSync(out).size >> 10, 'KB');
}
