/* Die Anleitung für den Kunden: was QNG ist und warum es gefördert wird, drei Vorteile, dann die Bedienung.
   Bewusst einfach und ohne Paragrafen. */

/* o = Wohnung aus dem Link, S = gerechnete Variante, status aus rechnen.js */
export function erklaerung(o, S, status) {
  const warum = status === 'zuspaet' ? 'die Übergabe erst nach dem Jahr der Fertigstellung ist' : !o.ba ? 'der Bauantrag von vor 2023 ist' : 'die Gebäudekosten über 5.200 € je m² liegen';
  return {
    qng: ['QNG ist das „Qualitätssiegel Nachhaltiges Gebäude“ des Bundes. Es zeigt, dass ein Neubau wenig Energie braucht und nachhaltig gebaut ist.',
      'Der Staat will mehr solche Mietwohnungen. Deshalb fördert er Sie, wenn Sie eine kaufen und vermieten.'],
    vorteile: [
      ['Abschreibung', 'Sie setzen jedes Jahr 5 % vom Restwert des Gebäudes von der Steuer ab.'],
      ['Sonderabschreibung', 'In den ersten vier Jahren kommen jedes Jahr bis zu 5 % dazu.'],
      ['KfW-Förderung', 'Sie bekommen bis zu 150.000 € als günstigen Kredit und zahlen weniger Zinsen.']
    ],
    achtung: S.sonderOk ? '' : !o.qng && status !== 'zuspaet' ? 'Diese Wohnung hat kein QNG-Siegel. Deshalb gibt es hier keine Sonderabschreibung.' : `Bei dieser Wohnung gibt es keine Sonderabschreibung, weil ${warum}.`,
    schritte: [
      ['Die Wohnung ist schon drin.', 'Kaufpreis, Miete und Übergabe hat Ihr Ansprechpartner eingetragen.'],
      ['Sie geben Ihre Daten ein.', 'Einkommen, ledig oder verheiratet und eigenes Geld. Die Angaben bleiben auf Ihrem Gerät.'],
      ['Der Rechner rechnet.', 'Er vergleicht Ihre Einkommensteuer ohne und mit der Wohnung.'],
      ['Ihr persönliches Ergebnis kommt heraus.', 'Sie sehen Ihre Ersparnis für 1, 5 und 10 Jahre und können das Ergebnis als PDF herunterladen.']
    ]
  };
}
