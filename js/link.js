/* Wohnung in einen Link packen und zurück. Es kommen nur Objektdaten hinein, nie Angaben des Kunden. */
import {BL} from './rechnen.js?v=0ad73850';
import {pruefeTermin} from './termin.js?v=0ad73850';
import {gueltigerTag} from './stand.js?v=0ad73850';
export const ZAHL = {kp: [20000, 2e7], wf: [5, 2000], miete: [0, 1e5], ga: [0, 80], makler: [0, 10], fertig: [1800, 2100], um: [1, 12], uj: [1800, 2100], notar: [0, 5], mst: [0, 10], tilg: [0, 10]};
const JANEIN = ['qng', 'ba', 'eh40', 'uauto']; /* uauto: Übergabemonat automatisch eingetragen, noch nicht bestätigt */
const GANZ = ['fertig', 'um', 'uj'];

export function packe(o) {
  const p = new URLSearchParams();
  if (o.name) p.set('name', String(o.name).slice(0, 60));
  if (o.bl) p.set('bl', o.bl);
  for (const k in ZAHL) if (typeof o[k] === 'number' && Number.isFinite(o[k])) p.set(k, o[k]);
  for (const k of JANEIN) if (typeof o[k] === 'boolean') p.set(k, o[k] ? 1 : 0);
  if (o.am) p.set('am', o.am); /* Tag der Erstellung, hält Zinsen und Steuerwerte fest */
  return '#' + p;
}

/* null, wenn der Link keine vollständige Wohnung enthält */
export function entpacke(hash) {
  const p = new URLSearchParams(String(hash || '').replace(/^#/, ''));
  const o = {};
  for (const k in ZAHL) if (p.has(k)) {
    const n = p.get(k).trim() === '' ? NaN : Number(p.get(k)), [min, max] = ZAHL[k];
    if (!Number.isFinite(n) || n < min || n > max || (GANZ.includes(k) && !Number.isInteger(n))) return null;
    o[k] = n;
  }
  for (const k of JANEIN) if (p.has(k)) { if (!/^[01]$/.test(p.get(k))) return null; o[k] = p.get(k) === '1'; }
  if (p.has('am')) { if (!gueltigerTag(p.get('am'))) return null; o.am = p.get('am'); }
  if (!BL.some(b => b[0] === p.get('bl'))) return null;
  o.bl = p.get('bl');
  o.name = (p.get('name') || 'Objekt').slice(0, 60);
  if (!Number.isInteger(o.um) || !pruefeTermin(o)) return null;
  return ['kp', 'wf', 'miete', 'ga', 'fertig', 'uj', 'qng', 'ba'].every(k => k in o) ? o : null;
}
