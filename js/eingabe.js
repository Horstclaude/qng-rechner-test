/* Eingaben lesen und prüfen. Keine Oberfläche, damit alles einzeln testbar ist. */
import {ZAHL} from './link.js';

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
