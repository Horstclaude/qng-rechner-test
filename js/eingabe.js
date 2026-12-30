/* Eingaben lesen und prüfen. Keine Oberfläche, damit alles einzeln testbar ist. */
import {ZAHL} from './link.js?v=0ad73850';

/* Deutsche Eingaben: 400.000 · 70,5 · 3.57 · 400.000,- · 70 m². Alles andere ist NaN, nie eine geratene Zahl. */
export function lese(text) {
  let s = String(text).replace(/€|euro?|%|m²|m2|qm|\s/gi, '').replace(/,[-\u2013]+$/, '');
  if (!/^-?[\d.,]+$/.test(s)) return NaN;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  return Number(s);
}

/* {leer} = nichts eingetragen · {wert} = in Ordnung · {falsch, min, max} = eingetragen, aber nicht verwendbar */
export function pruefe(k, text) {
  if (String(text).trim() === '') return {leer: true};
  const n = lese(text), [min, max] = ZAHL[k];
  const ganz = !['fertig', 'uj', 'um'].includes(k) || Number.isInteger(n);
  return Number.isFinite(n) && ganz && n >= min && n <= max ? {wert: n} : {falsch: true, min, max};
}

/* Erlaubt, aber auffällig: nur ein Hinweis, der Kundenlink bleibt möglich */
export function auffaellig(o) {
  const t = [], z = n => n.toLocaleString('de-DE', {maximumFractionDigits: 2});
  if (o.kp && o.wf && (o.kp / o.wf < 1000 || o.kp / o.wf > 30000)) t.push(`Der Kaufpreis ergibt ${z(o.kp / o.wf)} € je m². Stimmen Preis und Wohnfläche?`);
  if (o.miete && o.wf && (o.miete / o.wf < 3 || o.miete / o.wf > 60)) t.push(`Die Miete ergibt ${z(o.miete / o.wf)} € je m² im Monat. Ist das wirklich die Monatsmiete?`);
  return t;
}

/* Regler für das Einkommen: ohne Obergrenze und ungleichmäßig, links fein, rechts grob.
   Er hat 1000 Stellungen. Ist man ganz rechts, verdoppelt sich das Ende und es geht weiter. */
export const STUFEN = 1000;
export function reglerEnde(n) { let e = 250000; while (n >= e && e < 1e300) e *= 2; return e; }
export const zuStellung = (n, ende) => Math.round(Math.sqrt(Math.max(0, Math.min(1, n / ende))) * STUFEN);
export const zuEinkommen = (s, ende) => { const schritt = ende / 250; return Math.round((s / STUFEN) ** 2 * ende / schritt) * schritt; };
/* Hält man den Regler ganz rechts fest, läuft das Einkommen in runden Schritten weiter, verdoppelt etwa alle 3 Sekunden */
export function wachse(n) { const schritt = 10 ** (Math.floor(Math.log10(n)) - 2); return Math.round((n + Math.max(schritt, n * .015)) / schritt) * schritt; }
