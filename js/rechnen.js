/* Steuerformeln des QNG-Rechners. Keine Oberfläche, damit alles einzeln testbar ist. */

import {TARIF, WERTE, werteAm} from './stand.js?v=32367a46';

/* Grunderwerbsteuer je Bundesland in %, 2026 */
export const BL = [
  ['BW','Baden-Württemberg',5],['BY','Bayern',3.5],['BE','Berlin',6],['BB','Brandenburg',6.5],
  ['HB','Bremen',5.5],['HH','Hamburg',5.5],['HE','Hessen',6],['MV','Mecklenburg-Vorpommern',6],
  ['NI','Niedersachsen',5],['NW','Nordrhein-Westfalen',6.5],['RP','Rheinland-Pfalz',5],['SL','Saarland',6.5],
  ['SN','Sachsen',5.5],['ST','Sachsen-Anhalt',5],['SH','Schleswig-Holstein',6.5],['TH','Thüringen',5]
];
export const KFW = {laufzeit: 25, frei: 1, mitQng: 150000, ohneQng: 100000};
export const GRENZE_QM = 5200, FOERDER_QM = 4000;
/* Startwerte für alles, was nicht im Exposé steht und selten geändert wird */
export const BASIS = {zve: 90000, verh: false, ek: 15, notar: 2, makler: 0, mst: 0, tilg: 2, kfw: true, kfwz: WERTE[0].kfwz};

/* Einkommensteuer nach dem Tarif des Tages, siehe stand.js */
export const est = (x, w = werteAm()) => TARIF[w.tarif].est(Math.floor(x));
export function steuer(x, verh, w = werteAm()) {
  x = Math.max(0, x);
  const e = verh ? 2 * est(x / 2, w) : est(x, w);
  const fg = TARIF[w.tarif].frei * (verh ? 2 : 1);
  return e + (e <= fg ? 0 : Math.min(e * 0.055, (e - fg) * 0.119));
}
export function bankZins(bla, w = werteAm()) { return w.bank.find(s => bla <= s[0])[1]; }

/* Annuitätendarlehen: monatlich gerechnet, je Kalenderjahr summiert. n1 = Monate im 1. Jahr, frei = tilgungsfreie Jahre ab Übergabe */
function darlehen(D, z, rate, n1, frei = 0) {
  const out = []; let R = D, nr = 0;
  for (let y = 0; y < 10; y++) {
    let zins = 0, tilg = 0;
    for (let m = 0; m < (y ? 12 : n1) && R > 0; m++, nr++) {
      const i = R * z / 1200, t = nr < frei * 12 ? 0 : Math.min(R, rate - i);
      zins += i; tilg += t; R -= t;
    }
    out.push({zins, tilg, rest: Math.max(0, R)});
  }
  return out;
}
function kfwRate(D, z) {
  const q = z / 1200, n = (KFW.laufzeit - KFW.frei) * 12;
  return q ? D * q / (1 - (1 + q) ** -n) : D / n;
}

/* Passt die Förderung zeitlich? Übergeben werden muss spätestens im Jahr der Fertigstellung. */
export function status(v, jahr = v.uj || new Date().getFullYear()) {
  if (v.fertig && v.fertig < 2023) return 'altbau';
  if (v.fertig && v.fertig < jahr) return 'zuspaet';
  return 'ok';
}

/* Normale Abschreibung in % pro Jahr, § 7 Abs. 4 Satz 1 Nr. 2 EStG. Ohne Jahr gilt Neubau. */
export const linearSatz = fertig => !fertig || fertig >= 2023 ? 3 : fertig >= 1925 ? 2 : 2.5;

/* v.um = Monat der Übergabe (1 bis 12). Im 1. Jahr zählen nur die Monate ab Übergabe (§ 7 Abs. 1 Satz 4 EStG),
   nur die Sonder-AfA gibt es immer für das ganze Jahr (BMF 21.05.2025, Rn. 63).
   v.am = Tag, an dem der Link erstellt wurde. Er bestimmt Zinsen und Steuerwerte.
   kind: lin = linear, Satz nach Baujahr · deg = 5 % degressiv · qng = degressiv + Sonder-AfA + KfW 150.000 € */
export function calc(v, kind) {
  const w = werteAm(v.am), land = BL.find(b => b[0] === v.bl) || BL[9];
  const bl = [land[0], land[1], w.grest[land[0]] ?? land[2]];
  const nk = v.kp * (bl[2] + v.notar + v.makler) / 100;
  const ges = v.kp + nk;
  const geb = ges * (1 - Math.min(v.ga, 100) / 100);
  const qm = v.wf ? geb / v.wf : 0;
  const unter = Math.round(qm * 100) / 100 <= GRENZE_QM; /* auf Cent, sonst scheitert genau 5.200 € an Rundungsresten */
  const sonderOk = kind === 'qng' && !!v.ba && unter;
  const basisS = Math.min(geb, FOERDER_QM * v.wf);
  const ekE = ges * Math.min(v.ek, 100) / 100;
  const D = Math.max(0, ges - ekE);
  const bla = v.kp ? D / v.kp * 100 : 0;
  const zins = bankZins(bla, w), monate = 13 - (v.um || 1);
  /* Ohne Siegel gibt es bis 100.000 €, aber nur für ein Effizienzhaus 40. Jedes QNG-Haus ist eines. */
  const kfwMax = kind === 'qng' ? KFW.mitQng : kind === 'deg' && (v.qng || v.eh40) ? KFW.ohneQng : 0;
  /* Die KfW finanziert kein Grundstück, deshalb höchstens die Gebäudekosten (Merkblatt 12/2026) */
  const kfwD = v.kfw ? Math.min(kfwMax, D, geb) : 0;
  const bank = darlehen(D - kfwD, zins, (D - kfwD) * (zins + v.tilg) / 1200, monate);
  const kf = darlehen(kfwD, v.kfwz, kfwRate(kfwD, v.kfwz), monate, KFW.frei);
  const t0 = steuer(v.zve, v.verh, w);
  let rest = geb, buch = geb, vortrag = 0;
  const rows = [];
  for (let y = 0; y < 10; y++) {
    /* Die Sonder-AfA mindert die Basis der degressiven AfA erst ab Jahr 5 (§ 7a Abs. 9 EStG, BMF 21.05.2025) */
    if (y === 4) buch = rest;
    const teil = y ? 1 : monate / 12;
    const miete = v.miete * 12 * teil * (1 + v.mst / 100) ** y;
    const afa = Math.min(rest, (kind === 'lin' ? geb * linearSatz(v.fertig) / 100 : buch * 0.05) * teil);
    buch -= afa;
    const son = sonderOk && y < 4 ? Math.min(basisS * 0.05, rest - afa) : 0;
    rest -= afa + son;
    const zinsen = bank[y].zins + kf[y].zins, tilg = bank[y].tilg + kf[y].tilg;
    const erg = miete - zinsen - afa - son;
    let ink = v.zve + erg - vortrag;
    if (ink < 0) { vortrag = -ink; ink = 0; } else vortrag = 0;
    const t1 = steuer(ink, v.verh, w), spar = t0 - t1;
    const cfv = miete - zinsen - tilg;
    rows.push({y: y + 1, miete, zinsen, tilg, afa, son, erg, t0, t1, spar, cfv, cfn: cfv + spar, rest: bank[y].rest + kf[y].rest});
  }
  const s = (k, n) => rows.slice(0, n).reduce((a, r) => a + r[k], 0);
  return {kind, bl, nk, ges, geb, qm, unter, sonderOk, ekE, D, bla, zins, kfwMax: v.kfw ? kfwMax : 0, kfwD, monate, rows,
    spar4: s('spar', 4), spar10: s('spar', 10), zins10: s('zinsen', 10)};
}

/* Alles, was die Oberfläche braucht: die eigene Wohnung und der Vergleich mit und ohne Siegel */
export function ergebnis(v, jahr) {
  const st = status(v, jahr);
  const ohne = calc(v, 'deg'), mit = calc(v, 'qng');
  const ist = st !== 'ok' ? calc(v, 'lin') : v.qng ? mit : ohne;
  /* In ganzen Euro, damit beide Teile zusammen immer genau den Vorteil ergeben */
  const vorteil = Math.round(mit.spar10 - ohne.spar10 + ohne.zins10 - mit.zins10), steuerPlus = Math.round(mit.spar10 - ohne.spar10), zinsPlus = vorteil - steuerPlus;
  /* Ersparnis im 1. Jahr, wenn die Übergabe im Januar wäre */
  const voll = ist.monate === 12 ? ist.rows[0].spar : calc({...v, um: 1}, ist.kind).rows[0].spar;
  return {status: st, voll, ist, ohne, mit, steuerPlus, zinsPlus, vorteil};
}
