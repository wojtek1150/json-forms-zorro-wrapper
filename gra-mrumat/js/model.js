// Wczytuje model zapisany przez tools/pakuj.mjs (GLB zakodowany w JSON).
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const GL = new GLTFLoader();
export async function loadModel(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const s = atob((await r.json()).data), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return GL.parseAsync(b.buffer, '');
}
