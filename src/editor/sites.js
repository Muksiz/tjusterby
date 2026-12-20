// The asset editor's static build (vite.editor.config.js, for the preview and phones: no dev server to read or write the
// source). In a bundle the stack no longer says which line of which file made a part (world/kit.js callSite), so the
// build writes it into each call instead: part(…) becomes part.at('src/…/file.js:line:col')(…), the place being where
// `part` stands in the file as written, as the dev server's stack gives it. No DOM here, so it can be tested.

// whether the module imports part from world/kit.js (by that name: no other part is ever called)
export const importsPart = code => /import\s*\{[^}]*\bpart\b[^}]*\}\s*from\s*['"][^'"]*kit\.js['"]/.test(code)

// code with each call of part tagged with where it stands (file: as the editor names it, 'src/…'); null when the
// module calls no part of kit.js's. Strings, template literals and comments are skipped.
export function tagPartCalls(code, file) {
  if (!importsPart(code)) return null
  const at = [] // offsets just after a called `part`, with its line and column
  let line = 1, lineStart = 0
  const isId = c => /[\w$]/.test(c ?? '')
  for (let i = 0; i < code.length; i++) {
    const c = code[i]
    if (c === '\n') { line++; lineStart = i + 1; continue }
    if (c === '/' && code[i + 1] === '/') { const e = code.indexOf('\n', i); if (e < 0) break; i = e - 1; continue }
    if (c === '/' && code[i + 1] === '*') {
      const e = code.indexOf('*/', i + 2), end = e < 0 ? code.length : e + 2
      for (let k = i; k < end; k++) if (code[k] === '\n') { line++; lineStart = k + 1 }
      i = end - 1; continue
    }
    if (c === '"' || c === "'" || c === '`') {
      let k = i + 1
      for (; k < code.length && code[k] !== c; k++) {
        if (code[k] === '\\') k++
        else if (code[k] === '\n') { line++; lineStart = k + 1 }
      }
      i = k; continue
    }
    if (!isId(c) || isId(code[i - 1])) continue
    let e = i
    while (isId(code[e])) e++
    const word = code.slice(i, e)
    if (word === 'part') {
      // (called: a bracket next; not a method of something else, nor its own definition)
      let n = e
      while (/\s/.test(code[n] ?? '')) n++
      let p = i - 1
      while (p >= 0 && /\s/.test(code[p])) p--
      const before = code.slice(Math.max(0, p - 7), p + 1)
      if (code[n] === '(' && code[p] !== '.' && !/\bfunction$/.test(before)) at.push({ e, line, col: i - lineStart + 1 })
    }
    i = e - 1
  }
  if (!at.length) return null
  let out = '', last = 0
  for (const { e, line: l, col } of at) { out += code.slice(last, e) + `.at(${JSON.stringify(`${file}:${l}:${col}`)})`; last = e }
  return out + code.slice(last)
}
