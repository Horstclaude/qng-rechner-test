/* Alles rund um den Übergabemonat: Vorschlag, Termin aus dem Exposé, Hinweis zum Ergebnis. */
export const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const eur = n => Math.round(n).toLocaleString('de-DE') + ' €';
export const terminText = v => `${MONATE[v.um - 1]} ${v.uj}`;

/* Kein Termin bekannt: aktueller Monat vom Gerät. Wird das Haus erst in einem späteren Jahr fertig, geht das nicht,
   dann vorsichtig Dezember, denn das ergibt die kleinste Ersparnis im 1. Jahr. */
export function vorschlag(fertig, heute = new Date()) {
  const jahr = heute.getFullYear();
  return fertig > jahr ? {um: 12, uj: fertig} : {um: heute.getMonth() + 1, uj: jahr};
}
/* Schieberegler: Monate durchgezählt, von Januar im Jahr der Fertigstellung bis Dezember im Jahr danach */
export const alsZahl = (um, uj) => uj * 12 + um - 1;
export const alsMonat = n => ({um: n % 12 + 1, uj: Math.floor(n / 12)});
export function bereich(fertig, uj, heute = new Date()) {
  const a = fertig || heute.getFullYear(), b = Math.max(a + 1, uj || 0);
  return [alsZahl(1, a), alsZahl(12, b)];
}
/* Ein Haus kann nicht übergeben werden, bevor es fertig ist */
export const pruefeTermin = v => !(v.fertig && v.uj && v.uj < v.fertig);

/* Sucht hinter „Übergabe“, „bezugsfertig“ oder „Fertigstellung“ einen Monat. Nur eine Jahreszahl reicht nicht. */
const WORTE = [/übergabe(?:termin|datum|zeitpunkt)?(?![\wäöüß])/gi, /verfügbar ab/gi, /bezugs(?:fertig|frei)\w*|\bbezug\b(?!\s+(?:auf|zu|zur|nehm\w*|genommen|zum(?!\s+(?:\d|jahres|monats|ende|jan|feb|mär|apr|mai|jun|jul|aug|sep|okt|nov|dez)))\b)/gi, /fertigstellung|fertiggestellt/gi];
/* Danach geht es nicht um den Termin der Wohnung: „Fertigstellung der Tiefgarage“, „Übergabe der Unterlagen“ */
const FREMD = /^\s*(?:(?:der|des|von)\s+)?(?:tiefgarage|garage|stellpl|außenanlage|unterlagen|dokumente)/i;
/* Ein Datum hinter diesen Wörtern gehört zum Dokument, nicht zur Übergabe */
const DOKUMENT = /\b(?:stand|preisliste|baubeschreibung|prospekt)\b/i;
const SATZENDE = new RegExp(`\\.\\s+(?!Quartal|${MONATE.join('|')})(?=[A-ZÄÖÜ][a-zäöü]+ )`);
const QUARTAL = {1: 3, 2: 6, 3: 9, 4: 12, I: 3, II: 6, III: 9, IV: 12};
export function liesTermin(text) {
  for (const re of WORTE) for (const a of text.matchAll(re)) {
    const s = text.slice(a.index + a[0].length).split('\n')[0].slice(0, 60).split(SATZENDE)[0].split(DOKUMENT)[0]; let m, um, uj;
    if (FREMD.test(s)) continue;
    if (m = s.match(/(?:^|\D)\d{1,2}\.\s?(\d{1,2})\.\s?(20\d\d)(?!\d)/)) [um, uj] = [+m[1], +m[2]];
    else if (m = s.match(/Quartal\s*([1-4]|I{1,3}|IV)\s*[/.]?\s*(20\d\d)/i)) [um, uj] = [QUARTAL[m[1].toUpperCase()], +m[2]];
    else if (m = s.match(/(?:^|[^\w./])(\d{1,2})\s?[/.]\s?(20\d\d)(?!\d)/)) [um, uj] = [+m[1], +m[2]];
    else if (m = s.match(new RegExp(`(${MONATE.join('|')})\\s+(20\\d\\d)`, 'i'))) [um, uj] = [MONATE.findIndex(x => x.toLowerCase() === m[1].toLowerCase()) + 1, +m[2]];
    else if (m = s.match(/(?:Q\s?([1-4])|(?:^|[^\dIV])([1-4]|I{1,3}|IV)\.?\s*Quartal)\s*\/?\s*(20\d\d)/i)) [um, uj] = [QUARTAL[(m[1] || m[2]).toUpperCase()], +m[3]];
    else if (m = s.match(/(Mitte|Ende)\s+(20\d\d)/i)) [um, uj] = [/mitte/i.test(m[1]) ? 6 : 12, +m[2]];
    if (um >= 1 && um <= 12) return {um, uj, stelle: (a[0] + s).trim(), worte: a[0]};
  }
  return null;
}

/* null, wenn der Monat bekannt ist und nichts ändert */
export function monatsHinweis(v, e) {
  if (e.status === 'altbau') return null;
  const ist = e.ist.rows[0].spar, n = e.ist.monate, teil = n < 12 && Math.abs(e.voll - ist) >= 1, auto = !!v.uauto;
  if (!teil && !auto) return null;
  const betrag = x => x < 0 ? '−' + eur(-x) : eur(x), t = [];
  if (teil) t.push(`Im 1. Jahr ${n === 1 ? 'zählt' : 'zählen'} nur ${n} von 12 Monaten, weil die Übergabe im ${terminText(v)} ist. Im 2. Jahr sind es ${betrag(e.ist.rows[1].spar)}.`);
  if (auto) t.push(`Der Monat ${terminText(v)} ist automatisch eingetragen und noch nicht bestätigt.`);
  return {titel: teil ? '' : 'Bitte den Übergabemonat prüfen.', text: t.join(' '), auto, teil};
}
