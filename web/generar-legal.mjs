// Genera privacidad.html y terminos.html desde src/legal/content.ts (así la web y la app dicen lo mismo).
// Uso (desde la carpeta zone):  node web/generar-legal.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/legal/content.ts', import.meta.url), 'utf8');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const unq = (s) => s.replace(/\\'/g, "'");
const update = unq(src.match(/LAST_UPDATE = '([^']*)'/)[1]);
function section(name) {
  const block = src.split(`export const ${name}`)[1].split('];')[0];
  return [...block.matchAll(/title: '((?:[^'\\]|\\.)*)', body: '((?:[^'\\]|\\.)*)'/g)].map((m) => ({ t: unq(m[1]), b: unq(m[2]) }));
}
function page(file, title, items) {
  const body = items.map((i) => `<h3>${esc(i.t)}</h3><p>${esc(i.b)}</p>`).join('\n');
  writeFileSync(new URL('./' + file, import.meta.url), `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} — ZONE</title><meta name="description" content="${title} de ZONE, la red social minimalista."><link rel="canonical" href="https://nicolas2004-png.github.io/zone/${file}"><link rel="icon" href="favicon.png">
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="styles.css"></head>
<body><div class="wrap legal">
<header><a class="brand" href="index.html"><img src="icon.png" alt="">ZONE</a></header>
<h1>${title}</h1><p class="upd">Última actualización: ${esc(update)}</p>
<p class="draft">Esta es una versión inicial de este texto. Puede cambiar a medida que ZONE crece; te avisaremos de los cambios importantes.</p>
${body}
<footer><a href="index.html">Inicio</a><a href="privacidad.html">Privacidad</a><a href="terminos.html">Términos</a></footer>
</div></body></html>`);
}
page('terminos.html', 'Términos y condiciones', section('TERMS'));
page('privacidad.html', 'Política de privacidad', section('PRIVACY'));
console.log('Listo: privacidad.html y terminos.html');
