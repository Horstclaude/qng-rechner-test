/* Texte, die von der Wohnung abhängen: was QNG ist, welche Förderungen es gibt, worauf es ankommt.
   Bewusst einfach und ohne Paragrafen. */
import {GRENZE_QM, linearSatz} from './rechnen.js?v=8f51ddf1';
import {terminText} from './termin.js?v=8f51ddf1';
const eur = n => Math.round(n).toLocaleString('de-DE') + ' €';
const pct = n => n.toLocaleString('de-DE') + ' %';

/* Makler und Kunde lesen dasselbe, nur die Anrede ist anders */
export const wasIstQng = (kunde = true) => ['QNG ist das „Qualitätssiegel Nachhaltiges Gebäude“ des Bundes. Es zeigt, dass ein Neubau wenig Energie braucht und nachhaltig gebaut ist.',
  `Der Staat will mehr solche Mietobjekte. Deshalb fördert er ${kunde ? 'Sie, wenn Sie' : 'die Käufer, wenn sie'} eines <b>kaufen und vermieten</b>.`];

/* Nur die Förderungen, die es für diese Wohnung wirklich gibt: drei, zwei oder eine. S = gerechnete Variante */
export function foerderungen(o, S, kunde = true) {
  const wer = kunde ? 'Sie setzen' : 'Er setzt';
  return [
    ['Abschreibung', S.kind === 'lin' ? `${wer} jedes Jahr ${pct(linearSatz(o.fertig))} vom Wert des Gebäudes von der Steuer ab.` : `${wer} jedes Jahr 5 % vom Restwert des Gebäudes von der Steuer ab.`],
    S.sonderOk && ['Sonderabschreibung', 'In den ersten vier Jahren kommen jedes Jahr bis zu 5 % dazu.'],
    S.kfwMax && ['KfW-Förderung', `${kunde ? 'Sie bekommen' : 'Er bekommt'} bis zu ${eur(S.kfwMax)} als günstigen Kredit und ${kunde ? 'zahlen' : 'zahlt'} weniger Zinsen.`]
  ].filter(Boolean);
}

/* Warum es keine QNG-Vorteile gibt. Leer, wenn es sie gibt. Gerechnet wird immer. */
/* Nur bei 0 € Miete: Dann wird nicht vermietet, und die Ersparnis gilt nicht */
export const ohneMiete = o => o.miete === 0 ? ['Gilt nur, wenn Sie das Objekt vermieten.', 'Es sind 0 € Miete eingetragen. Wer selbst einzieht, bekommt diesen Steuervorteil nicht.'] : null;
export function ohneQng(o, status) {
  if (status === 'altbau') return `Das Haus wurde schon ${o.fertig} fertig.`;
  if (status === 'zuspaet') return `Das Haus ist ${o.fertig} fertig, die Übergabe ist aber erst im ${terminText(o)}. Dann gilt das Objekt steuerlich nicht mehr als neu.`;
  return o.qng ? '' : 'Das Objekt hat kein QNG-Siegel.';
}

export const SCHRITTE = [
  ['Das Objekt ist schon drin.', 'Kaufpreis, Miete und Übergabe hat Ihr Ansprechpartner eingetragen.'],
  ['Sie geben Ihre Daten ein.', 'Einkommen, ledig oder verheiratet und Eigenkapital. Die Miete können Sie ändern. Die Angaben bleiben auf Ihrem Gerät.'],
  ['Der Rechner rechnet.', 'Er vergleicht Ihre Einkommensteuer ohne und mit dem Objekt.'],
  ['Ihr persönliches Ergebnis kommt heraus.', 'Sie sehen Ihre Ersparnis für 1, 5 und 10 Jahre und können das Ergebnis als PDF herunterladen.']
];

/* „Darauf kommt es an“, für den Bildschirm und das PDF. ok = passt, bad = passt nicht, pruef = noch erledigen */
export function pruefliste(o, e) {
  if (e.status === 'altbau') return [
    ['bad', `Kein Neubau, fertig ${o.fertig}: keine QNG-Vorteile.`],
    ['ok', `Normale Abschreibung von ${pct(linearSatz(o.fertig))} pro Jahr ist eingerechnet.`],
    ['pruef', 'Das Objekt muss vermietet sein.']];
  const C = e.mit;
  return [
    [o.qng ? 'ok' : 'bad', o.qng ? 'QNG-Siegel ist angegeben. Es muss beim Kauf nachgewiesen werden.' : 'Kein QNG-Siegel: keine Sonderabschreibung.'],
    [o.ba ? 'ok' : 'bad', o.ba ? 'Bauantrag ab 2023 gestellt.' : 'Bauantrag vor 2023: keine Sonderabschreibung nach den QNG-Regeln.'],
    [C.unter ? 'ok' : 'bad', `Gebäudekosten ${eur(C.qm)} je m². ${C.unter ? 'Das liegt unter' : 'Das liegt über'} der Grenze von ${eur(GRENZE_QM)}${C.unter ? '.' : ', deshalb entfällt die Sonderabschreibung.'}`],
    [e.status === 'ok' ? 'pruef' : 'bad', e.status === 'ok' ? `Das Objekt muss Ihnen spätestens bis Ende ${o.fertig} übergeben sein. Geplant ist ${terminText(o)}.` : 'Die Übergabe kommt zu spät für die Förderung.'],
    e.ist.kfwMax && ['pruef', 'KfW-Kredit vor dem Kaufvertrag über die Bank beantragen.'],
    ['pruef', e.ist.sonderOk ? 'Mindestens 10 Jahre zum Wohnen vermieten, nicht an Feriengäste.' : 'Das Objekt muss vermietet sein.']
  ].filter(Boolean);
}

/* Was die Balken ohne und mit Siegel zeigen, für den Bildschirm und das PDF. Nur mit Sonderabschreibung. */
export function siegelText(v, e) {
  const {mit, ohne} = e, son = mit.rows[0].son;
  return {
    titel: 'Steuerersparnis in 10 Jahren',
    start: 'Die Balken zeigen, wie viel Einkommensteuer Sie in 10 Jahren sparen: zweimal dasselbe Objekt, einmal ohne und einmal mit QNG-Siegel. Auch ohne Siegel setzen Sie jedes Jahr 5 % vom Restwert des Gebäudes und die Kreditzinsen ab.',
    dazu: 'Das kommt mit Siegel dazu:',
    punkte: [
      e.steuerPlus > 0 && [e.steuerPlus, 'weniger Steuern', `Vier Jahre lang gibt es eine Sonderabschreibung von ${eur(son)} pro Jahr.`],
      e.zinsPlus > 0 && [e.zinsPlus, 'weniger Zinsen', `Die KfW gibt ${eur(mit.kfwD)} günstigen Kredit${ohne.kfwD ? ` statt ${eur(ohne.kfwD)}` : ', ohne Siegel keinen'}.`]
    ].filter(Boolean),
    summe: v.qng ? `Zusammen bringt Ihnen das Siegel ${eur(e.vorteil)}.` : `Zusammen wären es mit Siegel ${eur(e.vorteil)} mehr.`
  };
}

/* Die fünf Schritte auf Seite 2 vom PDF. Aufbau und Wortlaut nach dem vorgegebenen Exposé.
   Angepasst ist nur, was hier nicht stimmt: vermieten statt selbst einziehen, und keine Bank als Absender. */
export const WUNSCH = {
  titel: '5 Schritte zur Wunschimmobilie', unter: 'Standardisiert und individuell.',
  text: 'Professionell, aber mit Gefühl. Mit Bedacht, aber auch die Zeit im Blick. Ich begleite Sie gern auf Ihrer Suche nach der passenden Immobilie. Ihre Wünsche und meine Erfahrung bilden ein gutes Team.',
  schritte: [
    ['lupe', 'Das Exposé.', 'Es vermittelt Ihnen vorab eine Vorstellung über die Immobilie sowie detaillierte Angaben zur Lage und Umgebung. Sofern eine 360° Tour Ihrer Wunschimmobilie eingestellt ist, empfehle ich Ihnen, sich einen umfassenden ersten Eindruck bequem von zu Hause zu verschaffen.'],
    ['person', 'Sie können sich die Immobilie als Ihre neue Kapitalanlage vorstellen?', 'Ein häufiger Wunsch des Eigentümers ist, dass nur bonitätsstarke Kunden zur Besichtigung zugelassen werden. Für einen Finanzierungs-Check stelle ich auf Wunsch gern einen Kontakt zu einem Finanzierungsspezialisten her.'],
    ['euro', 'Ihre Finanzierungsmöglichkeiten sind nun geprüft.', 'Gern stelle ich Ihnen die Immobilie bei einer Besichtigung vor. Bezüglich der Terminabstimmung komme ich auf Sie zu.'],
    ['hand', 'Sie sagen „Ja“ zu Ihrer Wunschimmobilie?', 'Gern stelle ich den Kontakt zu einem Notar her und lasse dort einen Entwurf für den notariellen Kaufvertrag für Sie erstellen.'],
    ['schluessel', 'Jetzt ist es so weit.', 'Ich begleite Sie und den Verkäufer zum Notar. Herzlichen Glückwunsch zu Ihrer Wunschimmobilie.']
  ]
};
