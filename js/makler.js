/* Alles, was zum Makler gehört. Für einen anderen Makler nur diese Datei ändern. */
export const MAKLER = {
  name: 'Max Mustermann',
  beruf: 'Immobilienberater',
  foto: '',                       // z. B. 'foto.jpg' in den Ordner app legen
  kontakt: {aktiv: false, telefon: '', email: ''},
  impressum: ['Max Mustermann', 'Musterstraße 1', '12345 Musterstadt'],
  impressumZusatz: [],            // z. B. Aufsichtsbehörde, USt-IdNr., Hosting-Anbieter
  freigegeben: false              // erst auf true, wenn alle Angaben stimmen
};
