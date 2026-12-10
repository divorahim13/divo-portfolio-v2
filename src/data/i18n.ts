export type Lang = 'en' | 'id' | 'de';

export interface I18nStrings {
  gateIgniteLabel: string;
  gateTuneIn: string;
  gateHint: string;
  gateReadyHint: string;
  gateAudioHint: string;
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
  aboutLead: string;
  aboutFactBaseLabel: string;
  aboutFactBaseValue: string;
  aboutFactLangsLabel: string;
  aboutFactLangsValue: string;
  aboutFactModeLabel: string;
  aboutFactModeValue: string;
  aboutClosing: string;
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
  metaTimeLabel: string;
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
  contactChannelLabel: string;
  contactMessage: string;
  contactSend: string;
  contactCopyEmail: string;
  contactCopied: string;
  contactCopyBrief: string;
  contactBriefCopied: string;
  contactSuccess: string;
  contactDemoSentTitle: string;
  contactDemoSentBody: string;
  contactOpenGmail: string;
  contactOpenMailto: string;
  contactResetForm: string;
  contactPlaceholderName: string;
  contactPlaceholderScope: string;
  contactPlaceholderMsg: string;
  contactErrRequired: string;
  contactErrEmail: string;
  cursorWatch: string;
  cursorInspect: string;
  cursorOpen: string;
  cursorTuneIn: string;
  cvDownload: string;
  clockOverlap: string;
  responsePromise: string;
  footerLegal: string;
}

export const TRANSLATIONS: Record<Lang, I18nStrings> = {
  en: {
    gateIgniteLabel: 'CLICK TO IGNITE',
    gateTuneIn: 'CLICK TO TUNE IN',
    gateHint: 'CLICK 1× FOR AUDIO & RADIAL INTRO',
    gateReadyHint: 'EXPLORE THE WEB · CLICK AGAIN TO ENTER',
    gateAudioHint: '',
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
    aboutLead:
      'From idea to release in one hand: architecture, implementation, 3D assets and operations — so a project does not just launch, it lasts.',
    aboutFactBaseLabel: 'Based',
    aboutFactBaseValue: 'Indonesia · remote worldwide',
    aboutFactLangsLabel: 'Languages',
    aboutFactLangsValue: 'Indonesian (Native) · German (B1, B2 Course) · English (Technical Docs & IT Comm.)',
    aboutFactModeLabel: 'Availability',
    aboutFactModeValue: 'DACH Ausbildung & Freelance',
    aboutClosing: 'One commit at a time — until it ships.',
    aboutNow: 'Now',
    fullIntroSub: 'Point at a project to preview, click to inspect case study',
    fullRightTitle: 'SHIPPED & CLIENT WORK',
    fullLeftTitle: 'SOLUTIONS & BLUEPRINTS',
    fullFootNote:
      'Labels: Live = public production, Shipped = tested build/research, Client = commercial brand work, Blueprint = ready-to-customize architecture with demo KPIs for Indonesian SMEs & global clients.',
    availabilityBadge: 'Available Q4 2026 · Freelance & German Ausbildung Track',
    contactBio:
      'Mid-Level Full-Stack & Systems Engineer (2.5+ yrs web & Tauri desktop, NestJS, Next.js, local CUDA & Blender 3D), currently advancing into AI Engineering (LLMs, RAG & agents). B.Sc. CS BINUS, B1 German certified (B2 course 240h).',
    metaBasedLabel: 'Based in',
    metaLangLabel: 'Languages',
    metaLangValue: 'Indonesian (Native), German (B1 · B2 Course), English (Technical Docs & IT Communication)',
    metaWorksLabel: 'Works',
    metaWorksValue: 'Remotely, worldwide · Indonesia & Global',
    metaTimeLabel: 'Local Time',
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
    contactChannelLabel: 'Preferred Reply Channel',
    contactMessage: 'Project Brief & Timeline',
    contactSend: 'Prepare & Send Brief',
    contactCopyEmail: 'Copy Email',
    contactCopied: 'Email copied!',
    contactCopyBrief: 'Copy Full Brief',
    contactBriefCopied: 'Brief copied!',
    contactSuccess: 'Inquiry formatted cleanly — open in Gmail, your mail app, or copy divo732@gmail.com directly.',
    contactDemoSentTitle: 'Brief Ready to Dispatch',
    contactDemoSentBody: 'Your project brief is structured below. Send directly via Gmail Web, local Mail App, or copy the formatted brief into WhatsApp/Telegram.',
    contactOpenGmail: 'Open in Gmail',
    contactOpenMailto: 'Open Mail App',
    contactResetForm: 'Send Another',
    contactPlaceholderName: 'Ahmad / Lukas',
    contactPlaceholderScope: 'AI CRM / SaaS MVP / 3D Product Web / Ausbildung',
    contactPlaceholderMsg: 'Share deliverables, target timeline, or tech requirements...',
    contactErrRequired: 'Please complete your name, email, and brief first.',
    contactErrEmail: 'Please enter a valid email address.',
    cursorWatch: 'Inspect',
    cursorInspect: 'Details',
    cursorOpen: 'Open',
    cursorTuneIn: 'Tune In',
    cvDownload: 'CV as PDF',
    clockOverlap: 'Overlap hours: 14:00–23:00 WIB ≈ 07:00–16:00 CET',
    responsePromise: 'Usually replies within 24 hours',
    footerLegal: 'Imprint & Privacy',
  },
  id: {
    gateIgniteLabel: 'KLIK UNTUK MULAI',
    gateTuneIn: 'KLIK UNTUK MASUK',
    gateHint: 'KLIK 1× UNTUK NYALAKAN AUDIO & INTRO',
    gateReadyHint: 'ARAHKAN KE JARING · KLIK LAGI UNTUK MASUK',
    gateAudioHint: '',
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
    aboutLead:
      'Dari ide sampai rilis dari satu tangan: arsitektur, implementasi, aset 3D, dan operasional — supaya proyek tidak hanya launching, tapi bertahan.',
    aboutFactBaseLabel: 'Basis',
    aboutFactBaseValue: 'Indonesia · remote worldwide',
    aboutFactLangsLabel: 'Bahasa',
    aboutFactLangsValue: 'Indonesia (Ibu) · Jerman (Lulus B1, Kursus B2) · Inggris (Dokumentasi & Teknis IT)',
    aboutFactModeLabel: 'Ketersediaan',
    aboutFactModeValue: 'Ausbildung & Proyek DACH',
    aboutClosing: 'Satu commit demi satu commit — sampai live.',
    aboutNow: 'Kini',
    fullIntroSub: 'Arahkan ke proyek untuk pratinjau, klik untuk bedah studi kasus',
    fullRightTitle: 'PRODUK NYATA & KLIEN',
    fullLeftTitle: 'SOLUSI UMKM & UPWORK',
    fullFootNote:
      'Label: Live = tayang publik, Shipped = build/riset teruji, Client = brand komersial, Blueprint = arsitektur siap bangun dengan estimasi KPI demo untuk UMKM & klien global.',
    availabilityBadge: 'Tersedia Q4 2026 · Freelance & Jalur Ausbildung Jerman',
    contactBio:
      'Mid-Level Full-Stack & Systems Engineer (2,5+ tahun pengalaman web & desktop Tauri, NestJS, Next.js, CUDA & 3D Blender), aktif mendalami AI Engineering (LLM, RAG & agen). Mahasiswa S1 TI BINUS, lulus Jerman B1 (kursus B2 240 jam).',
    metaBasedLabel: 'Berbasis di',
    metaLangLabel: 'Bahasa',
    metaLangValue: 'Indonesia (Ibu), Jerman (Lulus B1 · Kursus B2), Inggris (Dokumentasi Teknis & Komunikasi IT)',
    metaWorksLabel: 'Kerja',
    metaWorksValue: 'Remote, seluruh dunia · Indonesia & Global',
    metaTimeLabel: 'Waktu Lokal',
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
    contactChannelLabel: 'Kanal Balasan Pilihan',
    contactMessage: 'Detail Proyek & Target Waktu',
    contactSend: 'Siapkan & Kirim Ringkasan',
    contactCopyEmail: 'Salin Email',
    contactCopied: 'Email disalin!',
    contactCopyBrief: 'Salin Ringkasan Lengkap',
    contactBriefCopied: 'Ringkasan disalin!',
    contactSuccess: 'Ringkasan siap dikirim ke divo732@gmail.com.',
    contactDemoSentTitle: 'Ringkasan Siap Dikirim',
    contactDemoSentBody: 'Detail proyek Anda sudah terstruktur rapi. Kirim langsung lewat Gmail Web, aplikasi Email, atau salin ringkasan untuk WhatsApp/Telegram.',
    contactOpenGmail: 'Kirim via Gmail Web',
    contactOpenMailto: 'Buka Aplikasi Email',
    contactResetForm: 'Kirim Pesan Lain',
    contactPlaceholderName: 'Budi / Lukas',
    contactPlaceholderScope: 'AI CRM / SaaS MVP / Katalog 3D / Ausbildung',
    contactPlaceholderMsg: 'Ceritakan kebutuhan sistem, target rilis, atau stack yang diinginkan...',
    contactErrRequired: 'Mohon isi nama, email, dan ringkasan proyek terlebih dahulu.',
    contactErrEmail: 'Mohon masukkan alamat email yang valid.',
    cursorWatch: 'Lihat',
    cursorInspect: 'Bedah',
    cursorOpen: 'Buka',
    cursorTuneIn: 'Masuk',
    cvDownload: 'CV dalam PDF',
    clockOverlap: 'Jam overlap: 14:00–23:00 WIB ≈ 07:00–16:00 CET',
    responsePromise: 'Biasanya membalas dalam 24 jam',
    footerLegal: 'Impressum & Privasi',
  },
  de: {
    gateIgniteLabel: 'KLICKEN ZUM STARTEN',
    gateTuneIn: 'KLICKEN ZUM ÖFFNEN',
    gateHint: '1× KLICKEN FÜR AUDIO & RADIAL-INTRO',
    gateReadyHint: 'NETZ ENTDECKEN · ERNEUT KLICKEN ZUM ÖFFNEN',
    gateAudioHint: '',
    gateSkip: 'Eintreten',
    navWork: 'Projekte',
    navAbout: 'Über mich',
    navContact: 'Kontakt',
    modeFeatured: 'Auswahl',
    modeFull: 'Alle',
    soundOn: 'Ton an',
    soundOff: 'Ton aus',
    writeCta: 'Schreiben · E-Mail',
    writeRoll: 'Projekt anfragen',
    workEyebrow: 'Was ich entwickle',
    workToolsLabel: 'Werkzeuge:',
    aboutEyebrow: 'Werdegang',
    aboutLead:
      'Von der Idee bis zum Release aus einer Hand: Architektur, Implementierung, 3D-Assets und Betrieb — damit ein Projekt nicht nur startet, sondern trägt.',
    aboutFactBaseLabel: 'Standort',
    aboutFactBaseValue: 'Indonesien · remote weltweit',
    aboutFactLangsLabel: 'Sprachen',
    aboutFactLangsValue: 'Indonesisch · Deutsch (B1, B2-Kurs) · Englisch (Fachtexte & IT)',
    aboutFactModeLabel: 'Verfügbarkeit',
    aboutFactModeValue: 'Ausbildung & DACH-Projekte',
    aboutClosing: 'Ein Commit nach dem anderen — bis es live steht.',
    aboutNow: 'Jetzt',
    fullIntroSub: 'Zeigen Sie auf ein Projekt für die Vorschau · Ein Klick öffnet die Fallstudie',
    fullRightTitle: 'PRODUKTIV & KUNDEN',
    fullLeftTitle: 'LÖSUNGEN & BLUEPRINTS',
    fullFootNote:
      'Status: Live = produktiv, Shipped = getestetes Build, Client = Kundenprojekt, Blueprint = sofort anpassbare Architektur mit Demo-KPIs.',
    availabilityBadge: 'Verfügbar Q4 2026 · Freelance & Ausbildung DACH',
    contactBio:
      'Full-Stack- & Systems Engineer (Mid-Level · 2,5+ Jahre Web- & Tauri-Desktop-Erfahrung, NestJS, Next.js, Blender 3D), aktuell in aktiver Weiterbildung zum AI Engineer (lokale LLMs, RAG & KI-Agenten). Informatik-Studium BINUS, Deutsch B1 bestanden (B2-Kurs 240 Std.).',
    metaBasedLabel: 'Standort',
    metaLangLabel: 'Sprachen',
    metaLangValue: 'Indonesisch (Muttersprache), Deutsch (B1 · B2-Kurs), Englisch (Fachtexte & IT-Kommunikation)',
    metaWorksLabel: 'Verfügbar',
    metaWorksValue: 'Weltweit remote · Indonesien & DACH',
    metaTimeLabel: 'Ortszeit',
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
    contactChannelLabel: 'Bevorzugter Antwortkanal',
    contactMessage: 'Beschreibung & Zeitrahmen',
    contactSend: 'Anfrage vorbereiten',
    contactCopyEmail: 'E-Mail kopieren',
    contactCopied: 'Kopiert!',
    contactCopyBrief: 'Briefing kopieren',
    contactBriefCopied: 'Briefing kopiert!',
    contactSuccess: 'Entwurf bereit für divo732@gmail.com.',
    contactDemoSentTitle: 'Briefing versandbereit',
    contactDemoSentBody: 'Ihre Anfrage wurde strukturiert. Direkt über Gmail Web, lokales E-Mail-Programm oder als kopierter Text für Telegram/WhatsApp senden.',
    contactOpenGmail: 'In Gmail öffnen',
    contactOpenMailto: 'E-Mail-Programm öffnen',
    contactResetForm: 'Weitere Anfrage',
    contactPlaceholderName: 'Lukas / Anna',
    contactPlaceholderScope: 'Edge SaaS / POS / 3D-Web / Ausbildung',
    contactPlaceholderMsg: 'Beschreiben Sie Ziele, gewünschten Zeitrahmen oder Anforderungen...',
    contactErrRequired: 'Bitte Name, E-Mail und Nachricht ausfüllen.',
    contactErrEmail: 'Bitte eine gültige E-Mail-Adresse eingeben.',
    cursorWatch: 'Ansehen',
    cursorInspect: 'Details',
    cursorOpen: 'Öffnen',
    cursorTuneIn: 'Starten',
    cvDownload: 'Lebenslauf als PDF',
    clockOverlap: 'Overlap-Zeit: 14:00–23:00 WIB ≈ 07:00–16:00 MEZ',
    responsePromise: 'Antwort in der Regel innerhalb von 24 Stunden',
    footerLegal: 'Impressum & Datenschutz',
  },
};
