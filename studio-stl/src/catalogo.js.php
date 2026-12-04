<?php if (!defined('DEMO_DESIGNER_CLUB')) { http_response_code(404); exit; } ?>
export const origin = 'https://plasticprongs.pages.dev';
const productPath = '#/prodotto/';
export const productUrl = id => origin + '/' + productPath + encodeURIComponent(id);
const colors = {w:'Bianco', b:'Nero', t:'Trasparente', m:'Metallo'};

// Leggiamo solo i dati JSON della pagina, senza eseguirne gli script.
function declaration(html, key) {
  const found = new RegExp('(?:^|\\n)\\s*const\\s+' + key + '\\s*=\\s*([^\\n]+)').exec(html);
  if (!found) throw new Error('Il formato del catalogo è cambiato. Controlla la scheda originale.');
  return JSON.parse(found[1].trim().replace(/;\s*$/, ''));
}

export function readCatalog(html) {
  const products = declaration(html, 'FAMS'), gallery = declaration(html, 'GAL'), availability = declaration(html, 'AV');
  const families = new Map(), refs = new Map();
  for (const product of products) {
    const data = gallery[product.id];
    if (!data || !/^[a-z0-9_]+$/i.test(product.id)) continue;
    const family = {id:product.id, title:product.n[0], variants:[], photo:origin + '/img/fam/' + product.id + '.jpg'};
    for (const [i, length] of data.len.entries()) {
      for (const [color, codes] of Object.entries(data.c)) {
        const code = String(codes[i] ?? '');
        if (!/^\d+$/.test(code)) continue;
        const available = availability[code] || [];
        const white = String(data.c.w?.[i] ?? '');
        const drawings = [white, code].filter((r,j,a) => r && a.indexOf(r) === j);
        const dimensioned = drawings.find(r => availability[r]?.includes(5));
        const meshRef = drawings.find(r => availability[r]?.includes(7));
        const suffix = available.includes(0) ? '_v2' : available.includes(6) ? '_pp_v2' : null;
        const variant = {code, length, color, family, meshRef,
          label:[code, typeof length === 'number' && length > 0 ? length + ' mm' : length || '', colors[color] || color].filter(Boolean).join(' · '),
          photo:suffix ? origin + '/img/p/' + code + suffix + '.jpg' : family.photo,
          drawing:dimensioned ? origin + '/img/p/' + dimensioned + '_DQ.jpg' : null};
        family.variants.push(variant);
        refs.set(code, variant);
      }
    }
    if (family.variants.length) families.set(family.id, family);
  }
  if (!refs.size) throw new Error('Il catalogo non contiene codici leggibili.');
  return {families, refs};
}

export function resolveProduct(value, catalog) {
  const input = value.trim();
  if (catalog.refs.has(input)) return catalog.refs.get(input);
  let url;
  try { url = new URL(input); } catch { throw new Error('Inserisci il codice articolo oppure il link completo alla pagina Designer Club.'); }
  if (url.origin !== origin || url.username || url.password) throw new Error('Usa un link del catalogo plasticprongs.pages.dev.');
  const drawing = /^\/dq3d\/(\d+)_DQ3D(?:\.html)?\/?$/i.exec(url.pathname);
  const byCode = /^\/3d\/r_(\d+)(?:\.html)?\/?$/i.exec(url.pathname);
  if (drawing || byCode) {
    const variant = catalog.refs.get((drawing || byCode)[1]);
    if (variant) return variant;
  }
  const hash = /^#\/prodotto\/([\w]+)\/?(?:\?.*)?$/.exec(url.hash);
  if (hash && catalog.families.has(hash[1])) return catalog.families.get(hash[1]).variants[0];
  const viewer = /^\/3d\/([\w]+?)(?:\.html)?\/?$/.exec(url.pathname);
  if (viewer) {
    for (const family of catalog.families.values()) {
      if (viewer[1] !== family.id && !viewer[1].startsWith(family.id + '_')) continue;
      const length = viewer[1].slice(family.id.length + 1) || url.searchParams.get('l');
      const color = {bl:'w', ne:'b', tr:'t'}[url.searchParams.get('c')];
      const candidates = family.variants.filter(v => !length || String(v.length) === length);
      const match = candidates.find(v => v.color === color) || candidates[0];
      if (match) return match;
    }
  }
  throw new Error('Pagina o codice non presente nel catalogo. Copia il link di una singola scheda prodotto.');
}

export function readDrawing(html, variant) {
  let payload;
  if (/(?:^|\n)\s*const\s+DATA\s*=/.test(html)) {
    const entries = declaration(html, 'DATA');
    const match = entries.find(d => Object.values(d.refs || {}).some(r => String(r) === variant.code));
    if (!match) throw new Error('La tavola non contiene lo STL di questa variante.');
    payload = match.stl;
  } else if (variant.meshRef) {
    payload = /\bconst\s+STL\s*=\s*"([A-Za-z0-9+/=]+)"/.exec(html)?.[1];
  }
  if (typeof payload !== 'string' || payload.length < 110) throw new Error('La tavola non espone uno STL leggibile per questo codice.');
  const str = atob(payload), bytes = new Uint8Array(str.length);
  for (let i=0;i<str.length;i++) bytes[i] = str.charCodeAt(i);
  return bytes.buffer;
}

export async function fetchText(url, signal) {
  const res = await fetch(url, {credentials:'omit', referrerPolicy:'no-referrer', signal});
  if (!res.ok) throw new Error('La risorsa del catalogo non risponde (' + res.status + ').');
  return res.text();
}
