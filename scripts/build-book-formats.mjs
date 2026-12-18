#!/usr/bin/env node
/**
 * Reproducibly generates:
 *  1. Online reading HTML pages under public/leggi/ (one per chapter/section + index)
 *  2. EPUB 3 edition at public/assets/la-confessione-di-dio.epub
 *  3. Self-hosted KaTeX CSS + woff2 fonts under public/assets/katex/
 *  4. Updated public/sitemap.xml listing home, privacy, PDF, EPUB, and every chapter page
 *
 * Source of truth: libro/main.tex and all \input{...} files under libro/.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import katex from 'katex';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const LIBRO_DIR = path.join(ROOT, 'libro');
const PUBLIC_DIR = path.join(ROOT, 'public');
const LEGGI_DIR = path.join(PUBLIC_DIR, 'leggi');
const KATEX_OUT = path.join(PUBLIC_DIR, 'assets', 'katex');
const BASE_URL = '/la-confessione-di-dio/';
const SITE_ORIGIN = 'https://linzialessandro.github.io';
const FULL_BASE = SITE_ORIGIN + BASE_URL;

// Known PDF page numbers from libro/.build/main.aux (373-page second edition, Dec 2026)
const FALLBACK_LABELS = {
  'lab:ladro': { num: '1', page: '12' },
  'lab:primariga': { num: '1', page: '22' },
  'lab:candela': { num: '3', page: '41' },
  'lab:salto': { num: '4', page: '65' },
  'lab:riga1': { num: '5', page: '82' },
  'lab:G': { num: '9', page: '142' },
  'lab:fiducia': { num: '13', page: '207' },
  'lem:diag': { num: 'A.7.2', page: '338' },
  'thm:g1': { num: 'A.8.2', page: '339' },
  'thm:g2': { num: 'A.11.2', page: '342' },
  'oss:omega': { num: 'A.11.3', page: '342' },
};

function loadLabels() {
  const labels = { ...FALLBACK_LABELS };
  const auxPath = path.join(LIBRO_DIR, '.build', 'main.aux');
  if (fs.existsSync(auxPath)) {
    const aux = fs.readFileSync(auxPath, 'utf8');
    for (const m of aux.matchAll(/\\newlabel\{([^}]+)\}\{\{([^}]*)\}\{([^}]*)\}/g)) {
      labels[m[1]] = { num: m[2], page: m[3] };
    }
  }
  return labels;
}

const SPEAKERS = {
  Dio: 'Dio',
  Prete: 'Don Michele',
  Sac: 'Ernesto',
  Voce: 'La voce',
  Giulia: 'Giulia',
  Bruno: 'Bruno',
  Irene: 'Irene',
  Lele: 'Lele',
  Nando: 'Nando',
  Lidia: 'Lidia',
  Matilde: 'Matilde',
  Aldo: 'Don Aldo',
  Vescovo: 'Il vescovo',
};

const KATEX_MACROS = {
  '\\gn': '\\ulcorner #1\\urcorner',
  '\\Prov': '\\operatorname{Prov}',
  '\\Con': '\\operatorname{Con}',
  '\\Dt': '\\mathsf{D}',
  '\\PA': '\\mathsf{PA}',
  '\\Q': '\\mathsf{Q}',
  '\\coloneqq': '\\mathrel{:=}',
};

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderMath(tex, displayMode, forEpub = false) {
  const cleaned = tex.trim();
  try {
    return katex.renderToString(cleaned, {
      displayMode,
      throwOnError: true,
      strict: 'ignore',
      output: forEpub ? 'mathml' : 'htmlAndMathml',
      macros: { ...KATEX_MACROS },
    });
  } catch (err) {
    throw new Error(`KaTeX error on "${cleaned}": ${err.message}`);
  }
}

/**
 * Parse main.tex to get the exact ordered list of sections and parts.
 */
function parseMainTex() {
  const mainSrc = fs.readFileSync(path.join(LIBRO_DIR, 'main.tex'), 'utf8');
  const items = [];
  let matter = 'front';
  let currentPart = null;
  let chapterNum = 0;

  for (const rawLine of mainSrc.split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('%')) continue;
    if (line === '\\frontmatter') { matter = 'front'; continue; }
    if (line === '\\mainmatter') { matter = 'main'; continue; }
    if (line === '\\backmatter') { matter = 'back'; currentPart = null; continue; }

    const partMatch = line.match(/^\\parte\{([^}]+)\}\{([^}]+)\}$/);
    if (partMatch) {
      currentPart = { label: partMatch[1], title: partMatch[2] };
      continue;
    }

    const inputMatch = line.match(/^\\input\{([^}]+)\}$/);
    if (inputMatch) {
      const rel = inputMatch[1];
      if (rel === 'frontmatter/frontespizio') continue; // title page handled separately
      const texPath = path.join(LIBRO_DIR, rel + '.tex');
      const tex = fs.readFileSync(texPath, 'utf8');
      const chMatch = tex.match(/\\chapter(\*?)\{([^}]+)\}/);
      const isNumbered = chMatch ? chMatch[1] !== '*' : false;
      if (isNumbered) chapterNum += 1;
      const rawTitle = (chMatch ? chMatch[2] : path.basename(rel))
        .replace(/\\\\\[[^\]]*\]\s*\\large\s*/g, ': ')
        .replace(/\\\\\s*/g, ': ')
        .replace(/\\large\s*/g, '')
        .trim();
      const slug = path.basename(rel).replace(/^0+/, (m) => m); // keep clean slug like 01-il-giorno-dei-morti
      items.push({
        rel,
        slug,
        texPath,
        tex,
        matter,
        part: currentPart,
        isNumbered,
        chapterNum: isNumbered ? chapterNum : null,
        title: rawTitle,
      });
    }
  }
  return items;
}

/**
 * Find matching closing brace starting right at '{'.
 */
function readBraced(str, startIdx) {
  if (str[startIdx] !== '{') return null;
  let depth = 0;
  for (let i = startIdx; i < str.length; i++) {
    if (str[i] === '\\' && i + 1 < str.length) {
      i++;
      continue;
    }
    if (str[i] === '{') depth++;
    else if (str[i] === '}') {
      depth--;
      if (depth === 0) {
        return { content: str.slice(startIdx + 1, i), end: i + 1 };
      }
    }
  }
  return null;
}

function readBracketed(str, startIdx) {
  if (str[startIdx] !== '[') return null;
  let depth = 0;
  for (let i = startIdx; i < str.length; i++) {
    if (str[i] === '\\' && i + 1 < str.length) { i++; continue; }
    if (str[i] === '[') depth++;
    else if (str[i] === ']') {
      depth--;
      if (depth === 0) return { content: str.slice(startIdx + 1, i), end: i + 1 };
    }
  }
  return null;
}

/**
 * Build label -> slug map so cross-references link directly to the right chapter page!
 */
function buildLabelLocations(items) {
  const loc = {};
  for (const item of items) {
    for (const m of item.tex.matchAll(/\\label\{([^}]+)\}/g)) {
      loc[m[1]] = item.slug;
    }
  }
  return loc;
}

/**
 * Convert inline LaTeX to HTML (handles math, \enquote, \emph, \cit, \url, \textsc, \pageref, \citapagina, \ref, \label, ~, --, ---).
 */
function convertInline(text, ctx, quoteDepth = 0) {
  let out = '';
  let i = 0;
  while (i < text.length) {
    // Inline math \( ... \)
    if (text.startsWith('\\(', i)) {
      const end = text.indexOf('\\)', i + 2);
      if (end !== -1) {
        out += renderMath(text.slice(i + 2, end), false, ctx.forEpub);
        i = end + 2;
        continue;
      }
    }
    // Display math \[ ... \]
    if (text.startsWith('\\[', i)) {
      const end = text.indexOf('\\]', i + 2);
      if (end !== -1) {
        out += `<div class="math-block">${renderMath(text.slice(i + 2, end), true, ctx.forEpub)}</div>`;
        i = end + 2;
        continue;
      }
    }
    // Inline $...$
    if (text[i] === '$' && text[i - 1] !== '\\') {
      const end = text.indexOf('$', i + 1);
      if (end !== -1) {
        out += renderMath(text.slice(i + 1, end), false, ctx.forEpub);
        i = end + 1;
        continue;
      }
    }
    // Commands
    if (text[i] === '\\') {
      if (text[i + 1] === '\\') {
        out += '<br />';
        i += 2;
        continue;
      }
      if (text[i + 1] === ' ' || text[i + 1] === ',') {
        out += text[i + 1] === ',' ? '&#8239;' : ' ';
        i += 2;
        continue;
      }
      if (['&', '%', '$', '#', '_', '{', '}'].includes(text[i + 1])) {
        out += escapeHtml(text[i + 1]);
        i += 2;
        continue;
      }
      const cmdMatch = text.slice(i + 1).match(/^([A-Za-z]+)/);
      if (cmdMatch) {
        const cmd = cmdMatch[1];
        let pos = i + 1 + cmd.length;
        if (cmd === 'enquote') {
          const arg = readBraced(text, pos);
          if (arg) {
            const inner = convertInline(arg.content, ctx, quoteDepth + 1);
            out += quoteDepth === 0 ? `«${inner}»` : `“${inner}”`;
            i = arg.end;
            continue;
          }
        }
        if (cmd === 'emph' || cmd === 'cit' || cmd === 'textit') {
          const arg = readBraced(text, pos);
          if (arg) {
            out += `<em>${convertInline(arg.content, ctx, quoteDepth)}</em>`;
            i = arg.end;
            continue;
          }
        }
        if (cmd === 'did') {
          const arg = readBraced(text, pos);
          if (arg) {
            out += `<em class="did-inline">(${convertInline(arg.content.trim(), ctx, quoteDepth)})</em>`;
            i = arg.end;
            continue;
          }
        }
        if (cmd === 'begin') {
          const envArg = readBraced(text, pos);
          if (envArg) {
            const envName = envArg.content.trim();
            const endTag = `\\end{${envName}}`;
            const endIdx = text.indexOf(endTag, envArg.end);
            if (endIdx !== -1) {
              let body = text.slice(envArg.end, endIdx);
              if (body.startsWith('[')) {
                const br = readBracketed(body, 0);
                if (br) body = body.slice(br.end);
              }
              if (envName === 'align*') {
                out += `<span class="math-block">${renderMath(`\\begin{aligned}${body.trim()}\\end{aligned}`, true, ctx.forEpub)}</span>`;
                i = endIdx + endTag.length;
                continue;
              }
              if (envName === 'enumerate' || envName === 'itemize') {
                const tag = envName === 'enumerate' ? 'ol' : 'ul';
                const parts = body.split(/\\item\b/).slice(1).map((p) => p.trim()).filter(Boolean);
                const lis = parts.map((p) => `<li>${convertInline(p, ctx, quoteDepth)}</li>`).join('');
                out += `<${tag} class="book-list">${lis}</${tag}>`;
                i = endIdx + endTag.length;
                continue;
              }
            }
          }
        }
        if (cmd === 'textsc') {
          const arg = readBraced(text, pos);
          if (arg) {
            out += `<span class="sc">${convertInline(arg.content, ctx, quoteDepth)}</span>`;
            i = arg.end;
            continue;
          }
        }
        if (cmd === 'url') {
          const arg = readBraced(text, pos);
          if (arg) {
            const u = arg.content.trim();
            const safe = escapeHtml(u);
            out += `<a href="${safe}" target="_blank" rel="noopener noreferrer">${safe}</a>`;
            i = arg.end;
            continue;
          }
        }
        if (cmd === 'label') {
          const arg = readBraced(text, pos);
          if (arg) {
            const id = escapeHtml(arg.content.trim().replace(/:/g, '-'));
            out += `<span id="${id}" class="anchor"></span>`;
            i = arg.end;
            continue;
          }
        }
        if (cmd === 'pageref') {
          const arg = readBraced(text, pos);
          if (arg) {
            const key = arg.content.trim();
            const page = ctx.labels[key]?.page ?? '?';
            const targetSlug = ctx.labelLoc[key];
            const id = key.replace(/:/g, '-');
            if (targetSlug) {
              const href = ctx.forEpub ? `${targetSlug}.xhtml#${id}` : `../${targetSlug}/#${id}`;
              out += `<a class="page-ref" href="${href}">${escapeHtml(page)}</a>`;
            } else {
              out += escapeHtml(page);
            }
            i = arg.end;
            continue;
          }
        }
        if (cmd === 'citapagina') {
          const a1 = readBraced(text, pos);
          const a2 = a1 ? readBraced(text, a1.end) : null;
          if (a1 && a2) {
            const key = a1.content.trim();
            const page = ctx.labels[key]?.page ?? '?';
            const targetSlug = ctx.labelLoc[key];
            const id = key.replace(/:/g, '-');
            const quote = convertInline(a2.content, ctx, quoteDepth + 1);
            if (targetSlug) {
              const href = ctx.forEpub ? `${targetSlug}.xhtml#${id}` : `../${targetSlug}/#${id}`;
              out += `<a class="page-ref" href="${href}">a pagina&#160;${escapeHtml(page)}</a>: «${quote}»`;
            } else {
              out += `a pagina&#160;${escapeHtml(page)}: «${quote}»`;
            }
            i = a2.end;
            continue;
          }
        }
        if (cmd === 'ref') {
          const arg = readBraced(text, pos);
          if (arg) {
            const key = arg.content.trim();
            const num = ctx.labels[key]?.num ?? key;
            const id = key.replace(/:/g, '-');
            out += `<a class="int-ref" href="#${escapeHtml(id)}">${escapeHtml(num)}</a>`;
            i = arg.end;
            continue;
          }
        }
        if (cmd === 'LaTeX') {
          out += 'LaTeX';
          i = pos;
          if (text[i] === '{' && text[i + 1] === '}') i += 2;
          continue;
        }
        if (cmd === 'dots') {
          out += '…';
          i = pos;
          continue;
        }
        if (cmd === 'textcopyright') {
          out += '©';
          i = pos;
          continue;
        }
        if (cmd === 'medskip' || cmd === 'noindent') {
          i = pos;
          continue;
        }
        throw new Error(`Unhandled inline LaTeX command \\${cmd} in ${ctx.slug}: ${text.slice(Math.max(0, i - 20), i + 40)}`);
      }
    }

    if (text[i] === '~') {
      out += '&#160;';
      i++;
      continue;
    }
    if (text.startsWith('---', i)) {
      out += '—';
      i += 3;
      continue;
    }
    if (text.startsWith('--', i)) {
      out += '–';
      i += 2;
      continue;
    }
    if (text[i] === '{' || text[i] === '}') {
      i++;
      continue;
    }
    out += escapeHtml(text[i]);
    i++;
  }
  return out;
}

/**
 * Convert a full .tex chapter/section file to semantic HTML body content.
 */
function convertTexBody(rawTex, ctx) {
  // Strip comments (unescaped %)
  const lines = rawTex.split('\n').map((l) => {
    let idx = -1;
    for (let k = 0; k < l.length; k++) {
      if (l[k] === '%' && l[k - 1] !== '\\') { idx = k; break; }
    }
    return idx === -1 ? l : l.slice(0, idx);
  });
  let src = lines.join('\n');

  // Remove header directives we handle from metadata
  src = src
    .replace(/\\chapter\*?\{[^}]*\}/g, '')
    .replace(/\\addcontentsline\{[^}]*\}\{[^}]*\}\{[^}]*\}/g, '')
    .replace(/\\markboth\{[^}]*\}\{[^}]*\}/g, '')
    .replace(/\\setcounter\{[^}]*\}\{[^}]*\}/g, '')
    .replace(/\\renewcommand\{\\thesection\}\{[^}]*\}/g, '')
    .trim();

  const out = [];
  let i = 0;
  let sectionCounter = 0;
  let theoremCounter = 0;

  const isAppendice = ctx.slug === 'appendice';

  function flushParagraph(buf) {
    const trimmed = buf.trim();
    if (!trimmed) return;
    out.push(`<p>${convertInline(trimmed, ctx)}</p>`);
  }

  let paraBuf = '';

  while (i < src.length) {
    // Skip leading whitespace between blocks
    if (!paraBuf && /\s/.test(src[i])) {
      i++;
      continue;
    }

    // Check for blank line -> flush paragraph
    if (src[i] === '\n' && src[i + 1] === '\n') {
      flushParagraph(paraBuf);
      paraBuf = '';
      while (src[i] === '\n' || src[i] === ' ' || src[i] === '\t') i++;
      continue;
    }

    // Block-level commands starting with backslash
    if (src[i] === '\\') {
      const m = src.slice(i + 1).match(/^([A-Za-z]+)(\*?)/);
      if (m) {
        const cmd = m[1];
        const star = m[2] === '*';
        const afterCmd = i + 1 + cmd.length + (star ? 1 : 0);

        // Speaker dialogue macros
        if (SPEAKERS[cmd]) {
          flushParagraph(paraBuf); paraBuf = '';
          const arg = readBraced(src, afterCmd);
          if (arg) {
            out.push(`<p class="battuta"><span class="speaker">${escapeHtml(SPEAKERS[cmd])}.</span> ${convertInline(arg.content.trim(), ctx)}</p>`);
            i = arg.end;
            continue;
          }
        }
        if (cmd === 'battuta') {
          flushParagraph(paraBuf); paraBuf = '';
          const a1 = readBraced(src, afterCmd);
          const a2 = a1 ? readBraced(src, a1.end) : null;
          if (a1 && a2) {
            out.push(`<p class="battuta"><span class="speaker">${convertInline(a1.content.trim(), ctx)}.</span> ${convertInline(a2.content.trim(), ctx)}</p>`);
            i = a2.end;
            continue;
          }
        }
        if (cmd === 'did') {
          flushParagraph(paraBuf); paraBuf = '';
          const arg = readBraced(src, afterCmd);
          if (arg) {
            out.push(`<p class="did">${convertInline(arg.content.trim(), ctx)}</p>`);
            i = arg.end;
            continue;
          }
        }
        if (cmd === 'notte') {
          flushParagraph(paraBuf); paraBuf = '';
          const arg = readBraced(src, afterCmd);
          if (arg) {
            out.push(`<h2 class="scene">${convertInline(arg.content.trim(), ctx)}</h2>`);
            i = arg.end;
            continue;
          }
        }
        if (cmd === 'section') {
          flushParagraph(paraBuf); paraBuf = '';
          const arg = readBraced(src, afterCmd);
          if (arg) {
            let prefix = '';
            let secId = '';
            if (!star) {
              sectionCounter++;
              theoremCounter = 0;
              prefix = isAppendice ? `A.${sectionCounter} &#160;` : `${sectionCounter}. &#160;`;
              secId = isAppendice ? ` id="a-${sectionCounter}"` : '';
            }
            out.push(`<h2 class="section-heading"${secId}>${prefix}${convertInline(arg.content.trim(), ctx)}</h2>`);
            i = arg.end;
            continue;
          }
        }
        if (cmd === 'medskip') {
          flushParagraph(paraBuf); paraBuf = '';
          out.push('<hr class="scene-break" />');
          i = afterCmd;
          continue;
        }
        if (cmd === 'begin') {
          const envArg = readBraced(src, afterCmd);
          if (envArg) {
            const envName = envArg.content.trim();
            const endTag = `\\end{${envName}}`;
            const endIdx = src.indexOf(endTag, envArg.end);
            if (endIdx === -1) throw new Error(`Unclosed \\begin{${envName}} in ${ctx.slug}`);
            flushParagraph(paraBuf); paraBuf = '';
            let body = src.slice(envArg.end, endIdx);
            i = endIdx + endTag.length;

            // Optional bracket arg after \begin{env}[...]
            let opt = null;
            if (body.startsWith('[')) {
              const br = readBracketed(body, 0);
              if (br) {
                opt = br.content.trim();
                body = body.slice(br.end);
              }
            }

            if (envName === 'center') {
              out.push(`<p class="centered">${convertInline(body.trim(), ctx)}</p>`);
              continue;
            }
            if (envName === 'flushright') {
              out.push(`<p class="signature">${convertInline(body.trim(), ctx)}</p>`);
              continue;
            }
            if (envName === 'align*') {
              const mathHtml = renderMath(`\\begin{aligned}${body.trim()}\\end{aligned}`, true, ctx.forEpub);
              out.push(`<div class="math-block">${mathHtml}</div>`);
              continue;
            }
            if (envName === 'enumerate' || envName === 'itemize') {
              const tag = envName === 'enumerate' ? 'ol' : 'ul';
              const parts = body.split(/\\item\b/).slice(1).map((p) => p.trim()).filter(Boolean);
              const lis = parts.map((p) => `<li>${convertInline(p, ctx)}</li>`).join('\n');
              out.push(`<${tag} class="book-list">${lis}</${tag}>`);
              continue;
            }
            if (envName === 'description') {
              const itemsHtml = [];
              const re = /\\item\[([^\]]*)\]([\s\S]*?)(?=\\item\[|$)/g;
              let dm;
              while ((dm = re.exec(body)) !== null) {
                itemsHtml.push(`<dt>${convertInline(dm[1].trim(), ctx)}</dt><dd>${convertInline(dm[2].trim(), ctx)}</dd>`);
              }
              out.push(`<dl class="book-dl">${itemsHtml.join('\n')}</dl>`);
              continue;
            }
            if (envName === 'thebibliography') {
              // Strip leading {99}
              body = body.replace(/^\s*\{[^}]*\}/, '');
              // Handle internal \section*{...} inside bibliography
              const bibBlocks = [];
              const segments = body.split(/(\\section\*?\{[^}]*\})/);
              for (const seg of segments) {
                const sm = seg.match(/^\\section\*?\{([^}]*)\}$/);
                if (sm) {
                  bibBlocks.push(`<h2 class="section-heading">${convertInline(sm[1], ctx)}</h2>`);
                  continue;
                }
                const entries = seg.split(/\\bibitem\{[^}]*\}/).slice(1).map((e) => e.trim()).filter(Boolean);
                if (entries.length) {
                  bibBlocks.push('<ul class="bib-list">' + entries.map((e) => `<li>${convertInline(e, ctx)}</li>`).join('\n') + '</ul>');
                }
              }
              out.push(bibBlocks.join('\n'));
              continue;
            }
            if (['teorema', 'lemma', 'corollario', 'definizione', 'osservazione'].includes(envName)) {
              theoremCounter++;
              const labelNames = {
                teorema: 'Teorema',
                lemma: 'Lemma',
                corollario: 'Corollario',
                definizione: 'Definizione',
                osservazione: 'Osservazione',
              };
              const numStr = isAppendice ? `A.${sectionCounter}.${theoremCounter}` : `${theoremCounter}`;
              let idAttr = '';
              const lm = body.match(/\\label\{([^}]+)\}/);
              if (lm) {
                idAttr = ` id="${escapeHtml(lm[1].replace(/:/g, '-'))}"`;
                body = body.replace(lm[0], '');
              }
              const optHtml = opt ? ` (${convertInline(opt, ctx)})` : '';
              const isItalic = ['teorema', 'lemma', 'corollario'].includes(envName);
              const innerParas = body.trim().split(/\n\s*\n/).map((p) => { const h = convertInline(p.trim(), ctx); return (h.includes('<ol ') || h.includes('<ul ') || h.includes('<div ')) ? `<div>${h}</div>` : `<p>${h}</p>`; }).join('\n');
              out.push(`<div class="theorem ${isItalic ? 'theorem-em' : 'theorem-def'}"${idAttr}><p class="theorem-head"><span class="sc">${labelNames[envName]} ${numStr}${optHtml}.</span></p>${innerParas}</div>`);
              continue;
            }
            if (envName === 'proof') {
              const innerParas = body.trim().split(/\n\s*\n/).map((p) => convertInline(p.trim(), ctx));
              const last = innerParas.pop() ?? '';
              const htmlParas = [
                ...innerParas.map((p) => `<p>${p}</p>`),
                `<p>${last} <span class="qed" aria-label="Fine dimostrazione">□</span></p>`,
              ].join('\n');
              out.push(`<div class="proof"><p class="proof-head"><em>Dimostrazione.</em></p>${htmlParas}</div>`);
              continue;
            }
            throw new Error(`Unhandled environment ${envName} in ${ctx.slug}`);
          }
        }
      }
      // Display math \[ ... \] at block level
      if (src.startsWith('\\[', i)) {
        const end = src.indexOf('\\]', i + 2);
        if (end !== -1) {
          flushParagraph(paraBuf); paraBuf = '';
          out.push(`<div class="math-block">${renderMath(src.slice(i + 2, end), true, ctx.forEpub)}</div>`);
          i = end + 2;
          continue;
        }
      }
    }

    paraBuf += src[i];
    i++;
  }
  flushParagraph(paraBuf);

  return out.join('\n');
}

function getDisplayTitle(item) {
  if (item.isNumbered) {
    return `Capitolo ${item.chapterNum}. ${item.title}`;
  }
  return item.title;
}

function renderReaderCss() {
  return `/* Lettore online — La Confessione di Dio */
:root {
  --bg-page: #ECEEEB;
  --bg-surface: #F7F8F6;
  --bg-bar: rgba(236, 238, 235, 0.92);
  --ink: #181D1F;
  --ink-muted: #4A5559;
  --accent: #7A2E2E;
  --accent-brass: #8F6F36;
  --border: rgba(24, 29, 31, 0.12);
  --serif: 'Cormorant Garamond', Georgia, 'Times New Roman', serif;
  --sans: 'Inter', system-ui, -apple-system, sans-serif;
}
:root[data-theme="dark"] {
  --bg-page: #121618;
  --bg-surface: #181D20;
  --bg-bar: rgba(18, 22, 24, 0.92);
  --ink: #E7E9E4;
  --ink-muted: #A3AEB2;
  --accent: #D4B77A;
  --accent-brass: #D4B77A;
  --border: rgba(231, 233, 228, 0.12);
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --bg-page: #121618;
    --bg-surface: #181D20;
    --bg-bar: rgba(18, 22, 24, 0.92);
    --ink: #E7E9E4;
    --ink-muted: #A3AEB2;
    --accent: #D4B77A;
    --accent-brass: #D4B77A;
    --border: rgba(231, 233, 228, 0.12);
  }
}
*, *::before, *::after { box-sizing: border-box; }
html { font-size: 16px; scroll-behavior: smooth; }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
body {
  margin: 0;
  background: var(--bg-page);
  color: var(--ink);
  font-family: var(--serif);
  line-height: 1.72;
  -webkit-font-smoothing: antialiased;
}
.skip-link {
  position: absolute; left: -9999px; top: 0;
  background: var(--ink); color: var(--bg-surface);
  padding: 0.6rem 1rem; font-family: var(--sans); font-size: 0.875rem; z-index: 100;
}
.skip-link:focus { left: 0.75rem; top: 0.75rem; }
.topbar {
  position: sticky; top: 0; z-index: 20;
  background: var(--bg-bar);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--border);
  font-family: var(--sans);
  font-size: 0.875rem;
}
.topbar-inner {
  max-width: 52rem; margin: 0 auto; padding: 0.65rem 1.25rem;
  display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap;
}
.topbar a { color: var(--ink); text-decoration: none; }
.topbar a:hover, .topbar a:focus-visible { color: var(--accent); text-decoration: underline; }
.topbar-nav { display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; }
.topbar-nav a, .topbar-brand { display: inline-flex; align-items: center; min-height: 44px; min-width: 44px; justify-content: center; }
.topbar-brand { justify-content: flex-start; }
.topbar-brand { font-family: var(--serif); font-size: 1.1rem; font-weight: 600; }
.theme-btn {
  min-height: 44px;
  font-family: var(--sans); font-size: 0.8125rem;
  background: transparent; color: var(--ink);
  border: 1px solid var(--border); border-radius: 4px;
  padding: 0.3rem 0.65rem; cursor: pointer;
}
.theme-btn:hover, .theme-btn:focus-visible { border-color: var(--accent); color: var(--accent); }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

.reader-sheet {
  max-width: 44rem;
  margin: 2rem auto 3rem;
  padding: 2.75rem clamp(1.25rem, 5vw, 3.5rem) 3.5rem;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 4px;
}
.chapter-header { text-align: center; margin-bottom: 2.5rem; padding-bottom: 1.75rem; border-bottom: 1px solid var(--border); }
.chapter-part { font-family: var(--sans); font-size: 0.8125rem; color: var(--ink-muted); margin: 0 0 0.5rem; }
.chapter-kicker { font-variant-caps: small-caps; font-size: 1.1rem; letter-spacing: 0.06em; color: var(--accent); margin: 0 0 0.35rem; }
.chapter-header h1 { font-size: clamp(1.85rem, 4.5vw, 2.55rem); font-weight: 500; line-height: 1.15; margin: 0; }

.chapter-body { font-size: clamp(1.18rem, 2.3vw, 1.3rem); }
.chapter-body p { margin: 0 0 0.85rem; }
.chapter-body p.battuta { padding-left: 1.35rem; text-indent: -1.35rem; margin-bottom: 0.65rem; }
.chapter-body .speaker { font-variant-caps: small-caps; font-weight: 600; letter-spacing: 0.02em; margin-right: 0.25rem; color: var(--ink); }
.chapter-body p.did { text-align: center; font-style: italic; color: var(--ink-muted); margin: 1.35rem auto; max-width: 34rem; font-size: 0.94em; }
.chapter-body h2.scene, .chapter-body h2.section-heading {
  font-size: 1.35rem; font-weight: 600; text-align: center;
  margin: 2.4rem 0 1.2rem; color: var(--accent); font-variant-caps: small-caps; letter-spacing: 0.03em;
}
.chapter-body hr.scene-break { border: 0; border-top: 1px solid var(--border); width: 4rem; margin: 1.75rem auto; }
.chapter-body .signature { text-align: right; font-style: italic; margin-top: 1.75rem; }
.chapter-body .sc { font-variant-caps: small-caps; }
.chapter-body a { color: var(--accent); text-decoration: underline; text-underline-offset: 2px; }
.chapter-body .book-list { padding-left: 1.5rem; margin: 0.75rem 0 1.25rem; }
.chapter-body .book-list li { margin-bottom: 0.45rem; }
.chapter-body .book-dl dt { font-variant-caps: small-caps; font-weight: 600; margin-top: 1rem; color: var(--accent); }
.chapter-body .book-dl dd { margin: 0.2rem 0 0.75rem 1.2rem; }
.chapter-body .bib-list { list-style: none; padding-left: 0; }
.chapter-body .bib-list li { padding-left: 1.5rem; text-indent: -1.5rem; margin-bottom: 0.85rem; word-break: break-word; }
.chapter-body .theorem {
  margin: 1.4rem 0; padding: 1rem 1.25rem;
  border-left: 3px solid var(--accent); background: rgba(122, 46, 46, 0.04);
}
:root[data-theme="dark"] .chapter-body .theorem { background: rgba(212, 183, 122, 0.05); }
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) .chapter-body .theorem { background: rgba(212, 183, 122, 0.05); }
}
.chapter-body .theorem-em > p:not(.theorem-head) { font-style: italic; }
.chapter-body .theorem-head, .chapter-body .proof-head { margin-bottom: 0.4rem; }
.chapter-body .proof { margin: 1rem 0 1.5rem; padding-left: 1rem; border-left: 1px solid var(--border); }
.chapter-body .qed { float: right; color: var(--ink-muted); }
/* display: block anche per gli ambienti align* generati come <span>: su un elemento inline
   overflow-x non si applica e la formula larga allarga tutta la pagina sul telefono. */
.chapter-body .math-block { display: block; overflow-x: auto; padding: 0.65rem 0; text-align: center; }
.chapter-body .katex { font-size: 1.02em; }

.chapter-nav {
  margin-top: 3rem; padding-top: 1.5rem; border-top: 1px solid var(--border);
  display: grid; grid-template-columns: 1fr auto 1fr; gap: 0.75rem; align-items: center;
  font-family: var(--sans); font-size: 0.875rem;
}
/* Aree di tocco di almeno 44 px per i link di navigazione (prima alti 17 px). */
.chapter-nav a { color: var(--accent); text-decoration: none; display: inline-flex; align-items: center; min-height: 44px; padding: 0 0.25rem; }
.chapter-nav .nav-next a { justify-content: flex-end; }
.chapter-nav a:hover, .chapter-nav a:focus-visible { text-decoration: underline; }
.chapter-nav .nav-next { text-align: right; }
.chapter-nav .nav-toc { text-align: center; color: var(--ink-muted); }

.toc-group { margin: 2rem 0; }
.toc-group h2 { font-size: 1.25rem; font-variant-caps: small-caps; color: var(--accent); border-bottom: 1px solid var(--border); padding-bottom: 0.35rem; margin-bottom: 0.85rem; }
.toc-list { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.45rem; }
.toc-list a {
  display: flex; justify-content: space-between; gap: 1rem; align-items: baseline;
  padding: 0.45rem 0.6rem; border-radius: 4px; text-decoration: none; color: var(--ink);
  font-size: 1.15rem;
}
.toc-list a:hover, .toc-list a:focus-visible { background: rgba(122, 46, 46, 0.06); color: var(--accent); }
.toc-num { font-family: var(--sans); font-size: 0.8rem; color: var(--ink-muted); flex-shrink: 0; }

.reader-footer {
  max-width: 44rem; margin: 0 auto 3rem; padding: 0 1.25rem;
  font-family: var(--sans); font-size: 0.8125rem; color: var(--ink-muted);
  display: flex; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem;
}
.reader-footer a { color: var(--ink-muted); text-decoration: underline; display: inline-flex; align-items: center; min-height: 44px; padding: 0 0.2rem; }
@media (max-width: 600px) {
  .reader-sheet { margin: 0; border-left: 0; border-right: 0; border-radius: 0; padding: 1.75rem 1.1rem 2.5rem; }
  .chapter-nav { grid-template-columns: 1fr; text-align: center; }
  .chapter-nav .nav-next { text-align: center; }
  .chapter-nav a { justify-content: center; }
}
`;
}

const THEME_SCRIPT = `<script>(function(){var r=document.documentElement,k='lcd-theme',s=localStorage.getItem(k);if(s==='dark'||s==='light')r.setAttribute('data-theme',s);window.__toggleTheme=function(){var cur=r.getAttribute('data-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');var nxt=cur==='dark'?'light':'dark';r.setAttribute('data-theme',nxt);localStorage.setItem(k,nxt);var b=document.getElementById('theme-toggle');if(b)b.textContent=nxt==='dark'?'Tema chiaro':'Tema scuro';};document.addEventListener('DOMContentLoaded',function(){var b=document.getElementById('theme-toggle');if(!b)return;var cur=r.getAttribute('data-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');b.textContent=cur==='dark'?'Tema chiaro':'Tema scuro';b.addEventListener('click',window.__toggleTheme);});})();</script>`;

function renderFontsCssForReader(depthPrefix) {
  return `@font-face{font-family:'Cormorant Garamond';font-style:normal;font-weight:400 600;font-display:swap;src:url('${depthPrefix}assets/fonts/cormorant-garamond-latin-normal.woff2') format('woff2');}
@font-face{font-family:'Cormorant Garamond';font-style:italic;font-weight:400 600;font-display:swap;src:url('${depthPrefix}assets/fonts/cormorant-garamond-latin-italic.woff2') format('woff2');}
@font-face{font-family:'Inter';font-style:normal;font-weight:400 600;font-display:swap;src:url('${depthPrefix}assets/fonts/inter-latin-normal.woff2') format('woff2');}`;
}

function renderHtmlPage({ title, description, canonicalPath, depthPrefix, bodyHtml, includeKatex }) {
  const canonical = FULL_BASE + canonicalPath;
  return `<!doctype html>
<html lang="it">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="theme-color" content="#161B1D" />
  <link rel="icon" href="${depthPrefix}favicon.svg" type="image/svg+xml" />
  <link rel="icon" href="${depthPrefix}assets/favicon.png" type="image/png" />
  <link rel="icon" href="${depthPrefix}favicon.ico" sizes="any" />
  <link rel="apple-touch-icon" href="${depthPrefix}apple-touch-icon.png" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${escapeHtml(canonical)}" />
  <meta property="og:site_name" content="La Confessione di Dio" />
  <meta property="og:locale" content="it_IT" />
  <meta property="og:type" content="article" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${escapeHtml(canonical)}" />
  <meta property="og:image" content="${FULL_BASE}assets/og-image.jpg" />
  <style>${renderFontsCssForReader(depthPrefix)}</style>
  ${includeKatex ? `<link rel="stylesheet" href="${depthPrefix}assets/katex/katex.min.css" />` : ''}
  <link rel="stylesheet" href="${depthPrefix}assets/reader.css" />
  ${THEME_SCRIPT}
</head>
<body>
  <a class="skip-link" href="#testo">Vai al testo</a>
  <header class="topbar">
    <div class="topbar-inner">
      <a class="topbar-brand" href="${depthPrefix}">La Confessione di Dio</a>
      <nav class="topbar-nav" aria-label="Navigazione del lettore">
        <a href="${depthPrefix}leggi/">Indice</a>
        <a href="${depthPrefix}assets/la-confessione-di-dio.pdf" download>PDF</a>
        <a href="${depthPrefix}assets/la-confessione-di-dio.epub" download>EPUB</a>
        <button type="button" class="theme-btn" id="theme-toggle">Tema scuro</button>
      </nav>
    </div>
  </header>
  <main id="testo" class="reader-sheet">
    ${bodyHtml}
  </main>
  <footer class="reader-footer">
    <span>© 2026 Alessandro Linzi · Licenza CC BY-NC 4.0</span>
    <span><a href="${depthPrefix}">Torna alla home</a> · <a href="${depthPrefix}privacy.html">Privacy</a></span>
  </footer>
</body>
</html>
`;
}

function buildEpub(items, labelLoc, labels) {
  const tmpDir = path.join(ROOT, '.epub-build');
  fs.rmSync(tmpDir, { recursive: true, force: true });
  fs.mkdirSync(path.join(tmpDir, 'META-INF'), { recursive: true });
  fs.mkdirSync(path.join(tmpDir, 'OEBPS', 'styles'), { recursive: true });
  fs.mkdirSync(path.join(tmpDir, 'OEBPS', 'images'), { recursive: true });

  fs.writeFileSync(path.join(tmpDir, 'mimetype'), 'application/epub+zip', 'utf8');

  fs.writeFileSync(
    path.join(tmpDir, 'META-INF', 'container.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>
`
  );

  // Convert public/assets/cover.webp to JPEG for maximum EPUB reader compatibility
  const coverJpgPath = path.join(tmpDir, 'OEBPS', 'images', 'cover.jpg');
  execFileSync('python3', [
    '-c',
    `from PIL import Image; Image.open('${path.join(PUBLIC_DIR, 'assets', 'cover.webp')}').convert('RGB').save('${coverJpgPath}', 'JPEG', quality=88, optimize=True)`,
  ]);

  fs.writeFileSync(
    path.join(tmpDir, 'OEBPS', 'styles', 'book.css'),
    `body { font-family: Georgia, serif; line-height: 1.65; margin: 1em; }
h1 { text-align: center; font-weight: normal; margin: 1.5em 0 1em; font-size: 1.6em; }
h2.scene, h2.section-heading { text-align: center; font-size: 1.15em; margin: 1.6em 0 0.8em; font-variant: small-caps; }
p { margin: 0 0 0.6em; text-align: left; }
p.battuta { padding-left: 1.2em; text-indent: -1.2em; margin-bottom: 0.45em; }
.speaker, .sc { font-variant: small-caps; font-weight: bold; }
p.did { text-align: center; font-style: italic; margin: 1em auto; font-size: 0.94em; }
.signature { text-align: right; font-style: italic; margin-top: 1.4em; }
.theorem { margin: 1em 0; padding: 0.6em 0.9em; border-left: 2px solid #7A2E2E; }
.theorem-em > p:not(.theorem-head) { font-style: italic; }
.proof { margin: 0.8em 0 1.2em; padding-left: 0.8em; border-left: 1px solid #999; }
.qed { float: right; }
.math-block { text-align: center; margin: 0.8em 0; }
.book-dl dt { font-variant: small-caps; font-weight: bold; margin-top: 0.8em; }
.book-dl dd { margin: 0.2em 0 0.6em 1em; }
.bib-list { list-style: none; padding-left: 0; }
.bib-list li { padding-left: 1.2em; text-indent: -1.2em; margin-bottom: 0.6em; }
hr.scene-break { border: 0; border-top: 1px solid #999; width: 3em; margin: 1.2em auto; }
.cover-page { text-align: center; margin: 0; padding: 0; }
.cover-page img { max-width: 100%; height: auto; }
`
  );

  // Cover XHTML
  fs.writeFileSync(
    path.join(tmpDir, 'OEBPS', 'cover.xhtml'),
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="it" lang="it">
<head><title>Copertina</title><link rel="stylesheet" type="text/css" href="styles/book.css"/></head>
<body class="cover-page"><img src="images/cover.jpg" alt="Copertina de La Confessione di Dio di Alessandro Linzi"/></body>
</html>
`
  );

  // Title page XHTML
  fs.writeFileSync(
    path.join(tmpDir, 'OEBPS', 'frontespizio.xhtml'),
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="it" lang="it">
<head><title>La confessione di Dio</title><link rel="stylesheet" type="text/css" href="styles/book.css"/></head>
<body>
  <div style="text-align:center; margin-top: 3em;">
    <h1>La confessione di Dio</h1>
    <p style="text-align:center; font-style:italic;">Un anno a Pieve Sorda, in dialogo</p>
    <p style="text-align:center; margin-top: 2em;">Alessandro Linzi</p>
    <p style="text-align:center; margin-top: 3em; font-size:0.9em;">Seconda edizione, dicembre 2026</p>
    <p style="text-align:center; font-size:0.85em;">© 2026 Alessandro Linzi · Licenza CC BY-NC 4.0</p>
  </div>
</body>
</html>
`
  );

  const manifestItems = [
    '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>',
    '<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>',
    '<item id="css" href="styles/book.css" media-type="text/css"/>',
    '<item id="cover-img" href="images/cover.jpg" media-type="image/jpeg" properties="cover-image"/>',
    '<item id="cover" href="cover.xhtml" media-type="application/xhtml+xml"/>',
    '<item id="frontespizio" href="frontespizio.xhtml" media-type="application/xhtml+xml"/>',
  ];
  const spineItems = [
    '<itemref idref="cover" linear="no"/>',
    '<itemref idref="frontespizio"/>',
  ];
  const navEntries = [];
  const ncxPoints = [];

  for (let idx = 0; idx < items.length; idx++) {
    const item = items[idx];
    const body = convertTexBody(item.tex, { slug: item.slug, labels, labelLoc, forEpub: true });
    const hasMath = body.includes('<math');
    const dispTitle = getDisplayTitle(item);
    const xhtml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="it" lang="it">
<head>
  <title>${escapeHtml(dispTitle)}</title>
  <link rel="stylesheet" type="text/css" href="styles/book.css"/>
</head>
<body>
  <section>
    ${item.part && item.isNumbered && (idx === 0 || items[idx - 1].part?.label !== item.part.label) ? `<p class="did">${escapeHtml(item.part.label)} — ${escapeHtml(item.part.title)}</p>` : ''}
    <h1>${escapeHtml(dispTitle)}</h1>
    ${body}
  </section>
</body>
</html>
`;
    const fname = `${item.slug}.xhtml`;
    fs.writeFileSync(path.join(tmpDir, 'OEBPS', fname), xhtml, 'utf8');
    const id = `sec-${idx + 1}`;
    manifestItems.push(`<item id="${id}" href="${fname}" media-type="application/xhtml+xml"${hasMath ? ' properties="mathml"' : ''}/>`);
    spineItems.push(`<itemref idref="${id}"/>`);
    navEntries.push(`<li><a href="${fname}">${escapeHtml(dispTitle)}</a></li>`);
    ncxPoints.push(`<navPoint id="np-${idx + 1}" playOrder="${idx + 1}"><navLabel><text>${escapeHtml(dispTitle)}</text></navLabel><content src="${fname}"/></navPoint>`);
  }

  fs.writeFileSync(
    path.join(tmpDir, 'OEBPS', 'nav.xhtml'),
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="it" lang="it">
<head><title>Indice</title><link rel="stylesheet" type="text/css" href="styles/book.css"/></head>
<body>
  <nav epub:type="toc" id="toc">
    <h1>Indice</h1>
    <ol>
      ${navEntries.join('\n      ')}
    </ol>
  </nav>
</body>
</html>
`
  );

  fs.writeFileSync(
    path.join(tmpDir, 'OEBPS', 'toc.ncx'),
    `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="urn:uuid:7f8a3e1c-4c3e-4f1e-9b2a-202612130002"/>
    <meta name="dtb:depth" content="1"/>
  </head>
  <docTitle><text>La Confessione di Dio</text></docTitle>
  <navMap>
    ${ncxPoints.join('\n    ')}
  </navMap>
</ncx>
`
  );

  fs.writeFileSync(
    path.join(tmpDir, 'OEBPS', 'content.opf'),
    `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="pub-id" xml:lang="it">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="pub-id">urn:uuid:7f8a3e1c-4c3e-4f1e-9b2a-202612130002</dc:identifier>
    <dc:title>La Confessione di Dio</dc:title>
    <dc:creator>Alessandro Linzi</dc:creator>
    <dc:language>it</dc:language>
    <dc:description>Un anno a Pieve Sorda, in dialogo: Dio è tutto ciò che è stato detto o scritto su di lui, un sistema formale incompleto davanti ai teoremi di Gödel.</dc:description>
    <dc:rights>CC BY-NC 4.0 (https://creativecommons.org/licenses/by-nc/4.0/)</dc:rights>
    <dc:date>2026-12-13</dc:date>
    <meta property="dcterms:modified">2026-12-18T12:00:00Z</meta>
    <meta name="cover" content="cover-img"/>
  </metadata>
  <manifest>
    ${manifestItems.join('\n    ')}
  </manifest>
  <spine toc="ncx">
    ${spineItems.join('\n    ')}
  </spine>
</package>
`
  );

  const outEpub = path.join(PUBLIC_DIR, 'assets', 'la-confessione-di-dio.epub');
  execFileSync('python3', [
    '-c',
    `
import os, zipfile
from datetime import datetime, timezone
root = '${tmpDir}'
out = '${outEpub}'
# Deterministic archive: fixed entry timestamps (SOURCE_DATE_EPOCH if set, else 2026-12-18T12:00:00Z,
# the dcterms:modified value) and fixed permissions, so identical sources give identical bytes.
epoch = int(os.environ.get('SOURCE_DATE_EPOCH') or '1797595200')
stamp_utc = datetime.fromtimestamp(max(epoch, 315532800), timezone.utc)  # ZIP dates start in 1980
stamp = stamp_utc.timetuple()[:6]
def add(zf, full, rel, compress):
    info = zipfile.ZipInfo(rel, date_time=stamp)
    info.compress_type = compress
    info.create_system = 3
    info.external_attr = 0o100644 << 16
    with open(full, 'rb') as f:
        zf.writestr(info, f.read(), compress_type=compress)
with zipfile.ZipFile(out, 'w') as zf:
    add(zf, os.path.join(root, 'mimetype'), 'mimetype', zipfile.ZIP_STORED)
    for folder, _, files in sorted(os.walk(root)):
        for fn in sorted(files):
            full = os.path.join(folder, fn)
            rel = os.path.relpath(full, root)
            if rel == 'mimetype': continue
            add(zf, full, rel, zipfile.ZIP_DEFLATED)
`,
  ]);

  fs.rmSync(tmpDir, { recursive: true, force: true });
  return outEpub;
}

function main() {
  const labels = loadLabels();
  const items = parseMainTex();
  const labelLoc = buildLabelLocations(items);

  // Copy self-hosted KaTeX assets + serif/sans fonts for reader pages
  fs.rmSync(KATEX_OUT, { recursive: true, force: true });
  fs.mkdirSync(path.join(KATEX_OUT, 'fonts'), { recursive: true });
  const katexDist = path.join(ROOT, 'node_modules', 'katex', 'dist');
  fs.copyFileSync(path.join(katexDist, 'katex.min.css'), path.join(KATEX_OUT, 'katex.min.css'));
  for (const fn of fs.readdirSync(path.join(katexDist, 'fonts'))) {
    if (fn.endsWith('.woff2')) {
      fs.copyFileSync(path.join(katexDist, 'fonts', fn), path.join(KATEX_OUT, 'fonts', fn));
    }
  }

  // Copy Latin WOFF2 fonts to public/assets/fonts so standalone reader pages share self-hosted fonts
  const pubFonts = path.join(PUBLIC_DIR, 'assets', 'fonts');
  fs.mkdirSync(pubFonts, { recursive: true });
  for (const fn of [
    'cormorant-garamond-latin-normal.woff2',
    'cormorant-garamond-latin-italic.woff2',
    'inter-latin-normal.woff2',
  ]) {
    fs.copyFileSync(path.join(ROOT, 'src', 'assets', 'fonts', fn), path.join(pubFonts, fn));
  }

  fs.writeFileSync(path.join(PUBLIC_DIR, 'assets', 'reader.css'), renderReaderCss(), 'utf8');

  // Generate online reading pages under public/leggi/
  fs.rmSync(LEGGI_DIR, { recursive: true, force: true });
  fs.mkdirSync(LEGGI_DIR, { recursive: true });

  const sitemapUrls = [
    { loc: FULL_BASE, lastmod: '2026-12-18' },
    { loc: FULL_BASE + 'leggi/', lastmod: '2026-12-18' },
    { loc: FULL_BASE + 'assets/la-confessione-di-dio.pdf' },
    { loc: FULL_BASE + 'assets/la-confessione-di-dio.epub' },
    { loc: FULL_BASE + 'privacy.html', lastmod: '2026-12-18' },
  ];

  for (let idx = 0; idx < items.length; idx++) {
    const item = items[idx];
    const body = convertTexBody(item.tex, { slug: item.slug, labels, labelLoc, forEpub: false });
    const hasMath = body.includes('katex');
    const dispTitle = getDisplayTitle(item);
    const prev = idx > 0 ? items[idx - 1] : null;
    const next = idx < items.length - 1 ? items[idx + 1] : null;

    const headerHtml = `<header class="chapter-header">
      ${item.part ? `<p class="chapter-part">${escapeHtml(item.part.label)} — ${escapeHtml(item.part.title)}</p>` : ''}
      ${item.isNumbered ? `<p class="chapter-kicker">Capitolo ${item.chapterNum}</p>` : ''}
      <h1>${escapeHtml(item.title)}</h1>
    </header>`;

    const navHtml = `<nav class="chapter-nav" aria-label="Capitoli">
      <div>${prev ? `<a href="../${prev.slug}/">← ${escapeHtml(getDisplayTitle(prev))}</a>` : ''}</div>
      <div class="nav-toc"><a href="../">Indice completo</a></div>
      <div class="nav-next">${next ? `<a href="../${next.slug}/">${escapeHtml(getDisplayTitle(next))} →</a>` : ''}</div>
    </nav>`;

    const html = renderHtmlPage({
      title: `${dispTitle} — La Confessione di Dio`,
      description: `Leggi online «${dispTitle}» da La Confessione di Dio di Alessandro Linzi (seconda edizione, 2026).`,
      canonicalPath: `leggi/${item.slug}/`,
      depthPrefix: '../../',
      bodyHtml: `${headerHtml}<div class="chapter-body">${body}</div>${navHtml}`,
      includeKatex: hasMath,
    });

    const outDir = path.join(LEGGI_DIR, item.slug);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
    sitemapUrls.push({ loc: `${FULL_BASE}leggi/${item.slug}/`, lastmod: '2026-12-18' });
  }

  // Generate /leggi/ index page
  const groups = [];
  const frontItems = items.filter((it) => it.matter === 'front');
  if (frontItems.length) groups.push({ title: 'Introduzione', items: frontItems });

  const prologo = items.filter((it) => it.slug === 'prologo');
  if (prologo.length) groups.push({ title: 'Prologo', items: prologo });

  const partOrder = [];
  for (const it of items) {
    if (it.matter === 'main' && it.part) {
      const key = `${it.part.label}. ${it.part.title}`;
      let g = partOrder.find((x) => x.title === key);
      if (!g) { g = { title: key, items: [] }; partOrder.push(g); }
      g.items.push(it);
    }
  }
  groups.push(...partOrder);

  const backItems = items.filter((it) => it.matter === 'back');
  if (backItems.length) groups.push({ title: 'Apparati e percorso per la scuola', items: backItems });

  const tocHtml = `<header class="chapter-header">
    <p class="chapter-kicker">Seconda edizione · 2026</p>
    <h1>Indice del libro</h1>
  </header>
  ${groups.map((g) => `<section class="toc-group">
    <h2>${escapeHtml(g.title)}</h2>
    <ul class="toc-list">
      ${g.items.map((it) => `<li><a href="${it.slug}/"><span>${escapeHtml(it.title)}</span>${it.isNumbered ? `<span class="toc-num">Cap. ${it.chapterNum}</span>` : ''}</a></li>`).join('\n')}
    </ul>
  </section>`).join('\n')}`;

  fs.writeFileSync(
    path.join(LEGGI_DIR, 'index.html'),
    renderHtmlPage({
      title: 'Indice e lettura online — La Confessione di Dio',
      description: 'Leggi online tutti i capitoli e gli apparati de La Confessione di Dio di Alessandro Linzi.',
      canonicalPath: 'leggi/',
      depthPrefix: '../',
      bodyHtml: tocHtml,
      includeKatex: false,
    }),
    'utf8'
  );

  // Build EPUB 3
  const epubPath = buildEpub(items, labelLoc, labels);

  // Write sitemap.xml
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls.map((u) => `  <url>\n    <loc>${u.loc}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ''}\n  </url>`).join('\n')}
</urlset>
`;
  fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), sitemapXml, 'utf8');

  console.log(`Generated ${items.length} HTML chapters under public/leggi/, EPUB at ${path.relative(ROOT, epubPath)}, and sitemap.xml (${sitemapUrls.length} URLs).`);
}

main();
