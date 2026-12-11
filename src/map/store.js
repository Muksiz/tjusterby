// Reads a map's grid files (public/map/<board>/, written by scripts/worldmap.js). No three.js. `fetchFile(name)` resolves
// to a Response-like object ({ ok, json(), arrayBuffer() }), so the tests can read from disk.

// the height grid's bytes: height.bin as it is, or (where a host serves no .bin files, such as the preview) a .json
// file holding them as base64, { b64 }
export async function heightBytes(fetchFile, file) {
  const res = await fetchFile(file)
  if (!file.endsWith('.json')) return res.arrayBuffer()
  const bin = atob((await res.json()).b64), out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out.buffer
}
