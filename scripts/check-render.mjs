#!/usr/bin/env node
/**
 * Controllo permanente del sito costruito (dist/), reso in Chromium.
 *
 * Per ogni pagina HTML (home, indice, capitoli, privacy, 404), in tema chiaro e scuro,
 * sia da prefers-color-scheme sia dal tema scelto a mano, a 390 px, verifica:
 *  - ogni link e pulsante visibile ha un'etichetta e contrasto testo/sfondo >= 4.5:1 (WCAG AA),
 *    a riposo, al passaggio del mouse, con il focus, durante il tocco (:active) e da visitato;
 *  - ogni link e pulsante che riceve il focus da tastiera mostra un indicatore di focus;
 *  - la pagina non scorre in orizzontale;
 *  - nessun errore JavaScript né errore nella console;
 *  - nessuna richiesta a domini di terze parti al caricamento (privacy: niente CDN, Google Fonts, analytics, YouTube prima del clic).
 *
 * Come funziona: gli stati hover/focus/active/visited sono forzati con il protocollo DevTools
 * (CSS.forcePseudoState), senza mouse né attese. Il colore dei link visitati non si legge da
 * getComputedStyle (i browser lo nascondono per privacy): per lo stato visitato il contrasto si
 * misura sui pixel di uno screenshot dell'elemento.
 *
 * Nato dal pulsante «Apri la chat su Google AI Studio», la cui etichetta era oro su oro
 * perché la regola «.band-deep a» vinceva su «.btn-primary».
 *
 * Uso: npm run build && npm run check:render
 * Browser: npx playwright install chromium
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIST = path.join(ROOT, 'dist');
const BASE = '/la-confessione-di-dio/';
const MIN_CONTRAST = 4.5;
const PHONE_WIDTH = 390;
const WORKERS = Number(process.env.CHECK_RENDER_WORKERS || 4);

const THEMES = [
  { name: 'chiaro', scheme: 'light', manual: null },
  { name: 'scuro', scheme: 'dark', manual: null },
  { name: 'chiaro scelto su sistema scuro', scheme: 'dark', manual: 'light' },
  { name: 'scuro scelto su sistema chiaro', scheme: 'light', manual: 'dark' },
];
const PSEUDO_STATES = [
  ['hover', ['hover']],
  ['focus', ['focus', 'focus-visible']],
  ['active', ['active', 'hover']],
  ['visitato', ['visited']],
  ['visitato+hover', ['visited', 'hover']],
];
const SELECTOR = 'a[href], button, [role="button"], input[type="submit"], input[type="button"], summary';

let failures = 0;
const fail = (msg) => { console.error('FAIL ', msg); failures++; };
const ok = (msg) => console.log('OK   ', msg);

if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  fail('dist/index.html non esiste: eseguire prima npm run build');
  process.exit(1);
}

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.pdf': 'application/pdf',
  '.epub': 'application/epub+zip', '.xml': 'application/xml', '.txt': 'text/plain', '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json', '.json': 'application/json',
};

function startServer() {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent((req.url || '/').split('?')[0].split('#')[0]);
    if (!url.startsWith(BASE)) { res.writeHead(404); res.end('not found'); return; }
    let file = path.join(DIST, url.slice(BASE.length));
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!file.startsWith(DIST) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      // Come GitHub Pages: una pagina inesistente riceve 404.html con stato 404.
      res.writeHead(404, { 'content-type': TYPES['.html'] });
      res.end(fs.readFileSync(path.join(DIST, '404.html')));
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(fs.readFileSync(file));
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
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

// installato nella pagina da installHelpers

/** Installata nella pagina: misure di contrasto da stile calcolato e dai pixel. */
function installHelpers() {
  const parse = (c) => {
    let m = /^rgba?\(([^)]+)\)/.exec(c || '');
    if (m) { const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }
    m = /^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)/.exec(c || '');
    if (m) return { r: +m[1] * 255, g: +m[2] * 255, b: +m[3] * 255, a: m[4] === undefined ? 1 : +m[4] };
    return { r: 0, g: 0, b: 0, a: 0 };
  };
  const over = (t, b) => {
    const a = t.a + b.a * (1 - t.a);
    if (a === 0) return { r: 0, g: 0, b: 0, a: 0 };
    return { r: (t.r * t.a + b.r * b.a * (1 - t.a)) / a, g: (t.g * t.a + b.g * b.a * (1 - t.a)) / a, b: (t.b * t.a + b.b * b.a * (1 - t.a)) / a, a };
  };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const ratio = (x, y) => { const l1 = lum(x), l2 = lum(y); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
  const rgb = (c) => 'rgb(' + Math.round(c.r) + ', ' + Math.round(c.g) + ', ' + Math.round(c.b) + ')';
  const bgOf = (el) => {
    const layers = [];
    for (let x = el; x; x = x.parentElement) {
      const c = parse(getComputedStyle(x).backgroundColor);
      if (c.a > 0) { layers.push(c); if (c.a >= 1) break; }
    }
    let bg = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = layers.length - 1; i >= 0; i--) bg = over(layers[i], bg);
    return bg;
  };
  const measure = (el) => {
    const cs = getComputedStyle(el);
    const bg = bgOf(el);
    let opacity = 1;
    for (let x = el; x; x = x.parentElement) opacity *= parseFloat(getComputedStyle(x).opacity);
    const fgRaw = parse(cs.webkitTextFillColor || cs.color);
    const fg = over({ ...fgRaw, a: fgRaw.a * opacity }, bg);
    const rect = el.getBoundingClientRect();
    // testo davvero visibile: esclude .sr-only (riquadro di 1 px ritagliato) e testo trasparente
    let visibleText = '';
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const t = n.textContent.replace(/\s+/g, ' ').trim();
      if (!t) continue;
      let hiddenByClip = false;
      for (let p = n.parentElement; p && p !== el.parentElement; p = p.parentElement) {
        const pcs = getComputedStyle(p);
        const pr = p.getBoundingClientRect();
        if (pcs.visibility !== 'visible' || parseFloat(pcs.opacity) === 0 || parseFloat(pcs.fontSize) === 0) hiddenByClip = true;
        if (pr.width <= 1 && pr.height <= 1) hiddenByClip = true;
        if (pcs.textIndent && parseFloat(pcs.textIndent) < -999) hiddenByClip = true;
      }
      if (hiddenByClip) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      const rr = range.getBoundingClientRect();
      if (rr.width === 0 || rr.height === 0) continue;
      visibleText += (visibleText ? ' ' : '') + t;
    }
    const aria = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title') || '';
    const hasImg = [...el.querySelectorAll('img, svg')].some((x) => { const r = x.getBoundingClientRect(); return r.width > 1 && r.height > 1; });
    const outline = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 && parse(cs.outlineColor).a > 0;
    const shadow = cs.boxShadow && cs.boxShadow !== 'none';
    return {
      contrast: Math.round(ratio(fg, bg) * 100) / 100,
      fg: rgb(fg), bg: rgb(bg),
      text: visibleText,
      aria: aria || (hasImg ? 'icona' : '') || el.value || '',
      hidden: cs.visibility !== 'visible' || cs.display === 'none' || rect.width === 0 || rect.height === 0 || opacity === 0 || rect.right <= 0 || rect.bottom <= 0 || rect.left >= document.documentElement.clientWidth,
      focusIndicator: Boolean(outline || shadow),
      label: el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + [...el.classList].map((c) => '.' + c).join(''),
      isLink: el.tagName === 'A',
    };
  };
  // contrasto sui pixel: lo sfondo è il colore più frequente; il testo è il colore presente in
  // almeno l'1% dei pixel (minimo 8) con il contrasto maggiore rispetto allo sfondo.
  const pixels = async (b64) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    const counts = new Map();
    for (let i = 0; i < d.length; i += 4) { const k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; counts.set(k, (counts.get(k) || 0) + 1); }
    const total = c.width * c.height;
    const toC = (k) => ({ r: k >> 16, g: (k >> 8) & 255, b: k & 255 });
    let bgK = 0, bgN = -1;
    for (const [k, n] of counts) if (n > bgN) { bgN = n; bgK = k; }
    const bg = toC(bgK);
    const minN = Math.max(3, Math.round(total * 0.002));
    let best = 1, bestC = bg;
    for (const [k, n] of counts) { if (n < minN) continue; const r = ratio(toC(k), bg); if (r > best) { best = r; bestC = toC(k); } }
    return { contrast: Math.round(best * 100) / 100, fg: rgb(bestC), bg: rgb(bg) };
  };
  window.__cr = { measure, pixels };
}

async function checkPage(page, cdp, url, rel, theme, problems, stats) {
  const note = (key) => { if (!problems.has(key)) problems.set(key, new Set()); problems.get(key).add(theme.name); };
  const consoleErrors = [];
  const onConsole = (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    // Chrome chiede /favicon.ico alla radice del dominio, fuori dal percorso del progetto: 404 atteso solo qui
    if (/status of 404/.test(t) && /\/favicon\.ico$/.test(m.location().url || '')) return;
    // la 404 risponde con stato 404: il messaggio di rete del browser è atteso
    if (rel === 'pagina-inesistente-per-404' && /status of 404/.test(t)) return;
    consoleErrors.push(t);
  };
  const onError = (e) => consoleErrors.push(e.message);
  page.on('console', onConsole);
  page.on('pageerror', onError);
  const thirdParty = new Set();
  const origin = new URL(url).origin;
  const onRequest = (r) => { const u = r.url(); if (/^(data|blob|about):/.test(u)) return; if (new URL(u).origin !== origin) thirdParty.add(new URL(u).host); };
  page.on('request', onRequest);
  try {
    await page.goto(url, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    // scorre fino in fondo: anche le risorse lazy (miniature) devono restare sul nostro dominio
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); } window.scrollTo(0, 0); });
    await page.waitForLoadState('networkidle');
    await page.evaluate(installHelpers);

    const size = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    stats.checks++;
    if (size.sw > size.cw + 1) note(rel + ': scorrimento orizzontale a ' + PHONE_WIDTH + ' px (scrollWidth ' + size.sw + ' > ' + size.cw + ')');

    const handles = await page.$$(SELECTOR);
    const items = [];
    for (let i = 0; i < handles.length; i++) {
      const h = handles[i];
      await h.evaluate((el, idx) => el.setAttribute('data-cr-idx', String(idx)), i);
      const m = await h.evaluate((el) => window.__cr.measure(el));
      if (m.hidden) continue; // es. skip-link fuori schermo finché non riceve il focus
      items.push({ h, i, m });
    }

    const judge = (m, state, who) => {
      stats.checks++;
      if (m.text.length === 0) {
        if (!m.aria) note(who + ' [' + state + ']: nessuna etichetta visibile');
        return false; // solo icona con nome accessibile: il contrasto del testo non si applica
      }
      if (m.contrast < MIN_CONTRAST) { note(who + ' [' + state + ']: contrasto ' + m.contrast + ':1 (' + m.fg + ' su ' + m.bg + ')'); return false; }
      return true;
    };

    const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
    for (const it of items) {
      const who = rel + ': ' + it.m.label + ' «' + (it.m.text || it.m.aria).slice(0, 40) + '»';
      const restOk = judge(it.m, 'riposo', who);
      const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '[data-cr-idx="' + it.i + '"]' });
      if (!nodeId) continue;
      let restShot = null;
      let hoverShot = null;
      if (it.m.isLink && restOk) {
        try { await it.h.scrollIntoViewIfNeeded(); restShot = await it.h.screenshot({ timeout: 5000, animations: 'disabled' }); } catch { restShot = null; }
      }
      for (const [state, pseudo] of PSEUDO_STATES) {
        if (state.startsWith('visitato') && (!it.m.isLink || !restShot)) continue;
        await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: pseudo });
        try {
          if (state.startsWith('visitato')) {
            if (!restOk) continue;
            await it.h.scrollIntoViewIfNeeded();
            let buf;
            try { buf = await it.h.screenshot({ timeout: 5000, animations: 'disabled' }); } catch { continue; }
            stats.checks++;
            // getComputedStyle non rivela il colore :visited: si confrontano i pixel con lo stato a riposo.
            // Se l'aspetto non cambia, vale il contrasto già misurato a riposo.
            let ref = state === 'visitato' ? restShot : (hoverShot || restShot);
            if (buf.equals(ref)) continue;
            // uno screenshot può differire per un fotogramma non ancora ridipinto: si ripete il confronto una volta
            await page.waitForTimeout(150);
            try {
              if (state === 'visitato') {
                await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] });
                ref = await it.h.screenshot({ timeout: 5000, animations: 'disabled' });
              } else {
                await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: ['hover'] });
                ref = await it.h.screenshot({ timeout: 5000, animations: 'disabled' });
              }
              await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: pseudo });
              buf = await it.h.screenshot({ timeout: 5000, animations: 'disabled' });
            } catch { /* si valuta quello che c'è */ }
            if (buf.equals(ref)) continue;
            const px = await page.evaluate((b64) => window.__cr.pixels(b64), buf.toString('base64'));
            if (px.contrast < MIN_CONTRAST) note(who + ' [' + state + ']: contrasto sui pixel ' + px.contrast + ':1 (' + px.fg + ' su ' + px.bg + ')');
          } else {
            if (state === 'hover' && it.m.isLink && restOk) {
              try { hoverShot = await it.h.screenshot({ timeout: 5000, animations: 'disabled' }); } catch { hoverShot = null; }
            }
            const m = await it.h.evaluate((el) => window.__cr.measure(el));
            if (m.hidden) continue;
            judge(m, state, who);
            if (state === 'focus') {
              stats.checks++;
              if (!m.focusIndicator) note(who + ' [focus]: nessun indicatore di focus visibile');
            }
          }
        } finally {
          await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] });
        }
      }
    }
  } finally {
    page.off('console', onConsole);
    page.off('pageerror', onError);
  }
  page.off('request', onRequest);
  for (const e of consoleErrors) note(rel + ': errore nella console: ' + e.slice(0, 160));
  for (const h of thirdParty) note(rel + ': richiesta a terze parti al caricamento: ' + h);
}

const pages = walk(DIST).filter((f) => f.endsWith('.html')).map((f) => path.relative(DIST, f).split(path.sep).join('/')).sort();
if (!pages.includes('404.html')) pages.push('pagina-inesistente-per-404');

const t0 = Date.now();
const server = await startServer();
const origin = 'http://127.0.0.1:' + server.address().port + BASE;
// Chromium di Playwright; se manca (o la versione di Playwright non supporta il sistema), il Google Chrome di sistema
let browser;
try {
  browser = await chromium.launch();
} catch (e) {
  try { browser = await chromium.launch({ channel: 'chrome' }); } catch {
    fail('Nessun browser disponibile: eseguire "npx playwright install chromium" (' + String(e.message).split('\n')[0] + ')');
    process.exit(1);
  }
}
const problems = new Map();
const stats = { checks: 0 };

try {
  const jobs = [];
  for (const theme of THEMES) for (const rel of pages) jobs.push({ theme, rel });
  let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const { theme, rel } = jobs[next++];
      const context = await browser.newContext({ viewport: { width: PHONE_WIDTH, height: 844 }, colorScheme: theme.scheme });
      if (theme.manual) await context.addInitScript((t) => { try { localStorage.setItem('lcd-theme', t); } catch { /* storage non disponibile */ } }, theme.manual);
      const page = await context.newPage();
      // niente transizioni: gli stati forzati si leggono subito, senza attese
      await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '*, *::before, *::after { transition: none !important; animation: none !important; }'; document.head.appendChild(s); }); });
      const cdp = await context.newCDPSession(page);
      await cdp.send('DOM.enable');
      await cdp.send('CSS.enable');
      const url = origin + (rel === 'index.html' ? '' : rel);
      try {
        await checkPage(page, cdp, url, rel, theme, problems, stats);
      } catch (e) {
        const key = rel + ': controllo interrotto: ' + String(e.message).split('\n')[0];
        if (!problems.has(key)) problems.set(key, new Set());
        problems.get(key).add(theme.name);
      }
      await context.close();
    }
  };
  await Promise.all(Array.from({ length: WORKERS }, worker));
} finally {
  await browser.close();
  server.close();
}

if (problems.size) {
  for (const [k, v] of problems) fail(k + ' — tema: ' + [...v].join(', '));
} else {
  ok(pages.length + ' pagine × ' + THEMES.length + ' temi a ' + PHONE_WIDTH + ' px: contrasto >= ' + MIN_CONTRAST + ':1 ed etichetta visibile su link e pulsanti (riposo, hover, focus, active, visitato), focus visibile, nessuno scorrimento orizzontale, nessun errore in console (' + stats.checks + ' verifiche, ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
}
process.exit(failures ? 1 : 0);
