/* Zinsen und Steuerwerte mit Datum. Jeder Kundenlink merkt sich seinen Tag und rechnet immer mit den Werten von damals.
   Neue Werte: unten einen Eintrag ANHÄNGEN. Alte Einträge nie ändern, sonst zeigen alte Links andere Zahlen. */

/* Einkommensteuer je Jahr, § 32a EStG. frei = Freigrenze beim Soli für Ledige */
export const TARIF = {
  2026: {frei: 20350, est(x) {
    if (x <= 12348) return 0;
    if (x <= 17799) { const y = (x - 12348) / 1e4; return Math.floor((914.51 * y + 1400) * y); }
    if (x <= 69878) { const z = (x - 17799) / 1e4; return Math.floor((173.10 * z + 2397) * z + 1034.87); }
    if (x <= 277825) return Math.floor(0.42 * x - 11135.63);
    return Math.floor(0.45 * x - 19470.38);
  }}
};

/* ab = Tag der Prüfung · tarif = Steuerjahr · kfwz = KfW-Zins in % (298, 25 Jahre, 10 Jahre fest)
   bank = Bankzins nach Beleihung (Kredit ÷ Kaufpreis), Marktniveau, über 90 % geschätzt
   grest = nur wenn ein Land die Grunderwerbsteuer ändert, zum Beispiel {NW: 6} */
export const WERTE = [
  {ab: '2026-12-29', tarif: 2026, kfwz: 2.55, bank: [[60, 3.85], [70, 3.95], [80, 4.05], [90, 4.20], [100, 4.35], [Infinity, 4.60]], grest: {}}
];

/* Die Werte, die an diesem Tag galten. Ohne Tag die ältesten, denn nur frühe Links haben keinen. */
export function werteAm(tag, liste = WERTE) {
  return liste.filter(w => tag && w.ab <= tag).at(-1) || liste[0];
}

const zwei = n => String(n).padStart(2, '0');
export const heute = (d = new Date()) => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
export const datum = tag => tag.split('-').reverse().join('.');
export function gueltigerTag(tag) {
  const m = /^(20\d\d)-(\d\d)-(\d\d)$/.exec(tag);
  return !!m && heute(new Date(+m[1], m[2] - 1, +m[3])) === tag;
}
/* Ehrlich bleiben: Sind die Werte älter als der Link, stehen beide Tage da */
export function standText(tag, liste = WERTE) {
  const w = werteAm(tag, liste);
  return !tag || tag <= w.ab ? `Stand ${datum(w.ab)}` : `Erstellt am ${datum(tag)} mit Zinsen und Steuerwerten vom ${datum(w.ab)}`;
}
/* Tage seit der letzten Prüfung, für den Hinweis an den Makler */
export const alter = (tag = heute(), liste = WERTE) => Math.round((Date.parse(tag) - Date.parse(liste.at(-1).ab)) / 864e5);
