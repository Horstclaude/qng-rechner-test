/* Liest ein Exposé mit bekanntem Aufbau nach festen Regeln. Alles passiert im Browser. */
import {bundesland} from './plz.js?v=cae97dc6';
import {liesTermin, pruefeTermin, terminText} from './termin.js?v=cae97dc6';

const zahl = s => parseFloat(s.replace(/\./g, '').replace(',', '.'));

/* Textstücke einer Seite zu Zeilen zusammensetzen, nach Höhe und dann von links nach rechts */
export function zeilen(items) {
  const rows = [];
  for (const it of items) {
    if (!it.str || !it.str.trim()) continue;
    const x = it.transform[4], y = it.transform[5];
    let r = rows.find(r => Math.abs(r.y - y) < 2.5);
    if (!r) rows.push(r = {y, a: []});
    r.a.push([x, it.str.trim()]);
  }
  return rows.sort((a, b) => b.y - a.y).map(r => r.a.sort((a, b) => a[0] - b[0]).map(a => a[1]).join(' ')).join('\n');
}

/* Kaltmiete pro Monat. Jahreswerte werden umgerechnet, Preise je m² und Stellplätze übersprungen.
   Im Zweifel nichts eintragen: Ein leeres Feld fällt auf, eine falsche Miete nicht. */
const MIETWORT = /(?:jahres|monats)?-?(?:netto)?-?kaltmiete|jahresnettomiete|mieteinnahmen/gi;
const JE_QM = /(?:\/|\bpro|\bje)\s*(?:m²|m2|qm)/i, JAHR = /jahr|jährlich|p\.\s?a\.|per annum/i, STELLPLATZ = /stellpl|garage|parkpl|carport/i;
/* In einer Zeile stehen oft zwei Angaben: „Jahreskaltmiete 28.320 € | Kaufpreis 570.000 €“. Der zweite Betrag ist dann keine Miete. */
const ANDERES = /preis|provision|kaution|hausgeld|nebenkosten|betriebskosten|heizkosten|warmmiete|grundsteuer|rücklage/i;
const FUELL = /wohnung|monat\w*|mtl|jahr|jährlich|entspricht|bzw|also|sind|gesamt|insgesamt|pro/gi;
export function liesMiete(text) {
  let jahr, qm;
  for (const zeile of text.split('\n')) {
    const w = [...zeile.matchAll(MIETWORT)];
    for (let i = 0; i < w.length; i++) {
      const vor = zeile.slice(i ? w[i - 1].index + w[i - 1][0].length : 0, w[i].index).slice(-20);
      const nach = zeile.slice(w[i].index, w[i + 1]?.index);
      for (const b of nach.matchAll(/([^\d\n]*(?:m2[^\d\n]*)?)(\d[\d.]*(?:,\d+)?)\s*(?:€|EUR)(\s*(?:\/|pro\b|je\b|im\b|p\.)\s*[^\s,;]+(?:\s?a\.)?|\s*(?:jährlich|monatlich))?/gi)) {
        const [, davor, betrag, danach = ''] = b, umfeld = ((/\d/.test(vor) ? '' : vor) + davor + danach).replace(/baujahr/gi, '');
        const worte = davor.replace(/\([^)]*\)/g, '');
        if (b.index ? /[a-zäöüß]{3}/i.test(worte.replace(FUELL, '')) : ANDERES.test(worte)) break;
        if (STELLPLATZ.test(umfeld)) continue;
        if (JE_QM.test(davor) || JE_QM.test(danach)) { qm ??= (davor + betrag + ' €' + danach).trim(); continue; }
        if (JAHR.test(umfeld)) { jahr ??= zahl(betrag); continue; }
        if (/^mieteinnahmen/i.test(nach) && !/monat|mtl/i.test(umfeld)) continue; /* unklar, ob Jahr oder Monat */
        return {monat: zahl(betrag)};
      }
    }
  }
  return jahr ? {monat: Math.round(jahr / 12), jahr} : {qm};
}

/* Kaufpreis der Wohnung. Preise je m², Stellplätze allein und „% vom Kaufpreis“ zählen nicht.
   Stehen mehrere Preise da, gilt der erste, und der Makler bekommt einen Hinweis. */
const PREIS = /(vom\s+)?(?:gesamt)?kaufpreis(?![a-zäöüß])((?:[^\d\n]|m2){0,40}|[ \t:]*\n[ \t]*(?:€|EUR)?[ \t]*)(\d{1,3}([.' ])\d{3}(?:\4\d{3})*|\d+)(?:,(\d{1,3}|[-–]{1,2}))?[ \t]*(mio\.?|millionen)?[ \t]*(€|EUR|e(?=\s|$))?([ \t]*(?:\/|pro\b|je\b)[ \t]*(?:m²|m2|qm))?/gi;
const KEIN_PREIS = /miete|provision|courtage|kaution|nebenkosten|anfrage|%|\bfaktor/i;
export function liesPreis(text) {
  const liste = [];
  let ab = false;
  for (const [, vom, davor, ganz, , rest, mio, waehrung, jeQm] of text.matchAll(PREIS)) {
    if (vom || jeQm || KEIN_PREIS.test(davor) || JE_QM.test(davor) || !(waehrung || /€|EUR/i.test(davor))) continue;
    if (STELLPLATZ.test(davor) && !/inkl|einschl|\bmit\b|zzgl/i.test(davor)) continue;
    const n = Number(ganz.replace(/\D/g, '') + (/\d/.test(rest || '') ? '.' + rest : '')) * (mio ? 1e6 : 1);
    if (n < 20000 || liste.includes(n)) continue;
    if (!liste.length) ab = /\b(?:ab|von)\b/i.test(davor);
    liste.push(n);
  }
  const eur = n => n.toLocaleString('de-DE') + ' €';
  return {kp: liste[0], hinweis: liste.length > 1 ? `Im Exposé stehen mehrere Kaufpreise: ${liste.slice(0, 4).map(eur).join(', ')}. Eingetragen ist ${eur(liste[0])}. Bitte prüfen.`
    : ab ? `Im Exposé steht nur ein Preis „ab ${eur(liste[0])}“. Bitte den Preis dieses Objekts prüfen.` : undefined};
}

/* Gibt gefundene Werte zurück. Was fehlt, ist nicht enthalten. */
export function lies(text) {
  const t = text.replace(/\u00a0/g, ' ');
  const o = {}, hinweise = [];
  const m = (re, f = x => x) => { const a = t.match(re); return a ? f(a[1]) : undefined; };
  const setz = (k, w) => { if (w !== undefined && w !== null && !Number.isNaN(w)) o[k] = w; };

  setz('nr', m(/Objekt(?:nummer|nr\.)\s+(\d{6,}-\d+)/));
  const pr = liesPreis(t);
  setz('kp', pr.kp); if (pr.hinweis) hinweise.push(pr.hinweis);
  if (!o.kp && /Kaufpreis\s+auf Anfrage/i.test(t)) hinweise.push('Der Kaufpreis steht im Exposé nur „auf Anfrage“.');
  setz('wf', m(/Wohnfläche\s+(?:ca\.\s*)?([\d.]+(?:,\d+)?)\s*m²/, zahl));
  setz('fertig', m(/Baujahr\/Fertigstellung\s+(?:ca\.\s*)?(\d{4})/, Number));
  /* Übergabemonat, nur bei Neubauten wichtig */
  const te = (!o.fertig || o.fertig >= 2023) && liesTermin(t);
  if (te) {
    if (!o.fertig && /fertig/i.test(te.worte)) o.fertig = te.uj;
    if (pruefeTermin({...o, uj: te.uj})) { o.um = te.um; o.uj = te.uj; hinweise.push(`Im Exposé steht: „${te.stelle}“. Als Übergabe ist ${terminText(te)} eingetragen.`); }
    else hinweise.push(`Im Exposé steht: „${te.stelle}“. Das passt nicht zur Fertigstellung ${o.fertig}. Bitte die Übergabe prüfen.`);
  }
  setz('art', m(/Objektart\s+(.+)/, s => s.trim()));

  if (/Käuferprovision\s+(?:für den Käufer\s+)?provisionsfrei/i.test(t)) o.makler = 0;
  else setz('makler', m(/Käuferprovision\s+([\d.]+(?:,\d+)?)\s*%/, zahl));

  const mi = liesMiete(t);
  setz('miete', mi.monat);
  if (mi.jahr) hinweise.push(`Jahresmiete ${mi.jahr.toLocaleString('de-DE')} € auf den Monat umgerechnet.`);
  if (mi.qm) hinweise.push(`Im Exposé steht die Miete nur je m²: „${mi.qm}“. Bitte die Monatsmiete eintragen.`);

  /* Nur die Objektadresse, nicht die Büroadresse in der Randspalte */
  const adr = m(/Objektadresse\s*\n(.+)/) || '';
  const a = adr.match(/\b(\d{5})\s+([^,\n]+)/);
  if (a) {
    o.plz = a[1]; o.ort = a[2].trim();
    const b = bundesland(o.plz);
    if (b) { o.bl = b.bl; if (!b.sicher) hinweise.push('Die Postleitzahl liegt in zwei Bundesländern. Bitte das Bundesland prüfen.'); }
  }
  const q = t.match(/[^\n]*\bQNG\b[^\n]*/);
  if (q) hinweise.push(`Im Exposé steht zu QNG: „${q[0].trim().slice(0, 140)}“. Bitte das Siegel prüfen.`);
  if (o.ort) o.name = 'Objekt in ' + o.ort;

  const erkannt = /\bBank\s+Immobilien/i.test(t) && !!(o.kp || o.wf);
  return {erkannt, werte: o, hinweise};
}

async function pdfLeser() {
  const L = await import('../vendor/pdf.min.mjs');
  L.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf.worker.min.mjs', import.meta.url).href;
  return L;
}
/* Erste Seite eines PDFs als Bild, breit genug zum Vergrößern. Klappt auch dort, wo das Handy PDFs nur herunterlädt. */
export async function zeigeSeiten(daten, breite = 1600) {
  const d = await (await pdfLeser()).getDocument({data: new Uint8Array(daten), verbosity: 0}).promise;
  try {
    const seiten = [];
    for (let i = 1; i <= d.numPages; i++) {
      const s = await d.getPage(i), v = s.getViewport({scale: breite / s.getViewport({scale: 1}).width}), c = document.createElement('canvas');
      c.width = v.width; c.height = v.height; await s.render({canvasContext: c.getContext('2d'), viewport: v}).promise; seiten.push(c);
    }
    return seiten;
  } finally { d.loadingTask?.destroy?.(); }
}
/* PDF öffnen und die ersten Seiten lesen. pdf.js wird erst geladen, wenn man es braucht. */
export async function lesePdf(file) {
  const L = await pdfLeser();
  const aufgabe = L.getDocument({data: new Uint8Array(await file.arrayBuffer()), verbosity: 0});
  try {
    const pdf = await aufgabe.promise;
    let t = '';
    for (let i = 1; i <= Math.min(8, pdf.numPages); i++) t += zeilen((await (await pdf.getPage(i)).getTextContent()).items) + '\n';
    return lies(t);
  } finally { aufgabe.destroy(); }
}
