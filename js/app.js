import {BL, BASIS, GRENZE_QM, ergebnis, status} from './rechnen.js';
import {werteAm, heute, datum, standText, alter} from './stand.js';
import {lesePdf} from './expose.js';
import {packe, entpacke, ZAHL} from './link.js';
import {lese, pruefe, auffaellig} from './eingabe.js';
import {MAKLER} from './makler.js';
import {MONATE, alsZahl, alsMonat, bereich, vorschlag, pruefeTermin, terminText, monatsHinweis} from './termin.js';
import {erklaerung} from './erklaerung.js';
import {eur, sgn, ring, linie, jahrBei, prinzip} from './bilder.js';

const $ = id => document.getElementById(id);
const pct = n => n.toLocaleString('de-DE', {maximumFractionDigits: 2}) + ' %';
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const de = n => n.toLocaleString('de-DE', {maximumFractionDigits: 2, useGrouping: true});

const FELD = {kp: 'kp', wf: 'wf', makler: 'maklerp', fertig: 'fertig', uj: 'uj', miete: 'miete', ga: 'ga', notar: 'notar', mst: 'mst', tilg: 'tilg'};
const PFLICHT = {kp: 'Kaufpreis', wf: 'Wohnfläche', bl: 'Bundesland', makler: 'Käuferprovision', fertig: 'Fertigstellung', um: 'Übergabe', miete: 'Miete', qng: 'QNG-Siegel', eh40: 'Effizienzhaus 40', ba: 'Bauantrag', ga: 'Grundstücksanteil'};
/* Nach dem Effizienzhaus 40 wird nur ohne Siegel gefragt, denn jedes QNG-Haus ist eines */
const pflicht = o => Object.keys(PFLICHT).filter(k => k !== 'eh40' || o.qng === false);
const NAMEN = {...PFLICHT, uj: 'Jahr der Übergabe', notar: 'Notar und Grundbuch', mst: 'Mietsteigerung', tilg: 'Tilgung'};
const EINHEIT = {kp: ' €', wf: ' m²', miete: ' €', ga: ' %', makler: ' %', notar: ' %', mst: ' %', tilg: ' %'};
const ANNAHMEN = {notar: BASIS.notar, mst: BASIS.mst, tilg: BASIS.tilg};
const BEISPIEL = {name: 'Beispielwohnung', bl: 'NW', kp: 400000, wf: 70, miete: 980, ga: 20, makler: 0, fertig: new Date().getFullYear() + 1, um: 10, uj: new Date().getFullYear() + 1, qng: true, ba: true};

let ausLink = entpacke(location.hash); /* auch gesetzt, wenn der Makler „Als Kunde ansehen“ antippt */
/* Ein kaputter Kundenlink darf dem Kunden nicht die Makler-Ansicht zeigen */
const defekt = !ausLink && location.hash.length > 1, maklerModus = !ausLink && !defekt;
let letztes = null, begonnen = false, beruehrt = false, seite = '', zeit = 1, jahr = 1;
let dabei = new Set(); /* Felder, die beim Öffnen schon stimmten. Sie stehen nur als Liste da. */
let umQuelle = 'auto'; /* auto = vom Gerät vorgeschlagen, expose = aus dem PDF, hand = selbst eingetragen oder bestätigt */
const JAHRE = ['fertig', 'uj'];
const ICON = {ok: '<path d="M4 12.5l5.5 5.5L20 6.5"/>', pruef: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.5l3.5 2"/>', bad: '<path d="M6 6l12 12M18 6L6 18"/>'};
const icon = k => `<svg viewBox="0 0 24 24" role="img" aria-label="${{ok: 'Passt', pruef: 'Noch prüfen', bad: 'Passt nicht'}[k]}">${ICON[k]}</svg>`;
const reihen = l => l.filter(Boolean).map(([a, b, f]) => `<dt${f ? ' class="fett"' : ''}>${esc(a)}</dt><dd${f ? ' class="fett"' : ''}>${esc(b)}</dd>`).join('');

/* ---------- Bildschirme: immer nur einer, die Zurück-Taste vom Handy funktioniert ---------- */
function zeige(ziel) {
  if (ziel === 'm3' && !linkFertig()) ziel = begonnen ? 'm2' : 'm1';
  if (ziel === 'm2' && !begonnen) ziel = 'm1';
  seite = ziel;
  const k = /^k(\d)$/.exec(ziel), id = k ? 'kunde' : ziel;
  for (const s of document.querySelectorAll('.s')) s.hidden = s.id !== id;
  if (k) { $('kunde').dataset.schritt = k[1]; zeichne(); }
  if (ziel === 'm1') zeichnePrinzip();
  if (ziel === 'm3') zeichneLink();
  if (ziel === 'anl') ladeAnleitung();
  scrollTo(0, 0);
  $(id).querySelector(k ? `h1.s${k[1]}` : 'h1').focus({preventScroll: true});
}
function geh(ziel) { zeige(ziel); if (history.state?.seite !== seite) history.pushState({seite, tiefe: (history.state?.tiefe || 0) + 1}, ''); }
/* Zurück im Verlauf, wenn es einen gibt. So landet man immer dort, wo man herkam. */
function zurueck(sonst) { if (history.state?.tiefe) history.back(); else geh(sonst); }
window.addEventListener('popstate', x => { if (x.state?.seite) zeige(x.state.seite); });
window.addEventListener('hashchange', () => location.reload());
document.addEventListener('click', x => {
  const b = x.target.closest('[data-zu],[data-zurueck],[data-imp]'); if (!b) return;
  if (b.dataset.zu) geh(b.dataset.zu); else if (b.dataset.zurueck) zurueck(b.dataset.zurueck);
  else $('imp').showModal();
});

/* ---------- Makler: Wohnung anlegen ---------- */
/* Das Prinzip auf dem Start, immer mit der Beispielwohnung */
function zeichnePrinzip() {
  const v = {...BASIS, kfwz: werteAm().kfwz, ...ANNAHMEN, ...BEISPIEL};
  $('prinzipm').innerHTML = prinzip(v, ergebnis(v).ist, false);
  $('prinzipmt').textContent = `Beispiel: Wohnung für ${eur(v.kp)}, Kunde ledig, ${eur(v.zve)} Einkommen, ${v.ek} % eigenes Geld.`;
}
$('bl').innerHTML = '<option value="">Bitte wählen</option>' + BL.map(b => `<option value="${b[0]}">${b[1]}</option>`).join('');
$('um').innerHTML = '<option value="">Monat</option>' + MONATE.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('');

function setze(o) {
  $('um').value = o.um || '';
  $('name').value = o.name || '';
  $('bl').value = o.bl || '';
  for (const k in FELD) $(FELD[k]).value = typeof o[k] === 'number' ? (JAHRE.includes(k) ? o[k] : de(o[k])) : '';
  for (const k of ['qng', 'ba', 'eh40']) for (const r of document.getElementsByName(k)) r.checked = k in o && r.value === (o[k] ? '1' : '0');
}
function hole() {
  const o = {name: $('name').value.trim() || 'Wohnung'}, falsch = {};
  if ($('bl').value) o.bl = $('bl').value;
  if ($('um').value) o.um = Number($('um').value);
  for (const k in FELD) {
    const p = pruefe(k, $(FELD[k]).value);
    if ('wert' in p) o[k] = p.wert; else if (p.falsch) falsch[k] = p; else if (k in ANNAHMEN) o[k] = ANNAHMEN[k];
  }
  for (const k of ['qng', 'ba', 'eh40']) { const r = document.querySelector(`input[name=${k}]:checked`); if (r) o[k] = r.value === '1'; }
  if (o.qng !== false) delete o.eh40;
  if (umQuelle === 'auto') o.uauto = true;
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
  if (!file || !maklerModus) return;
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
    $('um').value = begonnen ? w.um : ''; $('uj').value = begonnen ? w.uj : '';
  }
  const spaeter = Number($('uj').value) > jetzt;
  $('umhint').textContent = !begonnen ? 'Ab dann zählen Miete und Abschreibung.'
    : umQuelle === 'auto' ? (spaeter ? 'Automatisch: Dezember im Jahr der Fertigstellung, vorsichtig gerechnet. Bitte den echten Monat wählen.' : 'Automatisch: der aktuelle Monat. Bitte prüfen.')
    : umQuelle === 'expose' ? 'Aus dem Exposé. Bitte kurz prüfen.' : 'Von Ihnen eingetragen oder bestätigt.';
  $('umok').hidden = !(begonnen && umQuelle === 'auto');
  zeichneDatumsregler();
}
/* Beide Regler folgen den Feldern. Ohne Eintrag steht der Knopf auf dem heutigen Jahr, das Feld bleibt leer. */
function zeichneDatumsregler() {
  const heuer = new Date().getFullYear(), gut = k => pruefe(k, $(k).value).wert, f = gut('fertig'), uj = gut('uj'), um = Number($('um').value);
  const stelle = (r, min, max, wert, text, g) => { r.min = min; r.max = max; r.value = wert; r.setAttribute('aria-valuetext', text); fuelle(r); g.innerHTML = [min, max].map(n => `<span>${n > 9999 ? terminText(alsMonat(n)) : n}</span>`).join(''); };
  stelle($('fertigr'), 2023, Math.max(heuer + 5, Math.min(f || 0, 2100)), f || heuer, f ? String(f) : 'noch nicht eingetragen', $('fertigg'));
  const neu = f >= 2023 ? f : undefined, [a, b] = bereich(neu, uj);
  stelle($('umr'), a, b, um && uj ? alsZahl(um, uj) : a, um && uj ? terminText({um, uj}) : 'noch nicht eingetragen', $('umg'));
}
function schiebe(id) {
  if (id === 'fertigr') $('fertig').value = $('fertigr').value;
  else { const m = alsMonat(Number($('umr').value)); $('um').value = m.um; $('uj').value = m.uj; umQuelle = 'hand'; }
  zeichneMakler();
}
function pruefung() {
  const {o, falsch} = hole(), zuFrueh = !pruefeTermin(o);
  const fehlt = pflicht(o).filter(k => !(k in falsch) && (!(k in o) || (k === 'um' && ((!('uj' in o) && !falsch.uj) || zuFrueh))));
  const alt = status(o) === 'altbau';
  return {o, falsch, fehlt, zuFrueh, alt, ok: !fehlt.length && !Object.keys(falsch).length && !alt};
}
const linkFertig = () => begonnen && pruefung().ok;
function zeichneMakler() {
  zeichneTermin();
  const {o, falsch, fehlt, zuFrueh, alt, ok} = pruefung(), schlecht = Object.keys(falsch);
  $('feh40').hidden = o.qng !== false;
  if (schlecht.some(k => k in ANNAHMEN)) $('annahmenfelder').open = true;
  if (!zuFrueh && !alt && status(o) === 'zuspaet' && o.um && o.uj) $('umhint').textContent += ` Achtung: Das ist nach dem Jahr der Fertigstellung (${o.fertig}), dann gibt es die QNG-Vorteile nicht.`;
  if (zuFrueh) $('umhint').textContent = `Das passt nicht: Das Haus wird erst ${o.fertig} fertig.`;
  if (alt) dabei.delete('fertig');
  for (const f of document.querySelectorAll('#objekt .f')) {
    const k = f.dataset.k, f1 = k in falsch || (k === 'um' && 'uj' in falsch) || (k === 'fertig' && alt), f2 = fehlt.includes(k);
    if (f1 || f2) dabei.delete(k); /* passt etwas nicht mehr, kommt das Feld zurück */
    f.classList.toggle('falsch', f1); f.classList.toggle('fehlt', f2); f.classList.toggle('da', dabei.has(k));
  }
  $('dabei').hidden = !dabei.size;
  const land = BL.find(b => b[0] === o.bl)?.[1], ja = b => b ? 'Ja' : 'Nein';
  const zeilen = {name: () => o.name, kp: () => eur(o.kp), wf: () => de(o.wf) + ' m²', miete: () => eur(o.miete), ga: () => pct(o.ga), bl: () => land, makler: () => pct(o.makler), fertig: () => String(o.fertig), um: () => terminText(o), qng: () => ja(o.qng), eh40: () => ja(o.eh40), ba: () => ja(o.ba)};
  const titel = {...PFLICHT, name: 'Bezeichnung', miete: 'Kaltmiete', ba: 'Bauantrag ab 2023'};
  $('dabeiliste').innerHTML = reihen(Object.keys(zeilen).filter(k => k !== 'name' && dabei.has(k) && (k !== 'eh40' || o.qng === false)).map(k => [titel[k], zeilen[k](), k === 'kp']));
  const n = fehlt.length + schlecht.length;
  $('m2h').textContent = alt ? 'Kein Neubau' : !n ? 'Alles da.' : `${n < 5 ? 'Fast fertig. ' : ''}Noch ${n} ${n === 1 ? 'Angabe' : 'Angaben'}.`;
  $('m2u').textContent = o.name;
  const grenze = k => `${NAMEN[k]} (${JAHRE.includes(k) ? falsch[k].min : de(falsch[k].min)} bis ${JAHRE.includes(k) ? falsch[k].max : de(falsch[k].max)}${EINHEIT[k] || ''})`;
  $('fehlt').innerHTML = alt ? `<b>Diese Wohnung ist kein Neubau.</b> QNG-Vorteile gibt es nur für neue Wohnungen. Fertigstellung laut Eingabe: ${o.fertig}.`
    : schlecht.length ? `<b class="rot">Bitte prüfen:</b> ${schlecht.map(grenze).join(', ')}`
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
  const w = [...auffaellig(o), ...(e.status === 'zuspaet' ? ['Die Übergabe ist erst nach dem Jahr der Fertigstellung. Die QNG-Vorteile gibt es dann nicht.'] : []), ...(alter() > 30 ? [`Zinsen und Steuerwerte sind vom ${datum(werteAm(o.am).ab)}. Bitte aktualisieren lassen.`] : [])];
  $('achtung').hidden = !w.length; $('achtung').innerHTML = w.map(t => `<p><b>Bitte prüfen:</b> ${esc(t)}</p>`).join('');
  $('linkfeld').value = location.href.split('#')[0] + packe(o);
  $('linkfeld').hidden = $('wege').hidden = true;
  const text = `${o.name}: So viel Steuern sparen Sie mit dieser Wohnung.`;
  $('wegwa').href = 'https://wa.me/?text=' + encodeURIComponent(text + '\n' + $('linkfeld').value);
  $('wegmail').href = `mailto:?subject=${encodeURIComponent('QNG-Steuerrechner: ' + o.name)}&body=${encodeURIComponent(text + '\n\n' + $('linkfeld').value)}`;
  return o;
}
$('teilen').onclick = async () => {
  const o = zeichneLink(); /* falls die Seite seit gestern offen ist: neuer Tag, neuer Link */
  if (!navigator.share) { $('wege').hidden = false; return; } /* kein Teilen-Menü im Browser: WhatsApp und E-Mail anbieten */
  try { await navigator.share({title: 'QNG-Steuerrechner', text: `${o.name}: So viel Steuern sparen Sie mit dieser Wohnung.`, url: $('linkfeld').value}); }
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
$('ansicht').onclick = () => { ausLink = entpacke(packe(zeichneLink())); $('zumlink').hidden = false; geh('k1'); };
$('zumlink').onclick = () => geh('m3');

/* ---------- Kunde ---------- */
function werte() {
  const z = lese($('zve').value), g = lese($('ek').value);
  return {...BASIS, kfwz: werteAm(ausLink.am).kfwz, ...ANNAHMEN, ...ausLink, zve: Number.isFinite(z) ? Math.min(Math.max(0, z), 1e8) : 0,
    verh: document.querySelector('input[name=verh]:checked').value === '1', ek: Number.isFinite(g) ? Math.min(Math.max(0, g), 100) : 0};
}
const fuelle = r => r.style.setProperty('--p', Math.max(0, Math.min(100, (r.value - r.min) / (r.max - r.min) * 100)) + '%');

function zeichne() {
  const o = ausLink, v = werte(), e = ergebnis(v), S = e.ist, r = S.rows[0];
  const land = S.bl[1];
  const termin = terminText(o), teil = S.monate < 12;
  $('objektzeile').innerHTML = reihen([['Kaufpreis', eur(o.kp), true], ['Wohnfläche', de(o.wf) + ' m²'], ['Kaltmiete', eur(o.miete)], ['Bundesland', land], ['Übergabe', termin]]);
  const h = $('statushinweis'); h.hidden = e.status !== 'zuspaet';
  h.innerHTML = `<b>Hier gibt es die QNG-Vorteile nicht mehr.</b> Das Haus ist ${o.fertig} fertig, die Übergabe ist aber erst im ${termin}. Die Vorteile gibt es nur bei Übergabe spätestens im Jahr der Fertigstellung. Gerechnet ist nur mit der normalen Abschreibung von 3 %.`;

  /* Kopf: Zahl und Ring für 1, 5 oder 10 Jahre */
  const summe = (k, n) => S.rows.slice(0, n).reduce((a, x) => a + x[k], 0), n = zeit;
  const spar = summe('spar', n), t0 = summe('t0', n), t1 = summe('t1', n), plus = spar >= 0, keine = r.t0 < 1;
  const wann = n === 1 ? 'im 1. Jahr' : teil ? `von ${o.uj} bis ${o.uj + n - 1}` : `in ${n} Jahren`;
  $('k1h').textContent = keine || r.spar > 0 ? 'So spart diese Wohnung Steuern.' : 'Was macht diese Wohnung mit Ihrer Steuer?';
  $('k1u').textContent = o.name;
  const E = erklaerung(o, S, e.status);
  $('qngk').innerHTML = E.qng.map(t => `<p>${t}</p>`).join('');
  $('vorteilek').innerHTML = E.vorteile.map(([t, s]) => `<li><b>${t}</b>${s}</li>`).join('');
  $('achtungk').textContent = E.achtung; $('achtungk').hidden = !E.achtung;
  $('schrittek').innerHTML = E.schritte.map(([t, s]) => `<li><b>${t}</b>${s}</li>`).join('');
  $('prinzipk').innerHTML = prinzip(v, S, true);
  const angaben = `${eur(v.zve)} Einkommen, ${v.verh ? 'verheiratet' : 'ledig'}, ${de(v.ek)} % eigenes Geld.`;
  $('prinzipkt').textContent = beruehrt ? `Gerechnet mit Ihren Angaben: ${angaben}` : `Beispiel mit ${angaben} Gleich rechnen Sie mit Ihren Zahlen.`;
  $('hl').textContent = keine ? 'Ihre Steuerersparnis' : plus ? `Sie sparen ${wann}` : `Sie zahlen ${wann} mehr`;
  $('hz').textContent = eur(Math.abs(spar));
  $('hs').textContent = keine ? ($('zve').value.trim() ? 'Bei diesem Einkommen zahlen Sie keine Einkommensteuer.' : 'Bitte tragen Sie Ihr Einkommen ein.')
    : 'Einkommensteuer, weil die Wohnung Gewinn macht.';
  $('hs').hidden = !keine && plus;
  $('ring').hidden = keine || !plus; $('ring').innerHTML = ring(spar, t0);

  /* Angaben */
  $('verhhint').hidden = !v.verh;
  $('ekh').textContent = `${eur(S.ekE)} von ${eur(S.ges)}. Darin sind ${eur(S.nk)} Nebenkosten. Kredit ${eur(S.D)}.`;
  for (const i of ['zver', 'ekr']) fuelle($(i));

  /* Ergebnis */
  const mh = keine ? null : monatsHinweis(v, e); $('monatshinweis').hidden = !mh;
  if (mh) $('monatshinweis').innerHTML = (mh.titel ? `<b>${esc(mh.titel)}</b> ` : '') + esc(mh.text);
  /* Dieselben Zahlen wie oben im Ring, als einfache Rechnung */
  $('steuerh').textContent = `Ihre Einkommensteuer ${wann}`;
  $('steuerzeilen').innerHTML = reihen([['Ohne die Wohnung zahlen Sie', eur(t0)], ['Mit der Wohnung zahlen Sie', eur(t1)], [plus ? 'Das sparen Sie' : 'Das zahlen Sie mehr', eur(Math.abs(spar)), true]]);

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
  $('vtext').textContent = sonder ? `Steuerersparnis in 10 Jahren, dieselbe Wohnung ohne und mit Siegel. Zum Vorteil gehören ${sgn(e.steuerPlus)} Steuern und ${sgn(e.zinsPlus)} durch den günstigen KfW-Kredit.`
    : `In 10 Jahren unterm Strich. Die Sonderabschreibung entfällt bei dieser Wohnung. ${v.qng ? 'Vom Siegel bleibt' : 'Von einem Siegel bliebe'} nur der günstigere KfW-Kredit.`;

  const C = e.mit, chk = [
    [v.qng ? 'ok' : 'bad', v.qng ? 'QNG-Siegel ist angegeben. Es muss beim Kauf nachgewiesen werden.' : 'Kein QNG-Siegel: keine Sonderabschreibung.'],
    [v.ba ? 'ok' : 'bad', v.ba ? 'Bauantrag ab 2023 gestellt.' : 'Bauantrag vor 2023: keine Sonderabschreibung nach den QNG-Regeln.'],
    [C.unter ? 'ok' : 'bad', `Gebäudekosten ${eur(C.qm)} je m². ${C.unter ? 'Das liegt unter' : 'Das liegt über'} der Grenze von ${eur(GRENZE_QM)}${C.unter ? '.' : ', deshalb entfällt die Sonderabschreibung.'}`],
    [e.status === 'ok' ? 'pruef' : 'bad', e.status === 'ok' ? `Die Wohnung muss Ihnen spätestens bis Ende ${o.fertig} übergeben sein. Geplant ist ${termin}.` : 'Die Übergabe kommt zu spät für die Förderung.'],
    ['pruef', 'KfW-Kredit vor dem Kaufvertrag über die Bank beantragen.'], ['pruef', 'Mindestens 10 Jahre als Wohnung vermieten, nicht an Feriengäste.']];
  $('chk').innerHTML = chk.map(([k, t]) => `<li>${icon(k)}<span>${t}</span></li>`).join('');

  $('annahmen').innerHTML = [
    `<b>${standText(o.am)}.</b> Dieser Link rechnet immer mit diesen Werten.`,
    `Kaufnebenkosten: Grunderwerbsteuer ${pct(S.bl[2])} (${land}), Notar und Grundbuch ${pct(v.notar)}, Käuferprovision ${pct(v.makler)}.`,
    `Grundstücksanteil ${pct(v.ga)}, Mietsteigerung ${pct(v.mst)} pro Jahr. Verwaltung und Reparaturen sind nicht eingerechnet.`,
    `Kredit ${eur(S.D)}${S.kfwD ? `, davon KfW ${eur(S.kfwD)} zu ${pct(v.kfwz)}` : ''}, Bankzins ${pct(S.zins)} (Marktniveau), Tilgung ${pct(v.tilg)}.`,
    `Einkommensteuertarif ${werteAm(o.am).tarif} mit Solidaritätszuschlag, ohne Kirchensteuer. Gleiches Einkommen in allen Jahren.`,
    `Übergabe ${termin}${v.uauto ? ' (automatisch eingetragen)' : ''}.${teil ? ` Im 1. Jahr zählen Miete, Zinsen und normale Abschreibung für ${S.monate} von 12 Monaten${S.sonderOk ? ', die Sonderabschreibung für das ganze Jahr' : ''}.` : ' Das 1. Jahr zählt mit 12 Monaten.'}`,
    e.status === 'zuspaet' ? 'Lineare Abschreibung 3 %.' : 'Degressive Abschreibung 5 %' + (S.sonderOk ? ' und Sonderabschreibung 5 % in den ersten vier Jahren.' : '.'),
    v.qng || v.eh40 ? 'Der Vergleich ohne Siegel rechnet mit bis zu 100.000 € KfW-Kredit für ein Effizienzhaus 40.' : 'Der Vergleich ohne Siegel rechnet ohne KfW-Kredit, weil das Haus kein Effizienzhaus 40 ist.'
  ].map(t => `<p>${t}</p>`).join('');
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
document.title = 'QNG-Steuerrechner · ' + MAKLER.name;
for (const e of document.querySelectorAll('[data-m]')) e.textContent = MAKLER[e.dataset.m];
if (MAKLER.foto) { $('foto').src = MAKLER.foto; $('foto').alt = ''; $('foto').hidden = false; }
$('entwurf').hidden = MAKLER.freigegeben;
for (const e of document.querySelectorAll('[data-stand]')) e.textContent = standText(ausLink?.am || heute());
const K = MAKLER.kontakt, tel = K.aktiv && K.telefon, post = K.aktiv && K.email;
const anruf = 'tel:' + K.telefon.replace(/[^\d+]/g, ''), brief = `mailto:${K.email}?subject=${encodeURIComponent('Frage zu: ' + (ausLink?.name || 'QNG-Wohnung'))}`;
$('impinhalt').innerHTML = [...MAKLER.impressum, K.telefon && 'Telefon: ' + K.telefon, K.email && 'E-Mail: ' + K.email, ...MAKLER.impressumZusatz].filter(Boolean).map(esc).join('<br>');
for (const e of document.querySelectorAll('.ansprech')) e.innerHTML = `<div class="teil"><h2 class="linie">Ich für Sie</h2>${MAKLER.foto ? `<img class="foto" src="${esc(MAKLER.foto)}" alt="${esc(MAKLER.name)}">` : ''}<p class="name">${esc(MAKLER.name)}</p><p>${esc(MAKLER.beruf)}</p>` +
  (tel || post ? `<dl class="daten"><dt class="fett">Kontaktdaten</dt><dd></dd>${tel ? `<dt>Mobil</dt><dd><a href="${esc(anruf)}">${esc(K.telefon)}</a></dd>` : ''}${post ? `<dt>E-Mail</dt><dd><a href="${esc(brief)}">${esc(K.email)}</a></dd>` : ''}</dl>` : '') + '</div>';
/* Unten rechts steht immer das Wichtigste: anrufen, sonst schreiben, sonst das PDF */
$('haupttat').outerHTML = tel ? `<a class="btn" href="${esc(anruf)}">Berater anrufen</a>` : post ? `<a class="btn" href="${esc(brief)}">E-Mail schreiben</a>` : '<button type="button" class="btn" id="pdf2">PDF herunterladen</button>';

/* ---------- Bedienung ---------- */
for (const f of [$('objekt'), $('angaben')]) f.addEventListener('submit', x => x.preventDefault());
$('angaben').addEventListener('input', x => {
  beruehrt = true;
  if (x.target.id === 'ekr') $('ek').value = $('ekr').value;
  if (x.target.id === 'ek') { const n = lese($('ek').value); if (Number.isFinite(n)) $('ekr').value = n; }
  if (x.target.id === 'zver') $('zve').value = de(+$('zver').value);
  if (x.target.id === 'zve') { const n = lese($('zve').value); if (Number.isFinite(n)) $('zver').value = n; }
  if (x.target.id.startsWith('zve')) $('zvehint').textContent = 'Pro Jahr. Steht in Ihrem Steuerbescheid.';
  zeichne();
});
$('zve').value = de(BASIS.zve); $('zver').value = BASIS.zve; $('ek').value = $('ekr').value = BASIS.ek;
$('zve').addEventListener('blur', () => { const n = lese($('zve').value); $('zve').value = Number.isFinite(n) ? de(Math.max(0, n)) : '0'; zeichne(); });
$('ek').addEventListener('blur', () => { const n = lese($('ek').value); $('ek').value = Number.isFinite(n) ? de(Math.min(100, Math.max(0, n))) : '0'; zeichne(); });
for (const r of document.getElementsByName('zeit')) r.onchange = () => { zeit = jahr = +r.value; zeichne(); };
{
  const L = $('linie'), bei = x => { const r = L.getBoundingClientRect(); return jahrBei(x.clientX - r.left, r.width); };
  let start = null; /* Erst ab 6 px seitwärts zählt es als Ziehen, sonst würde Scrollen das Jahr verstellen */
  L.addEventListener('pointerdown', x => { start = x.clientX; try { L.setPointerCapture(x.pointerId); } catch (e) { /* ohne Festhalten geht es auch */ } });
  L.addEventListener('pointermove', x => { if (start !== null && (start === true || Math.abs(x.clientX - start) > 6)) { start = true; waehle(bei(x)); } });
  for (const t of ['pointerup', 'pointercancel']) L.addEventListener(t, () => { start = null; });
  L.addEventListener('click', x => waehle(bei(x)));
  L.addEventListener('keydown', x => { const j = {ArrowRight: jahr + 1, ArrowUp: jahr + 1, ArrowLeft: jahr - 1, ArrowDown: jahr - 1, Home: 1, End: 10}[x.key]; if (j) { x.preventDefault(); waehle(Math.min(10, j)); } else if (j === 0) x.preventDefault(); });
  window.addEventListener('resize', () => { if (seite === 'k3') zeichneJahr(); });
}
for (const i of ['fertigr', 'umr']) $(i).addEventListener('click', () => schiebe(i)); /* auch ein Tipp ohne Schieben übernimmt den Wert */
$('objekt').addEventListener('input', x => { if (['fertigr', 'umr'].includes(x.target.id)) return schiebe(x.target.id); if (['um', 'uj'].includes(x.target.id)) umQuelle = 'hand'; zeichneMakler(); });
$('umok').onclick = () => { umQuelle = 'hand'; zeichneMakler(); $('um').focus(); };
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
$('vonhand').onclick = () => { umQuelle = 'auto'; melde(); oeffne(ANNAHMEN, true); };
$('beispiel').onclick = () => { umQuelle = 'hand'; melde('melde', 'Beispielwohnung', ['Das sind Musterzahlen, kein echtes Angebot.']); oeffne({...ANNAHMEN, ...BEISPIEL}); };
$('leeren').onclick = () => { begonnen = false; umQuelle = 'auto'; melde(); setze(ANNAHMEN); geh('m1'); };
/* Ergebnis als PDF. Danach bleibt ein Link stehen, falls der Browser nichts von selbst lädt. */
let pdfadresse;
async function pdf() {
  const s = $('pdfstatus'), knoepfe = ['pdf', 'pdf2'].map($).filter(Boolean);
  knoepfe.forEach(b => { b.disabled = true; }); s.textContent = 'PDF wird erstellt …';
  try {
    const {sichere} = await import('./pdf.js'), {adresse, name} = await sichere(letztes, MAKLER);
    if (pdfadresse) URL.revokeObjectURL(pdfadresse); pdfadresse = adresse;
    const a = document.createElement('a'); a.href = adresse; a.download = name; a.className = 'link'; a.textContent = 'Noch einmal herunterladen';
    s.replaceChildren('Das PDF ist fertig. ', a);
  } catch (e) { console.error(e); s.textContent = 'Das hat nicht geklappt. Bitte noch einmal versuchen.'; }
  s.scrollIntoView({block: 'center'}); knoepfe.forEach(b => { b.disabled = false; });
}
for (const i of ['pdf', 'pdf2']) if ($(i)) $(i).onclick = pdf;
window.addEventListener('focus', () => { if (seite === 'm3') zeichneLink(); });

async function ladeAnleitung() {
  const z = $('anlinhalt'); if (z.childElementCount) return;
  try { const d = new DOMParser().parseFromString(await (await fetch('anleitung.html')).text(), 'text/html'); z.replaceChildren(...d.getElementById('inhalt').children); }
  catch (e) { z.textContent = 'Die Anleitung lässt sich gerade nicht laden.'; }
}

/* ---------- Start ---------- */
history.scrollRestoration = 'manual';
function halt(titel, text) { $('halth').textContent = titel; $('haltt').textContent = text; zeige('halt'); }
if (maklerModus) { setze(ANNAHMEN); zeige('m1'); }
else if (defekt) halt('Dieser Link ist unvollständig.', 'Bitte lassen Sie sich den Link noch einmal schicken.');
else if (status(ausLink) === 'altbau') halt('Diese Wohnung ist kein Neubau.', 'QNG-Vorteile gibt es nur für neue Wohnungen.');
else zeige('k1');
history.replaceState({seite, tiefe: 0}, '');
