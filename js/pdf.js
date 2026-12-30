/* Zeichnet das Ergebnis auf zwei A4-Seiten: vorne Ergebnis, Siegel und die wachsende Linie, hinten worauf es ankommt und die fünf Schritte. jsPDF wird erst beim Klick geladen. */
import {werteAm, standText} from './stand.js?v=cae97dc6';
import {monatsHinweis, terminText} from './termin.js?v=cae97dc6';
import {WUNSCH, ohneMiete, ohneQng, pruefliste, siegelText} from './erklaerung.js?v=cae97dc6';
import {achse, bisJahr, steigungen} from './bilder.js?v=cae97dc6';
const eur = n => Math.round(n).toLocaleString('de-DE') + ' €';
const vz = n => (n > 0.5 ? '+' : n < -0.5 ? '−' : '') + eur(Math.abs(n));
/* Symbole für die fünf Schritte, 24 x 24 Einheiten. Zahlenreihen sind Linienzüge x, y, x, y …; {k: [x, y, Radius]} ist ein Kreis.
   Der Händedruck ist von lucide.dev (ISC-Lizenz), der Rest ist selbst gezeichnet. */
const HAUS = (x, y) => [[x, y + 4.4, x + 4.7, y, x + 9.4, y + 4.4], [x + 1.4, y + 3.4, x + 1.4, y + 8.6, x + 8, y + 8.6, x + 8, y + 3.4]];
const SYMBOLE = {
  lupe: [{k: [10, 10, 8.6]}, [16.2, 16.2, 22.6, 22.6], ...HAUS(5.3, 5.4)],
  person: [{k: [8, 5.6, 4.2]}, [11.4, 21.4, 1.4, 21.4, 1.4, 18.4, 1.7, 16.8, 2.5, 15.4, 3.7, 14.4, 5.4, 13.8, 10.6, 13.8], ...HAUS(13.4, 12.8)],
  euro: [{k: [10.4, 10.4, 9]}, [14.2, 7, 13.2, 6, 11.8, 5.6, 10.4, 5.8, 9.1, 6.6, 8.2, 7.9, 7.8, 9.4, 7.8, 11.4, 8.2, 12.9, 9.1, 14.2, 10.4, 15, 11.8, 15.2, 13.2, 14.8, 14.2, 13.8], [6, 9.4, 12, 9.4], [6, 11.6, 12, 11.6], {k: [19, 19, 4], weiss: true}, [17.2, 19.1, 18.5, 20.4, 20.9, 17.6]],
  hand: [[11,17,11.5,17.5,12,18,12.4,18.4,12.9,18.9,13.4,19.3,14.1,19.6,14.8,19.6,15.4,19.4,16,19,16.4,18.5,16.6,17.9,16.6,17.2,16.4,16.5,16,16],[14,14,14.5,14.5,15,15,15.5,15.5,16,16,16.5,16.5,17,16.9,17.7,17.1,18.4,17.1,19,16.9,19.6,16.4,19.9,15.9,20.1,15.2,20.1,14.5,19.8,13.9,19.3,13.3,18.9,12.9,18.4,12.4,17.9,11.9,17.4,11.4,16.9,10.9,16.4,10.4,15.9,9.9,15.4,9.4,14.8,9.1,14.2,8.8,13.5,8.7,12.8,8.8,12.2,9.1,11.6,9.4,11.1,9.9,10.6,10.4,10,10.8,9.4,11.1,8.7,11.1,8,10.9,7.5,10.5,7.1,9.9,6.9,9.3,6.9,8.6,7.2,7.9,7.6,7.4,8.1,6.9,8.6,6.4,9.1,5.9,9.6,5.4,10.1,4.9,10.6,4.5,11.1,4,11.7,3.7,12.3,3.4,13,3.2,13.7,3,14.4,3,15.1,3,15.7,3.2,16.4,3.4,17,3.6,17.6,4,18.3,4.3,19,4.4,19.6,4.3,20.3,4.1,21,4],[21,3,21.1,3.7,21.1,4.4,21.2,5.1,21.2,5.7,21.3,6.4,21.4,7.1,21.4,7.8,21.5,8.5,21.6,9.2,21.6,9.8,21.7,10.5,21.7,11.2,21.8,11.9,21.9,12.6,21.9,13.3,22,13.9,21.4,14,20.7,14,20,14],[3,3,2.9,3.7,2.9,4.4,2.8,5.1,2.8,5.7,2.7,6.4,2.6,7.1,2.6,7.8,2.5,8.5,2.4,9.2,2.4,9.9,2.3,10.6,2.3,11.2,2.2,11.9,2.1,12.6,2.1,13.3,2,14,2.5,14.5,3,15,3.5,15.5,3.9,15.9,4.4,16.4,4.9,16.9,5.4,17.4,5.9,17.9,6.4,18.4,6.9,18.9,7.4,19.4,7.8,19.8,8.3,20.3,8.9,20.8,9.5,21.1,10.2,21.1,10.8,20.9,11.4,20.6,11.8,20,12.1,19.4,12.1,18.7,11.9,18.1,11.5,17.5],[3,4,3.7,4,4.3,4,5,4,5.7,4,6.3,4,7,4,7.7,4,8.3,4,9,4,9.7,4,10.3,4,11,4]],
  schluessel: [{k: [13.6, 6.8, 5.4]}, {k: [15, 5.4, 1.2]}, [9.6, 10.6, 1.6, 18.6, 1.6, 22, 5, 22, 5, 19.8, 7.2, 19.8, 7.2, 17.6, 9.4, 17.6, 9.4, 15.4, 12.6, 12.2], ...HAUS(13.4, 14.4)]
};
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
  d.setFont('i600', 'normal'); d.setFontSize(13); /* erst die Schrift, dann messen */
  T(d.splitTextToSize(sauber(o.name), 170)[0], 20, 42, 13, 600, G);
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
  /* Absatz mit Umbruch, gibt die nächste Höhe zurück */
  const absatz = (t, x, y, b, g = 9, w = 400, c = '#000') => { d.setFont('i' + w, 'normal'); d.setFontSize(g); const z = d.splitTextToSize(sauber(t), b); T(z, x, y, g, w, c, {lineHeightFactor: 1.35}); return y + z.length * g * .4763; };
  const kopf = (t, y) => { T(t, 20, y, 12, 600, G); strich(y + 2.4); return y + 8.4; };
  const strich2 = y => { d.setDrawColor('#b4bfd9'); d.setLineWidth(.2); d.line(110, y, 190, y); };
  const kontakt = M.kontakt.aktiv ? [['Mobil', M.kontakt.telefon], ['E-Mail', M.kontakt.email]].filter(k => k[1]) : [];
  const fuss = n => { strich(282); T(M.name || 'QNG-Steuerrechner', 20, 288, 9, 600, G); T(`Seite ${n} von 2`, 190, 288, 9, 400, '#000', R); };
  const hell = '#dde3ee', bild = (name, x, y, g = 8.4) => {
    const s = g / 24; d.setDrawColor(G); d.setLineWidth(.28); d.setLineCap('round'); d.setLineJoin('round');
    for (const p of SYMBOLE[name]) {
      if (p.k) { if (p.weiss) d.setFillColor('#fff'); d.circle(x + p.k[0] * s, y + p.k[1] * s, p.k[2] * s, p.weiss ? 'FD' : 'S'); continue; }
      const z = []; for (let i = 2; i < p.length; i += 2) z.push([(p[i] - p[i - 2]) * s, (p[i + 1] - p[i - 1]) * s]);
      d.lines(z, x + p[0] * s, y + p[1] * s);
    }
    d.setLineCap('butt'); d.setLineJoin('miter');
  };

  /* Seite 1, Mitte: was das Siegel ausmacht */
  if (e.status === 'ok' && e.mit.unter && v.ba) {
    const s = siegelText(v, e), mx = Math.max(e.ohne.spar10, e.mit.spar10, 1);
    y = absatz(s.start, 20, kopf('Was das QNG-Siegel ausmacht', y + 5), 170) + 3;
    T(s.titel, 20, y, 9, 600, G); y += 6;
    for (const [t, n, c] of [['Ohne Siegel', e.ohne.spar10, '#b4bfd9'], ['Mit Siegel', e.mit.spar10, G]]) { T(t, 20, y, 9); box(46, y - 4, Math.max(.4, 114 * Math.max(0, n) / mx), 5.4, c); T(eur(n), 190, y, 10, 600, '#000', R); y += 6.8; }
    y += .6; if (s.punkte.length) { T(s.dazu, 20, y, 9); y += 4.8; } for (const [n, was, t] of s.punkte) { T(`${eur(n)} ${was}`, 20, y, 9, 600, G); T(t, 72, y, 9); y += 4.8; }
    T(s.summe, 20, y, 9, 600, G); y += 4;
  }

  /* Die wachsende Linie, wie im Rechner nach dem Points Chart. Sie nimmt den Platz, der bis zum Kleingedruckten bleibt. */
  d.setFont('i400', 'normal'); d.setFontSize(7.5);
  const klein = `Unverbindliche Beispielrechnung, keine Steuer- oder Finanzierungsberatung. Verwaltung und Reparaturen sind nicht eingerechnet. Einkommensteuertarif ${werteAm(o.am).tarif} mit Solidaritätszuschlag, ohne Kirchensteuer. Kredit ${eur(S.D)}${S.kfwD ? `, davon KfW ${eur(S.kfwD)} (Kredit, kein Zuschuss)` : ''}, Bankzins ${S.zins.toLocaleString('de-DE')} %. ${standText(o.am)}. Grundstücksanteil ${v.ga.toLocaleString('de-DE')} %.${S.sonderOk ? ' Mindestens 10 Jahre vermieten, sonst entfällt die Sonderabschreibung rückwirkend.' : ''}`;
  const kleinY = 280.5 - d.splitTextToSize(sauber(klein), 170).length * 3.572; absatz(klein, 20, kleinY, 170, 7.5);
  y = kopf('So wächst Ihre Ersparnis', y + 6); T('Ihre Steuerersparnis zusammengezählt, in Euro.', 20, y, 9); y += 5;
  const su = bisJahr(S.rows), stufen = achse(Math.min(...su, 0), Math.max(...su, 1000)), tief = stufen[0], hoch = stufen.at(-1);
  const unten = Math.min(kleinY - 16.5, y + 76), px = i => 36 + i * 14.7, py = w => unten - (w - tief) / (hoch - tief) * (unten - y), ys = su.map(py), m = steigungen(ys);
  const grau = (a, b, f) => { d.setDrawColor(b); d.setLineWidth(.2); d.setLineDashPattern(f, 0); d.line(...a); d.setLineDashPattern([], 0); };
  for (const w of stufen) { grau([36, py(w), 183, py(w)], w ? hell : '#b4bfd9', w ? [.8, .8] : []); T(w.toLocaleString('de-DE'), 33, py(w) + 1.2, 8, 400, '#000', R); }
  for (let i = 1; i <= 10; i++) grau([px(i), y, px(i), unten], hell, [.8, .8]);
  d.setDrawColor(G); d.setLineWidth(.55); d.lines(su.slice(1).map((_, i) => [4.9, m[i] / 3, 9.8, ys[i + 1] - ys[i] - m[i + 1] / 3, 14.7, ys[i + 1] - ys[i]]), px(0), ys[0]);
  d.setFillColor(G); for (let i = 1; i <= 10; i++) d.circle(px(i), ys[i], i === 10 ? 1.3 : .8, 'F');
  /* Unter der Linie rechts ist Platz für das Kästchen, wenn die Ersparnis wächst */
  if (su[10] > 0) { const by = unten - 17.5; d.setFillColor('#fff'); d.setDrawColor('#b4bfd9'); d.setLineWidth(.2); d.rect(143, by, 37, 15, 'FD'); T(`10. Jahr, ${o.uj + 9}`, 146, by + 4.4, 8); T(`Gesamt ${eur(su[10])}`, 146, by + 8.7, 9, 600, G); T(`${vz(S.rows[9].spar)} dazu`, 146, by + 12.8, 8); }
  T('Jahr', 20, unten + 5, 8, 600); T('Neu dazu', 20, unten + 9.6, 8, 600);
  S.rows.forEach((x, i) => { T(String(i + 1), px(i + 1), unten + 5, 8, 600, '#000', {align: 'center'}); T(vz(x.spar), px(i + 1), unten + 9.6, 7.5, 400, '#000', {align: 'center'}); });
  fuss(1);

  /* Seite 2: worauf es ankommt, die fünf Schritte und der Berater */
  d.addPage(); T('Darauf kommt es an', 20, 23, 16, 600, G); strich(27); y = 34.5;
  for (const [k, t] of pruefliste(o, e)) {
    d.setDrawColor(G); d.setLineWidth(.45);
    if (k === 'ok') d.lines([[1, 1.1], [2, -2.5]], 20.4, y - 1.2); else if (k === 'bad') { d.line(20.5, y - 2.6, 23, y - .1); d.line(23, y - 2.6, 20.5, y - .1); } else { d.circle(21.8, y - 1.3, 1.4); d.lines([[0, .9], [.7, .4]], 21.8, y - 2.1); }
    y = absatz(t, 26, y, 164, 9.5) + 2.4;
  }
  T(WUNSCH.titel, 20, y + 9, 16, 600, G); strich(y + 13); y += 21;
  T(WUNSCH.unter, 20, y, 11, 600, G); y = absatz(WUNSCH.text, 20, y + 7, 170, 9.5) + 3.6;
  for (const [s, h, t] of WUNSCH.schritte) { bild(s, 20, y - 2.6); T(h, 35, y, 9.5, 600, G); y = absatz(t, 35, y + 5, 152, 9.5) + 4; }
  if (M.name) {
    T('Ich für Sie', 20, y + 7, 16, 600, G); strich(y + 11); y += 21;
    T(M.name.toUpperCase(), 20, y, 15, 400, G); T(M.beruf, 20, y + 6.4, 9.5, 400, G);
    if (kontakt.length) { T('Kontaktdaten', 110, y - 1.6, 9.5, 600, G); strich2(y + .6); kontakt.forEach(([k, t], i) => { const ky = y + 5 + i * 6.4; T(k, 110, ky, 9.5, 400, G); T(t, 190, ky, 9.5, 400, G, R); strich2(ky + 2.2); }); }
  }
  fuss(2);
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
