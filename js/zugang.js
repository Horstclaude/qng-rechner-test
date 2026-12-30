/* Name und Kontakt liegen verschlüsselt in makler.js, das Impressum steht dort offen für alle. Es gibt zwei Wege zum Schlüssel:
   das Passwort (Makler) oder der Teil „s=…“ im Kundenlink. Ohne einen davon sind Name und Kontakt nicht lesbar.
   Das schützt nur die Angaben in makler.js. Der Rechner selbst ist offen. */
import {TRESOR} from './makler.js?v=0ad73850';
export const MAKLER = {name: '', beruf: '', foto: '', kontakt: {aktiv: false, telefon: '', email: ''}, freigegeben: true};
const FACH = 'qng-zugang', JAHR = 365 * 864e5;
const roh = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), text = b => btoa(String.fromCharCode(...new Uint8Array(b)));
const aes = (k, zweck) => crypto.subtle.importKey('raw', k, 'AES-GCM', false, [zweck]);
async function ausPasswort(wort, salz, runden) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(wort.trim()), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: roh(salz), iterations: runden}, k, 256);
}
async function zu(k, daten) {
  const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, await aes(k, 'encrypt'), daten));
  return text(new Uint8Array([...iv, ...c]));
}
async function auf(k, paket) { const b = roh(paket); return crypto.subtle.decrypt({name: 'AES-GCM', iv: b.slice(0, 12)}, await aes(k, 'decrypt'), b.slice(12)); }
const imLink = s => s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), ausLink = s => roh(s.replace(/-/g, '+').replace(/_/g, '/'));

/* Für das Werkzeug: Angaben verschließen. schluessel bleibt gleich, damit alte Kundenlinks weiter gehen. */
export async function verschliesse(makler, schluessel, wort, runden = 1000000) {
  const salz = text(crypto.getRandomValues(new Uint8Array(16)));
  return {salz, runden, schloss: await zu(await ausPasswort(wort, salz, runden), ausLink(schluessel)), inhalt: await zu(ausLink(schluessel), new TextEncoder().encode(JSON.stringify(makler)))};
}
export const neuerSchluessel = () => imLink(text(crypto.getRandomValues(new Uint8Array(16))));
export const linkSchluessel = hash => /[#&]s=([\w-]{22})(?:&|$)/.exec(hash)?.[1] || '';
/* Angaben lesbar machen. false, wenn der Schlüssel nicht passt. */
export async function oeffne(schluessel, t = TRESOR, ziel = MAKLER) {
  try { Object.assign(ziel, JSON.parse(new TextDecoder().decode(await auf(ausLink(schluessel), t.inhalt)))); return true; } catch { return false; }
}
/* Schlüssel, wenn das Passwort stimmt, sonst '' */
export async function pruefePasswort(wort, t = TRESOR) {
  const k = await ausPasswort(wort, t.salz, t.runden);
  try { return imLink(text(await auf(k, t.schloss))); } catch { return ''; }
}
/* Schon angemeldet? Gilt ein Jahr auf diesem Gerät, bis es ein neues Passwort gibt. */
export function angemeldet() {
  try { const f = JSON.parse(localStorage.getItem(FACH)); return f.schloss === TRESOR.schloss && f.bis > Date.now() ? f.schluessel : ''; } catch { return ''; }
}
export async function anmelden(wort) {
  const schluessel = await pruefePasswort(wort);
  if (schluessel) try { localStorage.setItem(FACH, JSON.stringify({schloss: TRESOR.schloss, schluessel, bis: Date.now() + JAHR})); } catch { /* Speicher gesperrt: gilt bis zum Schließen */ }
  return schluessel;
}
