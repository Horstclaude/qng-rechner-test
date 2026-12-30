const SCHLUESSEL = 'vorspann';

/* Zeigt den Vorspann einmal im übergebenen Element.
   Das Promise ist fertig, sobald die Seite frei ist: nach dem Ablauf, nach dem Antippen
   oder sofort, wenn der Vorspann in diesem Besuch schon lief oder Bewegung reduziert ist.
   immer: true zeigt ihn jedes Mal, tempo: 1.6 spielt ihn schneller ab (2,4 s werden zu 1,5 s). */
export function zeigeIntro(ziel, {name = 'QNG-Steuerrechner', zeile = 'Für neue Mietobjekte mit QNG-Siegel', immer = false, tempo = 1} = {}) {
  let gesehen = false;
  try { gesehen = sessionStorage.getItem(SCHLUESSEL) === '1'; } catch { /* Speicher gesperrt: Vorspann läuft einfach */ }
  if ((gesehen && !immer) || matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();
  if (!immer) try { sessionStorage.setItem(SCHLUESSEL, '1'); } catch { /* siehe oben */ }

  return new Promise(fertig => {
    const v = document.createElement('div');
    v.className = 'vorspann'; v.setAttribute('aria-hidden', 'true');
    v.innerHTML = '<div class="vorspann-licht"></div><div class="vorspann-flaeche"></div>'
      + '<svg viewBox="-80 -80 160 160"><circle r="72"/><circle r="72" pathLength="1" transform="rotate(-90)"/></svg>'
      + '<div class="vorspann-text"><strong></strong><small></small></div>';
    v.querySelector('strong').textContent = name; v.querySelector('small').textContent = zeile;
    v.style.setProperty('--ziel', Math.hypot(innerWidth, innerHeight) + 'px'); // so groß muss die Öffnung werden
    const ende = () => { clearTimeout(notfall); v.remove(); fertig(); };
    const notfall = setTimeout(ende, 5000); // falls der Browser das Ende nicht meldet, bleibt niemand hängen
    v.addEventListener('click', ende);
    v.addEventListener('animationend', e => { if (e.target === v) ende(); });
    ziel.append(v);
    if (tempo !== 1) for (const a of v.getAnimations({subtree: true})) a.playbackRate = tempo;
  });
}
