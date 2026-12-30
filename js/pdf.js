/* Zeichnet das Ergebnis auf eine A4-Seite. jsPDF wird erst beim Klick geladen. */
import {werteAm, standText} from './stand.js?v=32367a46';
import {monatsHinweis, terminText} from './termin.js?v=32367a46';
import {ohneMiete, ohneQng, pruefliste} from './erklaerung.js?v=32367a46';
const eur = n => Math.round(n).toLocaleString('de-DE') + ' €';
const vz = n => (n > 0.5 ? '+' : n < -0.5 ? '−' : '') + eur(Math.abs(n));
let bereit;
export function lade() {
  return bereit ??= (async () => {
    if (!window.jspdf) await new Promise((ja, nein) => { const s = document.createElement('script'); s.src = new URL('../vendor/jspdf.umd.min.js', import.meta.url).href; s.onload = ja; s.onerror = nein; document.head.append(s); });
    return Promise.all([400, 600, 700].map(async w => {
      const b = new Uint8Array(await (await fetch(new URL(`../fonts/inter-${w}.ttf`, import.meta.url))).arrayBuffer());
      let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192));
      return [w, btoa(t)];
    }));
  })().catch(e => { bereit = null; throw e; });
}

/* Zeichen, die in der eingebetteten Schrift fehlen, ersetzen statt still weglassen: ş → s, ł → l, sonst ? */
const ERSATZ = {ł: 'l', Ł: 'L', đ: 'd', Đ: 'D', ı: 'i', ħ: 'h', Ħ: 'H'};
export function druckbar(text, kennt) {
  return [...String(text)].map(c => kennt(c) ? c : [...(ERSATZ[c] || c.normalize('NFD').replace(/\p{M}/gu, ''))].map(x => kennt(x) ? x : '?').join('')).join('');
}

export async function baue({o, v, e, land}, M) {
  const fonts = await lade(), d = new window.jspdf.jsPDF({unit: 'mm', format: 'a4', compress: true}), S = e.ist, r = S.rows[0];
  for (const [w, b] of fonts) { d.addFileToVFS(`i${w}.ttf`, b); d.addFont(`i${w}.ttf`, 'i' + w, 'normal'); }
  d.setFont('i400', 'normal'); const codes = d.getFont().metadata.cmap.unicode.codeMap, sauber = t => druckbar(t, c => !!codes[c.codePointAt(0)]);
  const G = '#1e2a78', T = (t, x, y, g = 10, w = 400, c = '#000', opt) => { d.setFont('i' + w, 'normal'); d.setFontSize(g); d.setTextColor(c); d.text(Array.isArray(t) ? t.map(sauber) : sauber(t), x, y, opt); };
  const R = {align: 'right'}, box = (x, y, b, h, c) => { d.setFillColor(c); d.rect(x, y, b, h, 'F'); };
  d.setProperties({title: 'QNG-Steuerrechner: ' + o.name, author: M.name});
  const strich = (y, c = G) => { d.setDrawColor(c); d.setLineWidth(.2); d.line(20, y, 190, y); };
  T('Ihr Steuervorteil', 20, 23, 22, 700, G); T(M.name, 190, 18, 11, 600, G, R); T(M.beruf, 190, 23.5, 9, 400, G, R); strich(30);
  T(d.splitTextToSize(sauber(o.name), 165)[0], 20, 42, 13, 600, G);
  T(`${eur(o.kp)} · ${o.wf.toLocaleString('de-DE')} m² · ${eur(o.miete)} Miete · ${land} · fertig ${o.fertig}`, 20, 48.5, 9.5, 400, '#000');
  T(`Einkommen ${eur(v.zve)} · ${v.verh ? 'verheiratet' : 'ledig'} · Eigenkapital ${eur(S.ekE)} (${v.ek.toLocaleString('de-DE', {maximumFractionDigits: 1})} %) · Übergabe ${terminText(o)}`, 20, 54, 9.5, 400, '#000');
  /* Kreisdiagramm: die ganze Einkommensteuer im 1. Jahr, der dunkle Teil bleibt beim Kunden */
  box(20, 60, 170, 42, '#edf1f7');
  const p = r.t0 > 0 ? Math.max(0, Math.min(1, r.spar / r.t0)) : 0, bogen = (bis, farbe) => {
    const n = Math.max(2, Math.ceil(bis * 90)), pkt = i => [43 + 13 * Math.sin(i / n * bis * 2 * Math.PI), 81 - 13 * Math.cos(i / n * bis * 2 * Math.PI)];
    d.setDrawColor(farbe); d.setLineWidth(4); d.lines(Array.from({length: n}, (_, i) => [pkt(i + 1)[0] - pkt(i)[0], pkt(i + 1)[1] - pkt(i)[1]]), ...pkt(0));
  };
  bogen(1, '#b4bfd9'); if (p > 0) bogen(p, G);
  T(`${Math.round(p * 100)} %`, 43, 82.8, 12, 600, G, {align: 'center'});
  T('Einkommensteuer im 1. Jahr', 66, 70, 9.5, 600, G);
  box(66, 75.2, 2.6, 2.6, G); T(r.spar >= 0 ? 'Bleibt bei Ihnen' : 'Sie zahlen mehr', 71, 77.6, 9.5); T(eur(Math.abs(r.spar)), 71, 83, 11.5, 600, G);
  box(66, 87.2, 2.6, 2.6, '#b4bfd9'); T('Geht ans Finanzamt', 71, 89.6, 9.5); T(eur(r.t1), 71, 95, 11.5, 600, G);
  T('Sie sparen an Steuern', 124, 70, 9.5, 600, G);
  [['Im 1. Jahr', 1], ['In 5 Jahren', 5], ['In 10 Jahren', 10]].forEach(([t, n], i) => { T(t, 124, 78 + i * 8.5, 9.5); T(eur(S.rows.slice(0, n).reduce((a, x) => a + x.spar, 0)), 184, 78 + i * 8.5, 12, 600, G, R); });
  const teil = S.monate < 12;
  let y = 108; const mh = r.t0 < 1 ? null : monatsHinweis(v, e), grund = ohneQng(o, e.status);
  for (const t of [ohneMiete(o)?.join(' '), grund && `Für dieses Objekt gibt es keine QNG-Vorteile. ${grund} Die Steuerersparnis ist trotzdem berechnet.`, mh && `${mh.titel} ${mh.text}`.trim()].filter(Boolean)) {
    d.setFont('i400', 'normal'); d.setFontSize(8.5); const z = d.splitTextToSize(sauber(t), 170); T(z, 20, y, 8.5, 400, '#000', {lineHeightFactor: 1.3}); y += z.length * 3.9 + 1.6;
  }
  y += 3; T('Darauf kommt es an', 20, y, 12, 600, G); strich(y + 2.4); y += 7.6;
  for (const [k, t] of pruefliste(o, e)) {
    d.setDrawColor(G); d.setLineWidth(.45);
    if (k === 'ok') d.lines([[1, 1.1], [2, -2.5]], 20.4, y - 1.2); else if (k === 'bad') { d.line(20.5, y - 2.6, 23, y - .1); d.line(23, y - 2.6, 20.5, y - .1); } else { d.circle(21.8, y - 1.3, 1.4); d.lines([[0, .9], [.7, .4]], 21.8, y - 2.1); }
    T(t, 26, y, 9); y += 5;
  }
  y += 5;
  if (e.status === 'ok' && e.mit.unter && v.ba) {
    T('Was das QNG-Siegel ausmacht', 20, y, 12, 600, G); strich(y + 2.4); y += 8.6; const mx = Math.max(e.ohne.spar10, e.mit.spar10, 1);
    for (const [t, n, c] of [['Ohne Siegel, 10 Jahre', e.ohne.spar10, '#b4bfd9'], ['Mit Siegel, 10 Jahre', e.mit.spar10, G]]) { T(t, 20, y, 9.5); box(64, y - 4.2, Math.max(.4, 96 * Math.max(0, n) / mx), 5.6, c); T(eur(n), 190, y, 10, 600, '#000', R); y += 7.4; }
    T(`${v.qng ? 'Vorteil durch das Siegel' : 'Mit Siegel wären es mehr'}: ${eur(e.vorteil)} (Steuern ${vz(e.steuerPlus)}, Zinsen ${vz(e.zinsPlus)})`, 20, y, 9.5, 600, G); y += 9.5;
  }
  T('Details: Jahr für Jahr', 20, y, 12, 600, G); strich(y + 2.4); y += 7.4;
  const X = [20, 62, 92, 126, 160, 190], zeile = (z, w) => z.forEach((t, i) => T(t, X[i], y, 9, w, '#000', i ? R : undefined));
  zeile(['Jahr', 'Miete', 'Zinsen', 'Abschreibung', 'Steuerersparnis', 'Überschuss'], 600); y += 5.6;
    for (const x of S.rows) { zeile([x.y + (teil && x.y === 1 ? ` (${S.monate} Mon.)` : ''), eur(x.miete), eur(x.zinsen), eur(x.afa + x.son), vz(x.spar), vz(x.cfn)], 400); strich(y + 1.6, '#dde3ee'); y += 5.1; }
  y += 2;
  const k = `Unverbindliche Beispielrechnung, keine Steuer- oder Finanzierungsberatung. Überschuss = Miete und Steuerersparnis minus Rate. Verwaltung und Reparaturen sind nicht eingerechnet. Einkommensteuertarif ${werteAm(o.am).tarif} mit Solidaritätszuschlag, ohne Kirchensteuer. Kredit ${eur(S.D)}${S.kfwD ? `, davon KfW ${eur(S.kfwD)} (Kredit, kein Zuschuss)` : ''}, Bankzins ${S.zins.toLocaleString('de-DE')} %. ${standText(o.am)}. Grundstücksanteil ${v.ga.toLocaleString('de-DE')} %.${S.sonderOk ? ' Mindestens 10 Jahre vermieten, sonst entfällt die Sonderabschreibung rückwirkend.' : ''}`;
  d.setFont('i400', 'normal'); d.setFontSize(7.5); T(d.splitTextToSize(k, 170), 20, y, 7.5, 400, '#000', {lineHeightFactor: 1.3});
  strich(282); T(M.name, 20, 288, 9.5, 600, G);
  if (M.kontakt.aktiv) T([M.kontakt.telefon, M.kontakt.email].filter(Boolean).join('  ·  '), 190, 288, 9.5, 400, '#000', R);
  return d;
}

export async function alsDatei(x, M) {
  const d = await baue(x, M), name = 'Steuervorteil ' + x.o.name.replace(/[^\p{L}\p{N} .-]/gu, '').trim() + '.pdf';
  const f = new File([d.output('blob')], name, {type: 'application/pdf'}); return {f, adresse: URL.createObjectURL(f), name};
}
export async function sichere(x, M) {
  const {f, ...fertig} = await alsDatei(x, M), {name} = fertig;
  /* Am Handy das Teilen-Menü öffnen, sonst herunterladen */
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({files: [f]})) {
    try { await navigator.share({files: [f]}); return fertig; } catch (e) { if (e.name === 'AbortError') return fertig; }
  }
  const a = document.createElement('a'); a.href = fertig.adresse; a.download = name; document.body.append(a); a.click(); a.remove();
  return fertig;
}
