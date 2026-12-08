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
  availabilityBadge: string;
  contactBio: string;
  metaBasedLabel: string;
  metaLangLabel: string;
  metaLangValue: string;
  metaWorksLabel: string;
  metaWorksValue: string;
  footerMotto: string;
  footerDemoNote: string;
  replayGate: string;
  motionOn: string;
  motionOff: string;
  modalArchTitle: string;
  modalStackTitle: string;
  modalMetricsTitle: string;
  modalClientLabel: string;
  modalRoleLabel: string;
  modalDurationLabel: string;
  modalGalleryLabel: string;
  modalKeyHint: string;
  modalVisitSite: string;
  modalViewGithub: string;
  modalDiscussProject: string;
  modalClose: string;
  contactTitle: string;
  contactSubtitle: string;
  contactName: string;
  contactEmail: string;
  contactScope: string;
  contactQuickScope: string;
  contactBudgetLabel: string;
  contactMessage: string;
  contactSend: string;
  contactCopyEmail: string;
  contactCopied: string;
  contactSuccess: string;
  contactDemoSentTitle: string;
  contactDemoSentBody: string;
  contactOpenMailto: string;
  contactResetForm: string;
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
    fullIntroSub: 'Point at a project to preview, click to inspect case study',
    fullRightTitle: 'SHIPPED & CLIENT WORK',
    fullLeftTitle: 'SOLUTIONS & BLUEPRINTS',
    fullFootNote:
      'Labels: Live = public production, Shipped = tested build/research, Client = commercial brand work, Blueprint = ready-to-customize architecture with demo KPIs for Indonesian SMEs & global clients.',
    availabilityBadge: 'Available Q4 2026 · Freelance & German Ausbildung Track',
    contactBio:
      'One person, full execution cycle: architecture, UI/UX, full-stack edge code, AI pipelines, 3D Blender assets, and deployment. Based in East Jakarta, building for Indonesian SMEs, global Upwork clients, and German engineering teams.',
    metaBasedLabel: 'Based in',
    metaLangLabel: 'Languages',
    metaLangValue: 'Indonesian, English, German (B1–B2)',
    metaWorksLabel: 'Works',
    metaWorksValue: 'Remotely, worldwide · Indonesia & Global',
    footerMotto: 'A point, a line, a system, a name.',
    footerDemoNote: 'Demo social placeholders active — customize handles cleanly in src/data/projects.ts before public launch.',
    replayGate: 'Watch again',
    motionOn: 'Motion on',
    motionOff: 'Motion off',
    modalArchTitle: 'Architecture & Context',
    modalStackTitle: 'Core Stack',
    modalMetricsTitle: 'Key Impact & KPIs',
    modalClientLabel: 'Client / Context',
    modalRoleLabel: 'Role',
    modalDurationLabel: 'Timeline',
    modalGalleryLabel: 'Preview Frames',
    modalKeyHint: '← / → Navigate · ESC Close',
    modalVisitSite: 'Visit Live Site',
    modalViewGithub: 'Open GitHub',
    modalDiscussProject: 'Build Similar Project',
    modalClose: 'Close',
    contactTitle: 'Start a Project',
    contactSubtitle:
      'Looking for an edge SaaS, POS, AI automation, 3D web configurator, or full-stack contract? Pick a scope or send a brief below.',
    contactName: 'Your Name',
    contactEmail: 'Email Address',
    contactScope: 'Project / Opportunity',
    contactQuickScope: 'Quick Select Scope',
    contactBudgetLabel: 'Budget / Track',
    contactMessage: 'Project Brief & Timeline',
    contactSend: 'Submit Brief',
    contactCopyEmail: 'Copy Email',
    contactCopied: 'Email copied!',
    contactSuccess: 'Inquiry formatted cleanly — opening your mail app or copy divo732@gmail.com directly.',
    contactDemoSentTitle: 'Inquiry Recorded (Demo Preview)',
    contactDemoSentBody: 'Your project brief is preview-logged below. Click Open Mail Client to send immediately to divo732@gmail.com.',
    contactOpenMailto: 'Open Mail Client',
    contactResetForm: 'Send Another',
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
    fullIntroSub: 'Arahkan ke proyek untuk pratinjau, klik untuk bedah studi kasus',
    fullRightTitle: 'PRODUK NYATA & KLIEN',
    fullLeftTitle: 'SOLUSI UMKM & UPWORK',
    fullFootNote:
      'Label: Live = tayang publik, Shipped = build/riset teruji, Client = brand komersial, Blueprint = arsitektur siap bangun dengan estimasi KPI demo untuk UMKM & klien global.',
    availabilityBadge: 'Tersedia Q4 2026 · Freelance & Jalur Ausbildung Jerman',
    contactBio:
      'Satu orang, siklus penuh: arsitektur sistem, UI/UX, kode full-stack & edge, pipeline AI, aset 3D Blender, hingga rilis produksi. Berbasis di Jakarta Timur, siap membantu UMKM Indonesia, klien Upwork global, dan tim Jerman.',
    metaBasedLabel: 'Berbasis di',
    metaLangLabel: 'Bahasa',
    metaLangValue: 'Indonesia, Inggris, Jerman (B1–B2)',
    metaWorksLabel: 'Kerja',
    metaWorksValue: 'Remote, seluruh dunia · Indonesia & Global',
    footerMotto: 'Sebuah titik, garis, sistem, dan nama.',
    footerDemoNote: 'Placeholder kanal sosial demo aktif — sesuaikan di src/data/projects.ts sebelum rilis publik.',
    replayGate: 'Putar ulang intro',
    motionOn: 'Gerak aktif',
    motionOff: 'Gerak hemat',
    modalArchTitle: 'Arsitektur & Konteks',
    modalStackTitle: 'Teknologi Utama',
    modalMetricsTitle: 'Dampak & Metrik KPI',
    modalClientLabel: 'Klien / Konteks',
    modalRoleLabel: 'Peran',
    modalDurationLabel: 'Durasi',
    modalGalleryLabel: 'Galeri Tampilan',
    modalKeyHint: '← / → Navigasi · ESC Tutup',
    modalVisitSite: 'Buka Situs Live',
    modalViewGithub: 'Lihat GitHub',
    modalDiscussProject: 'Buat Proyek Serupa',
    modalClose: 'Tutup',
    contactTitle: 'Mulai Proyek / Kolaborasi',
    contactSubtitle:
      'Butuh SaaS, kasir POS, otomasi AI, katalog 3D Blender, atau kontrak full-stack? Pilih cakupan atau kirim ringkasan di bawah.',
    contactName: 'Nama Anda',
    contactEmail: 'Alamat Email',
    contactScope: 'Jenis Proyek / Kebutuhan',
    contactQuickScope: 'Pilih Cepat Kategori',
    contactBudgetLabel: 'Estimasi Anggaran / Jalur',
    contactMessage: 'Detail Proyek & Target Waktu',
    contactSend: 'Kirim Ringkasan',
    contactCopyEmail: 'Salin Email',
    contactCopied: 'Email disalin!',
    contactSuccess: 'Ringkasan siap dikirim ke divo732@gmail.com.',
    contactDemoSentTitle: 'Ringkasan Tercatat (Pratinjau Demo)',
    contactDemoSentBody: 'Detail proyek Anda berhasil dirangkum. Klik Buka Aplikasi Email untuk mengirim langsung ke divo732@gmail.com.',
    contactOpenMailto: 'Buka Aplikasi Email',
    contactResetForm: 'Kirim Pesan Lain',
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
    fullIntroSub: 'Auf ein Projekt zeigen für Vorschau, klicken für Fallstudie',
    fullRightTitle: 'PRODUKTIV & KUNDEN',
    fullLeftTitle: 'LÖSUNGEN & BLUEPRINTS',
    fullFootNote:
      'Status: Live = produktiv, Shipped = getestetes Build, Client = Kundenprojekt, Blueprint = sofort anpassbare Architektur mit Demo-KPIs.',
    availabilityBadge: 'Verfügbar Q4 2026 · Freelance & Ausbildung DACH',
    contactBio:
      'Ein Entwickler, der gesamte Zyklus: Systemarchitektur, UI/UX, Full-Stack & Edge Code, KI-Pipelines, 3D-Blender-Assets und Deployment. Standort Ost-Jakarta, weltweit remote für KMU, Upwork-Kunden und Ausbildungspartner in Deutschland.',
    metaBasedLabel: 'Standort',
    metaLangLabel: 'Sprachen',
    metaLangValue: 'Indonesisch, Englisch, Deutsch (B1–B2)',
    metaWorksLabel: 'Verfügbar',
    metaWorksValue: 'Weltweit remote · Indonesien & DACH',
    footerMotto: 'Ein Punkt, eine Linie, ein System, ein Name.',
    footerDemoNote: 'Demo-Platzhalter für Social-Kanäle aktiv — vor Livegang in src/data/projects.ts anpassen.',
    replayGate: 'Intro wiederholen',
    motionOn: 'Bewegung an',
    motionOff: 'Bewegung aus',
    modalArchTitle: 'Architektur & Kontext',
    modalStackTitle: 'Tech-Stack',
    modalMetricsTitle: 'Wichtige Kennzahlen (KPIs)',
    modalClientLabel: 'Kunde / Kontext',
    modalRoleLabel: 'Rolle',
    modalDurationLabel: 'Zeitraum',
    modalGalleryLabel: 'Ansichten',
    modalKeyHint: '← / → Blättern · ESC Schließen',
    modalVisitSite: 'Live-Seite öffnen',
    modalViewGithub: 'GitHub öffnen',
    modalDiscussProject: 'Ähnliches Projekt anfragen',
    modalClose: 'Schließen',
    contactTitle: 'Projekt oder Ausbildung anfragen',
    contactSubtitle:
      'Interesse an Edge-SaaS, POS, KI-Automatisierung, 3D-Web oder einer Dualen Ausbildung? Thema wählen oder direkt schreiben.',
    contactName: 'Ihr Name',
    contactEmail: 'E-Mail-Adresse',
    contactScope: 'Projekt / Thema',
    contactQuickScope: 'Schnellauswahl',
    contactBudgetLabel: 'Budget / Fokus',
    contactMessage: 'Beschreibung & Zeitrahmen',
    contactSend: 'Anfrage absenden',
    contactCopyEmail: 'E-Mail kopieren',
    contactCopied: 'Kopiert!',
    contactSuccess: 'Entwurf bereit für divo732@gmail.com.',
    contactDemoSentTitle: 'Anfrage erfasst (Demo-Vorschau)',
    contactDemoSentBody: 'Ihre Anfrage wurde unten zusammengefasst. Klicken Sie auf E-Mail-Programm öffnen, um sie direkt zu senden.',
    contactOpenMailto: 'E-Mail-Programm öffnen',
    contactResetForm: 'Weitere Anfrage',
    contactErrRequired: 'Bitte Name, E-Mail und Nachricht ausfüllen.',
    contactErrEmail: 'Bitte eine gültige E-Mail-Adresse eingeben.',
    cursorWatch: 'Ansehen',
    cursorInspect: 'Details',
    cursorOpen: 'Öffnen',
    cursorTuneIn: 'Starten',
  },
};
