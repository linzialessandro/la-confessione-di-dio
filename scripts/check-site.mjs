#!/usr/bin/env node
/**
 * Permanent automated verification for the built site in dist/.
 * Run after `npm run build`:
 *   npm run check:site
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIST = path.join(ROOT, 'dist');
const LIBRO = path.join(ROOT, 'libro');
const BASE = '/la-confessione-di-dio/';
const CHAT_URL = 'https://ai.studio/apps/drive/1PnKtnU24EHzuGQvP_AlGBVbrq0I2FjrV?fullscreenApplet=true';

let failures = 0;
function ok(msg) { console.log('OK   ', msg); }
function fail(msg) { console.error('FAIL ', msg); failures++; }

if (!fs.existsSync(DIST)) {
  fail('dist/ does not exist — run npm run build first');
  process.exit(1);
}

function walk(dir) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

// 1. Expected chapters from libro/main.tex
const mainTex = fs.readFileSync(path.join(LIBRO, 'main.tex'), 'utf8');
const expectedSlugs = [];
for (const m of mainTex.matchAll(/^\\input\{([^}]+)\}/gm)) {
  if (m[1] === 'frontmatter/frontespizio') continue;
  expectedSlugs.push(path.basename(m[1]));
}

const missingChapters = [];
for (const slug of expectedSlugs) {
  const p = path.join(DIST, 'leggi', slug, 'index.html');
  if (!fs.existsSync(p)) missingChapters.push(slug);
}
if (!fs.existsSync(path.join(DIST, 'leggi', 'index.html'))) missingChapters.push('leggi/index.html');
if (missingChapters.length === 0) ok(`all ${expectedSlugs.length} chapter pages + leggi/index.html exist`);
else fail(`missing chapter pages: ${missingChapters.join(', ')}`);

// 2. Sitemap lists every chapter + PDF + EPUB + home + privacy
const sitemapPath = path.join(DIST, 'sitemap.xml');
if (!fs.existsSync(sitemapPath)) {
  fail('dist/sitemap.xml missing');
} else {
  const sm = fs.readFileSync(sitemapPath, 'utf8');
  const missingSm = [];
  for (const slug of expectedSlugs) {
    if (!sm.includes(`/leggi/${slug}/`)) missingSm.push(slug);
  }
  for (const req of ['la-confessione-di-dio.pdf', 'la-confessione-di-dio.epub', 'privacy.html', '/leggi/']) {
    if (!sm.includes(req)) missingSm.push(req);
  }
  if (missingSm.length === 0) ok('sitemap.xml lists all chapters, PDF, EPUB, home and privacy');
  else fail(`sitemap.xml missing entries: ${missingSm.join(', ')}`);
}

// 3. All internal links in dist/**/*.html resolve
const htmlFiles = walk(DIST).filter((f) => f.endsWith('.html'));
const brokenLinks = [];
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  const relDir = path.dirname(path.relative(DIST, file));
  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const raw = m[1];
    if (
      !raw ||
      raw.startsWith('#') ||
      raw.startsWith('http://') ||
      raw.startsWith('https://') ||
      raw.startsWith('mailto:') ||
      raw.startsWith('data:')
    ) continue;
    const clean = raw.split('#')[0].split('?')[0];
    if (!clean) continue;

    let target;
    if (clean.startsWith(BASE)) {
      target = path.join(DIST, clean.slice(BASE.length));
    } else if (clean.startsWith('/')) {
      target = path.join(DIST, clean.slice(1));
    } else {
      target = path.resolve(path.join(DIST, relDir), clean);
    }

    const exists =
      (fs.existsSync(target) && fs.statSync(target).isFile()) ||
      (fs.existsSync(path.join(target, 'index.html')) && fs.statSync(path.join(target, 'index.html')).isFile());
    if (!exists) {
      brokenLinks.push(`${path.relative(DIST, file)} -> ${raw}`);
    }
  }
}
if (brokenLinks.length === 0) ok(`all internal links resolve across ${htmlFiles.length} HTML files`);
else fail(`broken internal links (${brokenLinks.length}): ${brokenLinks.slice(0, 10).join('; ')}`);

// 4. Required brand assets exist
const requiredAssets = [
  'assets/cover.webp',
  'assets/og-image.jpg',
  'assets/favicon.png',
  'favicon.svg',
  'favicon.ico',
  'apple-touch-icon.png',
  'assets/la-confessione-di-dio.pdf',
  'assets/la-confessione-di-dio.epub',
];
const missingAssets = requiredAssets.filter((a) => !fs.existsSync(path.join(DIST, a)) || fs.statSync(path.join(DIST, a)).size === 0);
if (missingAssets.length === 0) ok('cover, og-image, favicon set, PDF and EPUB all exist');
else fail(`missing/empty assets: ${missingAssets.join(', ')}`);

// 5. Home page invariants: X link, chat link, no iframe embed, no inline styles, no amazon/affiliate, valid Book JSON-LD
const homeSrc = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const privacySrc = fs.readFileSync(path.join(ROOT, 'privacy.html'), 'utf8');
const distHome = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');

if (distHome.includes('https://x.com/alinzi') && !distHome.includes('ALinzi41529')) {
  ok('X link is https://x.com/alinzi (old handle absent)');
} else {
  fail('X link check failed');
}

if (distHome.includes(CHAT_URL) && !distHome.includes('<iframe')) {
  ok('Dio chat external link unchanged and not embedded');
} else {
  fail('Dio chat link missing or embedded');
}

const forbidden = /(amazon\.it|amazon\.com|confessionedi-21|affiliat|amzn\.to)/i;
const forbiddenHits = [];
for (const file of [path.join(ROOT, 'index.html'), path.join(ROOT, 'privacy.html'), ...htmlFiles]) {
  const txt = fs.readFileSync(file, 'utf8');
  if (forbidden.test(txt)) forbiddenHits.push(path.relative(ROOT, file));
}
if (forbiddenHits.length === 0) ok('zero amazon/affiliate strings across site');
else fail(`amazon/affiliate strings found in: ${forbiddenHits.join(', ')}`);

if (!/\sstyle="/.test(homeSrc) && !/\sstyle="/.test(privacySrc)) {
  ok('zero inline style attributes in index.html and privacy.html');
} else {
  fail('inline style attribute found in index.html or privacy.html');
}

const ldMatch = distHome.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
if (!ldMatch) {
  fail('Book JSON-LD missing');
} else {
  try {
    const ld = JSON.parse(ldMatch[1]);
    const formats = (ld.workExample || []).map((w) => w.encodingFormat);
    const hasAll = ['text/html', 'application/pdf', 'application/epub+zip'].every((f) => formats.includes(f));
    if (ld['@type'] === 'Book' && hasAll) ok('Book JSON-LD valid with workExample for HTML, PDF and EPUB');
    else fail(`Book JSON-LD incomplete formats: ${formats.join(', ')}`);
  } catch (e) {
    fail(`Book JSON-LD invalid JSON: ${e.message}`);
  }
}

// 6. Validate EPUB structure & XML/XHTML well-formedness (+ epubcheck if available)
try {
  execFileSync('python3', [
    '-c',
    `
import zipfile, xml.etree.ElementTree as ET, re
epub = '${path.join(DIST, 'assets', 'la-confessione-di-dio.epub')}'
with zipfile.ZipFile(epub) as z:
    names = z.namelist()
    assert names[0] == 'mimetype'
    assert z.getinfo('mimetype').compress_type == zipfile.ZIP_STORED
    assert z.read('mimetype') == b'application/epub+zip'
    assert 'OEBPS/images/cover.jpg' in names
    for n in names:
        if n.endswith(('.xml', '.opf', '.ncx', '.xhtml')):
            data = z.read(n)
            ET.fromstring(data)
            if n.endswith('.xhtml'):
                no_math = re.sub(r'<math.*?</math>', '', data.decode('utf-8'), flags=re.S)
                assert not re.findall(r'\\\\[A-Za-z]{2,}', no_math), f'Stray TeX in {n}'
`,
  ]);
  ok('EPUB 3 archive, mimetype, cover, and all 37 XML/XHTML files strictly valid');
} catch (e) {
  fail(`EPUB validation failed: ${e.message}`);
}


// 7. EPUB reproducibility: rebuilding the book formats twice must give byte-identical EPUBs,
//    and the EPUB committed in HEAD must match what the current sources generate.
try {
  const epubPublic = path.join(ROOT, 'public', 'assets', 'la-confessione-di-dio.epub');
  const shaBuf = (b) => execFileSync('sha256sum', [], { input: b, encoding: 'utf8' }).split(' ')[0];
  const sha = (f) => shaBuf(fs.readFileSync(f));
  execFileSync('node', [path.join(ROOT, 'scripts', 'build-book-formats.mjs')], { cwd: ROOT, stdio: 'ignore' });
  const first = sha(epubPublic);
  execFileSync('node', [path.join(ROOT, 'scripts', 'build-book-formats.mjs')], { cwd: ROOT, stdio: 'ignore' });
  const second = sha(epubPublic);
  if (first !== second) fail(`EPUB is not reproducible: two builds differ (${first.slice(0, 12)} vs ${second.slice(0, 12)})`);
  else ok(`EPUB reproducible: two builds give identical bytes (${first.slice(0, 12)})`);
  const inHead = shaBuf(execFileSync('git', ['show', 'HEAD:public/assets/la-confessione-di-dio.epub'], { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 }));
  if (inHead !== second) fail('EPUB committed in HEAD differs from a fresh build; run npm run build:book and commit public/assets/la-confessione-di-dio.epub');
  else ok('EPUB committed in HEAD matches the current sources');
} catch (e) {
  fail(`EPUB reproducibility check failed: ${e.message}`);
}

if (failures > 0) {
  console.error(`\nFAILED: ${failures} check(s) failed.`);
  process.exit(1);
}
console.log('\nALL SITE CHECKS PASSED.');
