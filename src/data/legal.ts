import type { Lang } from './i18n';

export interface LegalBlock {
  heading: string;
  paragraphs: string[];
}

/**
 * Legal content for the DACH market.
 * Impressum obligations: § 5 Digitale-Dienste-Gesetz (DDG). Privacy: DSGVO Art. 13/15-21.
 * NOTE: street address & phone are intentionally left as explicit placeholders — they must be
 * filled in by Divo before public launch (zero-hallucination rule: never invent an address).
 */
export const LEGAL: Record<Lang, { impressum: LegalBlock[]; datenschutz: LegalBlock[] }> = {
  de: {
    impressum: [
      {
        heading: 'Impressum',
        paragraphs: [
          'Angaben gemäß § 5 DDG (Digitale-Dienste-Gesetz) und § 18 Abs. 2 MStV.',
          'Verantwortlich für den Inhalt: Divo Khairul Rahim Tarjono · E-Mail: divo732@gmail.com · Standort: Ost-Jakarta, Indonesien (Zeitzone UTC+7).',
          '[PLATZHALTER — Postanschrift und Telefonnummer werden vor Livegang ergänzt.]',
          'Diese Website ist ein privates Portfolio-Angebot einer Einzelperson (Freelancer). Es besteht kein Gewerbebetrieb im Sinne des § 14 BGB; steuerliche Angaben folgen nach Eintragung durch den Inhaber.',
          'Verbraucherstreitbeilegung: Als Einzelunternehmer ohne registered trade nehmen wir nicht an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teil.',
        ],
      },
    ],
    datenschutz: [
      {
        heading: 'Datenschutzerklärung (DSGVO)',
        paragraphs: [
          '1. Keine Cookies, keine Analyse- oder Tracking-Tools, keine Werbe-Pixel. Diese Website setzt keine Cookies und gibt keine Daten an Dritte weiter.',
          '2. Server-Logs: Der Hosting-Anbieter kann technisch notwendige Zugriffsdaten verarbeiten (Zeitpunkt, angefragte Ressource, gekürzte IP-Adresse). Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (sicherer Betrieb).',
          '3. Kontaktaufnahme: Wenn Sie über das Kontaktformular oder per E-Mail schreiben, werden Ihre Angaben ausschließlich zur Bearbeitung Ihrer Anfrage verwendet und nicht ohne Ihre Einwilligung weitergegeben (Art. 6 Abs. 1 lit. b/f DSGVO).',
          '4. Ihre Rechte: Auskunft (Art. 15), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch (Art. 21 DSGVO). Kontakt: divo732@gmail.com.',
          '5. Beschwerderecht: Sie können sich bei einer Datenschutzaufsichtsbehörde beschweren (Art. 77 DSGVO).',
          '6. Externe Links: Links zu GitHub, Upwork und anderen Plattformen unterliegen deren eigenen Datenschutzbestimmungen.',
        ],
      },
    ],
  },
  en: {
    impressum: [
      {
        heading: 'Imprint (§ 5 DDG)',
        paragraphs: [
          'Content responsible: Divo Khairul Rahim Tarjono · Email: divo732@gmail.com · Location: East Jakarta, Indonesia (UTC+7).',
          '[PLACEHOLDER — postal address and phone will be added before public launch.]',
          'This is a private portfolio offer by an individual freelancer; no registered trade under § 14 BGB.',
        ],
      },
    ],
    datenschutz: [
      {
        heading: 'Privacy (GDPR)',
        paragraphs: [
          '1. No cookies, no analytics or tracking tools, no ad pixels on this site.',
          '2. Server logs: the hosting provider may process technically necessary access data (timestamp, resource, truncated IP). Legal basis: Art. 6(1)(f) GDPR.',
          '3. Contact: details submitted via the contact form or email are used solely to handle your inquiry (Art. 6(1)(b/f) GDPR).',
          '4. Your rights: access, rectification, erasure, restriction, portability, objection (Art. 15–21 GDPR). Contact: divo732@gmail.com.',
          '5. External links to GitHub/Upwork are governed by their own privacy policies.',
        ],
      },
    ],
  },
  id: {
    impressum: [
      {
        heading: 'Impressum (§ 5 DDG)',
        paragraphs: [
          'Penanggung jawab konten: Divo Khairul Rahim Tarjono · Email: divo732@gmail.com · Lokasi: Jakarta Timur, Indonesia (UTC+7).',
          '[PLACEHOLDER — alamat pos dan telepon akan ditambahkan sebelum rilis publik.]',
        ],
      },
    ],
    datenschutz: [
      {
        heading: 'Privasi (DSGVO/GDPR)',
        paragraphs: [
          '1. Tanpa cookies, tanpa analytics/tracking, tanpa pixel iklan di situs ini.',
          '2. Server log: penyedia hosting dapat memproses data akses teknis (waktu, resource, IP terpotong). Dasar hukum: Art. 6(1)(f) DSGVO.',
          '3. Kontak: data dari formulir/email hanya dipakai untuk menindaklanjuti permintaan Anda (Art. 6(1)(b/f) DSGVO).',
          '4. Hak Anda: akses, koreksi, hapus, pembatasan, portabilitas, keberatan (Art. 15–21 DSGVO). Kontak: divo732@gmail.com.',
        ],
      },
    ],
  },
};