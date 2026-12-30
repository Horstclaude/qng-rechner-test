import {BL, BASIS, ergebnis, status, linearSatz} from './rechnen.js?v=8f51ddf1';
import {werteAm, heute, datum, standText, alter} from './stand.js?v=8f51ddf1';
import {lesePdf, zeigeSeiten} from './expose.js?v=8f51ddf1';
import {packe, entpacke, ZAHL} from './link.js?v=8f51ddf1';
import {lese, pruefe, auffaellig, STUFEN, reglerEnde, wachse, zuStellung, zuEinkommen} from './eingabe.js?v=8f51ddf1';
import {MONATE, jahreZurWahl, vorschlag, pruefeTermin, terminText, monatsHinweis} from './termin.js?v=8f51ddf1';
import {wasIstQng, foerderungen, ohneMiete, ohneQng, SCHRITTE, pruefliste, siegelText} from './erklaerung.js?v=8f51ddf1';
import {eur, sgn, ring, linie, jahrBei, prinzip} from './bilder.js?v=8f51ddf1';
import {IMPRESSUM} from './makler.js?v=8f51ddf1';
import {MAKLER, angemeldet, anmelden, oeffne as oeffneTresor, linkSchluessel} from './zugang.js?v=8f51ddf1';
import {zeigeIntro} from './intro.js?v=8f51ddf1';

const $ = id => document.getElementById(id);
const pct = n => n.toLocaleString('de-DE', {maximumFractionDigits: 2}) + ' %';
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const de = n => n.toLocaleString('de-DE', {maximumFractionDigits: 2, useGrouping: true});

const FELD = {kp: 'kp', wf: 'wf', makler: 'maklerp', fertig: 'fertig', uj: 'uj', miete: 'miete', ga: 'ga', notar: 'notar', mst: 'mst', tilg: 'tilg'};
const PFLICHT = {kp: 'Kaufpreis', wf: 'Wohnfläche', bl: 'Bundesland', makler: 'Käuferprovision', fertig: 'Fertigstellung', um: 'Übergabe', miete: 'Miete', qng: 'QNG-Siegel', eh40: 'Effizienzhaus 40', ba: 'Bauantrag', ga: 'Grundstücksanteil'};
/* Nach dem Effizienzhaus 40 wird nur ohne Siegel gefragt, denn jedes QNG-Haus ist eines.
   Bei einem Haus von vor 2023 sind Siegel und Bauantrag egal. */
const NURNEU = ['qng', 'eh40', 'ba'], istAlt = o => status(o) === 'altbau';
const pflicht = o => Object.keys(PFLICHT).filter(k => istAlt(o) ? !NURNEU.includes(k) : k !== 'eh40' || o.qng === false);
const NAMEN = {...PFLICHT, uj: 'Jahr der Übergabe', notar: 'Notar und Grundbuch', mst: 'Mietsteigerung', tilg: 'Tilgung'};
const EINHEIT = {kp: ' €', wf: ' m²', miete: ' €', ga: ' %', makler: ' %', notar: ' %', mst: ' %', tilg: ' %'};
const ANNAHMEN = {notar: BASIS.notar, mst: BASIS.mst, tilg: BASIS.tilg};
const BEISPIEL = {name: 'Beispielobjekt', bl: 'NW', kp: 400000, wf: 70, miete: 980, ga: 20, makler: 0, fertig: new Date().getFullYear() + 1, um: 10, uj: new Date().getFullYear() + 1, qng: true, ba: true};

let ausLink = entpacke(location.hash); /* auch gesetzt, wenn der Makler „Als Kunde ansehen“ antippt */
/* Ein kaputter Kundenlink darf dem Kunden nicht die Makler-Ansicht zeigen */
const defekt = !ausLink && location.hash.length > 1, maklerModus = !ausLink && !defekt;
let selbst = false, mieteK = ausLink?.miete ?? 0; /* Kunde: zieht selbst ein? Miete vom Makler, der Kunde darf sie ändern */
let letztes = null, begonnen = false, beruehrt = false, seite = '', zeit = 1, jahr = 1;
let dabei = new Set(); /* Felder, die beim Öffnen schon stimmten. Sie stehen nur als Liste da. */
let umQuelle = 'auto'; /* auto = vom Gerät vorgeschlagen, expose = aus dem PDF, hand = selbst eingetragen oder bestätigt */
const JAHRE = ['fertig', 'uj'];
const ICON = {ok: '<path d="M4 12.5l5.5 5.5L20 6.5"/>', pruef: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.5l3.5 2"/>', bad: '<path d="M6 6l12 12M18 6L6 18"/>'};
const icon = k => `<svg viewBox="0 0 24 24" role="img" aria-label="${{ok: 'Passt', pruef: 'Noch prüfen', bad: 'Passt nicht'}[k]}">${ICON[k]}</svg>`;
const reihen = l => l.filter(Boolean).map(([a, b, f]) => `<dt${f ? ' class="fett"' : ''}>${esc(a)}</dt><dd${f ? ' class="fett"' : ''}>${esc(b)}</dd>`).join('');

/* ---------- Bildschirme: immer nur einer, die Zurück-Taste vom Handy funktioniert ---------- */
const absaetze = l => l.map(t => `<p>${t}</p>`).join(''), punkte = l => l.map(([t, s]) => `<li><b>${t}</b>${s}</li>`).join('');
/* Ohne Passwort gibt es vom Makler-Teil nur Start, Anleitung und Impressum. Kundenlinks brauchen kein Passwort. */
let schluessel = angemeldet(), frei = !!schluessel;
const mitgebracht = schluessel || linkSchluessel(location.hash);
if (mitgebracht) await oeffneTresor(mitgebracht);
function gesperrt() {
  if (frei) return false;
  if (seite !== 'm1') geh('m1');
  zeigePasswort('Bitte zuerst das Passwort eingeben.'); return true;
}
function zeichneSchloss() { $('anm').hidden = frei; $('schloss').hidden = true; $('m1').classList.toggle('zu', !frei); document.title = 'QNG-Steuerrechner' + (MAKLER.name ? ' · ' + MAKLER.name : ''); }
function zeigePasswort(text = '') { $('anm').hidden = true; $('schloss').hidden = false; $('pwh').textContent = text; $('pw').focus(); }
$('anm').onclick = () => zeigePasswort();
$('schloss').addEventListener('submit', async x => {
  x.preventDefault(); const b = $('pwok'), h = $('pwh'); b.disabled = true; h.textContent = ''; b.textContent = 'Moment …';
  let text = 'Das Passwort stimmt nicht.';
  schluessel = '';
  try { schluessel = await anmelden($('pw').value); if (schluessel) await oeffneTresor(schluessel); } catch (e) { console.error(e); text = 'Dieser Browser kann das Passwort nicht prüfen. Bitte aktualisieren.'; }
  b.disabled = false; b.textContent = 'Anmelden'; $('pw').value = '';
  if (!schluessel) { h.textContent = text; $('pw').focus(); return; }
  frei = true; zeichneBerater(); zeichneSchloss(); zeichneMenue(); $('datei').focus({preventScroll: true});
});
function zeige(ziel) {
  if (!frei && ['m2', 'm3'].includes(ziel)) ziel = 'm1';
  if (ziel === 'k3' && selbst) ziel = 'k2'; /* Selbstnutzer: kein Ergebnis, auch nicht über Menü oder Zurück-Taste */
  if (ziel === 'm3' && !linkFertig()) ziel = begonnen ? 'm2' : 'm1';
  if (ziel === 'm2' && !begonnen) ziel = 'm1';
  seite = ziel;
  const k = /^k(\d)$/.exec(ziel), id = k ? 'kunde' : ziel;
  for (const s of document.querySelectorAll('.s')) s.hidden = s.id !== id;
  if (k) { $('kunde').dataset.schritt = k[1]; zeichne(); }
  if (ziel === 'k2') import('./pdf.js?v=8f51ddf1').then(p => p.lade()).catch(() => {}); /* schon laden, damit das PDF gleich bereit ist */
  if (ziel === 'k3') bereitePdf();
  if (ziel === 'm1') zeichnePrinzip();
  if (ziel === 'm3') zeichneLink();
  if (ziel === 'anl') ladeAnleitung();
  zeichneMenue(); scrollTo(0, 0);
  $(id).querySelector(k ? `h1.s${k[1]}` : 'h1').focus({preventScroll: true});
}
function geh(ziel) { zeige(ziel); if (history.state?.seite !== seite) history.pushState({seite, tiefe: (history.state?.tiefe || 0) + 1}, ''); }
/* Zurück im Verlauf, wenn es einen gibt. So landet man immer dort, wo man herkam. */
function zurueck(sonst) { if (history.state?.tiefe) history.back(); else geh(sonst); }
window.addEventListener('popstate', x => { if (x.state?.seite) zeige(x.state.seite); });
window.addEventListener('hashchange', () => location.reload());
document.addEventListener('click', x => {
  const b = x.target.closest('[data-zu],[data-zurueck],[data-imp]'); if (!b) return;
  /* Der Ring vor dem Ergebnis: nur beim Knopf „Ergebnis ansehen“, nicht im Menü oder bei „Zurück“ */
  if (seite === 'k2' && b.matches('.btn[data-zu=k3]')) zeigeIntro(document.body, {immer: true, name: 'Ihr Ergebnis', zeile: 'des QNG-Steuerrechners', tempo: 1.6});
  /* „Wohnung“ im Menü, bevor es eine gibt: leer anfangen */
  if (b.dataset.zu === 'm2' && !begonnen) $('vonhand').click(); else if (b.dataset.zu) geh(b.dataset.zu); else if (b.dataset.zurueck) zurueck(b.dataset.zurueck);
  else $('imp').showModal();
});

/* ---------- Kopfleiste mit Menü: Makler und Kunde haben je ihre Seiten ---------- */
function zeichneMenue() {
  const k = seite[0] === 'k', gibt = [], knopf = (ziel, text, zu) => gibt.push(`<button type="button" data-zu="${ziel}"${ziel === seite ? ' aria-current="page"' : ''}${zu ? ' disabled' : ''}>${text}</button>`);
  if (k) { knopf('k1', 'Anleitung'); knopf('k2', 'Ihre Angaben'); knopf('k3', 'Ergebnis', selbst); if (maklerModus) knopf('m3', 'Zurück zum Link'); }
  else if (seite !== 'halt') { knopf('m1', 'Start'); knopf('m2', 'Objekt', !frei); knopf('m3', 'Kundenlink', !linkFertig()); knopf('anl', 'Anleitung'); }
  $('menue').innerHTML = gibt.join('') + '<button type="button" data-imp>Impressum</button>';
  menue(false);
}
function menue(auf) { $('leiste').classList.toggle('auf', auf); $('menueknopf').setAttribute('aria-expanded', auf); }
$('menueknopf').onclick = () => menue(!$('leiste').classList.contains('auf'));
document.addEventListener('click', x => { if (!x.target.closest('#leiste') || x.target.closest('[data-imp]')) menue(false); });
document.addEventListener('keydown', x => { if (x.key === 'Escape' && $('leiste').classList.contains('auf')) { menue(false); $('menueknopf').focus(); } });

/* ---------- Makler: Wohnung anlegen ---------- */
/* Das Prinzip auf dem Start, immer mit der Beispielwohnung */
function zeichnePrinzip() {
  const v = {...BASIS, kfwz: werteAm().kfwz, ...ANNAHMEN, ...BEISPIEL};
  const S = ergebnis(v).ist;
  $('qngm').innerHTML = absaetze(wasIstQng(false)); $('vorteilem').innerHTML = punkte(foerderungen(v, S, false));
  $('prinzipm').innerHTML = prinzip(v, S, false);
  $('prinzipmt').textContent = `Beispiel: Objekt für ${eur(v.kp)}, Kunde ledig, ${eur(v.zve)} Einkommen, ${v.ek} % Eigenkapital.`;
}
$('bl').innerHTML = '<option value="">Bitte wählen</option>' + BL.map(b => `<option value="${b[0]}">${b[1]}</option>`).join('');
$('um').innerHTML = '<option value="">Monat</option>' + MONATE.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('');

/* Die Liste der Jahre hängt an der Fertigstellung. Der gewählte Wert bleibt immer stehen. */
function setzeUj(uj = Number($('uj').value) || '') {
  const f = pruefe('fertig', $('fertig').value).wert, neu = '<option value="">Jahr</option>' + jahreZurWahl(f, uj || undefined).map(j => `<option>${j}</option>`).join('');
  if ($('uj').dataset.liste !== neu) { $('uj').innerHTML = neu; $('uj').dataset.liste = neu; }
  $('uj').value = uj;
}
function setze(o) {
  $('um').value = o.um || '';
  $('name').value = o.name || '';
  $('bl').value = o.bl || '';
  for (const k in FELD) if (k !== 'uj') $(FELD[k]).value = typeof o[k] === 'number' ? (JAHRE.includes(k) ? o[k] : de(o[k])) : '';
  setzeUj(o.uj);
  for (const k of ['qng', 'ba', 'eh40']) for (const r of document.getElementsByName(k)) r.checked = k in o && r.value === (o[k] ? '1' : '0');
}
function hole() {
  const o = {name: $('name').value.trim() || 'Objekt'}, falsch = {};
  if ($('bl').value) o.bl = $('bl').value;
  if ($('um').value) o.um = Number($('um').value);
  for (const k in FELD) {
    const p = pruefe(k, $(FELD[k]).value);
    if ('wert' in p) o[k] = p.wert; else if (p.falsch) falsch[k] = p; else if (k in ANNAHMEN) o[k] = ANNAHMEN[k];
  }
  for (const k of ['qng', 'ba', 'eh40']) { const r = document.querySelector(`input[name=${k}]:checked`); if (r) o[k] = r.value === '1'; }
  if (istAlt(o)) { o.qng = o.ba = false; }
  if (o.qng !== false || istAlt(o)) delete o.eh40;
  o.am = heute();
  return {o, falsch};
}
/* wo: melde1 auf dem Start, melde beim Prüfen */
function melde(wo, titel, zeilen = []) {
  $('melde1').hidden = $('melde').hidden = true; if (!titel) return;
  $(wo).hidden = false; $(wo).innerHTML = `<p><b>${esc(titel)}</b></p>` + zeilen.map(z => `<p>${esc(z)}</p>`).join('');
  if (wo === 'melde1') $(wo).scrollIntoView({block: 'center'});
}
async function nimm(file) {
  if (!file || !maklerModus || gesperrt()) return;
  if (seite !== 'm1') geh('m1');
  const b = $('dateibtn'); b.textContent = 'Exposé wird gelesen …'; melde();
  let r;
  try { r = await lesePdf(file); }
  catch (e) {
    console.error(e);
    const grund = {PasswordException: 'Das PDF ist mit einem Passwort geschützt.', InvalidPDFException: 'Die Datei ist kein gültiges PDF.'}[e?.name];
    melde('melde1', grund ? 'Diese Datei lässt sich nicht lesen.' : 'Der PDF-Leser funktioniert gerade nicht.', [grund || 'Bitte die Seite neu laden und den Browser aktualisieren.', 'Sie können die Angaben auch von Hand eintragen.']); return;
  } finally { b.textContent = 'Exposé auswählen'; }
  if (!r.erkannt) { melde('melde1', 'Dieses Exposé kann der Rechner nicht lesen.', ['Der Aufbau ist unbekannt. Bitte tragen Sie die Angaben von Hand ein.']); return; }
  umQuelle = 'um' in r.werte ? 'expose' : 'auto';
  const n = pflicht({}).filter(k => k in r.werte).length;
  melde('melde', `Aus dem Exposé: ${n} von ${pflicht({}).length} Angaben.`, ['Bitte kurz vergleichen, ob alles stimmt.', ...r.hinweise]);
  oeffne({...ANNAHMEN, ...r.werte});
}
/* Wohnung zum Prüfen öffnen. Was schon stimmt, steht als Liste da, gefragt wird nur nach dem Rest. */
function oeffne(o, alles = false) {
  begonnen = true; dabei = new Set(); setze(o); zeichneTermin();
  if (!alles) { const p = pruefung(); dabei = new Set(['name', ...Object.keys(PFLICHT).filter(k => k in p.o && !p.fehlt.includes(k) && !(k in p.falsch) && !(k === 'um' && umQuelle !== 'hand'))]); }
  $('annahmenfelder').open = false;
  zeichneMakler(); geh('m2');
}
/* Kein Termin bekannt: vorschlagen und dazuschreiben, woher der Wert kommt */
function zeichneTermin() {
  const jetzt = new Date().getFullYear();
  if (umQuelle === 'auto') {
    const f = lese($('fertig').value), fertig = f >= ZAHL.fertig[0] && f <= ZAHL.fertig[1] ? f : undefined, w = vorschlag(fertig);
    $('um').value = begonnen ? w.um : ''; setzeUj(begonnen ? w.uj : '');
  } else setzeUj();
  const spaeter = Number($('uj').value) > jetzt;
  $('umhint').textContent = !begonnen ? 'Ab dann zählen Miete und Abschreibung.'
    : umQuelle === 'auto' ? (spaeter ? 'Automatisch: Dezember im Jahr der Fertigstellung, vorsichtig gerechnet. Bitte den echten Monat wählen.' : 'Automatisch: der aktuelle Monat. Bitte prüfen.')
    : umQuelle === 'expose' ? 'Aus dem Exposé. Bitte kurz prüfen.' : 'Von Ihnen eingetragen oder bestätigt.';
  zeichneRegler();
}
/* Der Regler folgt dem Feld. Ohne Eintrag steht der Knopf auf dem heutigen Jahr, das Feld bleibt leer. */
function zeichneRegler() {
  const heuer = new Date().getFullYear(), f = pruefe('fertig', $('fertig').value).wert, r = $('fertigr');
  r.min = 2023; r.max = Math.max(heuer + 5, Math.min(f || 0, 2100)); r.value = f || heuer; r.setAttribute('aria-valuetext', f ? String(f) : 'noch nicht eingetragen'); fuelle(r);
  $('fertigg').innerHTML = `<span>${r.min}</span><span>${r.max}</span>`;
  $('fertighint').classList.toggle('rot', f < 2023);
  $('fertighint').textContent = f < 2023 ? `Baujahr ${f}, stimmt das? Vor 2023 gibt es keine QNG-Vorteile. Gerechnet wird trotzdem, mit der normalen Abschreibung von ${pct(linearSatz(f))} pro Jahr.`
    : 'Die Übergabe muss im selben Jahr sein wie die Fertigstellung. Danach gilt das Objekt steuerlich nicht mehr als neu. Ältere Häuser: Jahr eintippen.';
}
function schiebe() { $('fertig').value = $('fertigr').value; zeichneMakler(); }
function pruefung() {
  const {o, falsch} = hole(), zuFrueh = !pruefeTermin(o);
  const fehlt = pflicht(o).filter(k => !(k in falsch) && (!(k in o) || (k === 'um' && ((!('uj' in o) && !falsch.uj) || zuFrueh))));
  return {o, falsch, fehlt, zuFrueh, alt: istAlt(o), ok: !fehlt.length && !Object.keys(falsch).length};
}
const linkFertig = () => begonnen && pruefung().ok;
const MIETHINWEIS = $('mietehint').textContent;
function zeichneMakler() {
  zeichneTermin();
  const {o, falsch, fehlt, zuFrueh, alt, ok} = pruefung(), schlecht = Object.keys(falsch);
  $('feh40').hidden = alt || o.qng !== false;
  /* Altes Haus: Baujahr und beide Fragen bleiben sichtbar, die Fragen sind weiß und gesperrt. Die Auswahl bleibt gemerkt. */
  for (const k of ['qng', 'ba']) { $('f' + k).classList.toggle('gesperrt', alt); for (const e of document.getElementsByName(k)) e.disabled = alt; }
  if (alt) for (const k of ['fertig', 'qng', 'ba']) dabei.delete(k);
  for (const b of $('gawahl').children) b.setAttribute('aria-pressed', Number(b.dataset.ga) === o.ga);
  if (schlecht.some(k => k in ANNAHMEN)) $('annahmenfelder').open = true;
  if (!zuFrueh && !alt && status(o) === 'zuspaet' && o.um && o.uj) $('umhint').textContent += ` Achtung: Das ist nach dem Jahr der Fertigstellung (${o.fertig}), dann gibt es keine QNG-Vorteile. Gerechnet wird trotzdem.`;
  if (zuFrueh) $('umhint').textContent = `Das passt nicht: Das Haus wird erst ${o.fertig} fertig.`;
  for (const f of document.querySelectorAll('#objekt .f')) {
    const k = f.dataset.k, f1 = k in falsch || (k === 'um' && 'uj' in falsch), f2 = fehlt.includes(k);
    if (f1 || f2) dabei.delete(k); /* passt etwas nicht mehr, kommt das Feld zurück */
    f.classList.toggle('falsch', f1); f.classList.toggle('fehlt', f2); f.classList.toggle('da', dabei.has(k));
  }
  $('mietehint').textContent = o.miete === 0 ? 'Bei 0 € Miete: Ohne Vermietung gibt es diesen Steuervorteil nicht.' : MIETHINWEIS; $('mietehint').classList.toggle('rot', o.miete === 0);
  $('dabei').hidden = !dabei.size;
  const land = BL.find(b => b[0] === o.bl)?.[1], ja = b => b ? 'Ja' : 'Nein';
  const zeilen = {name: () => o.name, kp: () => eur(o.kp), wf: () => de(o.wf) + ' m²', miete: () => eur(o.miete), ga: () => pct(o.ga), bl: () => land, makler: () => pct(o.makler), fertig: () => String(o.fertig), um: () => terminText(o), qng: () => ja(o.qng), eh40: () => ja(o.eh40), ba: () => ja(o.ba)};
  const titel = {...PFLICHT, name: 'Bezeichnung', miete: 'Miete', ba: 'Bauantrag ab 2023'};
  $('dabeiliste').innerHTML = reihen(Object.keys(zeilen).filter(k => k !== 'name' && dabei.has(k) && (k !== 'eh40' || o.qng === false)).map(k => [titel[k], zeilen[k](), k === 'kp']));
  const n = fehlt.length + schlecht.length;
  $('m2h').textContent = !n ? 'Alles da.' : `${n < 5 ? 'Fast fertig. ' : ''}Noch ${n} ${n === 1 ? 'Angabe' : 'Angaben'}.`;
  $('m2u').textContent = o.name;
  const grenze = k => `${NAMEN[k]} (${JAHRE.includes(k) ? falsch[k].min : de(falsch[k].min)} bis ${JAHRE.includes(k) ? falsch[k].max : de(falsch[k].max)}${EINHEIT[k] || ''})`;
  $('fehlt').innerHTML = schlecht.length ? `<b class="rot">Bitte prüfen:</b> ${schlecht.map(grenze).join(', ')}`
    : fehlt.length ? `<b>Es ${fehlt.length === 1 ? 'fehlt' : 'fehlen'} noch:</b> ${fehlt.map(k => PFLICHT[k]).join(', ')}` : '';
  $('fehlt').hidden = ok; $('weiter').setAttribute('aria-disabled', !ok);
}

/* ---------- Makler: Link teilen ---------- */
function zeichneLink() {
  const {o} = pruefung(), v = {...BASIS, kfwz: werteAm(o.am).kfwz, ...ANNAHMEN, ...o}, e = ergebnis(v), r = e.ist.rows[0], plus = r.spar >= 0;
  $('m3tag').textContent = datum(o.am);
  $('minil').textContent = plus ? 'Sie sparen im 1. Jahr' : 'Sie zahlen im 1. Jahr mehr'; $('miniz').textContent = eur(Math.abs(r.spar));
  $('minib').hidden = !plus; $('minib').innerHTML = ring(r.spar, r.t0);
  $('minit').textContent = `${o.name}, gerechnet mit ${eur(v.zve)} Einkommen, ledig.`;
  const w = [...auffaellig(o), ...(o.miete === 0 ? ['Es sind 0 € Miete eingetragen. Ohne Vermietung gibt es diesen Steuervorteil nicht.'] : []), ...(e.status !== 'ok' ? [ohneQng(o, e.status) + ' Es gibt keine QNG-Vorteile, gerechnet wird trotzdem.'] : []), ...(alter() > 30 ? [`Zinsen und Steuerwerte sind vom ${datum(werteAm(o.am).ab)}. Bitte aktualisieren lassen.`] : [])];
  $('achtung').hidden = !w.length; $('achtung').innerHTML = w.map(t => `<p><b>Bitte prüfen:</b> ${esc(t)}</p>`).join('');
  $('linkfeld').value = location.href.split('#')[0] + packe(o) + '&s=' + schluessel; /* s öffnet dem Kunden Name und Kontakt */
  $('linkfeld').hidden = $('wege').hidden = true;
  const text = `${o.name}: So viel Steuern sparen Sie mit diesem Objekt.`;
  $('wegwa').href = 'https://wa.me/?text=' + encodeURIComponent(text + '\n' + $('linkfeld').value);
  $('wegmail').href = `mailto:?subject=${encodeURIComponent('QNG-Steuerrechner: ' + o.name)}&body=${encodeURIComponent(text + '\n\n' + $('linkfeld').value)}`;
  return o;
}
$('teilen').onclick = async () => {
  const o = zeichneLink(); /* falls die Seite seit gestern offen ist: neuer Tag, neuer Link */
  if (!navigator.share) { $('wege').hidden = false; return; } /* kein Teilen-Menü im Browser: WhatsApp und E-Mail anbieten */
  try { await navigator.share({title: 'QNG-Steuerrechner', text: `${o.name}: So viel Steuern sparen Sie mit diesem Objekt.`, url: $('linkfeld').value}); }
  catch (e) { if (e.name !== 'AbortError') $('wege').hidden = false; }
};
async function kopiere() {
  zeichneLink();
  const f = $('linkfeld'), b = $('kopieren'); let ok = true;
  try { await navigator.clipboard.writeText(f.value); }
  catch (e) { f.hidden = false; f.focus(); f.select(); try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } }
  b.textContent = ok ? 'Link kopiert ✓' : 'Unten markiert'; setTimeout(() => { b.textContent = 'Link kopieren'; }, 2500);
}
$('kopieren').onclick = kopiere;
/* Kundenseite im selben Fenster: klappt überall, auch wenn Makler und Kunde auf ein Handy schauen */
$('ansicht').onclick = () => { ausLink = entpacke(packe(zeichneLink())); $('zumlink').hidden = false; startKunde(); geh('k1'); };
$('zumlink').onclick = () => geh('m3');

/* ---------- Kunde ---------- */
function startKunde() { selbst = false; mieteK = ausLink.miete; $('kmiete').value = de(mieteK); zeichneSelbst(); }
function zeichneSelbst() {
  $('selbst').setAttribute('aria-pressed', selbst); $('selbsth').hidden = !selbst;
  $('kmiete').disabled = $('zumergebnis').disabled = selbst;
}
let ekP = BASIS.ek; /* Eigenkapital genau in %, Betrag und Prozent zeigen beide diesen Wert */
function werte() {
  const z = lese($('zve').value);
  return {...BASIS, kfwz: werteAm(ausLink.am).kfwz, ...ANNAHMEN, ...ausLink, miete: mieteK, zve: Number.isFinite(z) ? Math.max(0, z) : 0,
    verh: document.querySelector('input[name=verh]:checked').value === '1', ek: ekP};
}
const eine = n => n.toLocaleString('de-DE', {maximumFractionDigits: 1});
let ende = reglerEnde(BASIS.zve); /* rechtes Ende des Einkommensreglers, wächst mit */
function stelleZve(n) { ende = reglerEnde(n); $('zver').value = zuStellung(n, ende); }
const fuelle = r => r.style.setProperty('--p', Math.max(0, Math.min(100, (r.value - r.min) / (r.max - r.min) * 100)) + '%');

function zeichne() {
  const o = {...ausLink, miete: mieteK}, v = werte(), e = ergebnis(v), S = e.ist, r = S.rows[0];
  const land = S.bl[1];
  const termin = terminText(o), teil = S.monate < 12;
  $('objektzeile').innerHTML = reihen([['Kaufpreis', eur(o.kp), true], ['Wohnfläche', de(o.wf) + ' m²'], ['Miete oder erwartete Miete', eur(o.miete)], ['Bundesland', land], ['Übergabe', termin]]);
  const leer = ohneMiete(o); $('vermieten').hidden = !leer; $('nullh').hidden = !leer || selbst;
  for (const i of ['vermieten', 'nullh']) $(i).innerHTML = leer ? `<b>${leer[0]}</b> ${leer[1]}` : '';
  const grund = ohneQng(o, e.status); $('statushinweis').hidden = !grund;
  $('statushinweis').innerHTML = `<b>Für dieses Objekt gibt es keine QNG-Vorteile.</b> ${esc(grund)} Ihre Steuerersparnis rechnen wir trotzdem aus.`;

  /* Kopf: Ersparnis für 1, 5 und 10 Jahre, der Ring zeigt den gewählten Zeitraum */
  const summe = (k, n) => S.rows.slice(0, n).reduce((a, x) => a + x[k], 0), n = zeit;
  const spar = summe('spar', n), t0 = summe('t0', n), t1 = summe('t1', n), plus = spar >= 0, keine = r.t0 < 1;
  const wann = n === 1 ? 'im 1. Jahr' : teil ? `von ${o.uj} bis ${o.uj + n - 1}` : `in ${n} Jahren`;
  $('k1h').textContent = keine || r.spar > 0 ? 'So spart dieses Objekt Steuern.' : 'Was macht dieses Objekt mit Ihrer Steuer?';
  $('k1u').textContent = o.name;
  $('qngk').innerHTML = absaetze(wasIstQng()); $('vorteilek').innerHTML = punkte(foerderungen(o, S)); $('schrittek').innerHTML = punkte(SCHRITTE);
  $('prinzipk').innerHTML = prinzip(v, S, true);
  const angaben = `${eur(v.zve)} Einkommen, ${v.verh ? 'verheiratet' : 'ledig'}, ${eine(v.ek)} % Eigenkapital.`;
  $('prinzipkt').textContent = beruehrt ? `Gerechnet mit Ihren Angaben: ${angaben}` : `Beispiel mit ${angaben} Gleich rechnen Sie mit Ihren Zahlen.`;
  const minus = [1, 5, 10].some(j => summe('spar', j) < -0.5);
  for (const j of [1, 5, 10]) $('z' + j).textContent = eur(summe('spar', j));
  $('hs').textContent = keine ? ($('zve').value.trim() ? 'Bei diesem Einkommen zahlen Sie keine Einkommensteuer.' : 'Bitte tragen Sie Ihr Einkommen ein.')
    : minus ? 'Ein Minus heißt: Sie zahlen mehr Einkommensteuer, weil das Objekt Gewinn macht.' : '';
  $('hs').hidden = !$('hs').textContent;
  $('k3h').textContent = keine || minus ? 'Ihr Ergebnis' : 'Das sparen Sie an Steuern';
  $('ringteil').hidden = keine || !plus; $('ringt').textContent = `Ihre Einkommensteuer ${wann}`; $('ring').innerHTML = ring(spar, t0);

  /* Angaben. Das Feld, in dem gerade getippt wird, bleibt in Ruhe. */
  $('verhhint').hidden = !v.verh;
  for (const [id, wert] of [['eke', eine(Math.round(S.ekE))], ['ek', eine(ekP)]]) if (document.activeElement !== $(id)) $(id).value = wert;
  $('ekr').value = ekP;
  $('ekh').textContent = `Kaufpreis und ${eur(S.nk)} Nebenkosten sind zusammen ${eur(S.ges)}. Kredit: ${eur(S.D)}.`;
  $('zver').setAttribute('aria-valuetext', eur(v.zve)); $('zveende').textContent = eur(ende);
  for (const i of ['zver', 'ekr']) fuelle($(i));

  /* Ergebnis */
  const mh = keine ? null : monatsHinweis(v, e); $('monatshinweis').hidden = !mh;
  if (mh) $('monatshinweis').innerHTML = (mh.titel ? `<b>${esc(mh.titel)}</b> ` : '') + esc(mh.text);
  /* Dieselben Zahlen wie oben im Ring, als einfache Rechnung */
  $('steuerh').textContent = `Ihre Einkommensteuer ${wann}`;
  $('steuerzeilen').innerHTML = reihen([['Ohne das Objekt zahlen Sie', eur(t0)], ['Mit dem Objekt zahlen Sie', eur(t1)], [plus ? 'Das sparen Sie' : 'Das zahlen Sie mehr', eur(Math.abs(spar)), true]]);

  $('jlead').textContent = 'Ziehen Sie über die Linie oder tippen Sie auf ein Jahr. ' + (S.sonderOk ? 'Nach vier Jahren endet die Sonderabschreibung, dann kommt pro Jahr weniger dazu.' : 'Die Abschreibung wirkt jedes Jahr, der Effekt wird mit der Zeit kleiner.');
  const c = n => `<td>${sgn(n)}</td>`, sum = k => summe(k, 10);
  $('tab').innerHTML = '<thead><tr><th>Jahr</th><th>Miete</th><th>Zinsen</th><th>Tilgung</th><th>Abschreibung</th><th>Steuerersparnis</th><th>Überschuss</th></tr></thead><tbody>' +
    S.rows.map(x => `<tr><td>${x.y}${teil && x.y === 1 ? ` (${S.monate} Mon.)` : ''}</td><td>${eur(x.miete)}</td><td>${eur(x.zinsen)}</td><td>${eur(x.tilg)}</td><td>${eur(x.afa + x.son)}</td>${c(x.spar)}${c(x.cfn)}</tr>`).join('') +
    `<tr><td>Summe</td><td>${eur(sum('miete'))}</td><td>${eur(sum('zinsen'))}</td><td>${eur(sum('tilg'))}</td><td>${eur(sum('afa') + sum('son'))}</td>${c(sum('spar'))}${c(sum('cfn'))}</tr></tbody>`;

  /* Ohne Sonderabschreibung bleibt vom Siegel nur der günstigere Kredit. Balken würden dann in die Irre führen. */
  const sonder = e.mit.unter && v.ba, mx = Math.max(e.ohne.spar10, e.mit.spar10, 1);
  $('vergleich').hidden = e.status !== 'ok'; $('vgl').hidden = !sonder;
  $('vh').textContent = v.qng ? `Das Siegel bringt Ihnen ${eur(e.vorteil)}` : `Mit QNG-Siegel wären es ${eur(e.vorteil)} mehr`;
  $('vgl').innerHTML = [['Ohne Siegel', e.ohne.spar10], ['Mit Siegel', e.mit.spar10, true]].map(([t, n, an]) => `<div${an ? ' class="an"' : ''}><p>${t}<b>${eur(n)}</b></p><i style="width:${Math.max(.5, n / mx * 100)}%"></i></div>`).join('');
  const st = siegelText(v, e);
  $('vtitel').hidden = !sonder; $('vtitel').textContent = st.titel;
  $('vtext').innerHTML = sonder ? `<p>${st.start}</p>${st.punkte.length ? `<p>${st.dazu}</p>` : ''}${st.punkte.map(([n, was, x]) => `<p><b>${eur(n)} ${was}</b><br>${x}</p>`).join('')}<p><b>${st.summe}</b></p>`
    : `<p>In 10 Jahren unterm Strich. Die Sonderabschreibung entfällt bei diesem Objekt. ${v.qng ? 'Vom Siegel bleibt' : 'Von einem Siegel bliebe'} nur der günstigere KfW-Kredit.</p>`;

  $('chk').innerHTML = pruefliste(o, e).map(([k, t]) => `<li>${icon(k)}<span>${t}</span></li>`).join('');
  $('pdfbild').innerHTML = `<b>Ihr Steuervorteil</b><i></i>${ring(r.spar, r.t0).split('<div')[0]}${'<i></i>'.repeat(5)}`;

  $('annahmen').innerHTML = [
    `<b>${standText(o.am)}.</b> Dieser Link rechnet immer mit diesen Werten.`,
    `Kaufnebenkosten: Grunderwerbsteuer ${pct(S.bl[2])} (${land}), Notar und Grundbuch ${pct(v.notar)}, Käuferprovision ${pct(v.makler)}.`,
    `Grundstücksanteil ${pct(v.ga)}, Mietsteigerung ${pct(v.mst)} pro Jahr. Verwaltung und Reparaturen sind nicht eingerechnet.`,
    `Kredit ${eur(S.D)}${S.kfwD ? `, davon KfW ${eur(S.kfwD)} zu ${pct(v.kfwz)}` : ''}, Bankzins ${pct(S.zins)} (Marktniveau), Tilgung ${pct(v.tilg)}.`,
    `Einkommensteuertarif ${werteAm(o.am).tarif} mit Solidaritätszuschlag, ohne Kirchensteuer. Gleiches Einkommen in allen Jahren.`,
    `Übergabe ${termin}${v.uauto ? ' (automatisch eingetragen)' : ''}.${teil ? ` Im 1. Jahr zählen Miete, Zinsen und normale Abschreibung für ${S.monate} von 12 Monaten${S.sonderOk ? ', die Sonderabschreibung für das ganze Jahr' : ''}.` : ' Das 1. Jahr zählt mit 12 Monaten.'}`,
    e.status !== 'ok' ? `Lineare Abschreibung ${pct(linearSatz(o.fertig))}.` : 'Degressive Abschreibung 5 %' + (S.sonderOk ? ' und Sonderabschreibung 5 % in den ersten vier Jahren.' : '.'),
    e.status !== 'ok' ? '' : v.qng || v.eh40 ? 'Der Vergleich ohne Siegel rechnet mit bis zu 100.000 € KfW-Kredit für ein Effizienzhaus 40.' : 'Der Vergleich ohne Siegel rechnet ohne KfW-Kredit, weil das Haus kein Effizienzhaus 40 ist.'
  ].filter(Boolean).map(t => `<p>${t}</p>`).join('');
  letztes = {o, v, e, land};
  zeichneJahr();
}

/* Die Linie: ein Tipp oder Zug wählt das Jahr */
function zeichneJahr() {
  const R = letztes.e.ist.rows, L = $('linie');
  L.innerHTML = linie(R, jahr, letztes.o.uj, L.clientWidth || 350);
  L.setAttribute('aria-valuenow', jahr); L.setAttribute('aria-valuetext', [...L.querySelector('.tipp').children].map(e => e.textContent).join('. '));
}
const waehle = j => { if (j !== jahr) { jahr = j; zeichneJahr(); } };

/* ---------- Angaben des Maklers ---------- */
for (const e of document.querySelectorAll('[data-stand]')) e.textContent = standText(ausLink?.am || heute());
$('impinhalt').innerHTML = IMPRESSUM.map(esc).join('<br>');
let haupt = $('haupttat');
function zeichneBerater() {
  for (const e of document.querySelectorAll('[data-m]')) e.textContent = MAKLER[e.dataset.m];
  if (MAKLER.foto) { $('foto').src = MAKLER.foto; $('foto').alt = ''; $('foto').hidden = false; }
  $('entwurf').hidden = MAKLER.freigegeben;
  const K = MAKLER.kontakt, tel = K.aktiv && K.telefon, post = K.aktiv && K.email;
  const anruf = 'tel:' + K.telefon.replace(/[^\d+]/g, ''), brief = `mailto:${K.email}?subject=${encodeURIComponent('Frage zu: ' + (ausLink?.name || 'QNG-Objekt'))}`;
  for (const e of document.querySelectorAll('.ansprech')) e.innerHTML = !MAKLER.name ? '' : `<div class="teil"><h2 class="linie">Ich für Sie</h2>${MAKLER.foto ? `<img class="foto" src="${esc(MAKLER.foto)}" alt="${esc(MAKLER.name)}">` : ''}<p class="name">${esc(MAKLER.name)}</p><p>${esc(MAKLER.beruf)}</p>` +
    (tel || post ? `<dl class="daten"><dt class="fett">Kontaktdaten</dt><dd></dd>${tel ? `<dt>Mobil</dt><dd><a href="${esc(anruf)}">${esc(K.telefon)}</a></dd>` : ''}${post ? `<dt>E-Mail</dt><dd><a href="${esc(brief)}">${esc(K.email)}</a></dd>` : ''}</dl>` : '') + '</div>';
  /* Unten rechts steht immer das Wichtigste: anrufen, sonst schreiben, sonst das PDF */
  const h = document.createElement(tel || post ? 'a' : 'button'); h.className = 'btn';
  if (tel || post) { h.href = tel ? anruf : brief; h.textContent = tel ? 'Berater anrufen' : 'E-Mail schreiben'; } else { h.type = 'button'; h.id = 'pdf2'; h.textContent = 'PDF herunterladen'; h.onclick = () => $('pdf').click(); }
  haupt.replaceWith(h); haupt = h;
}
zeichneBerater();

/* ---------- Bedienung ---------- */
for (const f of [$('objekt'), $('angaben')]) f.addEventListener('submit', x => x.preventDefault());
$('angaben').addEventListener('input', x => {
  beruehrt = true;
  const id = x.target.id, n = lese(x.target.value), gut = Number.isFinite(n) ? Math.max(0, n) : 0;
  if (id === 'kmiete') mieteK = Number.isFinite(n) ? Math.min(ZAHL.miete[1], gut) : ausLink.miete; /* leer: es gilt die Miete vom Makler */
  if (id === 'ekr') ekP = +$('ekr').value;
  if (id === 'ek') ekP = Math.min(100, gut);
  if (id === 'eke') ekP = Math.min(100, gut / letztes.e.ist.ges * 100);
  if (id === 'zver') $('zve').value = de(zuEinkommen(+$('zver').value, ende));
  if (id === 'zve') stelleZve(gut);
  if (x.target.id.startsWith('zve')) $('zvehint').textContent = 'Pro Jahr. Steht in Ihrem Steuerbescheid.';
  zeichne();
});
$('kmiete').addEventListener('blur', () => { $('kmiete').value = de(mieteK); });
$('selbst').onclick = () => { selbst = !selbst; zeichneSelbst(); zeichne(); zeichneMenue(); };
if (ausLink) startKunde();
$('zve').value = de(BASIS.zve); stelleZve(BASIS.zve);
$('zve').addEventListener('blur', () => { const n = lese($('zve').value); $('zve').value = Number.isFinite(n) ? de(Math.max(0, n)) : '0'; zeichne(); });
/* Ganz rechts festgehalten: Das Einkommen läuft weiter, bis man loslässt oder nach links zieht.
   Der Knopf bleibt dabei unter dem Finger. Nach dem Loslassen rückt er zurück und hat rechts wieder Platz. */
{
  const R = $('zver'); let haelt = false, uhr = 0;
  const schritt = () => {
    if (!haelt || +R.value < STUFEN) return stopp();
    ende = wachse(Math.max(ende, BASIS.zve)); $('zve').value = de(ende); beruehrt = true; zeichne();
  };
  const stopp = () => { clearInterval(uhr); uhr = 0; };
  const los = () => { if (haelt && !uhr && +R.value === STUFEN) uhr = setInterval(schritt, 70); };
  const an = () => { haelt = true; setTimeout(los, 150); }, aus = () => { haelt = false; stopp(); };
  R.addEventListener('pointerdown', x => { if (x.pointerType !== 'touch') an(); });
  R.addEventListener('touchstart', an, {passive: true});
  R.addEventListener('input', los);
  for (const t of ['pointerup', 'touchend', 'touchcancel', 'blur']) window.addEventListener(t, aus);
  R.addEventListener('change', aus);
}
$('zver').addEventListener('change', () => { if (+$('zver').value === STUFEN || ende > 250000) { stelleZve(lese($('zve').value)); zeichne(); } });
for (const i of ['ek', 'eke']) $(i).addEventListener('blur', () => setTimeout(zeichne));
for (const r of document.getElementsByName('zeit')) r.onchange = () => { zeit = jahr = +r.value; zeichne(); };
{
  const L = $('linie'), bei = x => { const r = L.getBoundingClientRect(); return jahrBei(x.clientX - r.left, r.width); };
  let start = null; /* Erst ab 6 px seitwärts zählt es als Ziehen, sonst würde Scrollen das Jahr verstellen */
  L.addEventListener('pointerdown', x => { start = x.clientX; try { L.setPointerCapture(x.pointerId); } catch (e) { /* ohne Festhalten geht es auch */ } });
  L.addEventListener('pointermove', x => { if (start !== null && (start === true || Math.abs(x.clientX - start) > 6)) { start = true; waehle(bei(x)); } });
  for (const t of ['pointerup', 'pointercancel']) L.addEventListener(t, () => { start = null; });
  L.addEventListener('click', x => waehle(bei(x)));
  L.addEventListener('keydown', x => { const j = {ArrowRight: jahr + 1, ArrowUp: jahr + 1, ArrowLeft: jahr - 1, ArrowDown: jahr - 1, Home: 1, End: 10}[x.key]; if (j) { x.preventDefault(); waehle(Math.min(10, j)); } else if (j === 0) x.preventDefault(); });
  for (const [z, t] of [[window, 'resize'], [$('dlinie'), 'toggle']]) z.addEventListener(t, () => { if (seite === 'k3') zeichneJahr(); });
}
$('fertigr').addEventListener('click', schiebe); /* auch ein Tipp ohne Schieben übernimmt den Wert */
$('objekt').addEventListener('input', x => { if (x.target.id === 'fertigr') return schiebe(); if (['um', 'uj'].includes(x.target.id)) umQuelle = 'hand'; zeichneMakler(); });
$('gawahl').addEventListener('click', x => { const b = x.target.closest('[data-ga]'); if (b) { $('ga').value = b.dataset.ga; zeichneMakler(); } });
$('aendern').onclick = () => { dabei.clear(); zeichneMakler(); $('objekt').scrollIntoView(); $('name').focus({preventScroll: true}); };
for (const k in FELD) if (!JAHRE.includes(k)) $(FELD[k]).addEventListener('blur', x => { const n = lese(x.target.value); if (Number.isFinite(n)) x.target.value = de(n); });
/* Fehlt noch etwas, springt der Knopf zum ersten offenen Feld */
$('weiter').onclick = () => {
  if (linkFertig()) { geh('m3'); return; }
  const f = document.querySelector('#objekt .f.falsch,#objekt .f.fehlt'); if (!f) return;
  f.scrollIntoView({block: 'center'}); f.querySelector('input,select').focus({preventScroll: true});
};
$('datei').addEventListener('change', async x => { await nimm(x.target.files[0]); x.target.value = ''; });
/* PDF ins Fenster ziehen. Ohne preventDefault würde der Browser es öffnen und alle Eingaben wären weg. */
for (const t of ['dragover', 'drop']) window.addEventListener(t, x => { if (x.dataTransfer?.types.includes('Files')) { x.preventDefault(); if (t === 'drop') nimm(x.dataTransfer.files[0]); } });
$('vonhand').onclick = () => { if (gesperrt()) return; umQuelle = 'auto'; melde(); oeffne(ANNAHMEN, true); };
$('beispiel').onclick = () => { if (gesperrt()) return; umQuelle = 'hand'; melde('melde', 'Beispielobjekt', ['Das sind Musterzahlen, kein echtes Angebot.']); oeffne({...ANNAHMEN, ...BEISPIEL}); };
$('leeren').onclick = () => { begonnen = false; umQuelle = 'auto'; melde(); setze(ANNAHMEN); geh('m1'); };
/* Ergebnis als PDF. Es entsteht schon, wenn das Ergebnis aufgeht. Der Knopf ist dann ein normaler Link in einen neuen Tab:
   Den sperrt kein Browser, und das Handy muss nicht im Hintergrund weiterrechnen. */
let pdfNr = 0;
async function bereitePdf() {
  const nr = ++pdfNr, k = $('pdf'); k.removeAttribute('href'); $('pdfstatus').textContent = '';
  try {
    const {alsDatei} = await import('./pdf.js?v=8f51ddf1'), {adresse, name} = await alsDatei(letztes, MAKLER);
    if (nr !== pdfNr) { URL.revokeObjectURL(adresse); return; } /* inzwischen anders gerechnet */
    k.href = adresse; k.dataset.name = name;
  } catch (e) { console.error(e); }
}
/* Diese zeigen kein PDF im neuen Tab: manche Android-Browser, Fenster in anderen Apps, Rechner auf dem Startbildschirm */
const ohneTab = () => navigator.pdfViewerEnabled === false || navigator.standalone === true || (/iPhone|iPad/.test(navigator.userAgent) && !/Safari\//.test(navigator.userAgent));
$('pdf').addEventListener('click', x => {
  const k = $('pdf');
  if (!k.href || ohneTab()) { x.preventDefault(); schau(); return; }
  const a = document.createElement('a'); a.href = k.href; a.download = k.dataset.name; a.className = 'link'; a.textContent = 'Als Datei speichern';
  $('pdfstatus').replaceChildren('Das PDF öffnet sich in einem neuen Tab. ', a);
});
$('pdf').addEventListener('keydown', x => { if (x.key === ' ' || (x.key === 'Enter' && !$('pdf').href)) { x.preventDefault(); $('pdf').click(); } });
/* Eigene Vorschau für Browser, die kein PDF im neuen Tab zeigen. Antippen vergrößert. */
async function schau() {
  const b = $('schaubild'), t = $('schaut'); b.replaceChildren(); b.classList.remove('gross'); t.textContent = 'PDF wird erstellt …'; $('schau').showModal();
  try {
    const {baue} = await import('./pdf.js?v=8f51ddf1'), cs = await zeigeSeiten((await baue(letztes, MAKLER)).output('arraybuffer'));
    cs.forEach((c, i) => { c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Vorschau vom PDF, Seite ${i + 1}`); }); b.replaceChildren(...cs); t.textContent = 'Zum Vergrößern auf die Seite tippen.';
  } catch (e) { console.error(e); t.textContent = 'Das hat nicht geklappt. Bitte speichern Sie das PDF.'; }
}
$('schaubild').onclick = x => {
  const b = $('schaubild'), r = b.getBoundingClientRect(), px = (x.clientX - r.left) / r.width, py = (x.clientY - r.top + b.scrollTop) / b.scrollHeight;
  if (b.classList.toggle('gross')) b.scrollTo(px * b.scrollWidth - r.width / 2, py * b.scrollHeight - r.height / 2);
};
$('schauzu').onclick = () => $('schau').close();
$('schaupdf').onclick = async () => {
  try { await (await import('./pdf.js?v=8f51ddf1')).sichere(letztes, MAKLER); $('schau').close(); }
  catch (e) { console.error(e); $('schaut').textContent = 'Das hat nicht geklappt. Bitte noch einmal versuchen.'; }
};
window.addEventListener('focus', () => { if (seite === 'm3') zeichneLink(); });

async function ladeAnleitung() {
  const z = $('anlinhalt'); if (z.childElementCount) return;
  try { const d = new DOMParser().parseFromString(await (await fetch('anleitung.html?v=8f51ddf1')).text(), 'text/html'); z.replaceChildren(...d.getElementById('inhalt').children); }
  catch (e) { z.textContent = 'Die Anleitung lässt sich gerade nicht laden.'; }
}

/* ---------- Start ---------- */
history.scrollRestoration = 'manual';
zeigeIntro(document.body); /* vor der ersten Seite, damit nichts aufblitzt */
function halt(titel, text) { $('halth').textContent = titel; $('haltt').textContent = text; zeige('halt'); }
zeichneSchloss();
if (maklerModus) { setze(ANNAHMEN); zeige('m1'); }
else if (defekt) halt('Dieser Link ist unvollständig.', 'Bitte lassen Sie sich den Link noch einmal schicken.');
else zeige('k1');
history.replaceState({seite, tiefe: 0}, '');
