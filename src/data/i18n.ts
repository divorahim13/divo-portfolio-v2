export type Lang = 'en' | 'id' | 'de';

export interface I18nStrings {
  gateTuneIn: string;
  gateHint: string;
  gateSkip: string;
  navWork: string;
  navAbout: string;
  navContact: string;
  modeFeatured: string;
  modeFull: string;
  soundOn: string;
  soundOff: string;
  writeCta: string;
  writeRoll: string;
  workEyebrow: string;
  workToolsLabel: string;
  aboutEyebrow: string;
  aboutNow: string;
  fullIntroSub: string;
  fullRightTitle: string;
  fullLeftTitle: string;
  fullFootNote: string;
  contactBio: string;
  metaBasedLabel: string;
  metaLangLabel: string;
  metaLangValue: string;
  metaWorksLabel: string;
  metaWorksValue: string;
  footerMotto: string;
  replayGate: string;
  motionOn: string;
  motionOff: string;
  modalArchTitle: string;
  modalStackTitle: string;
  modalMetricsTitle: string;
  modalVisitSite: string;
  modalViewGithub: string;
  modalDiscussProject: string;
  modalClose: string;
  contactTitle: string;
  contactSubtitle: string;
  contactName: string;
  contactEmail: string;
  contactScope: string;
  contactMessage: string;
  contactSend: string;
  contactCopyEmail: string;
  contactCopied: string;
  contactSuccess: string;
  contactErrRequired: string;
  contactErrEmail: string;
  cursorWatch: string;
  cursorInspect: string;
  cursorOpen: string;
  cursorTuneIn: string;
}

export const TRANSLATIONS: Record<Lang, I18nStrings> = {
  en: {
    gateTuneIn: 'CLICK TO TUNE IN',
    gateHint: 'SCROLL OR MOVE TO EXPLORE · CLICK CENTER TO ENTER',
    gateSkip: 'Enter',
    navWork: 'Work',
    navAbout: 'About',
    navContact: 'Contact',
    modeFeatured: 'Featured',
    modeFull: 'Full',
    soundOn: 'Sound on',
    soundOff: 'Sound off',
    writeCta: 'Write · Email',
    writeRoll: 'Hire Me',
    workEyebrow: 'What I make',
    workToolsLabel: 'Tools:',
    aboutEyebrow: 'About',
    aboutNow: 'Now',
    fullIntroSub: 'Point at a project to preview, click to inspect architecture',
    fullRightTitle: 'SHIPPED & CLIENT WORK',
    fullLeftTitle: 'SOLUTIONS & BLUEPRINTS',
    fullFootNote:
      'Labels: Live = public production, Shipped = tested build/research, Client = delivered commercial brand work, Blueprint = ready-to-customize architecture for Indonesian SMEs & global clients.',
    contactBio:
      'One person, full execution cycle: architecture, UI/UX, full-stack edge code, AI pipelines, 3D Blender assets, and deployment. Based in East Jakarta, building for Indonesian SMEs, global Upwork clients, and German Ausbildung engineering teams.',
    metaBasedLabel: 'Based in',
    metaLangLabel: 'Languages',
    metaLangValue: 'Indonesian, English, German (B1–B2)',
    metaWorksLabel: 'Works',
    metaWorksValue: 'Remotely, worldwide · Indonesia & Global',
    footerMotto: 'A point, a line, a system, a name.',
    replayGate: 'Watch again',
    motionOn: 'Motion on',
    motionOff: 'Motion off',
    modalArchTitle: 'Architecture & Context',
    modalStackTitle: 'Core Stack',
    modalMetricsTitle: 'Verified Highlights',
    modalVisitSite: 'Visit Live Site',
    modalViewGithub: 'Open GitHub',
    modalDiscussProject: 'Build Similar Project',
    modalClose: 'Close',
    contactTitle: 'Start a Project',
    contactSubtitle:
      'Looking for an edge SaaS, POS, AI automation, 3D web configurator, or full-stack engineering contract? Send a brief directly or copy my email.',
    contactName: 'Your Name',
    contactEmail: 'Email Address',
    contactScope: 'Project / Opportunity',
    contactMessage: 'Project Brief & Timeline',
    contactSend: 'Open Email Draft',
    contactCopyEmail: 'Copy Email',
    contactCopied: 'Email copied!',
    contactSuccess: 'Draft ready — opening your mail app, or reach me directly at divo732@gmail.com.',
    contactErrRequired: 'Please complete your name, email, and brief first.',
    contactErrEmail: 'Please enter a valid email address.',
    cursorWatch: 'Inspect',
    cursorInspect: 'Details',
    cursorOpen: 'Open',
    cursorTuneIn: 'Tune In',
  },
  id: {
    gateTuneIn: 'KLIK UNTUK MASUK',
    gateHint: 'GESER KURSOR UNTUK TELUSUR · KLIK TENGAH UNTUK MASUK',
    gateSkip: 'Masuk',
    navWork: 'Karya',
    navAbout: 'Tentang',
    navContact: 'Kontak',
    modeFeatured: 'Pilihan',
    modeFull: 'Semua',
    soundOn: 'Suara aktif',
    soundOff: 'Suara mati',
    writeCta: 'Kirim · Email',
    writeRoll: 'Rekrut / Proyek',
    workEyebrow: 'Yang saya bangun',
    workToolsLabel: 'Alat:',
    aboutEyebrow: 'Tentang',
    aboutNow: 'Kini',
    fullIntroSub: 'Arahkan ke proyek untuk pratinjau, klik untuk bedah arsitektur',
    fullRightTitle: 'PRODUK NYATA & KLIEN',
    fullLeftTitle: 'SOLUSI UMKM & UPWORK',
    fullFootNote:
      'Label: Live = tayang publik, Shipped = build & riset teruji, Client = proyek brand komersial, Blueprint = arsitektur siap bangun untuk UMKM Indonesia & klien global.',
    contactBio:
      'Satu orang, siklus penuh: arsitektur sistem, UI/UX, kode full-stack & edge, pipeline AI, aset 3D Blender, hingga rilis produksi. Berbasis di Jakarta Timur, siap membantu UMKM Indonesia, klien Upwork global, dan tim engineering Ausbildung Jerman.',
    metaBasedLabel: 'Berbasis di',
    metaLangLabel: 'Bahasa',
    metaLangValue: 'Indonesia, Inggris, Jerman (B1–B2)',
    metaWorksLabel: 'Kerja',
    metaWorksValue: 'Remote, seluruh dunia · Indonesia & Global',
    footerMotto: 'Sebuah titik, garis, sistem, dan nama.',
    replayGate: 'Putar ulang intro',
    motionOn: 'Gerak aktif',
    motionOff: 'Gerak hemat',
    modalArchTitle: 'Arsitektur & Konteks',
    modalStackTitle: 'Teknologi Utama',
    modalMetricsTitle: 'Metrik & Bukti Terverifikasi',
    modalVisitSite: 'Buka Situs Live',
    modalViewGithub: 'Lihat GitHub',
    modalDiscussProject: 'Buat Proyek Serupa',
    modalClose: 'Tutup',
    contactTitle: 'Mulai Proyek / Kolaborasi',
    contactSubtitle:
      'Butuh SaaS, kasir POS, otomasi AI, katalog 3D Blender, atau kontrak full-stack? Kirim ringkasan proyek atau salin email langsung.',
    contactName: 'Nama Anda',
    contactEmail: 'Alamat Email',
    contactScope: 'Jenis Proyek / Kebutuhan',
    contactMessage: 'Detail Proyek & Target Waktu',
    contactSend: 'Buka Draft Email',
    contactCopyEmail: 'Salin Email',
    contactCopied: 'Email disalin!',
    contactSuccess: 'Draft siap — aplikasi email dibuka, atau hubungi langsung ke divo732@gmail.com.',
    contactErrRequired: 'Mohon isi nama, email, dan ringkasan proyek terlebih dahulu.',
    contactErrEmail: 'Mohon masukkan alamat email yang valid.',
    cursorWatch: 'Lihat',
    cursorInspect: 'Bedah',
    cursorOpen: 'Buka',
    cursorTuneIn: 'Masuk',
  },
  de: {
    gateTuneIn: 'KLICKEN ZUM STARTEN',
    gateHint: 'BEWEGEN ZUM ENTDECKEN · MITTE KLICKEN',
    gateSkip: 'Eintreten',
    navWork: 'Projekte',
    navAbout: 'Über mich',
    navContact: 'Kontakt',
    modeFeatured: 'Auswahl',
    modeFull: 'Alle',
    soundOn: 'Ton an',
    soundOff: 'Ton aus',
    writeCta: 'Mail · Schreiben',
    writeRoll: 'Projekt anfragen',
    workEyebrow: 'Was ich entwickle',
    workToolsLabel: 'Werkzeuge:',
    aboutEyebrow: 'Werdegang',
    aboutNow: 'Jetzt',
    fullIntroSub: 'Auf ein Projekt zeigen für Vorschau, klicken für Details',
    fullRightTitle: 'PRODUKTIV & KUNDEN',
    fullLeftTitle: 'LÖSUNGEN & BLUEPRINTS',
    fullFootNote:
      'Status: Live = produktiv online, Shipped = getestetes Build/Forschung, Client = kommerzielles Kundenprojekt, Blueprint = sofort anpassbare KMU- & Upwork-Architektur.',
    contactBio:
      'Ein Entwickler, der gesamte Zyklus: Systemarchitektur, UI/UX, Full-Stack & Edge Code, KI-Pipelines, 3D-Blender-Assets und Deployment. Standort Ost-Jakarta, weltweit remote für KMU, Upwork-Kunden und Ausbildungspartner in Deutschland.',
    metaBasedLabel: 'Standort',
    metaLangLabel: 'Sprachen',
    metaLangValue: 'Indonesisch, Englisch, Deutsch (B1–B2)',
    metaWorksLabel: 'Verfügbar',
    metaWorksValue: 'Weltweit remote · Indonesien & DACH',
    footerMotto: 'Ein Punkt, eine Linie, ein System, ein Name.',
    replayGate: 'Intro wiederholen',
    motionOn: 'Bewegung an',
    motionOff: 'Bewegung aus',
    modalArchTitle: 'Architektur & Kontext',
    modalStackTitle: 'Tech-Stack',
    modalMetricsTitle: 'Verifizierte Kennzahlen',
    modalVisitSite: 'Live-Seite öffnen',
    modalViewGithub: 'GitHub öffnen',
    modalDiscussProject: 'Ähnliches Projekt anfragen',
    modalClose: 'Schließen',
    contactTitle: 'Projekt oder Ausbildung anfragen',
    contactSubtitle:
      'Interesse an Edge-SaaS, POS, KI-Automatisierung, 3D-Web oder einer Dualen Ausbildung (Fachinformatiker)? Nachricht senden oder E-Mail kopieren.',
    contactName: 'Ihr Name',
    contactEmail: 'E-Mail-Adresse',
    contactScope: 'Projekt / Thema',
    contactMessage: 'Beschreibung & Zeitrahmen',
    contactSend: 'E-Mail-Entwurf öffnen',
    contactCopyEmail: 'E-Mail kopieren',
    contactCopied: 'Kopiert!',
    contactSuccess: 'Entwurf bereit — oder direkt an divo732@gmail.com schreiben.',
    contactErrRequired: 'Bitte Name, E-Mail und Nachricht ausfüllen.',
    contactErrEmail: 'Bitte eine gültige E-Mail-Adresse eingeben.',
    cursorWatch: 'Ansehen',
    cursorInspect: 'Details',
    cursorOpen: 'Öffnen',
    cursorTuneIn: 'Starten',
  },
};
