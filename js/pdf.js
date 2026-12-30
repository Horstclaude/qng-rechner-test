/* Zeichnet das Ergebnis auf eine A4-Seite. jsPDF wird erst beim Klick geladen. */
import {werteAm, standText} from './stand.js';
import {monatsHinweis, terminText} from './termin.js';
const eur = n => Math.round(n).toLocaleString('de-DE') + ' €';
const vz = n => (n > 0.5 ? '+' : n < -0.5 ? '−' : '') + eur(Math.abs(n));
let bereit;
function lade() {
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
  const G = '#1e2a78', T = (t, x, y, g = 10, w = 400, c = '#111', opt) => { d.setFont('i' + w, 'normal'); d.setFontSize(g); d.setTextColor(c); d.text(Array.isArray(t) ? t.map(sauber) : sauber(t), x, y, opt); };
  const R = {align: 'right'}, box = (x, y, b, h, c) => { d.setFillColor(c); d.rect(x, y, b, h, 'F'); };
  d.setProperties({title: 'QNG-Steuerrechner: ' + o.name, author: M.name});
  const strich = (y, c = G) => { d.setDrawColor(c); d.setLineWidth(.2); d.line(20, y, 190, y); };
  T('Ihr Steuervorteil', 20, 23, 22, 700, G); T(M.name, 190, 18, 11, 600, G, R); T(M.beruf, 190, 23.5, 9, 400, G, R); strich(30);
  T(d.splitTextToSize(sauber(o.name), 165)[0], 20, 42, 13, 600, G);
  T(`${eur(o.kp)} · ${o.wf.toLocaleString('de-DE')} m² · ${eur(o.miete)} Kaltmiete · ${land} · fertig ${o.fertig}`, 20, 48.5, 9.5, 400, '#454a5e');
  T(`Einkommen ${eur(v.zve)} · ${v.verh ? 'verheiratet' : 'ledig'} · Eigenkapital ${v.ek} % · Übergabe ${terminText(o)}`, 20, 54, 9.5, 400, '#454a5e');
  box(20, 62, 170, 46, '#edf1f7'); T(r.spar >= 0 ? 'Steuerersparnis im 1. Jahr' : 'Mehr Steuern im 1. Jahr', 27, 73, 10.5); T(eur(Math.abs(r.spar)), 27, 85, 18, 600, G);
  T(`Steuer ohne Wohnung ${eur(r.t0)}, mit Wohnung ${eur(r.t1)}`, 27, 100, 9.5);
  const teil = S.monate < 12;
  T('Jahr 1 bis 5 zusammen', 183, 73, 9.5, 400, '#454a5e', R); T(eur(S.rows.slice(0, 5).reduce((a, x) => a + x.spar, 0)), 183, 80, 14, 600, G, R); T('Jahr 1 bis 10 zusammen', 183, 91, 9.5, 400, '#454a5e', R); T(eur(S.spar10), 183, 98, 14, 600, G, R);
  let y = 120; const mh = r.t0 < 1 ? null : monatsHinweis(v, e);
  if (mh) { d.setFont('i600', 'normal'); d.setFontSize(9); const z = d.splitTextToSize(`${mh.titel} ${mh.text}`.trim(), 170); T(z, 20, 114, 9, 600, G, {lineHeightFactor: 1.35}); y = 114 + z.length * 4.3 + 6; }
  if (e.status === 'ok' && e.mit.unter && v.ba) {
    T('Was das QNG-Siegel ausmacht', 20, y, 12.5, 600, G); strich(y + 2.6); y += 10; const mx = Math.max(e.ohne.spar10, e.mit.spar10, 1);
    for (const [t, n, c] of [['Ohne Siegel, 10 Jahre', e.ohne.spar10, '#b4bfd9'], ['Mit Siegel, 10 Jahre', e.mit.spar10, G]]) { T(t, 20, y, 9.5); box(64, y - 4.2, Math.max(.4, 96 * Math.max(0, n) / mx), 5.6, c); T(eur(n), 190, y, 10, 600, '#111', R); y += 8.5; }
    T(`${v.qng ? 'Vorteil durch das Siegel' : 'Mit Siegel wären es mehr'}: ${eur(e.vorteil)} (Steuern ${vz(e.steuerPlus)}, Zinsen ${vz(e.zinsPlus)})`, 20, y + 1, 10, 600, G); y += 14;
  }
  if (e.status === 'zuspaet') { T('Ohne QNG-Vorteile gerechnet', 20, y, 12.5, 600, G); T([`Die Übergabe muss spätestens im Jahr der Fertigstellung (${o.fertig}) sein.`, 'Gerechnet ist nur die normale Abschreibung von 3 %.'], 20, y + 6, 9.5, 400, '#111', {lineHeightFactor: 1.4}); y += 23; }
  else if (!S.sonderOk) { T(`Ohne Sonderabschreibung gerechnet: ${!v.qng ? 'Die Wohnung hat kein QNG-Siegel.' : !v.ba ? 'Der Bauantrag ist von vor 2023.' : 'Die Gebäudekosten liegen über 5.200 € je m².'}`, 20, y - 1, 9.5, 400, G); y += 10; }
  T('Jahr für Jahr', 20, y, 12.5, 600, G); strich(y + 2.6); y += 8.6;
  const X = [20, 62, 92, 126, 160, 190], zeile = (z, w) => z.forEach((t, i) => T(t, X[i], y, 9, w, '#111', i ? R : undefined));
  zeile(['Jahr', 'Miete', 'Zinsen', 'Abschreibung', 'Steuerersparnis', 'Überschuss'], 600); y += 6.6;
    for (const x of S.rows) { zeile([x.y + (teil && x.y === 1 ? ` (${S.monate} Mon.)` : ''), eur(x.miete), eur(x.zinsen), eur(x.afa + x.son), vz(x.spar), vz(x.cfn)], 400); strich(y + 1.9, '#dde3ee'); y += 6; }
  y += 3;
  const k = `Unverbindliche Beispielrechnung, keine Steuer- oder Finanzierungsberatung. Überschuss = Miete und Steuerersparnis minus Rate. Verwaltung und Reparaturen sind nicht eingerechnet. Einkommensteuertarif ${werteAm(o.am).tarif} mit Solidaritätszuschlag, ohne Kirchensteuer. Kredit ${eur(S.D)}${S.kfwD ? `, davon KfW ${eur(S.kfwD)} (Kredit, kein Zuschuss)` : ''}, Bankzins ${S.zins.toLocaleString('de-DE')} %. ${standText(o.am)}. Grundstücksanteil ${v.ga.toLocaleString('de-DE')} %.${S.sonderOk ? ' Mindestens 10 Jahre vermieten, sonst entfällt die Sonderabschreibung rückwirkend.' : ''}`;
  d.setFont('i400', 'normal'); d.setFontSize(8); T(d.splitTextToSize(k, 170), 20, y, 8, 400, '#454a5e', {lineHeightFactor: 1.4});
  strich(282); T(M.name, 20, 288, 9.5, 600, G);
  if (M.kontakt.aktiv) T([M.kontakt.telefon, M.kontakt.email].filter(Boolean).join('  ·  '), 190, 288, 9.5, 400, '#111', R);
  return d;
}

export async function sichere(x, M) {
  const d = await baue(x, M), name = 'Steuervorteil ' + x.o.name.replace(/[^\p{L}\p{N} .-]/gu, '').trim() + '.pdf';
  const f = new File([d.output('blob')], name, {type: 'application/pdf'}), fertig = {adresse: URL.createObjectURL(f), name};
  /* Am Handy das Teilen-Menü öffnen, sonst herunterladen */
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({files: [f]})) {
    try { await navigator.share({files: [f]}); return fertig; } catch (e) { if (e.name === 'AbortError') return fertig; }
  }
  const a = document.createElement('a'); a.href = fertig.adresse; a.download = name; document.body.append(a); a.click(); a.remove();
  return fertig;
}
