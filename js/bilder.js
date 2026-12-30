/* Ring, Linie und Prinzip als Text. Keine Bedienung, damit alles einzeln testbar ist. */
const zahl = n => Math.round(Math.abs(n)).toLocaleString('de-DE') + '\u00a0€'; /* geschütztes Leerzeichen: Betrag und € bleiben in einer Zeile */
export const eur = n => (Math.round(n) < 0 ? '−' : '') + zahl(n);
export const sgn = n => (n > 0.5 ? '+' : n < -0.5 ? '−' : '') + zahl(n);
export const minus = n => (n < -0.5 ? '−' : '') + zahl(n);

/* Der Ring ist die ganze Steuer, der dunkle Teil bleibt beim Kunden */
export function ring(spar, t0) {
  const p = t0 > 0 ? Math.max(0, Math.min(1, spar / t0)) : 0, u = 2 * Math.PI * 42, kreis = (farbe, rest = '') => `<circle cx="50" cy="50" r="42" fill="none" stroke="var(--${farbe})" stroke-width="10"${rest}/>`;
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${kreis('zeile')}${kreis('blau', ` stroke-dasharray="${(u * p).toFixed(2)} ${u.toFixed(2)}" transform="rotate(-90 50 50)"`)}<text x="50" y="57" text-anchor="middle">${Math.round(p * 100)}\u00a0%</text></svg>` +
    `<div class="teile"><p><i class="an"></i>Bleibt bei Ihnen<b>${eur(spar)}</b></p><p><i></i>Geht ans Finanzamt<b>${eur(t0 - spar)}</b></p></div>`;
}

/* Wie viel bis zum Ende jedes Jahres zusammengekommen ist: 11 Werte, der erste ist 0 */
export const bisJahr = rows => rows.reduce((a, r) => [...a, a.at(-1) + r.spar], [0]);

/* Platz links für die Eurowerte, rechts für den letzten Punkt */
const LINKS = 52, RECHTS = 12, OBEN = 12, UNTEN = 188, HOCH = 214;
const stelle = (i, breite) => LINKS + i * (breite - LINKS - RECHTS) / 10;
/* Welches Jahr (1 bis 10) liegt unter dem Finger? */
export const jahrBei = (x, breite) => Math.max(1, Math.min(10, Math.round((x - LINKS) / (breite - LINKS - RECHTS) * 10)));

/* Runde Werte für die Achse, höchstens fünf Abschnitte */
export function achse(kleinster, groesster) {
  const roh = (groesster - kleinster) / 4, p = 10 ** Math.floor(Math.log10(roh)), schritt = [1, 2, 2.5, 5, 10].find(f => f * p >= roh) * p;
  const werte = []; for (let w = Math.floor(kleinster / schritt); w <= Math.ceil(groesster / schritt); w++) werte.push(w * schritt || 0);
  return werte;
}
/* Weiche Linie, die nie über die echten Werte hinausschießt: Steigung je Punkt */
export function steigungen(y) {
  const d = y.slice(1).map((n, i) => n - y[i]), m = y.map((_, i) => i && i < d.length ? (Math.sign(d[i - 1]) + Math.sign(d[i])) * Math.min(Math.abs(d[i - 1]), Math.abs(d[i]), Math.abs(d[i - 1] + d[i]) / 4) : 0);
  m[0] = (3 * d[0] - m[1]) / 2; m[d.length] = (3 * d.at(-1) - m[d.length - 1]) / 2; return m;
}

/* Die wachsende Linie nach dem Points Chart von 21st.dev (@trophyso): Raster, ein Punkt je Jahr, Kästchen am gewählten Jahr.
   jahr = 1 bis 10, start = Kalenderjahr der Übergabe */
export function linie(rows, jahr, start, breite = 350) {
  const su = bisJahr(rows), stufen = achse(Math.min(...su, 0), Math.max(...su, 1000)), tief = stufen[0], hoch = stufen.at(-1);
  const x = i => stelle(i, breite), y = s => UNTEN - (s - tief) / (hoch - tief) * (UNTEN - OBEN), f = n => n.toFixed(1);
  const ys = su.map(y), m = steigungen(ys), h = (x(1) - x(0)) / 3, ab = i => (i <= jahr ? 'blau' : 'balken');
  const stueck = i => `<path d="M${f(x(i - 1))} ${f(ys[i - 1])}C${f(x(i - 1) + h)} ${f(ys[i - 1] + m[i - 1] / 3)} ${f(x(i) - h)} ${f(ys[i] - m[i] / 3)} ${f(x(i))} ${f(ys[i])}" fill="none" stroke="var(--${ab(i)})" stroke-width="2" stroke-linecap="round"/>`;
  const jahre = rows.map((_, i) => i + 1), neu = rows[jahr - 1].spar;
  return `<svg viewBox="0 0 ${breite} ${HOCH}" aria-hidden="true">` +
    stufen.map(s => `<path d="M${LINKS} ${f(y(s))}H${breite - RECHTS}" stroke="var(--${s ? 'zeile' : 'balken'})"${s ? ' stroke-dasharray="3 3"' : ''}/><text x="${LINKS - 8}" y="${f(y(s) + 4.5)}" text-anchor="end">${s.toLocaleString('de-DE')}</text>`).join('') +
    jahre.map(i => `<path d="M${f(x(i))} ${OBEN}V${UNTEN}" stroke="var(--zeile)" stroke-dasharray="3 3"/><text x="${f(x(i))}" y="${HOCH - 5}" text-anchor="middle"${i === jahr ? ' class="an"' : ''}>${i}</text>`).join('') +
    `<path d="M${f(x(jahr))} ${OBEN}V${UNTEN}" stroke="var(--blau)" stroke-dasharray="4 4"/>` + [...jahre].reverse().map(stueck).join('') +
    jahre.map(i => `<circle cx="${f(x(i))}" cy="${f(ys[i])}" r="${i === jahr ? 6 : 3}" fill="var(--${ab(i)})"${i === jahr ? ' stroke="#fff" stroke-width="2"' : ''}/>`).join('') + '</svg>' +
    /* Unter der Linie rechts ist immer Platz, dort bleibt das Kästchen stehen */
    `<div class="tipp" style="right:${RECHTS}px;bottom:${HOCH - UNTEN + 8}px"><span>${jahr}. Jahr, ${start + jahr - 1}</span><b>Gesamt ${eur(su[jahr])}</b><span>${sgn(neu)} dazu</span></div>`;
}

/* Das Prinzip in vier Schritten, mit den Zahlen des ersten vollen Jahres. kunde = true spricht den Käufer an. */
export function prinzip(v, S, kunde) {
  const r = S.rows[S.monate < 12 ? 1 : 0], neu = Math.max(0, v.zve + r.erg), weniger = neu < v.zve;
  const steuer = r.t0 < 1 ? 'Bei diesem Einkommen fällt keine Einkommensteuer an.' : r.spar >= 0 ? `${eur(r.t1)} statt ${eur(r.t0)}. Das sind ${eur(r.spar)} weniger.` : `${eur(r.t1)} statt ${eur(r.t0)}. Das sind ${eur(-r.spar)} mehr.`;
  return [
    [kunde ? 'Sie kaufen das Objekt und vermieten es.' : 'Ihr Kunde kauft das Objekt und vermietet es.', `${eur(v.miete)} Miete kommen jeden Monat rein, die Kreditrate geht raus.`],
    ['Das Haus wird älter.', `Diesen Wertverlust ${kunde ? 'ziehen Sie' : 'zieht er'} vom Einkommen ab, ohne etwas zu bezahlen. ${S.sonderOk ? 'Mit QNG-Siegel' : 'Hier'} sind das im ersten vollen Jahr ${eur(r.afa + r.son)}.`],
    [`Auf dem Papier ${weniger ? 'sinkt' : 'steigt'} ${kunde ? 'Ihr' : 'sein'} Einkommen.`, `Von ${eur(v.zve)} auf ${eur(neu)}.`],
    [`${kunde ? 'Sie zahlen' : 'Er zahlt'} ${r.t0 < 1 ? 'keine' : r.spar >= 0 ? 'weniger' : 'mehr'} Steuern.`, steuer]
  ].map(([t, s]) => `<li><b>${t}</b>${s}</li>`).join('');
}
