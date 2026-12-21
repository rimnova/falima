import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fortunes } from '../src/content.mjs';
import { additionalVariants } from '../src/reading-bank.mjs';
import { hafezIndex } from '../src/hafez-index.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const SITE_URL = new URL((process.env.FALIMA_SITE_URL || 'https://falima.pages.dev').trim()).origin;
const errors = [];

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await walk(full));
    else out.push(full);
  }
  return out;
}
function routeFile(urlPath) {
  const clean = decodeURIComponent(urlPath.split(/[?#]/, 1)[0] || '/');
  if (clean === '/') return path.join(DIST, 'index.html');
  if (clean.endsWith('/')) return path.join(DIST, clean.slice(1), 'index.html');
  return path.join(DIST, clean.slice(1));
}
function htmlPathForFortune(id) {
  const fortune = fortunes.find(item => item.id === id);
  if (!fortune) throw new Error(`Unknown fortune id: ${id}`);
  const prefix = fortune.group === 'seasonal' ? 'special' : fortune.group === 'business' ? 'business' : 'fals';
  return path.join(DIST, prefix, id, 'index.html');
}

const files = await walk(DIST);
const htmlFiles = files.filter(f => f.endsWith('.html'));
const canonicalSet = new Set();
const indexCanonicalSet = new Set();
const sitemap = await readFile(path.join(DIST, 'sitemap.xml'), 'utf8');
const locs = [...sitemap.matchAll(/<loc>(https?:\/\/[^<]+)<\/loc>/g)].map(m => m[1]);

if (locs.length !== new Set(locs).size) errors.push('sitemap.xml: duplicate URLs');
if (!locs.length) errors.push('sitemap.xml: no loc entries');

for (const file of htmlFiles) {
  const html = await readFile(file, 'utf8');
  const rel = path.relative(DIST, file).split(path.sep).join('/');
  for (const [label, href] of [
    ['Developed by Abolfazl Naeimi', null],
    ['Portfolio', 'https://abolfazlnaeimi.github.io/folio/'],
    ['RimNova', 'https://rimnova.workers.dev/'],
    ['LinkedIn', 'https://www.linkedin.com/in/abolfazl-naeimi/']
  ]) {
    if (!html.includes(label)) errors.push(`${rel}: footer credit missing ${label}`);
    if (href && !html.includes(`href=\"${href}\" target=\"_blank\" rel=\"noopener noreferrer\"`)) errors.push(`${rel}: footer link missing/incorrect ${label}`);
  }
  if (!/<title>[^<]{3,}<\/title>/i.test(html)) errors.push(`${rel}: missing/empty title`);
  if (!/<meta name="description" content="[^"]{40,}"/i.test(html)) errors.push(`${rel}: missing/short meta description`);
  if (!/<html lang="fa" dir="rtl">/i.test(html)) errors.push(`${rel}: missing fa/rtl document attributes`);
  if (!/<link rel="stylesheet" href="\/assets\/styles\.css">/i.test(html)) errors.push(`${rel}: missing stylesheet link to /assets/styles.css`);
  if (!/<script defer src="\/assets\/app\.js"><\/script>/i.test(html)) errors.push(`${rel}: missing app.js script reference`);
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/i)?.[1];
  if (!canonical) errors.push(`${rel}: missing canonical`);
  else if (canonicalSet.has(canonical)) errors.push(`${rel}: duplicate canonical ${canonical}`);
  else canonicalSet.add(canonical);
  if (canonical && !html.includes('name="robots" content="noindex,follow"')) indexCanonicalSet.add(canonical);
  if (!/<meta name="robots" content="index,follow|max-image-preview:large"|<meta name="robots" content="noindex,follow"/i.test(html)) errors.push(`${rel}: missing robots directive`);
  for (const match of html.matchAll(/(?:href|src)="(\/[^\"]*)"/g)) {
    const target = routeFile(match[1]);
    try { await stat(target); }
    catch { errors.push(`${rel}: broken local path ${match[1]}`); }
  }
  const image = html.match(/<meta property="og:image" content="([^"]+)"/i)?.[1];
  if (!image) errors.push(`${rel}: missing Open Graph image`);
  else {
    try {
      const imageUrl = new URL(image, 'https://validation.invalid');
      await stat(routeFile(imageUrl.pathname));
    } catch { errors.push(`${rel}: missing Open Graph asset ${image}`); }
  }
  const jsonLdRaw = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i)?.[1];
  if (!jsonLdRaw) errors.push(`${rel}: missing JSON-LD`);
  else { try { JSON.parse(jsonLdRaw); } catch { errors.push(`${rel}: invalid JSON-LD`); } }
}

const homeHtml = await readFile(path.join(DIST, 'index.html'), 'utf8');
for (const [label, href] of [
  ['Developed by Abolfazl Naeimi', null],
  ['Portfolio', 'https://abolfazlnaeimi.github.io/folio/'],
  ['RimNova', 'https://rimnova.workers.dev/'],
  ['LinkedIn', 'https://www.linkedin.com/in/abolfazl-naeimi/']
]) {
  if (!homeHtml.includes(label)) errors.push(`footer credit missing: ${label}`);
  if (href && !homeHtml.includes(`href=\"${href}\"`)) errors.push(`footer credit link missing or incorrect: ${label}`);
}
if (!homeHtml.includes('class=\"container footer-credit\"') || !homeHtml.includes('class=\"footer-credit-links\"')) errors.push('footer credit layout missing');

const savedPage = await readFile(path.join(DIST, 'saved/index.html'), 'utf8');
if (!savedPage.includes('name="robots" content="noindex,follow"')) errors.push('saved page should be noindex');
if (sitemap.includes('/saved/')) errors.push('sitemap should not include the device-local saved-results page');

const js = await readFile(path.join(DIST, 'assets/app.js'), 'utf8');
const css = await readFile(path.join(DIST, 'assets/styles.css'), 'utf8');
if (!js.includes('falima-saved')) errors.push('app.js: local saving logic missing');
if (!js.includes('falima-hafez-seen-v2')) errors.push('app.js: Hafez no-repeat history missing');
if (!js.includes('initRitualGate')) errors.push('app.js: pre-reading intention gate missing');
if (!css.includes('.intention-ritual') || !css.includes('.reading-directory-grid')) errors.push('styles.css: ritual / SEO reading-directory styles missing');

const hafezMainHtml = await readFile(path.join(DIST, 'fals/hafez/index.html'), 'utf8');
if (!hafezMainHtml.includes('cdn.jsdelivr.net/gh/ganjoor/ganjoor-data@f912d73a1acbf646a8638fffe21c9bbc75806102')) errors.push('Hafez pages: pinned Ganjoor data source missing');
if (!hafezMainHtml.includes('اول نیت؛ بعد نشانه')) errors.push('Hafez page: pre-reading ritual section missing');
if ((hafezMainHtml.match(/data-ritual-step/g) || []).length !== 3) errors.push('Hafez page: expected 3 pre-reading steps');
if (!hafezMainHtml.includes('data-ritual-ready')) errors.push('Hafez page: final intention confirmation missing');

for (const asset of ['falima-symbol.svg','banner-yalda.svg','banner-christmas.svg','banner-new-year.svg','hafez-book-art.svg','code-workspace.svg','business-growth.svg','brand-lab.svg','og-hafez.svg']) {
  try { await stat(path.join(DIST,'assets',asset)); } catch { errors.push(`missing visual asset: ${asset}`); }
}

const hafezPages = htmlFiles.filter(file => /^hafez\/ghazal\/sh\d+\/index\.html$/.test(path.relative(DIST, file).split(path.sep).join('/')));
if (hafezPages.length !== 495) errors.push(`expected 495 dedicated Hafez pages, found ${hafezPages.length}`);
if (!locs.some(x => x.endsWith('/hafez/ghazal/'))) errors.push('sitemap missing Hafez catalogue index');
if (hafezIndex.length !== 495) errors.push(`Hafez source index should contain 495 entries, found ${hafezIndex.length}`);
for (const poem of hafezIndex) {
  const url = `${SITE_URL}/hafez/ghazal/${poem.slug}/`;
  if (!locs.includes(url)) errors.push(`sitemap missing Hafez result ${poem.slug}`);
}

const standardFortunes = fortunes.filter(f => f.id !== 'hafez');
const readings = [];
let sharePages = 0;
const shareOg = new Set();
for (const fortune of standardFortunes) {
  const bank = [fortune, ...(fortune.variants || []), ...(additionalVariants[fortune.id] || [])];
  if (bank.length !== 6) errors.push(`${fortune.id}: expected 6 unique readings, found ${bank.length}`);
  readings.push(...bank.map(item => [item.insight,item.opportunity,item.caution,item.action,item.prompt].join('|').trim()));
  try { await stat(path.join(DIST,`assets/og-${fortune.id}.svg`)); } catch { errors.push(`missing category Open Graph image for ${fortune.id}`); }
  const categoryPage = await readFile(htmlPathForFortune(fortune.id), 'utf8');
  if ((categoryPage.match(/data-ritual-step/g) || []).length !== 3) errors.push(`${fortune.id}: expected 3 pre-reading ritual steps`);
  if (!categoryPage.includes('data-ritual-ready')) errors.push(`${fortune.id}: final intention confirmation missing`);
  for (let index = 0; index < bank.length; index++) {
    const pagePath = `/share/${fortune.id}/${index}/`;
    if (!locs.some(url => url.endsWith(pagePath))) errors.push(`${fortune.id}: sitemap missing result page ${pagePath}`);
    const fullHtmlPath = path.join(DIST, pagePath.slice(1), 'index.html');
    let pageHtml = '';
    try { pageHtml = await readFile(fullHtmlPath, 'utf8'); sharePages++; }
    catch { errors.push(`${fortune.id}: missing result HTML ${pagePath}`); continue; }
    if (!pageHtml.includes(bank[index].insight)) errors.push(`${fortune.id}/${index}: result HTML does not contain its exact reading`);
    if (!pageHtml.includes('data-share-reading-page')) errors.push(`${fortune.id}/${index}: share controls / page payload missing`);
    const og = `/assets/og-share-${fortune.id}-${index}.svg`;
    if (!pageHtml.includes(og)) errors.push(`${fortune.id}/${index}: unique Open Graph image not assigned`);
    else {
      shareOg.add(og);
      try { await stat(path.join(DIST, og.slice(1))); }
      catch { errors.push(`${fortune.id}/${index}: unique Open Graph image missing from dist`); }
    }
  }
  for (let index=0; index<bank.length; index++) {
    if (!categoryPage.includes(`/share/${fortune.id}/${index}/`)) errors.push(`${fortune.id}: category page does not internally link result ${index}`);
  }
}
if (new Set(readings).size !== readings.length) errors.push('reading bank contains duplicate full-reading records');
if (readings.length !== 138) errors.push(`expected 138 complete unique non-Hafez readings, found ${readings.length}`);
if (sharePages !== 138) errors.push(`expected 138 static share pages, found ${sharePages}`);
if (shareOg.size !== 138) errors.push(`expected 138 unique result Open Graph images, found ${shareOg.size}`);

const canonicalCount = canonicalSet.size;
if (indexCanonicalSet.size !== locs.length) errors.push(`indexable canonical count (${indexCanonicalSet.size}) does not match sitemap (${locs.length})`);

console.log(`HTML pages: ${htmlFiles.length}`);
console.log(`Sitemap URLs: ${locs.length}`);
console.log(`Canonical URLs: ${canonicalCount} total / ${indexCanonicalSet.size} indexable`);
console.log(`Static assets: ${files.filter(f => !f.endsWith('.html')).length}`);
if (errors.length) {
  console.error(`Validation failed (${errors.length}):\n- ${errors.join('\n- ')}`);
  process.exitCode = 1;
} else {
  console.log(`Validation passed: ${standardFortunes.length} categories, ${readings.length} unique readings, ${sharePages} dedicated result pages, ${hafezPages.length} Hafez pages, ${shareOg.size} unique OG images, rituals, metadata, JSON-LD, RTL, local links and sitemap.`);
}
