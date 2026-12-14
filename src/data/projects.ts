import type { Lang } from './i18n';

export type ProjectStatus = 'Live' | 'Shipped' | 'Client' | 'Blueprint';

export interface ProjectKpi {
  value: string;
  label: string;
}

export interface LocalizedTextBlock {
  title?: string;
  category?: string;
  summary?: string;
  architecture?: string;
  highlights?: string[];
  telemetryTag?: string;
  client?: string;
  role?: string;
  duration?: string;
  kpis?: ProjectKpi[];
}

export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  status: ProjectStatus;
  year: string;
  image: string;
  gallery?: string[];
  darkSafe?: boolean;
  isDummy?: boolean;
  client?: string;
  role?: string;
  duration?: string;
  kpis?: ProjectKpi[];
  telemetryTag: string;
  summary: string;
  architecture: string;
  highlights: string[];
  stack: string[];
  liveUrl?: string;
  githubUrl?: string;
  arcSide: 'right' | 'left';
  featured?: boolean;
  i18n?: Partial<Record<'id' | 'de', LocalizedTextBlock>>;
}

export interface ServiceItem {
  num: string;
  title: string;
  summary: string;
  relatedIds: string[];
  previewId: string;
  isExternal?: boolean;
  i18n?: Partial<Record<'id' | 'de', { title: string; summary: string }>>;
}

export interface TimelineChapter {
  index: string;
  year: string;
  role: string;
  org: string;
  summary: string;
  kind: 'bars' | 'pipeline' | 'status' | 'split' | 'chips' | 'showcase';
  metrics?: { label: string; pct: number }[];
  pipelineSteps?: string[];
  statusBadge?: string;
  splitLeft?: { label: string; value: string };
  splitRight?: { label: string; value: string };
  chips?: string[];
  i18n?: Partial<
    Record<
      'id' | 'de',
      {
        year?: string;
        role: string;
        org: string;
        summary: string;
        statusBadge?: string;
        pipelineSteps?: string[];
        splitLeft?: { label: string; value: string };
        splitRight?: { label: string; value: string };
      }
    >
  >;
}

export const PROFILE = {
  firstName: 'Divo',
  lastName: 'Tarjono',
  fullName: 'Divo Khairul Rahim Tarjono',
  role: 'Mid-Level Full-Stack, Systems & AI Engineer',
  email: 'divo732@gmail.com',
  cvEmail: 'divokhairulrahimtarjono@gmail.com',
  phone: '+62 812-8000-4392',
  githubUrl: 'https://github.com/divorahim13',
  linkedinUrl: 'https://www.linkedin.com/in/divo-khairul-rahim-t-63227517b',
  deutschPintarUrl: 'https://deutschpintar.my.id',
  divUrl: 'https://divorahim13.github.io/div/',
  location: 'East Jakarta, Indonesia',
  timezone: 'UTC+7',
  birthDate: '13.12.2002',
  education: 'B.Sc. Computer Science (05/2022–Present) — BINUS Online · IT (SMK Prestasi Prima, 2021)',
  linkedinLabel: 'LinkedIn',
  upworkLabel: 'Upwork',
  telegramHandle: '@divotarjono (Demo)',
  whatsappHandle: '+62 812-8000-4392',
};

export const GATE_DISCIPLINES = [
  'FULL-STACK',
  'SYSTEMS',
  'COMPILERS',
  'EDGE CLOUD',
  'AI / GPU',
  'SAAS',
  '3D BLENDER',
  'GAMES',
  'MOBILE POS',
  'DESKTOP',
  'AUTOMATION',
  'DESIGN',
];

export const PROJECTS: ProjectItem[] = [
  // ================= RIGHT ARC: 16 FEATURED, LIVE, SHIPPED & CLIENT WORK =================
  {
    id: 'showreel-2026',
    title: 'Showreel 2026',
    category: 'Systems, Full-Stack, AI & 3D',
    status: 'Shipped',
    year: '2026',
    image: './renders/showreel_hero.png',
    gallery: [
      './renders/mainfracht_live.png',
      './renders/standort_live.png',
      './renders/blokwerk_live.png',
      './renders/kassenkern_live.png',
      './renders/bahntakt_live.png',
      './renders/belegflow_live.png',
      './renders/div_lang_live.png',
    ],
    darkSafe: true,
    client: 'Portfolio Keynote Selection',
    role: 'Lead Solo Architect & 3D Engineer',
    duration: '2024 – 2026 Span',
    kpis: [
      { value: '12 DACH Live', label: 'Next.js 15 Flagships' },
      { value: '314K req/s', label: 'HTTP Reactor Peak' },
      { value: '16,240+', label: 'Live SaaS Flashcards' },
    ],
    telemetryTag: 'SHOWREEL · NEXT.JS 15 · STORYBLOK · RUST · CUDA · BLENDER',
    summary:
      'Unified showcase spanning DACH production web platforms (BlokWerk Studio, KassenKern DE, BahnTakt UI, BelegFlow AI), native Rust/DIV compiler engineering, RTX 5070 Ti local AI tools, and real-time 3D worlds.',
    architecture:
      'Every project is executed end-to-end by one engineer—spanning system design, headless CMS schemas, database normalization, native codegen, web/desktop UIs, and procedural 3D pipelines.',
    highlights: [
      'DACH B2B Live Flagships: StandortSuche DE (Supabase PostGIS + MapLibre), BlokWerk Studio (Headless CMS), KassenKern DE & BahnTakt UI',
      'DIV v1.1.0 compiler & HTTP reactor benchmarked at 314,357 req/s @ 128 connections',
      'DeutschPintar production platform serving 16,240+ German flashcards & 36 CBT exam packs',
    ],
    stack: ['TypeScript', 'React 19', 'Rust', 'Cloudflare D1', 'Python CUDA', 'Blender 5.1', 'Godot 4.7'],
    githubUrl: 'https://github.com/divorahim13',
    arcSide: 'right',
    featured: true,
    i18n: {
      id: {
        category: 'Sistem, Full-Stack, AI & 3D',
        client: 'Kurasi Karya Utama 2026',
        role: 'Arsitek Tunggal & Engineer 3D',
        duration: 'Rentang 2024 – 2026',
        summary:
          'Kurasi menyeluruh mulai dari compiler native, SaaS produksi untuk 50+ pelajar, aplikasi AI GPU RTX 5070 Ti lokal, arsitektur POS & pengolahan F&B, hingga game 3D.',
        architecture:
          'Setiap proyek dikerjakan end-to-end secara mandiri: desain arsitektur, normalisasi database, codegen native, UI web/desktop, dan pipeline aset 3D Blender.',
      },
      de: {
        category: 'Systeme, Full-Stack, KI & 3D',
        client: 'Portfolio-Gesamtschau',
        role: 'Solo-Architekt & 3D-Entwickler',
        duration: 'Zeitraum 2024 – 2026',
        summary:
          'Gesamtüberblick über native Compiler-Entwicklung, produktive SaaS-Plattform, lokale RTX-5070-Ti-KI-Tools, POS- & F&B-Systemarchitektur und 3D-Spiele.',
        architecture:
          'Alle Projekte vollständig eigenständig umgesetzt: Architektur, Datenbanknormalisierung, native Codegen, UI/UX und Blender-3D-Pipelines.',
      },
    },
  },
  {
    id: 'speicherwerk',
    title: 'SpeicherWerk · BESS SaaS',
    category: 'Next.js · Python FastAPI · SciPy MILP · Postgres RLS',
    status: 'Live',
    year: '2026',
    image: './renders/speicherwerk_live.png',
    gallery: ['./renders/speicherwerk_live.png', './renders/speicherwerk_workspace.png'],
    darkSafe: true,
    client: 'DACH Energy Storage & Grid Dispatch Demo',
    role: 'Full-Stack, MILP & Cloud Architect',
    duration: 'Live on Custom Domain · DE / EN',
    kpis: [
      { value: '65 + 11 E2E', label: 'Pytest + Axe WCAG 2.1 AA' },
      { value: 'HiGHS MILP', label: 'SciPy + SMARD DE-LU Live' },
      { value: 'Postgres RLS', label: 'Auth0 OIDC + Grafana OTLP' },
    ],
    telemetryTag: 'SPEICHERWERK · PYTHON FASTAPI · NEXT.JS · POSTGRES RLS · ECHARTS',
    summary:
      'German BESS battery storage dispatch & reserve scenario SaaS platform comparing 10% vs 30% minimum SoC margins with SciPy HiGHS MILP optimization, live SMARD DE-LU spot prices, ESP32+INA226 telemetry ingest, PDF/CSV audit exports, and isolated Auth0/HRD Sandbox multi-tenant workspaces.',
    architecture:
      'Next.js 16 + Apache ECharts frontend on Vercel + Cloudflare Free WAF, Python FastAPI + embedded optimization worker on Railway, PostgreSQL 16 + Row-Level Security on Neon Frankfurt, Auth0 OIDC PKCE + isolated HRD sandbox session, and Grafana Cloud EU OTLP monitoring.',
    highlights: [
      'Deterministic SciPy HiGHS MILP dispatch engine covering Berlin DST market days (92/96/100 15-min intervals)',
      'PostgreSQL 16 Row-Level Security isolation across workspaces plus 1-Click HRD Sandbox auto-login (/workspace?demo=1)',
      '65/65 Pytest backend + 11/11 Playwright & Axe WCAG 2.1 AA tests passing cleanly across CI & Cloudflare edge',
    ],
    stack: [
      'Next.js',
      'TypeScript',
      'Python',
      'FastAPI',
      'PostgreSQL 16',
      'SciPy',
      'Apache ECharts',
      'Auth0',
      'Prometheus',
      'Grafana',
      'Cloudflare',
      'Vercel',
      'Railway',
      'Pytest',
      'Playwright',
      'Docker',
    ],
    liveUrl: 'https://speicherwerk.devdivo.my.id',
    githubUrl: 'https://github.com/divorahim13/speicherwerk',
    arcSide: 'right',
    featured: true,
    i18n: {
      id: {
        category: 'Next.js · Python FastAPI · SciPy MILP · Postgres RLS',
        client: 'SaaS Optimasi Penyimpanan Baterai Jerman · Live',
        role: 'Arsitek Full-Stack, MILP & Cloud',
        duration: 'Live di speicherwerk.devdivo.my.id · DE / EN',
        summary:
          'Platform SaaS optimasi jadwal pengisian/pengosongan baterai (BESS) dengan solver SciPy HiGHS MILP, harga listrik resmi Jerman SMARD DE-LU, isolasi PostgreSQL 16 RLS, Auth0 + 1-Klick Sandbox HRD, ekspor PDF/CSV, dan monitoring Grafana Cloud.',
        architecture:
          'Frontend Next.js + Apache ECharts di Vercel & Cloudflare, API Python FastAPI + Worker di Railway, PostgreSQL 16 RLS di Neon Frankfurt, Auth0 OIDC, serta 65 Pytest & 11 Playwright Axe WCAG 2.1 AA.',
      },
      de: {
        category: 'Next.js · Python FastAPI · SciPy MILP · Postgres RLS',
        client: 'BESS-Dispositions-SaaS für DACH-Energiemarkt',
        role: 'Full-Stack-, MILP- & Cloud-Architekt',
        duration: 'Live auf speicherwerk.devdivo.my.id · DE / EN',
        summary:
          'BESS-Einsatzoptimierungs-SaaS zum Szenariovergleich (10 % vs. 30 % Reserve) mit SciPy HiGHS MILP, SMARD-DE-LU-Spotpreisen, ESP32-Telemetrie, PDF/CSV-Berichten und PostgreSQL-16-RLS-Mandantentrennung inkl. 1-Klick-HRD-Demo.',
        architecture:
          'Next.js + Apache ECharts über Vercel & Cloudflare, Python FastAPI + Worker auf Railway, Neon PostgreSQL 16 (RLS), Auth0 OIDC sowie Grafana Cloud OTLP-Observability.',
      },
    },
  },
  {
    id: 'wissenskern-de',
    title: 'WissensKern DE · PDF/UA',
    category: 'Next.js 15 · BITV 2.0 · PDF/UA-1 Engine',
    status: 'Live',
    year: '2026',
    image: './renders/wissenskern_live.png',
    gallery: ['./renders/wissenskern_live.png', './renders/wissenskern_pdfstudio.png'],
    darkSafe: true,
    client: 'German Public & Enterprise Knowledge Hub',
    role: 'Frontend & PDF/UA Systems Engineer',
    duration: 'Live on Vercel · DE / EN / ID',
    kpis: [
      { value: 'PDF/UA-1', label: 'Server StructTreeRoot + XMP' },
      { value: '0 Axe Fails', label: 'BITV 2.0 / WCAG 2.1 AA' },
      { value: 'HTTP 304', label: 'SHA-256 ETag + OpenAPI 3.1' },
    ],
    telemetryTag: 'WISSENSKERN DE · NEXT.JS 15 · PDF/UA-1 · BITV 2.0 · ETAG',
    summary:
      'Accessible 3-pane central knowledge platform (Payload-sharp architecture + KERN UX) featuring Headless REST/JSON APIs with SHA-256 ETag caching, Live Editorial authoring, WCAG 2.1 AA Design System contrast verifier, and a server-side binary Tagged PDF/UA-1 compiler (StructTreeRoot, ParentTree, /Lang, XMP pdfuaid:part=1).',
    architecture:
      'Next.js 15 App Router + React 19 + strict TypeScript + Tailwind v4 CSS elevation tokens ([data-theme="light|dark"]), pdf-lib StructTreeBuilder, Zod contracts, Vitest, @axe-core/playwright WCAG E2E, and multi-stage Docker CI.',
    highlights: [
      'Server-side ISO 14289-1 binary PDF/UA-1 generator with interactive StructTreeRoot & Matterhorn inspector',
      '0 WCAG 2.1 AA violations verified via automated @axe-core/playwright across desktop, tablet & mobile',
      'Live Headless Editorial PATCH sync, ⌘K Command Palette, 3-language support (DE/EN/ID) & Docker CI',
    ],
    stack: ['Next.js 15', 'React 19', 'TypeScript Strict', 'PDF/UA (pdf-lib)', 'WCAG / BITV 2.0', 'Zod', 'Axe Playwright', 'Docker'],
    liveUrl: 'https://wissenskern-de.vercel.app',
    githubUrl: 'https://github.com/divorahim13/wissenskern-de',
    arcSide: 'right',
    featured: true,
    i18n: {
      id: {
        category: 'Next.js 15 · BITV 2.0 · Mesin PDF/UA-1',
        client: 'Portal Pengetahuan Standar Jerman · Live',
        role: 'Engineer Web-Frontend & Sistem PDF/UA',
        duration: 'Live di Vercel · DE / EN / ID',
        summary:
          'Platform pengetahuan pusat 3-panel bergaya arsitektural tajam (Payload-style + KERN UX) dengan REST/JSON API & caching HTTP ETag (304), editor Headless langsung, kalkulator kontras Design System, serta compiler biner Tagged PDF/UA-1 server-side.',
        architecture:
          'Next.js 15 App Router, React 19, TypeScript Strict, pdf-lib StructTreeBuilder, kontrak Zod, Vitest, audit otomatis @axe-core/playwright (0 pelanggaran WCAG 2.1 AA), serta Docker & GitHub Actions CI.',
      },
      de: {
        category: 'Next.js 15 · BITV 2.0 · PDF/UA-1 Engine',
        client: 'Behörden- & Enterprise-Wissensplattform',
        role: 'Web-Frontend- & PDF/UA-Entwickler',
        duration: 'Live auf Vercel · DE / EN / ID',
        summary:
          'Barrierefreie zentrale Wissensplattform (Payload-Designstruktur + KERN UX) mit Headless-REST/JSON-APIs, SHA-256 ETag-Caching (304), Live-Redaktion, Design-System-Kontrastprüfer und serverseitigem Tagged PDF/UA-1 Compiler (StructTreeRoot, ParentTree, /Lang, XMP).',
        architecture:
          'Next.js 15 App Router, React 19, TypeScript Strict, [data-theme] Elevation Tokens, pdf-lib StructTreeBuilder, Zod, Vitest, @axe-core/playwright (0 WCAG-Verstöße) sowie Docker & CI/CD.',
      },
    },
  },
  {
    id: 'mainfracht-vue',
    title: 'MainFracht.Vue · Leitstand',
    category: 'Vue 3 · TypeScript · Ergonomic GUI-PoC',
    status: 'Live',
    year: '2026',
    image: './renders/mainfracht_live.png',
    gallery: ['./renders/mainfracht_live.png', './renders/mainfracht_terminal.png'],
    darkSafe: false,
    client: 'Frankfurt Rhein-Main Logistics · GUI-PoC',
    role: 'Vue.js & UI/UX Frontend Engineer',
    duration: 'Live on Vercel · DE / EN / ID',
    kpis: [
      { value: 'Vue 3 + TS', label: 'Pinia & Tailwind v4' },
      { value: 'REST + Zod', label: 'OpenAPI 3.1 & Tor R1–R8' },
      { value: '10/10 QA', label: 'Vitest + Playwright E2E' },
    ],
    telemetryTag: 'MAINFRACHT VUE · VUE 3 STRICT TS · ERGONOMY POC · REST API',
    summary:
      'Ergonomic logistics yard & dock bay control tower (Frankfurt FRA-01) engineered with Vue 3 Composition API, strict TypeScript, Pinia state, Zod-validated REST endpoints, exception-first dispatch queue, and live Disponent Classic vs High-Contrast Terminal Touch ergonomics switching.',
    architecture:
      'Shared pure TypeScript dispatch domain & REST handlers serving both Vite middleware and Vercel Serverless Functions (/api/shipments, /api/docks, /api/health, /api/openapi), verified with Vitest, @vue/test-utils, ESLint, and Playwright across 1280/768/390 viewports.',
    highlights: [
      'Live GUI-PoC Ergonomy Mode toggling instantly between dense dispatcher tables and 48px+ touch cards',
      'Exception-first dock bay assignment (Tor R1–R8) validating tonnage, maintenance blocks & cold-chain zones',
      'Live HTTP audit inspector Drawer, 3-language switcher (DE/EN/ID), and GitHub Actions CI pipeline',
    ],
    stack: ['Vue 3', 'TypeScript Strict', 'Pinia', 'Vue Router', 'Tailwind v4', 'Zod', 'Vitest', 'Playwright'],
    liveUrl: 'https://mainfracht-vue.vercel.app',
    githubUrl: 'https://github.com/divorahim13/mainfracht-vue',
    arcSide: 'right',
    featured: true,
    i18n: {
      id: {
        category: 'Vue 3 · TypeScript · GUI-PoC Logistik',
        client: 'Logistik Frankfurt Rhein-Main · GUI-PoC Live',
        role: 'Engineer Frontend Vue.js & UI/UX',
        duration: 'Live di Vercel · DE / EN / ID',
        summary:
          'Pusat kontrol yard & dermaga truk (Frankfurt FRA-01) dibangun dengan Vue 3 Composition API, TypeScript ketat, Pinia, REST API tervalidasi Zod, antrean prioritas keterlambatan, dan mode Ergonomi Disponent vs Tablet Terminal Sentuh.',
        architecture:
          'Handler REST & domain TypeScript bersama untuk Vite dan Vercel Serverless Functions (/api/shipments, /api/docks, /api/health, /api/openapi), teruji Vitest, @vue/test-utils, & Playwright.',
      },
      de: {
        category: 'Vue 3 · TypeScript · Ergonomie GUI-PoC',
        client: 'Logistik Frankfurt Rhein-Main · GUI-PoC Live',
        role: 'Vue.js- & UI/UX-Frontend-Entwickler',
        duration: 'Live auf Vercel · DE / EN / ID',
        summary:
          'Ergonomischer Yard- & Rampen-Leitstand (Hub Frankfurt FRA-01) mit Vue 3 Composition API, striktem TypeScript, Pinia, Zod-validierter REST-API, Exception-First-Queue und Live-Umschaltung zwischen Disponent Classic und Rampen-Terminal Touch-PoC.',
        architecture:
          'Gemeinsame TypeScript-Domain- & REST-Handler für Vite-Middleware und Vercel Functions (/api/shipments, /api/docks, /api/health, /api/openapi), verifiziert mit Vitest, @vue/test-utils & Playwright.',
      },
    },
  },
  {
    id: 'standortsuche-de',
    title: 'StandortSuche DE · PostGIS',
    category: 'PostgreSQL PostGIS · MapLibre GIS',
    status: 'Live',
    year: '2026',
    image: './renders/standort_live.png',
    gallery: ['./renders/standort_live.png', './renders/standort_audit.png'],
    darkSafe: true,
    client: 'Frankfurt Geo-SaaS · Live Production DB',
    role: 'Full-Stack Geo & PostgreSQL Engineer',
    duration: 'Live on Vercel + Supabase (eu-central-1)',
    kpis: [
      { value: 'PostGIS 40+', label: 'Rhein-Main Sites + GiST' },
      { value: 'ST_DWithin', label: 'Live Radius & OSRM Route' },
      { value: 'HMAC + Audit', label: 'Role Auth & CSV Import' },
    ],
    telemetryTag: 'STANDORTSUCHE DE · SUPABASE POSTGIS · MAPLIBRE · OPENAPI 3.1',
    summary:
      'Production-grade Frankfurt am Main geo-location & site workbench powered by Supabase PostgreSQL + PostGIS (eu-central-1), MapLibre GL OpenStreetMap vector tiles, live Photon OSM geocoding, OSRM driving duration estimates, HMAC admin auth, CSV batch import, and PostgreSQL audit logging.',
    architecture:
      'Next.js 15 App Router with strict TypeScript spatial domain logic, Zod-validated REST & OpenAPI 3.1 endpoints, parameterized PostGIS RPCs (ST_DWithin, ST_Distance, ST_MakePoint, GiST index), scoped RLS, Vitest & Playwright E2E.',
    highlights: [
      '40 seeded Frankfurt & Rhein-Main hubs queried in real time via PostGIS ST_DWithin + KNN spatial index',
      'Live German address autocomplete (Photon OSM), OSRM driving time estimates & RFC 7946 GeoJSON export',
      'Stateless HMAC Admin session gating CREATE/UPDATE/CSV_IMPORT/DELETE with persistent geo_audit_logs',
    ],
    stack: ['Next.js 15', 'TypeScript Strict', 'Supabase PostGIS', 'MapLibre GL', 'OpenAPI 3.1', 'Zod', 'Playwright'],
    liveUrl: 'https://standortsuche-de.vercel.app',
    githubUrl: 'https://github.com/divorahim13/standortsuche-de',
    arcSide: 'right',
    featured: true,
    i18n: {
      id: {
        category: 'PostgreSQL PostGIS · Peta MapLibre',
        client: 'Platform Geo Frankfurt · Supabase Live',
        role: 'Engineer Full-Stack Geo & PostgreSQL',
        duration: 'Live di Vercel + Supabase (eu-central-1)',
        summary:
          'Platform pencarian lokasi & radius Frankfurt bertenaga PostgreSQL + PostGIS nyata di Supabase (40 titik Rhein-Main, index GiST), peta MapLibre GL, pencarian alamat Photon OSM, estimasi rute OSRM, Admin HMAC auth, CSV import, & Audit Log.',
        architecture:
          'Next.js 15 App Router, REST API TypeScript ketat tervalidasi Zod + OpenAPI 3.1, RPC PostGIS terparameterisasi, RLS ketat, serta teruji Vitest & Playwright E2E.',
      },
      de: {
        category: 'PostgreSQL PostGIS · MapLibre GIS',
        client: 'Frankfurt Geo-Plattform · Supabase Live',
        role: 'Full-Stack-Geo- & PostgreSQL-Engineer',
        duration: 'Live auf Vercel + Supabase (eu-central-1)',
        summary:
          'Produktive Frankfurt-/Rhein-Main-Standortplattform mit Supabase PostgreSQL + PostGIS (40 Standorte, GiST-Index), MapLibre GL, Photon-OSM-Adresssuche, OSRM-Fahrzeit, HMAC Admin-Login, CSV-Batch-Import und Audit-Log.',
        architecture:
          'Next.js 15 App Router mit strikter TypeScript-Domainlogik, Zod-REST-/OpenAPI-3.1-Routen, parametrisierten PostGIS-RPCs (ST_DWithin, ST_Distance), RLS sowie Vitest & Playwright E2E.',
      },
    },
  },
  {
    id: 'blokwerk-studio',
    title: 'BlokWerk Studio · MODUL®',
    category: 'Headless CMS · Next.js & Storyblok',
    status: 'Live',
    year: '2026',
    image: './renders/blokwerk_live.png',
    gallery: ['./renders/blokwerk_live.png', './renders/blokwerk_admin.png'],
    darkSafe: true,
    client: 'DACH Editorial & E-Commerce · Live Demo',
    role: 'Frontend Architect & Headless CMS Engineer',
    duration: 'Live on Vercel · DE / EN',
    kpis: [
      { value: '0.00 CLS', label: 'Apple-Sliced Hero & Bento' },
      { value: 'Storyblok', label: 'Live Visual Editor & Diff' },
      { value: 'Zod Draft/Pub', label: 'Schema & Asset Upload API' },
    ],
    telemetryTag: 'BLOKWERK STUDIO · STORYBLOK V2 · NEXT.JS 15 · ZERO CLS',
    summary:
      'MODUL® Berlin hardware flagship storefront powered by a custom Storyblok-compatible Headless Visual CMS featuring split-pane live preview, Drag-and-Drop block layers, real image upload storage, Undo/Redo, Diff Drawer, and zero-CLS Keynote animations.',
    architecture:
      'Next.js 15 App Router with React 19, @storyblok/react blok registry, strict Zod content validation, IndexedDB + /api/assets asset pipeline, CMS X-Ray layer inspector, and Playwright E2E checks.',
    highlights: [
      'Apple-inspired Obsidian/Pearl storefront with 1.4x detail configurator, Trade-In calculator & persistent shopping bag',
      'Split-pane /admin Visual Editor with live mobile/desktop breakpoints, image upload & Draft -> Publish CDN flow',
      'Custom monochrome vector SVG icon system (StudioGlyphs) and CMS X-Ray live schema inspector overlay',
    ],
    stack: ['Next.js 15', 'React 19', 'TypeScript', '@storyblok/react', 'Tailwind CSS', 'Zod', 'Playwright'],
    liveUrl: 'https://blokwerk-studio.vercel.app',
    githubUrl: 'https://github.com/divorahim13/blokwerk-studio',
    arcSide: 'right',
    featured: true,
    i18n: {
      id: {
        category: 'Headless CMS · Next.js & Storyblok',
        client: 'Flagship E-Commerce & CMS DACH · Live',
        role: 'Arsitek Frontend & Engineer Headless CMS',
        duration: 'Live di Vercel · DE / EN',
        summary:
          'Storefront hardware flagship MODUL® Berlin bertenaga Headless Visual CMS kompatibel Storyblok: live visual editor 3-panel, upload foto nyata, Drag & Drop blok, Undo/Redo, Diff Drawer, dan X-Ray inspektor.',
        architecture:
          'Next.js 15 App Router, @storyblok/react, validasi Zod ketat, penyimpanan aset /api/assets, ikon SVG kustom StudioGlyphs, dan verifikasi Vitest + Playwright E2E.',
      },
      de: {
        category: 'Headless CMS · Next.js & Storyblok',
        client: 'DACH Hardware-Storefront & CMS · Live',
        role: 'Frontend-Architekt & Headless-CMS-Engineer',
        duration: 'Live auf Vercel · DE / EN',
        summary:
          'MODUL® Berlin Hardware-Storefront mit eigenem Storyblok-kompatiblem Visual CMS: 3-Pane Live-Editor, Drag-&-Drop-Ebenen, echter Bild-Upload (/api/assets), Undo/Redo, Diff-Drawer und CMS-X-Ray-Overlay.',
        architecture:
          'Next.js 15 App Router mit React 19, @storyblok/react Blok-Registry, strikter Zod-Schemaprüfung, Custom-SVG-Icons und Playwright-E2E-Verifikation.',
      },
    },
  },
  {
    id: 'kassenkern-de',
    title: 'KassenKern DE',
    category: 'GKV HealthTech · SQL & ETL Cockpit',
    status: 'Live',
    year: '2026',
    image: './renders/kassenkern_live.png',
    gallery: ['./renders/kassenkern_live.png'],
    darkSafe: true,
    client: 'DACH GKV Healthcare Data · Live Demo',
    role: 'Frontend & Data Systems Engineer',
    duration: 'Live on Vercel · DE / EN',
    kpis: [
      { value: '§301 SGB V', label: 'GKV Case & Duplicate Triage' },
      { value: 'Art. 9 DSGVO', label: 'SHA-256 KVNR Pseudonymizer' },
      { value: 'SQL Mart', label: 'Protected Query & Load Test' },
    ],
    telemetryTag: 'KASSENKERN DE · SGB V §301/§302 · SQL DATA MART · ETL',
    summary:
      'Operational German statutory health-insurance (GKV §301/§302 SGB V) cockpit featuring Art. 9 DSGVO KVNR pseudonymization inside an animated ETL pipeline stage, AI triage with cost/time savings analytics, read-only SQL Data Mart, and API load benchmarking.',
    architecture:
      'Next.js 15 App Router + strict TypeScript GKV rule engine (gkvEngine.ts), SVG/Canvas trend & throughput charts, OpenAPI endpoint routes (/api/claims, /api/etl, /api/sql, /api/loadtest), Vitest & Playwright E2E.',
    highlights: [
      'Real-time §301/§302 SGB V claims triage with deterministic duplicate-blocking and cost-savings metrics',
      'End-to-end ETL visual pipeline showing SHA-256 KVNR pseudonymization before SQL Data Mart persistence',
      'Built-in protected SQL explorer and live latency/throughput load test runner with OpenAPI inspection',
    ],
    stack: ['Next.js 15', 'React 19', 'TypeScript Strict', 'Tailwind CSS', 'SQL Engine', 'Zod', 'Playwright'],
    liveUrl: 'https://kassenkern-de.vercel.app',
    githubUrl: 'https://github.com/divorahim13/kassenkern-de',
    arcSide: 'right',
    featured: true,
    i18n: {
      id: {
        category: 'GKV HealthTech · SQL & Kokpit ETL',
        client: 'Platform Data Kesehatan GKV Jerman · Live',
        role: 'Engineer Frontend & Sistem Data',
        duration: 'Live di Vercel · DE / EN',
        summary:
          'Kokpit data asuransi kesehatan Jerman (§301/§302 SGB V): pseudonymisasi KVNR SHA-256 patuh Art. 9 DSGVO di alur ETL, triase klaim AI, eksplorer SQL Data Mart terproteksi, dan uji beban API.',
        architecture:
          'Next.js 15 App Router, domain engine gkvEngine TypeScript ketat, visualisasi grafik ETL/throughput, endpoint /api/sql & /api/loadtest, dan tes Vitest + Playwright.',
      },
      de: {
        category: 'GKV HealthTech · SQL & ETL-Cockpit',
        client: 'DACH GKV-Datenplattform · Live-Demo',
        role: 'Frontend- & Data-Systems-Engineer',
        duration: 'Live auf Vercel · DE / EN',
        summary:
          'Operative GKV-Datenplattform (§301/§302 SGB V) mit DSGVO-Art.-9-KVNR-Pseudonymisierung im ETL-Flow, KI-Falltriage mit Kosten-/Zeitersparnis, geschütztem SQL Data Mart und API-Lasttest-Suite.',
        architecture:
          'Next.js 15 App Router mit strikter gkvEngine-Domainlogik, SVG/Canvas-Charts, REST-/OpenAPI-Routen (/api/claims, /api/etl, /api/sql, /api/loadtest) sowie Vitest & Playwright.',
      },
    },
  },
  {
    id: 'belegflow-ai',
    title: 'BelegFlow AI',
    category: 'DACH FinTech · XRechnung & OCR',
    status: 'Live',
    year: '2026',
    image: './renders/belegflow_live.png',
    gallery: ['./renders/belegflow_live.png', './renders/belegflow_portal.png'],
    darkSafe: true,
    client: 'DACH B2B Flagship · Live Demo',
    role: 'Full-Stack, FinTech & AI Engineer',
    duration: 'Live on Vercel · DE / EN',
    kpis: [
      { value: 'EN 16931', label: 'XRechnung 3.0 UBL XML' },
      { value: 'DATEV', label: 'SKR03 & SKR04 EXTF Export' },
      { value: '0 B PII', label: 'DSGVO Browser-WASM + Masking' },
    ],
    telemetryTag: 'BELEGFLOW AI · XRECHNUNG 3.0 · DATEV SKR03/04 · DSGVO',
    summary:
      'DSGVO-compliant DACH invoice intelligence platform combining client-side WASM OCR, Zod schema validation, ISO Mod-97 IBAN verification, XRechnung 3.0 XML generation, DATEV Buchungsstapel CSV export, and a B2B Kundenportal.',
    architecture:
      'Next.js 15 App Router with strict TypeScript integer-cent financial domain logic, Browser Tesseract.js WASM + PDF.js rasterizer, PII redaction shield before optional local Ollama /api/ocr calls, and Playwright desktop/mobile E2E.',
    highlights: [
      'Zero-signup interactive split-pane inspector with click-synced document highlights & confidence badges',
      'Deterministic EN 16931 validator, Mod-97 IBAN checksum repair, and UBL XRechnung 3.0 XML generator',
      'Dual SKR03/SKR04 accounting translation, batch DATEV EXTF CSV export, and GoBD audit trail',
    ],
    stack: ['Next.js 15', 'TypeScript Strict', 'Zod', 'Tesseract WASM', 'XRechnung 3.0', 'DATEV CSV', 'Playwright'],
    liveUrl: 'https://belegflow-ai.vercel.app',
    githubUrl: 'https://github.com/divorahim13/belegflow-ai',
    arcSide: 'right',
    featured: true,
    i18n: {
      id: {
        category: 'FinTech DACH · XRechnung & OCR',
        client: 'Flagship Pasar Jerman · Demo Live',
        role: 'Engineer Full-Stack, FinTech & AI',
        duration: 'Live di Vercel · DE / EN',
        summary:
          'Platform AI Rechnungs-OCR patuh DSGVO untuk pasar Jerman: ekstraksi WASM lokal, cek IBAN Mod-97, generator XML XRechnung 3.0 EN 16931, ekspor DATEV SKR03/04 CSV, dan Kundenportal B2B.',
        architecture:
          'Next.js 15 App Router dengan domain finansial berbasis integer-cents TypeScript ketat, Tesseract.js WASM + PDF.js lokal, masker PII sebelum /api/ocr Ollama opsional, dan teruji Playwright.',
        highlights: [
          'Split-pane inspektor interaktif tanpa login dengan highlight dua arah & skor confidence AI',
          'Validator EN 16931, perbaikan checksum IBAN Mod-97, dan generator XRechnung 3.0 XML',
          'Translasi akun SKR03/SKR04 otomatis, batch export DATEV CSV, dan GoBD audit log',
        ],
      },
      de: {
        category: 'DACH-FinTech · XRechnung & OCR',
        client: 'DACH B2B-Flaggschiff · Live-Demo',
        role: 'Full-Stack-, FinTech- & AI-Engineer',
        duration: 'Live auf Vercel · DE / EN',
        summary:
          'DSGVO-konforme B2B-Plattform für deutsche Eingangsrechnungen: Browser-WASM-OCR, Zod-Schema-Validierung, ISO-13616-IBAN-Prüfung, XRechnung-3.0-XML-Export, DATEV-Buchungsstapel (SKR03/04) und B2B-Kundenportal.',
        architecture:
          'Next.js 15 App Router mit strikter TypeScript-Integer-Cent-Finanzlogik, Tesseract.js WASM + PDF.js, automatischer PII-Maskierung für optionale /api/ocr-Ollama-Pipelines sowie Playwright-E2E-Tests.',
        highlights: [
          'Zero-Signup-Split-Pane-Inspektor mit bidirektionaler Beleg-Hervorhebung & KI-Konfidenz',
          'Deterministische EN-16931-Regelprüfung, Mod-97-IBAN-Korrektur & UBL-XRechnung-3.0-Export',
          'Automatische SKR03/SKR04-Kontenzuordnung, Batch-DATEV-CSV & GoBD-Audit-Protokoll',
        ],
      },
    },
  },
  {
    id: 'div-lang',
    title: 'DIV Lang v1.1.0',
    category: 'Compiler & Runtime · MIT',
    status: 'Live',
    year: '2026',
    image: './renders/div_lang_live.png',
    gallery: ['./renders/div_lang_live.png', './renders/div_lang.png'],
    darkSafe: true,
    client: 'Open-Source MIT Ecosystem',
    role: 'Language & Compiler Author',
    duration: '14 Rust Crates · Active',
    kpis: [
      { value: '314,357/s', label: 'HTTP Keep-Alive @128c' },
      { value: '1,076 B', label: 'Live WASM32 SIMD128' },
      { value: '129 / 129', label: 'Rust + div Test Pass' },
    ],
    telemetryTag: 'DIV v1.1.0 · 314,357 REQ/S · 1,076 B WASM · 101/101 TESTS',
    summary:
      'MIT-licensed systems programming language featuring Value + Region + Affine (VRA) memory safety, deterministic RAII, Cranelift JIT + LLVM Clang 20 AVX2 backends, and live WASM32 docs portal.',
    architecture:
      '14-crate modular Rust compiler shipping native std.pg SCRAM-SHA-256 driver, OS TLS 1.2/1.3, WSAPoll/poll reactor, Trojan Horse Python/Node/WASM FFI, GRAMMAR.ebnf, and llms.txt.',
    highlights: [
      '314,357 req/s HTTP reactor @ 128 conn + 5.47x faster column scan via first-class soa struct',
      'Live browser WASM32 SIMD128 demo (1,076 B) + 8.66 ms Cranelift JIT compile loop',
      '101/101 Rust compiler unit tests + 28/28 div test examples green (0 leaks)',
    ],
    stack: ['Rust', 'Cranelift', 'LLVM Clang 20', 'C11', 'WASM32 SIMD128', 'Node N-API', 'PostgreSQL Wire'],
    liveUrl: 'https://divorahim13.github.io/div/',
    githubUrl: 'https://github.com/divorahim13/div',
    arcSide: 'right',
    featured: true,
    i18n: {
      id: {
        category: 'Compiler & Runtime · MIT',
        client: 'Proyek Open-Source MIT',
        role: 'Pembuat Bahasa & Compiler',
        summary:
          'Bahasa pemrograman sistem berlisensi MIT dengan keamanan memori VRA (Value+Region+Affine), RAII deterministik, backend Cranelift + LLVM AVX2, dan portal dokumentasi WASM32.',
      },
      de: {
        category: 'Compiler & Laufzeit · MIT',
        client: 'Open-Source-Ökosystem (MIT)',
        role: 'Sprach- & Compiler-Autor',
        summary:
          'MIT-lizenzierte Systemprogrammiersprache mit VRA-Speichersicherheit, deterministischem RAII, Cranelift-JIT + LLVM-AVX2-Backends und Live-WASM32-Portal.',
      },
    },
  },
  {
    id: 'deutschpintar',
    title: 'DeutschPintar',
    category: 'Live SaaS · EdTech',
    status: 'Live',
    year: '2025–2026',
    image: './renders/deutschpintar_live.png',
    gallery: [
      './renders/deutschpintar_live.png',
      './renders/deutschpintar_admin_live.png',
      './renders/deutschpintar_quiz.png',
    ],
    darkSafe: true,
    client: 'Production SaaS · B2C Indonesia',
    role: 'Founder & Full-Stack Engineer',
    duration: 'Production Live · 2025–2026',
    kpis: [
      { value: '16,240+', label: 'A1–B2 SM-2 Flashcards' },
      { value: '36 Packs', label: 'Goethe CBT Simulations' },
      { value: '936 Tracks', label: 'EBU-R128 Audio Drills' },
    ],
    telemetryTag: 'DEUTSCHPINTAR.MY.ID · 16,240+ CARDS · 36 CBT · 936 AUDIO',
    summary:
      'Live German learning platform (A1–B2) serving 16,240+ SM-2 flashcards, 36 Goethe-Zertifikat CBT exam simulations, 936 EBU-R128 calibrated audio tracks, Artikel Rush, and Sociabuzz checkout.',
    architecture:
      'React 19 + Cloudflare Pages + normalized D1 SQLite edge database with PBKDF2-SHA256 auth, idempotent Sociabuzz -> Brevo license delivery, /tes-level-gratis funnel, and 8 SEO landing pages.',
    highlights: [
      'Expanded to 16,240+ A1–B2 flashcards, 36 CBT simulations & 936 normalized audio lessons',
      'Interactive Artikel Rush, Plural-Check & Butir Salah Saya mistake-recovery drills',
      'End-to-end automated Sociabuzz payment -> token minting -> Brevo delivery',
    ],
    stack: ['React 19', 'TypeScript', 'Tailwind v4', 'Cloudflare Pages', 'Cloudflare D1', 'SM-2 SRS', 'Brevo'],
    liveUrl: 'https://deutschpintar.my.id',
    arcSide: 'right',
    featured: true,
    i18n: {
      id: {
        category: 'SaaS Produksi · EdTech',
        client: 'Produk SaaS Mandiri · Live',
        role: 'Founder & Engineer Full-Stack',
        summary:
          'Platform belajar bahasa Jerman live (A1–B2) dengan 16.240+ flashcard SM-2, 36 paket simulasi CBT Goethe, 936 audio terkalibrasi EBU-R128, Artikel Rush, & checkout Sociabuzz.',
      },
      de: {
        category: 'Produktive SaaS · EdTech',
        client: 'Eigenes SaaS-Produkt (Live)',
        role: 'Gründer & Full-Stack-Entwickler',
        summary:
          'Produktive Deutsch-Lernplattform (A1–B2) mit 16.240+ Karteikarten, 36 Goethe-CBT-Prüfungssets, 936 EBU-R128-Audiodateien und vollautomatischer Lizenzvergabe.',
      },
    },
  },
  {
    id: 'deutschplayer',
    title: 'DeutschPlayer',
    category: 'Desktop AI Media · GPU',
    status: 'Shipped',
    year: '2026',
    image: './renders/deutschplayer.png',
    gallery: ['./renders/deutschplayer.png', './renders/deutschpintar_live.png'],
    darkSafe: true,
    client: 'Local GPU Study Studio',
    role: 'Python Qt & CUDA AI Developer',
    duration: '6 Weeks · Shipped Desktop',
    kpis: [
      { value: '100% Local', label: 'CUDA Faster-Whisper ASR' },
      { value: 'DE + ID', label: 'Dual Ollama / NLLB Subs' },
      { value: '1-Click', label: 'Anki Audio & Frame Export' },
    ],
    telemetryTag: 'PYSIDE6 + LIBMPV + FASTER-WHISPER CUDA · ANKI EXPORT',
    summary:
      'Offline AI language-immersion desktop video player pairing libmpv playback with GPU faster-whisper German ASR, local Ollama/NLLB-200 dual subtitles, click-word lemma lookup, and Anki card export.',
    architecture:
      'Python PySide6 (Qt 6) desktop app orchestrating hardware-accelerated RTX 5070 Ti CUDA transcription, shadowing A-B loop drills, and one-click audio + screenshot flashcard generation.',
    highlights: [
      'Real-time German ASR + Indonesian translation overlay running 100% locally on RTX 5070 Ti',
      'Clickable German subtitle words inspect root lemmas and export native Anki audio cards',
      'Dedicated Shadowing repeat loop built for Goethe Hören & Sprechen fluency',
    ],
    stack: ['PySide6 (Qt 6)', 'libmpv', 'faster-whisper CUDA', 'Ollama / NLLB-200', 'Anki Connect'],
    arcSide: 'right',
    i18n: {
      id: {
        category: 'Desktop Media AI · GPU',
        client: 'Aplikasi Desktop Studi AI Lokal',
        summary:
          'Pemutar video pembelajaran Jerman offline dengan libmpv, transkripsi GPU faster-whisper, subtitle ganda DE+ID via Ollama/NLLB-200, kamus klik-kata, dan ekspor ke Anki.',
      },
      de: {
        category: 'Desktop KI-Player · GPU',
        client: 'Lokale GPU-Lernumgebung',
        summary:
          'Offline-Sprachlernplayer mit libmpv, GPU faster-whisper Spracherkennung, lokalen Ollama/NLLB-200 Doppeluntertiteln, Klick-Lemma-Analyse und Anki-Export.',
      },
    },
  },
  {
    id: 'bg-remover-local',
    title: 'BG Remover Local',
    category: 'AI Inference · CUDA 13',
    status: 'Shipped',
    year: '2026',
    image: './renders/bg_remover.png',
    gallery: ['./renders/bg_remover.png'],
    darkSafe: true,
    client: 'Offline Studio Tooling',
    role: 'AI Systems & React Engineer',
    duration: '4 Weeks · RTX 5070 Ti',
    kpis: [
      { value: '0.797s', label: 'Median 1024px Cutout' },
      { value: '0 Cloud', label: '100% Private Local GPU' },
      { value: '20x Batch', label: 'ZIP Export & Trimap' },
    ],
    telemetryTag: 'BIREFNET + CUDA 13 · 0.797S MEDIAN @ 1024PX · 100% OFFLINE',
    summary:
      '100% offline Windows AI background-removal studio engineered for NVIDIA RTX 5070 Ti Blackwell using BiRefNet models, zero cloud uploads, and instant split-view masking.',
    architecture:
      'FastAPI + Uvicorn backend queuing sequential ONNX Runtime CUDAExecutionProvider sessions paired with a React workspace supporting drag-drop, Ctrl+V paste, batch ZIP export, and VRAM diagnostics.',
    highlights: [
      '0.797s median inference latency (0.758s min) on 1024x1024 RGBA @ CUDAExecutionProvider',
      'Three specialized models: Quality (birefnet-general), Portrait, and Fast lite',
      'Alpha matting trimap tuning + 20-image batch queue with ZIP archive download',
    ],
    stack: ['Python 3.11', 'FastAPI', 'ONNX Runtime CUDA 13', 'BiRefNet', 'React', 'TypeScript'],
    arcSide: 'right',
    i18n: {
      id: {
        category: 'Inferensi AI · CUDA 13',
        summary:
          'Aplikasi hapus background lokal 100% offline untuk RTX 5070 Ti berbasis BiRefNet ONNX CUDA 13 tanpa unggah ke cloud, mendukung antrean batch ZIP & alpha matting.',
      },
      de: {
        category: 'KI-Inferenz · CUDA 13',
        summary:
          '100% lokales Windows-Studio zur Hintergrundentfernung auf RTX 5070 Ti mittels BiRefNet ONNX CUDA 13, Stapelverarbeitung als ZIP und Live-Split-Ansicht.',
      },
    },
  },
  {
    id: 'lintas-download',
    title: 'Lintas Download',
    category: 'Desktop App · Tauri + Rust',
    status: 'Shipped',
    year: '2026',
    image: './renders/lintas_live.png',
    gallery: ['./renders/lintas_live.png', './renders/lintas_dl.png'],
    darkSafe: true,
    client: 'Native Windows 11 Utility',
    role: 'Rust / Tauri Systems Engineer',
    duration: '5 Weeks · NSIS Installer',
    kpis: [
      { value: '21 / 21', label: 'Automated Suite Green' },
      { value: '8 Streams', label: 'Parallel aria2c Mirrors' },
      { value: 'SHA-256', label: 'Mandatory Integrity Check' },
    ],
    telemetryTag: 'TAURI 2 + RUST + ARIA2C 1.37 · 21/21 TESTS · SHA-256',
    summary:
      'High-speed Windows 11 desktop download manager pairing parallel multi-mirror acceleration with deterministic SHA-256 verification and crash-safe SQLite recovery.',
    architecture:
      'Tauri 2 + React 18 TypeScript UI driving isolated loopback aria2c v1.37.0 JSON-RPC sidecar processes, SQLite state persistence, strict path sanitization, and NSIS packaging.',
    highlights: [
      '21/21 automated tests passing (7 Rust unit, 7 integration, 3 benchmark, 4 UI flow)',
      '1–8 parallel HTTP range connections with mandatory SHA-256 hash verification',
    ],
    stack: ['Tauri 2', 'Rust', 'React 18', 'TypeScript', 'SQLite', 'aria2c RPC'],
    arcSide: 'right',
    i18n: {
      id: {
        category: 'Aplikasi Desktop · Tauri + Rust',
        summary:
          'Download manager Windows 11 berkecepatan tinggi dengan koneksi paralel multi-mirror aria2c, verifikasi hash SHA-256 wajib, dan 21/21 tes otomatis lulus.',
      },
      de: {
        category: 'Desktop-App · Tauri + Rust',
        summary:
          'Nativer Windows-Downloadmanager mit parallelen HTTP-Streams (aria2c), erzwungener SHA-256-Prüfung, SQLite-Persistenz und 21/21 bestandenen Tests.',
      },
    },
  },
  {
    id: 'ronda-bareng',
    title: 'RONDA BARENG',
    category: '3D Co-Op Game · Godot + Blender',
    status: 'Shipped',
    year: '2026',
    image: './renders/ronda_bareng.png',
    gallery: ['./renders/ronda_bareng.png', './renders/showreel_hero.png'],
    darkSafe: true,
    client: 'Indie 3D Vertical Slice',
    role: 'Game Designer, Shader & Blender Artist',
    duration: '8 Weeks · Playable Co-Op',
    kpis: [
      { value: '53 / 53', label: 'Headless Smoke Tests' },
      { value: '22 GLB', label: 'Custom Blender 5.1 Assets' },
      { value: '1–4P ENet', label: '3D Proximity Voice Chat' },
    ],
    telemetryTag: 'GODOT 4.7.2 + BLENDER 5.1 · 22 GLB · 53/53 SMOKE PASS',
    summary:
      'Indonesian night-watch (siskamling) 1–4P co-op horror-comedy featuring mic-reactive Pocong AI, 2-flashlight Kuntilanak counters, Tuyul capture, Kafan rescue, and WebSocket streamer triggers.',
    architecture:
      'Godot 4.7.2 Forward+ with custom Bayer 4x4 PS1 post-process shader, 22 Blender 5.1.2 .glb props, 24 procedural CC0 WAV SFX, ENet 3D proximity voice chat, and StreamerBridge WS.',
    highlights: [
      '53/53 automated Godot headless smoke tests passing cleanly',
      'Custom Blender Python pipeline exporting 22 .glb assets + 9 ambientCG PS1 textures',
      'Full 3-night loop ending on crimson Jumat Kliwon + bilingual ID/EN UI',
    ],
    stack: ['Godot 4.7.2', 'GDScript', 'Blender 5.1', 'ENet Multiplayer', 'GLSL Shader', 'WebSocket'],
    arcSide: 'right',
    featured: true,
    i18n: {
      id: {
        category: 'Game Ko-op 3D · Godot + Blender',
        summary:
          'Game horror-komedi siskamling 1–4 pemain dengan AI Pocong peka mikrofon, Kuntilanak, shader PS1 kustom, voice chat ENet 3D, 22 aset Blender .glb, dan 53/53 tes lolos.',
      },
      de: {
        category: '3D-Koop-Spiel · Godot + Blender',
        summary:
          'Indonesisches 1–4-Spieler-Koop-Horrorspiel in Godot 4.7.2 mit benutzerdefiniertem PS1-Shader, ENet-3D-Voice-Chat, 22 Blender-GLB-Assets und 53/53 Rauchtests.',
      },
    },
  },
  {
    id: 'local-torrent',
    title: 'Local Torrent Client',
    category: 'Networking App · C++ / React',
    status: 'Shipped',
    year: '2026',
    image: './renders/torrent_live.png',
    gallery: ['./renders/torrent_live.png', './renders/lintas_dl.png'],
    darkSafe: true,
    client: 'Loopback P2P Desktop Tool',
    role: 'Backend Networking & React Dev',
    duration: '3 Weeks · Audit Hardened',
    kpis: [
      { value: '5 / 5', label: 'Security Audit Phases' },
      { value: 'v2.1', label: 'libtorrent-rasterbar Core' },
      { value: '<50 ms', label: 'SQLite Fast-Resume Boot' },
    ],
    telemetryTag: 'LIBTORRENT 2.1 · FASTAPI + WS · 5/5 SECURITY AUDIT PASS',
    summary:
      'Loopback-hardened BitTorrent desktop/web engine powered by libtorrent-rasterbar v2.1, real-time WebSocket peer telemetry, SQLite fast-resume, and magnet/torrent ingestion.',
    architecture:
      'FastAPI backend bound strictly to 127.0.0.1 driving libtorrent session state with SQLite resume-data persistence and React 19 + Tailwind real-time dashboard.',
    highlights: [
      'Passed all 5 security audit verification phases on local binding & path safety',
      'Instant SQLite fast-resume across app restarts + live /ws torrent state stream',
    ],
    stack: ['libtorrent-rasterbar 2.1', 'Python FastAPI', 'WebSocket', 'React 19', 'SQLite'],
    arcSide: 'right',
    i18n: {
      id: {
        category: 'Aplikasi Jaringan · libtorrent',
        summary:
          'Klien BitTorrent lokal berbasis libtorrent-rasterbar v2.1 dan FastAPI WebSocket dengan SQLite fast-resume, antarmuka React 19, serta audit keamanan 5 fase lulus.',
      },
      de: {
        category: 'Netzwerk-App · libtorrent 2.1',
        summary:
          'Abgesicherter lokaler BitTorrent-Client auf Basis von libtorrent-rasterbar v2.1, FastAPI-WebSockets, SQLite-Fast-Resume und React-19-Oberfläche.',
      },
    },
  },
  {
    id: 'mlbb-vip-manager',
    title: 'MLBB VIP Mabar Ops',
    category: 'Cloud Ledger & Queue App',
    status: 'Client',
    year: '2026',
    image: './renders/mlbb_live.png',
    gallery: ['./renders/mlbb_live.png', './renders/fintech_saas.png'],
    darkSafe: true,
    client: 'Esports Boosting & VIP Community',
    role: 'Product Engineer (UI + Cloud Sync)',
    duration: '3 Weeks · Production Live',
    kpis: [
      { value: '3 : 2', label: 'Auto Revenue Split Engine' },
      { value: '90+ Logs', label: 'Match Ledger Synced' },
      { value: 'Vercel', label: 'Cloud Blob Persistence' },
    ],
    telemetryTag: 'REACT 19 + VERCEL BLOB · LIVE PARTY QUEUE & 3:2 SPLIT',
    summary:
      'Real-time cloud-synced operations & accounting dashboard managing 5v5 gaming lobby queues, multi-account match quotas, automated 3:2 profit splits, and wallet ledgers.',
    architecture:
      'React 19 + Tailwind SPA backed by Vercel Blob cloud persistence synchronizing party slot occupancy, customer dues, revenue metrics, and WA summary exports.',
    highlights: [
      'Live slot automation deducting match quotas across 5 party accounts per Victory/Defeat',
      'Automated 3:2 revenue splitting, unpaid-dues alerts, and full match ledger history',
    ],
    stack: ['React 19', 'TypeScript', 'Tailwind CSS', 'Vercel Blob', 'Lucide Icons'],
    arcSide: 'right',
    i18n: {
      id: {
        category: 'Sistem Keuangan & Antrean Cloud',
        summary:
          'Aplikasi manajemen antrean lobby 5v5 VIP & pencatatan keuangan otomatis (bagi hasil 3:2, kuota match, piutang, riwayat match) tersinkronisasi Vercel Blob.',
      },
      de: {
        category: 'Cloud-Finanz- & Queue-System',
        summary:
          'Echtzeit-Operations- und Abrechnungs-Dashboard zur Verwaltung von 5v5-Lobby-Warteschlangen, Match-Kontingenten und automatischer 3:2-Gewinnverteilung.',
      },
    },
  },
  {
    id: 'div-llmgate',
    title: 'DIV-LLMGate',
    category: 'AI Infrastructure · DIV',
    status: 'Shipped',
    year: '2026',
    image: './renders/div_lang_live.png',
    darkSafe: true,
    kpis: [
      { value: '25 KB', label: 'Native EXE Size' },
      { value: '6.29 MB', label: 'Peak Resident RAM' },
      { value: '307×', label: 'Prompt Cache Speedup' },
    ],
    telemetryTag: '25 KB EXE · 6.29 MB RAM · 307X PROMPT CACHE SPEEDUP',
    summary:
      'Ultra-lightweight AI API Gateway built in DIV featuring persistent CRC32 WAL prompt caching, hard spend caps, and multi-provider fallback.',
    architecture:
      'Compiled natively via DIV LLVM Clang 20 with sub-7 MB RAM footprint for low-cost VPS deployments.',
    highlights: [
      '25 KB compiled binary consuming 6.29 MB RAM under sustained concurrency',
      '307x speedup on cached repeated LLM prompt lookups',
    ],
    stack: ['DIV Lang', 'LLVM Clang 20', 'CRC32 WAL', 'HTTP Reactor'],
    githubUrl: 'https://github.com/divorahim13/div',
    arcSide: 'right',
    i18n: {
      id: {
        category: 'Infrastruktur AI · DIV',
        summary: 'API Gateway AI ultra-ringan (EXE 25 KB, RAM 6,29 MB) dengan cache prompt WAL CRC32 307x lebih cepat dan batas anggaran otomatis.',
      },
      de: {
        category: 'KI-Infrastruktur · DIV',
        summary: 'Ultraleichtes KI-API-Gateway (25-KB-Binary, 6,29 MB RAM) mit persistentem CRC32-WAL-Cache (307x schneller) und Provider-Fallback.',
      },
    },
  },
  {
    id: 'div-shortgate',
    title: 'DIV-ShortGate',
    category: 'High-Throughput Edge · DIV',
    status: 'Shipped',
    year: '2026',
    image: './renders/div_lang_live.png',
    darkSafe: true,
    kpis: [
      { value: '258,556/s', label: 'ShortGate RPS' },
      { value: '3.0×', label: 'Faster Than Axum' },
      { value: '0 Leaks', label: 'Arena Memory Model' },
    ],
    telemetryTag: '258,556 REQ/S · 3X FASTER THAN RUST AXUM',
    summary:
      'Zero-dependency URL router & micro-gateway benchmarking DIV bare-metal WSAPoll reactor throughput against Rust Axum baselines.',
    architecture:
      'Arena-per-request memory model with non-blocking WSAPoll socket multiplexing eliminating GC pauses and heap leaks.',
    highlights: [
      'Measured 258,556 req/s vs 85,691 req/s Rust Axum under identical load testing',
      'Zero heap leaks verified across differential fuzzing runs',
    ],
    stack: ['DIV Lang', 'WSAPoll', 'Arena Memory', 'Systems Networking'],
    githubUrl: 'https://github.com/divorahim13/div',
    arcSide: 'right',
    i18n: {
      id: {
        category: 'Edge Throughput Tinggi · DIV',
        summary: 'Micro-gateway & URL router tanpa dependensi yang mencapai 258.556 req/s (3x lebih cepat dari baseline Rust Axum) dengan memori arena.',
      },
      de: {
        category: 'Hochleistungs-Edge · DIV',
        summary: 'Abhängigkeitsfreier URL-Router & Micro-Gateway mit 258.556 req/s (3x schneller als Rust Axum) über Arena-Allokation.',
      },
    },
  },
  {
    id: 'thesis-edge-srs',
    title: 'Thesis: Edge SRS',
    category: 'BINUS CS Research',
    status: 'Shipped',
    year: '2026',
    image: './renders/deutschpintar_bench.png',
    gallery: [
      './renders/deutschpintar_bench.png',
      './renders/deutschpintar_live.png',
      './renders/deutschpintar_arch.png',
    ],
    darkSafe: true,
    client: 'BINUS University · CS Thesis',
    role: 'Lead Researcher & System Author',
    duration: 'DSR Production Audit · 51 Users',
    kpis: [
      { value: '2,718×', label: 'Quiz Query Speedup' },
      { value: '99.993%', label: 'Write Payload Reduction' },
      { value: '38 / 38', label: 'Security & Migration Tests' },
    ],
    telemetryTag: '2,718X QUERY SPEEDUP · 99.993% PAYLOAD DROP · 38/38 TESTS',
    summary:
      'BINUS Computer Science thesis refactoring EdTech JSON blobs into normalized relational Cloudflare D1 tables and server-authoritative SRS scheduling.',
    architecture:
      'Evaluated under Design Science Research (DSR) on live data (51 users, 8,564 SRS entries, 1.89 MB JSON blobs) migrating to indexed relational tables.',
    highlights: [
      '2,718.26x speedup on quiz accuracy aggregation · 848.36x on single-card writes',
      '99.993% payload reduction across 38 passing migration & security tests',
    ],
    stack: ['Cloudflare D1', 'SQLite Indexing', 'REST API', 'Vitest', 'DSR Methodology'],
    liveUrl: 'https://deutschpintar.my.id',
    arcSide: 'right',
    i18n: {
      id: {
        category: 'Riset Skripsi CS BINUS',
        client: 'BINUS University · Skripsi S1',
        summary: 'Skripsi Teknik Informatika BINUS yang menormalisasi JSON blob EdTech ke tabel relasional D1: mempercepat kueri 2.718,26x & menekan payload 99,993%.',
      },
      de: {
        category: 'BINUS Informatik-Thesis',
        client: 'BINUS University · Bachelorarbeit',
        summary: 'Bachelorarbeit (DSR) zur Normalisierung produktiver EdTech-JSON-Blobs auf Cloudflare D1: 2.718,26x Abfragebeschleunigung und 99,993% weniger Payload.',
      },
    },
  },
  {
    id: 'cafe-management',
    title: 'Cafe POS & F&B Architecture',
    category: 'POS Architecture · F&B Prototype',
    status: 'Shipped',
    year: '2025',
    image: './renders/cafe_pos.png',
    gallery: ['./renders/cafe_pos.png', './renders/fintech_saas.png'],
    darkSafe: true,
    client: 'Personal Architecture Project (Non-Commercial)',
    role: 'POS Architect & Full-Stack Dev',
    duration: 'Personal Prototype',
    kpis: [
      { value: '3-Tier RBAC', label: 'Owner · Manager · Cashier' },
      { value: '<80 ms', label: 'Edge Worker Query p95' },
      { value: 'F&B Model', label: 'Menu, Shift & Ledger Sync' },
    ],
    telemetryTag: 'PERSONAL PROTOTYPE · CAPACITOR POS + CLOUDFLARE D1',
    summary:
      'Personal POS architecture and F&B operations prototype designed with React Capacitor and Cloudflare D1—modeling cashier workflows, RBAC, and F&B inventory without live commercial store orders.',
    architecture:
      'React frontend wrapped in Capacitor for POS terminal prototypes communicating over Hono.js microservices on Cloudflare Workers and D1.',
    highlights: [
      'Designed strict Owner, Manager, and Cashier permission boundaries as a modular POS blueprint',
      'Explored F&B menu structuring, shift summaries, and sub-second edge queries on Cloudflare D1',
    ],
    stack: ['React', 'Capacitor Android', 'Cloudflare Workers', 'Hono', 'Cloudflare D1', 'RBAC'],
    arcSide: 'right',
    i18n: {
      id: {
        category: 'Arsitektur POS · Pengolahan F&B',
        client: 'Proyek Pribadi / Prototipe Non-Komersial',
        summary: 'Proyek pribadi perancangan arsitektur POS (Capacitor) & pengolahan F&B dengan RBAC ketat di atas Cloudflare Workers & D1 — fokus desain sistem tanpa order/transaksi ritel aktif.',
      },
      de: {
        category: 'POS-Architektur · F&B-Verwaltung',
        client: 'Eigenprojekt / Architektur-Prototyp',
        summary: 'Eigenprojekt zur POS-Architektur (Capacitor) und F&B-Verwaltung mit Cloudflare Workers & D1 — Konzept- und Systemprototyp ohne Live-Bestellbetrieb.',
      },
    },
  },
  {
    id: 'nusaforge',
    title: 'NusaForge',
    category: 'BI & OJK Hackathon · AI',
    status: 'Shipped',
    year: '2025',
    image: './renders/nusaforge.png',
    gallery: ['./renders/nusaforge.png', './renders/ai_automation.png'],
    darkSafe: true,
    telemetryTag: 'PIDI DIGDAYA X SOLO ENTRY · MULTI-MODEL LLM PIPELINE',
    summary:
      'AI-accelerated workspace empowering Indonesian freelancers for global service exports—built solo for PIDI DIGDAYA X Hackathon (Bank Indonesia & OJK).',
    architecture:
      'Next.js edge app orchestrating multi-model LLM project scoping, bilingual proposal generation, and export contract compliance.',
    highlights: [
      'Built solo end-to-end from concept architecture to working hackathon deployment',
    ],
    stack: ['Next.js', 'TypeScript', 'Multi-Model LLM', 'Edge Functions'],
    arcSide: 'right',
    i18n: {
      id: {
        category: 'Hackathon BI & OJK · AI',
        summary: 'Workspace AI untuk mendorong ekspor jasa freelancer Indonesia ke pasar global, dibangun solo untuk Hackathon PIDI DIGDAYA X Bank Indonesia & OJK.',
      },
      de: {
        category: 'BI & OJK Hackathon · KI',
        summary: 'KI-gestützte Arbeitsumgebung für internationale Freelance-Dienstleistungen, solo entwickelt für den PIDI DIGDAYA X Hackathon.',
      },
    },
  },
  {
    id: 'goethe-b1-trainers',
    title: 'Goethe B1 Trainers',
    category: 'Interactive German Drills',
    status: 'Shipped',
    year: '2026',
    image: './renders/kapitel11_live.png',
    gallery: [
      './renders/kapitel11_live.png',
      './renders/kapitel8_live.png',
      './renders/deutschpintar_quiz.png',
    ],
    darkSafe: true,
    telemetryTag: 'KAPITEL 8 & 11 · NETZWERK NEU B1 · GRAMMAR & RECALL',
    summary:
      'Interactive Goethe-Zertifikat B1 preparation suites covering Kapitel 8 & Kapitel 11 grammar structures, recall reference tables, instant checking, and Wortschatz drills.',
    architecture:
      'Zero-dependency client-side web apps with structured grammar tables, Konnektoren & Pronomen quizzes, and instant diagnostic scoring.',
    highlights: [
      'Includes Kapitel 8 Prüfungstraining (brauchen+zu, Reflexivpronomen, Konnektoren) & Kapitel 11 Recall Studio',
    ],
    stack: ['HTML5', 'CSS3', 'JavaScript', 'Pedagogical UX'],
    arcSide: 'right',
    i18n: {
      id: {
        category: 'Latihan Interaktif Jerman B1',
        summary: 'Aplikasi latihan interaktif persiapan ujian Goethe B1 (Kapitel 8 & Kapitel 11 Netzwerk neu) dengan tabel recall & koreksi otomatis.',
      },
      de: {
        category: 'Interaktive B1-Übungen',
        summary: 'Interaktive Prüfungstrainings-Webapps für Kapitel 8 & Kapitel 11 (Netzwerk neu B1) mit Recall-Grammatiktafeln und Sofortkorrektur.',
      },
    },
  },
  {
    id: 'kataloji-kabita-suite',
    title: 'Kataloji, Kabita & Brand Suite',
    category: 'Commercial Client Webs',
    status: 'Client',
    year: '2024–2025',
    image: './renders/client_web.png',
    gallery: ['./renders/client_web.png', './renders/commerce_3d.png'],
    darkSafe: true,
    client: '4 Hospitality & Grooming Brands',
    telemetryTag: '4 DELIVERED BRANDS · KATALOJI · KABITA · RELATIVES · CREW CUTS',
    summary:
      'Four delivered commercial brand portals—Kataloji Coffee, Kabita Coffee, Relatives Coffee, and Crew Cuts Barbershop—crafted with editorial typography and fast mobile conversion flows.',
    architecture:
      'Custom Next.js + Tailwind design systems tuned independently per hospitality & grooming brand with local SEO structured data.',
    highlights: [
      'Shipped 4 client production sites with sub-second FCP and mobile-first menus/booking',
    ],
    stack: ['Next.js', 'React', 'Tailwind CSS', 'TypeScript', 'Local SEO'],
    arcSide: 'right',
    i18n: {
      id: {
        category: 'Website Brand Klien Komersial',
        client: '4 Brand Kopi & Barbershop Lokal',
        summary: 'Empat situs komersial yang telah dirilis: Kataloji Coffee, Kabita Coffee, Relatives Coffee, dan Crew Cuts Barbershop dengan performa cepat & mobile-first.',
      },
      de: {
        category: 'Kommerzielle Kundenwebsites',
        client: '4 Marken (Gastronomie & Studio)',
        summary: 'Vier umgesetzte Marken-Websites: Kataloji Coffee, Kabita Coffee, Relatives Coffee & Crew Cuts Barbershop mit modernem Editorial-Design.',
      },
    },
  },

  {
    id: 'katalis-microscope-erp',
    title: 'Microscope KDP & ERP',
    category: 'Tauri Desktop + NestJS ERP',
    status: 'Client',
    year: '2023–2025',
    image: './renders/mikroskop_kdp_live.png',
    gallery: ['./renders/mikroskop_kdp_live.png'],
    darkSafe: false,
    client: 'PT. Katalis Datesa Prima · Lab Education',
    role: 'Full-Stack Web & Desktop Developer',
    duration: '01/2023 – 07/2025 (Full-Time)',
    kpis: [
      { value: 'Tauri + TS', label: 'Lab Microscopy Desktop' },
      { value: 'NestJS ERP', label: 'Real-Time Inventory' },
      { value: 'Docker', label: 'Containerized Deployments' },
    ],
    telemetryTag: 'PT. KATALIS DATESA PRIMA · TAURI MICROSCOPE · NEXT.JS + NESTJS ERP',
    summary:
      'Cross-platform Tauri desktop microscope application for lab image capture, annotation & PDF measurement reports integrated with a Next.js + NestJS real-time inventory ERP and containerized via Docker.',
    architecture:
      'Tauri desktop microscopy client + 10-chapter interactive SOP manual paired with NestJS backend APIs, PostgreSQL inventory sync, and Docker multi-institution deployments.',
    highlights: [
      'Cross-platform Tauri desktop microscope app for capture, scale calibration & visual annotation',
      'Integrated internal ERP (Next.js, TypeScript, NestJS) for real-time lab stock monitoring',
      'Maintained central corporate product catalog for lab equipment & Dockerized delivery pipeline',
    ],
    stack: ['Tauri', 'TypeScript', 'Next.js', 'NestJS', 'PostgreSQL', 'Docker'],
    arcSide: 'right',
    featured: true,
    i18n: {
      id: {
        category: 'Desktop Tauri + ERP NestJS',
        client: 'PT. Katalis Datesa Prima (Penuh Waktu)',
        role: 'Full-Stack Web & Desktop Developer',
        summary:
          'Aplikasi desktop mikroskop Tauri lintas platform (tangkap gambar, kalibrasi skala & anotasi lab) terintegrasi dengan sistem ERP stok real-time Next.js + NestJS dan container Docker.',
      },
      de: {
        category: 'Tauri Desktop + NestJS ERP',
        client: 'PT. Katalis Datesa Prima (Vollzeit)',
        role: 'Full Stack Web Developer',
        summary:
          'Plattformübergreifende Tauri-Desktop-Mikroskop-Anwendung (Bildaufnahme, Annotation & Analyse), integriert mit einem internen NestJS-/Next.js-Warenwirtschaftssystem und Docker-Deployments.',
      },
    },
  },
  {
    id: 'samudera-fatir-suite',
    title: 'Samudera Abadi & Fatir Teknik',
    category: 'Commercial CV Clients',
    status: 'Client',
    year: '2025–2026',
    image: './renders/client_web.png',
    gallery: ['./renders/client_web.png', './renders/mikroskop_kdp_live.png'],
    darkSafe: true,
    client: 'CV. Samudera Abadi Teknik & Fatir Teknik',
    role: 'Freelance Full-Stack Web Developer',
    duration: 'seit 2025 · End-to-End Delivery',
    kpis: [
      { value: 'HVAC / MEP', label: 'CV. Samudera Corporate' },
      { value: 'Next.js 15', label: 'Fatir Teknik SEO Rental' },
      { value: 'End-to-End', label: 'Concept to Live Deploy' },
    ],
    telemetryTag: 'CV. SAMUDERA ABADI TEKNIK · FATIR TEKNIK · NEXT.JS 15 APP ROUTER',
    summary:
      'Production client websites shipped independently from requirements analysis to live deployment: corporate portal for HVAC & MEP contractor CV. Samudera Abadi Teknik and SEO-optimized construction machinery rental landing page for Fatir Teknik.',
    architecture:
      'Next.js 15 App Router + React.js + TypeScript + Tailwind CSS structured for fast LCP, local search indexing, and clean service inquiry conversion.',
    highlights: [
      'CV. Samudera Abadi Teknik — corporate web portal for HVAC & MEP contractor (Next.js, Tailwind CSS)',
      'Fatir Teknik — SEO-optimized construction machinery rental landing page (Next.js 15 App Router, TypeScript)',
    ],
    stack: ['Next.js 15', 'React.js', 'TypeScript', 'Tailwind CSS', 'SEO'],
    arcSide: 'right',
    i18n: {
      id: {
        category: 'Website Klien Komersial (CV)',
        role: 'Freelance Full-Stack Developer',
        summary:
          'Website klien produksi dari desain hingga rilis live: situs korporat kontraktor HVAC & MEP CV. Samudera Abadi Teknik dan landing page sewa alat berat SEO Fatir Teknik (Next.js 15 App Router).',
      },
      de: {
        category: 'Freiberufliche Kundenprojekte',
        role: 'Freiberuflicher Full-Stack-Entwickler',
        summary:
          'Produktiv umgesetzte Kundenwebsites vom Entwurf bis Live-Deployment: Unternehmenswebsite für CV. Samudera Abadi Teknik (HVAC/MEP) und SEO-Vermietungsplattform Fatir Teknik (Next.js 15 App Router).',
      },
    },
  },

  // ================= LEFT ARC: 16 READY-TO-BUILD UMKM & UPWORK BLUEPRINTS =================
  {
    id: 'bp-commerce-3d',
    title: 'FormWerk 3D',
    category: 'WebGL 3D Configurator · CAD BOM',
    status: 'Live',
    year: '2026',
    image: './renders/formwerk_live.png',
    gallery: ['./renders/formwerk_live.png'],
    darkSafe: true,
    client: 'DACH Industrial 3D · Live Demo',
    role: '3D WebGL & Full-Stack Engineer',
    duration: 'Live on Vercel · DE / EN',
    kpis: [
      { value: 'Three.js', label: 'Real-Time Parametric Desk' },
      { value: 'BOM CSV', label: 'Stückliste & ERP Export' },
      { value: '19% MwSt', label: 'Integer-Cent Calculation' },
    ],
    telemetryTag: 'FORMWERK 3D · THREE.JS WEBGL · PARAMETRIC BOM · MWST',
    summary:
      'Parametric industrial workstation 3D configurator built with Three.js WebGL featuring live dimension sliders, PBR timber/obsidian finishes, modular add-ons, camera presets, and integer-cent BOM pricing + CSV/JSON export.',
    architecture:
      'Next.js 15 App Router embedding a procedural Three.js studio scene with ResizeObserver, shadow planes, pointer inertia orbit, SVG CAD fallback, and Zod-validated BOM pricing domain logic.',
    highlights: [
      'Real-time procedural geometry updates across width (120-240cm), depth, height, acoustic felt walls & monitor rails',
      'Deterministic ERP-ready semicolon CSV Stückliste & CAD JSON specification export',
    ],
    stack: ['Next.js 15', 'Three.js', 'TypeScript Strict', 'Integer Cents', 'Zod', 'Playwright'],
    liveUrl: 'https://formwerk-3d.vercel.app',
    githubUrl: 'https://github.com/divorahim13/formwerk-3d',
    arcSide: 'left',
    i18n: {
      id: {
        category: 'Konfigurator 3D WebGL · BOM',
        client: 'Manufaktur & D2C 3D · Demo Live',
        role: '3D WebGL & Full-Stack Engineer',
        duration: 'Live di Vercel · DE / EN',
        summary:
          'Konfigurator meja kerja industri 3D interaktif (Three.js) dengan ukuran parametrik, material PBR, aksesori modular, kalkulasi berat & PPN 19% integer-cent, serta ekspor CSV Stückliste.',
      },
      de: {
        category: '3D-Konfigurator · Stückliste',
        client: 'DACH Industrie-3D · Live-Demo',
        role: '3D-WebGL- & Full-Stack-Engineer',
        duration: 'Live auf Vercel · DE / EN',
        summary:
          'Parametrischer Three.js-Arbeitsplatzkonfigurator mit Echtzeit-Materialwechsel, Akustikwand-/Monitor-Modulen, Integer-Cent-Kalkulation inkl. 19% MwSt. und ERP-Stücklistenexport.',
      },
    },
  },
  {
    id: 'bp-qr-order',
    title: 'QR Self-Order & KDS',
    category: 'F&B Table Ordering',
    status: 'Blueprint',
    year: 'Suite',
    image: './renders/cafe_pos.png',
    darkSafe: true,
    isDummy: true,
    telemetryTag: 'TABLE QR SCAN · KITCHEN DISPLAY · QRIS SPLIT',
    summary:
      'Contactless table QR menu ordering synced live to a Kitchen Display System (KDS) and multi-branch POS cashier queue.',
    architecture:
      'PWA menu + Cloudflare Durable Objects / Supabase Realtime pushing order tickets instantaneously to kitchen monitors.',
    highlights: [
      'Eliminates waiter queues at peak dining hours and increases basket size via modifier upsells',
    ],
    stack: ['Next.js PWA', 'Supabase Realtime', 'QRIS / Stripe', 'Thermal Print'],
    arcSide: 'left',
    i18n: {
      id: {
        category: 'Pemesanan QR Meja & KDS',
        summary: 'Pemesanan menu mandiri via QR meja tersinkronisasi langsung ke Kitchen Display System (KDS) dapur dan antrean kasir.',
      },
      de: {
        category: 'Tisch-QR-Bestellung & KDS',
        summary: 'Kontaktlose QR-Tischbestellung mit Echtzeit-Synchronisation direkt an das Küchendisplay (KDS) und Kassensystem.',
      },
    },
  },
  {
    id: 'bp-ai-crm',
    title: 'WissenGate AI',
    category: 'Enterprise RAG · RBAC & DSGVO',
    status: 'Live',
    year: '2026',
    image: './renders/wissengate_live.png',
    gallery: ['./renders/wissengate_live.png'],
    darkSafe: true,
    client: 'DACH Enterprise AI · Live Demo',
    role: 'AI & Full-Stack Systems Engineer',
    duration: 'Live on Vercel · DE / EN',
    kpis: [
      { value: 'RBAC', label: 'Pre-Retrieval Clearance Gate' },
      { value: 'DSGVO', label: 'PII Redaction & Zero Retention' },
      { value: 'BM25', label: 'Page & Clause Grounded Citations' },
    ],
    telemetryTag: 'WISSENGATE AI · ENTERPRISE RAG · RBAC · DIV-LLMGATE',
    summary:
      'Sovereign DACH Enterprise RAG & SOP assistant featuring pre-retrieval RBAC clearance enforcement, deterministic page/clause citations, GDPR PII masking, custom document chunking, and Local Ollama vs. EU Sovereign Cloud routing.',
    architecture:
      'Next.js 15 App Router with strict TypeScript zero-any RAG/BM25 domain core, bilingual umlaut normalization, regex+heuristic PII redaction before prompt assembly, Zod validation, and Playwright/Vitest verification.',
    highlights: [
      'Blocks Confidential ISO-27001 chunks for Guest/Analyst roles prior to LLM prompt synthesis (RBAC_DENIED)',
      'Instant split-pane Document Source Inspector jumping directly to cited clauses with live confidence scores',
      'Interactive 8K/32K context window matrix comparing zero-cost Local Ollama Qwen2.5-14B vs. EU Cloud routing',
    ],
    stack: ['Next.js 15', 'TypeScript Strict', 'BM25 RAG Engine', 'RBAC Gate', 'Zod', 'Vitest', 'Playwright'],
    liveUrl: 'https://wissen-gate-ai.vercel.app',
    githubUrl: 'https://github.com/divorahim13/wissen-gate-ai',
    arcSide: 'left',
    i18n: {
      id: {
        category: 'Enterprise RAG · RBAC & DSGVO',
        client: 'AI Enterprise Jerman · Demo Live',
        role: 'AI & Full-Stack Systems Engineer',
        duration: 'Live di Vercel · DE / EN',
        summary:
          'Asisten SOP & pengetahuan enterprise patuh DSGVO dengan gerbang RBAC pra-retrieval, sitasi pasal & halaman akurat, masking PII, upload dokumen in-memory, serta matrix routing Ollama Lokal vs. EU Cloud.',
        architecture:
          'Next.js 15 App Router dengan domain engine RAG/BM25 TypeScript ketat, normalisasi umlaut DE/EN, penyamaran PII deterministik sebelum LLM gateway, dan teruji Vitest + Playwright.',
      },
      de: {
        category: 'Enterprise RAG · RBAC & DSGVO',
        client: 'DACH Enterprise KI · Live-Demo',
        role: 'AI & Full-Stack Systems Engineer',
        duration: 'Live auf Vercel · DE / EN',
        summary:
          'Souveräner Enterprise-RAG- & SOP-Assistent mit RBAC-Vorfilter, deterministischen Seiten-Zitationen, DSGVO-PII-Maskierung, In-Memory-Upload sowie Local-Ollama- vs. EU-Cloud-Routingmatrix.',
        architecture:
          'Next.js 15 App Router mit strikter TypeScript-BM25/RAG-Domainlogik, Umlaut-Normalisierung, PII-Guard vor Gateway-Versand sowie vollständigen Vitest- und Playwright-Tests.',
      },
    },
  },
  {
    id: 'bp-ocr-nota',
    title: 'AI OCR ScanNota',
    category: 'Receipt & Invoice AI',
    status: 'Blueprint',
    year: 'Suite',
    image: './renders/ai_automation.png',
    darkSafe: true,
    isDummy: true,
    telemetryTag: 'RECEIPT / PDF OCR -> EXCEL / LEDGER SYNC',
    summary:
      'Extract line items, tax, and totals from crumpled supplier receipts or PDF invoices into structured Excel/accounting ledgers in seconds.',
    architecture:
      'Vision/OCR pipeline with confidence highlighting UI, duplicate-invoice guardrails, and CSV/XLSX exporter.',
    highlights: [
      'Cuts manual bookkeeping hours for F&B outlets, finance teams, and corporate reimbursements',
    ],
    stack: ['Python', 'OCR / Vision', 'React', 'XLSX Export'],
    arcSide: 'left',
    i18n: {
      id: {
        category: 'AI OCR Struk & Faktur',
        summary: 'Ekstrak otomatis baris item, pajak, dan total dari foto struk atau faktur PDF menjadi laporan Excel rapi dalam hitungan detik.',
      },
      de: {
        category: 'KI-Beleg- & Rechnungs-OCR',
        summary: 'Automatisierte Beleg- und PDF-Rechnungsprüfung mit Export direkt in strukturierte Excel- oder Buchhaltungslisten.',
      },
    },
  },
  {
    id: 'bp-booking-care',
    title: 'Booking & Calendar Sync',
    category: 'Scheduling SaaS',
    status: 'Blueprint',
    year: 'Suite',
    image: './renders/client_web.png',
    darkSafe: true,
    isDummy: true,
    telemetryTag: 'REAL-TIME SLOTS · DP CHECKOUT · AUTO REMINDERS',
    summary:
      'Appointment scheduling engine for clinics, barbershops, courts, and consultants with automated reminders and deposit links.',
    architecture:
      'Overlap-safe PostgreSQL slot constraints, Google Calendar / iCal sync, and scheduled WhatsApp/Email reminders.',
    highlights: ['Prevents double-bookings and significantly lowers customer no-show rates'],
    stack: ['Next.js', 'PostgreSQL', 'Stripe / Midtrans', 'n8n Reminders'],
    arcSide: 'left',
    i18n: {
      id: {
        category: 'SaaS Reservasi & Kalender',
        summary: 'Sistem booking jadwal real-time anti-bentrok untuk klinik, barbershop, lapangan olahraga, maupun konsultan dengan DP & pengingat otomatis.',
      },
      de: {
        category: 'Terminbuchung & Kalender-Sync',
        summary: 'Überschneidungsfreie Echtzeit-Terminplanung mit Anzahlung, Google-/iCal-Synchronisation und automatischen Erinnerungen.',
      },
    },
  },
  {
    id: 'bp-rental-kos',
    title: 'Kos & Villa Manager',
    category: 'Property & Rental OS',
    status: 'Blueprint',
    year: 'Suite',
    image: './renders/commerce_3d.png',
    darkSafe: true,
    isDummy: true,
    telemetryTag: 'ROOM MAP · AUTO BILLING · ICAL SYNC',
    summary:
      'Property management system tracking occupancy maps, automated monthly rent/utility billing, maintenance tickets, and villa calendars.',
    architecture:
      'Interactive unit board + scheduled invoice generation + iCal two-way sync for Airbnb/Booking.com rentals.',
    highlights: ['Built for kost/kontrakan owners across Indonesia and hospitality villa operators'],
    stack: ['Next.js', 'Supabase', 'iCal Engine', 'WhatsApp Billing'],
    arcSide: 'left',
    i18n: {
      id: {
        category: 'Sistem Kelola Kos & Villa',
        summary: 'Platform manajemen okupansi kamar kos/villa dengan tagihan sewa & listrik otomatis serta sinkronisasi kalender iCal.',
      },
      de: {
        category: 'Immobilien- & Vermietungs-OS',
        summary: 'Verwaltungsplattform für Belegungspläne, automatische Monatsabrechnung, Wartungstickets und Zwei-Wege-iCal-Synchronisation.',
      },
    },
  },
  {
    id: 'bp-wms-fleet',
    title: 'BahnTakt UI',
    category: 'DACH Logistics · Design System & Cockpit',
    status: 'Live',
    year: '2026',
    image: './renders/bahntakt_live.png',
    gallery: ['./renders/bahntakt_live.png', './renders/bahntakt_map.png', './renders/bahntakt_wireframe.png'],
    darkSafe: true,
    client: 'DACH Transportation · Live Demo',
    role: 'UI/UX Designer & Frontend Engineer',
    duration: 'Live on Vercel · DE / EN',
    kpis: [
      { value: 'Hi-Fi ↔ CAD', label: 'Live Wireframe & 8px Grid' },
      { value: 'DACH-NL', label: 'Animated Corridor Map' },
      { value: 'WCAG AA/AAA', label: 'Tokens, Variants & Audit' },
    ],
    telemetryTag: 'BAHNTAKT UI · NEXT.JS 15 · DESIGN TOKENS · DACH FLEET MAP',
    summary:
      'Enterprise DACH–NL transportation control-center & Figma-grade design system workbench featuring an interactive corridor map, fullscreen telemetry inspector, Hi-Fi ↔ CAD wireframe switcher, 8px grid overlay, multi-step conditional dispatch wizard, and WCAG contrast auditor.',
    architecture:
      'Next.js 15 App Router with strict TypeScript deterministic dispatch rules, REST API endpoints (/api/dispatch, /api/tours, /api/tokens), custom SVG/vector corridor telemetry, Vitest domain specs, and Playwright E2E checks.',
    highlights: [
      'Interactive DACH–NL freight corridor map with animated vehicles, Cold/ADR layer filters, pan/zoom, and fullscreen CAD inspector',
      'Live Hi-Fi ↔ Wireframe (W) and 8px Grid (G) toggles alongside Figma Component Variants & Design Tokens playground',
      'Multi-step conditional logistics wizard branching between Standard, Kühlkette Cold-Chain (+2°C), and Gefahrgut ADR gates',
    ],
    stack: ['Next.js 15', 'TypeScript Strict', 'Tailwind CSS', 'Design Tokens', 'SVG Telemetry', 'Playwright'],
    liveUrl: 'https://bahntakt-ui.vercel.app',
    githubUrl: 'https://github.com/divorahim13/bahntakt-ui',
    arcSide: 'left',
    featured: true,
    i18n: {
      id: {
        category: 'Logistik DACH · Design System & Kokpit',
        client: 'Transportasi DACH · Demo Live',
        role: 'UI/UX Designer & Frontend Engineer',
        duration: 'Live di Vercel · DE / EN',
        summary:
          'Kokpit operasional transportasi DACH–NL & workbench Design System dengan peta koridor interaktif, inspektor Fullscreen, switcher Hi-Fi ↔ Wireframe, 8px Grid overlay, wizard logika kondisional 4 tahap, dan auditor kontras WCAG.',
      },
      de: {
        category: 'DACH-Logistik · Design System & Cockpit',
        client: 'DACH Transportation · Live-Demo',
        role: 'UI/UX-Designer & Frontend-Engineer',
        duration: 'Live auf Vercel · DE / EN',
        summary:
          'DACH–NL-Transport-Leitstand & Figma-nahe Design-System-Workbench mit interaktiver Korridorkarte, Fullscreen-Telemetrie-Inspektor, Hi-Fi ↔ Wireframe-Umschalter, 8px-Grid, bedingtem Dispo-Flow und WCAG-Kontrastaudit.',
      },
    },
  },
  {
    id: 'bp-hris-payroll',
    title: 'TaktZeit DE',
    category: 'ArbZG Time & DATEV Payroll',
    status: 'Live',
    year: '2026',
    image: './renders/taktzeit_live.png',
    gallery: ['./renders/taktzeit_live.png'],
    darkSafe: true,
    client: 'DACH HR-Tech · Live Demo',
    role: 'Full-Stack & Compliance Engineer',
    duration: 'Live on Vercel · DE / EN',
    kpis: [
      { value: 'ArbZG §3-5', label: '10h Cap, Break & 11h Rest' },
      { value: '+25% / +50%', label: 'Night & Sunday Surcharges' },
      { value: 'DATEV CSV', label: 'Lohn & Gehalt Export' },
    ],
    telemetryTag: 'TAKTZEIT DE · ARBZG GUARD · 24H GANTT · DATEV LOHN CSV',
    summary:
      'EuGH & German ArbZG-compliant employee time tracking & shift compliance platform validating daily max hours (§3), mandatory breaks (§4), 11h rest periods (§5), integer-cent surcharges, and DATEV Lohn CSV export.',
    architecture:
      'Next.js 15 App Router with strict TypeScript pure arbzgEngine domain logic, Zod shift validation, visual 24h Gantt timelines, Vitest compliance specs, and Playwright E2E checks.',
    highlights: [
      'Deterministic violation detector for >10h shifts, missing 30m/45m breaks, and <11h overnight rest',
      'One-click German DATEV Lohn & Gehalt CSV generator with semicolon delimiters and exact surcharge cents',
    ],
    stack: ['Next.js 15', 'TypeScript Strict', 'ArbZG Rules', 'DATEV Lohn CSV', 'Zod', 'Playwright'],
    liveUrl: 'https://taktzeit-de.vercel.app',
    githubUrl: 'https://github.com/divorahim13/taktzeit-de',
    arcSide: 'left',
    i18n: {
      id: {
        category: 'Absensi ArbZG & DATEV Payroll',
        client: 'HR-Tech Jerman · Demo Live',
        role: 'Full-Stack & Compliance Engineer',
        duration: 'Live di Vercel · DE / EN',
        summary:
          'Platform absensi kerja patuh hukum ArbZG Jerman (§3 maks 10 jam, §4 jeda istirahat, §5 istirahat 11 jam) lengkap dengan kalkulasi lembur malam/Minggu dan ekspor CSV DATEV Lohn.',
      },
      de: {
        category: 'ArbZG-Zeiterfassung & DATEV Lohn',
        client: 'DACH HR-Tech · Live-Demo',
        role: 'Full-Stack- & Compliance-Engineer',
        duration: 'Live auf Vercel · DE / EN',
        summary:
          'EuGH- & ArbZG-konforme Arbeitszeiterfassung mit deterministischer Pausen-, Ruhezeit- (11h) & Zuschlagsprüfung sowie DATEV Lohn & Gehalt CSV-Export.',
      },
    },
  },
  {
    id: 'bp-client-invoice',
    title: 'Client Portal & Invoice',
    category: 'B2B Billing Hub',
    status: 'Blueprint',
    year: 'Suite',
    image: './renders/fintech_saas.png',
    darkSafe: true,
    isDummy: true,
    telemetryTag: 'QUOTE -> PDF INVOICE -> RECURRING CASHFLOW',
    summary:
      'Unified B2B client portal converting approved quotes into tax-ready PDF invoices, payment links, milestones, and cashflow charts.',
    architecture:
      'Signed client view links, overdue automation rules, and Stripe/Xendit webhook reconciliation.',
    highlights: ['Tailored for creative agencies, consultants, logistics vendors, and freelancers'],
    stack: ['Next.js', 'TypeScript', 'PostgreSQL', 'Stripe / Xendit'],
    arcSide: 'left',
    i18n: {
      id: {
        category: 'Portal Klien & Penagihan B2B',
        summary: 'Pusat portal klien B2B untuk konversi penawaran menjadi faktur PDF resmi, link pembayaran otomatis, dan pelacakan arus kas.',
      },
      de: {
        category: 'B2B-Kundenportal & Fakturierung',
        summary: 'Einheitliches B2B-Portal von Angebot bis PDF-Rechnung mit Zahlungslinks, Meilensteinen und Webhook-Abgleich.',
      },
    },
  },
  {
    id: 'bp-saas-starter',
    title: 'MandantCloud',
    category: 'Multi-Tenant SaaS & Telemetry',
    status: 'Live',
    year: '2026',
    image: './renders/mandantcloud_live.png',
    gallery: ['./renders/mandantcloud_live.png'],
    darkSafe: true,
    client: 'DACH SaaS Control Plane · Live Demo',
    role: 'Full-Stack & Systems Engineer',
    duration: 'Live on Vercel · DE / EN',
    kpis: [
      { value: 'RLS + RBAC', label: 'Tenant Isolation Guard' },
      { value: 'HMAC 409', label: 'Idempotent SEPA Webhooks' },
      { value: '§13b UStG', label: '19% VAT & 0% Reverse Charge' },
    ],
    telemetryTag: 'MANDANTCLOUD · RLS · HMAC WEBHOOKS · TOKEN BUCKET · SEPA',
    summary:
      'Production-grade multi-tenant B2B SaaS control plane featuring row-level tenant isolation probes, RBAC key scoping, HMAC-SHA256 webhook idempotency guard, token-bucket 429 simulator, Cartesian SLA matrix, and integer-cent EU VAT billing.',
    architecture:
      'Next.js 15 App Router with zero-any domain modules (billingEngine, webhookEngine, rateLimiter, tenantData), Zod validation, Vitest domain tests, and desktop/mobile Playwright verification.',
    highlights: [
      'Live HMAC-SHA256 webhook inspector proving 200 OK acceptance, 409 idempotent replay prevention, and 401 tamper rejection',
      'Interactive API Token-Bucket burst simulator demonstrating deterministic 429 Retry-After throttling',
      'Integer-cent SaaS calculator switching automatically between 19% German MwSt and 0% AT/CH Reverse Charge (§13b UStG)',
    ],
    stack: ['Next.js 15', 'TypeScript Strict', 'HMAC-SHA256', 'Token Bucket', 'Integer Cents', 'Vitest', 'Playwright'],
    liveUrl: 'https://mandant-cloud.vercel.app',
    githubUrl: 'https://github.com/divorahim13/mandant-cloud',
    arcSide: 'left',
    i18n: {
      id: {
        category: 'SaaS Multi-Tenant & Telemetri',
        client: 'Kontrol Cloud DACH · Demo Live',
        role: 'Full-Stack & Systems Engineer',
        duration: 'Live di Vercel · DE / EN',
        summary:
          'Kontrol SaaS multi-tenant siap produksi: simulasi isolasi tenant RLS, guard idempotensi webhook HMAC-SHA256 (200/409/401), token-bucket rate limiter 429, matriks SLA kartesian, dan kalkulator PPN Uni Eropa integer-cent.',
        architecture:
          'Next.js 15 App Router dengan modul domain murni TypeScript ketat, Vitest unit test, dan verifikasi E2E Playwright desktop + mobile.',
      },
      de: {
        category: 'Multi-Tenant SaaS & Telemetrie',
        client: 'DACH SaaS-Kontrollebene · Live-Demo',
        role: 'Full-Stack & Systems Engineer',
        duration: 'Live auf Vercel · DE / EN',
        summary:
          'Mandantenfähige B2B-SaaS-Kontrollebene: RLS-Isolationstests, HMAC-SHA256 Webhook-Idempotenzwächter (200/409/401), Token-Bucket Rate-Limiter (429), kartesische SLA-Matrix und Integer-Cent §13b UStG-Rechner.',
        architecture:
          'Next.js 15 App Router mit strikten TypeScript-Domainmodulen, Vitest-Tests und Playwright-E2E-Prüfung für Desktop & Mobil.',
      },
    },
  },
  {
    id: 'bp-clinic-emr',
    title: 'Clinic EMR & Pharmacy',
    category: 'Healthcare Ops',
    status: 'Blueprint',
    year: 'Suite',
    image: './renders/healthcare_emr.png',
    gallery: ['./renders/healthcare_emr.png', './renders/edge_srs_dark.png'],
    darkSafe: true,
    isDummy: true,
    telemetryTag: 'QUEUE · SOAP NOTES · RX -> PHARMACY STOCK',
    summary:
      'Streamlined outpatient clinic & dental EMR connecting patient queues, SOAP clinical notes, prescriptions, pharmacy inventory, and cashier.',
    architecture:
      'Role-locked medical records with automatic prescription-to-stock deduction and full audit trail.',
    highlights: ['Ideal for independent clinics, dental practices, aesthetic studios, and vet clinics'],
    stack: ['Laravel / Next.js', 'PostgreSQL', 'RBAC', 'Print Engine'],
    arcSide: 'left',
    i18n: {
      id: {
        category: 'Rekam Medis Klinik & Apotek',
        summary: 'Sistem klinik & praktik dokter gigi yang menyatukan antrean pasien, catatan SOAP, resep digital ke stok apotek, hingga kasir.',
      },
      de: {
        category: 'Praxis-EMR & Apotheken-Lager',
        summary: 'Schlankes Praxis- und Zahnarzt-EMR zur Verknüpfung von Patienten-Warteschlange, SOAP-Dokumentation, Rezepten und Bestand.',
      },
    },
  },
  {
    id: 'bp-lms-ticketing',
    title: 'LMS & QR Ticketing',
    category: 'EdTech & Events',
    status: 'Blueprint',
    year: 'Suite',
    image: './renders/deutschpintar_live.png',
    darkSafe: true,
    isDummy: true,
    telemetryTag: 'VIDEO MODULES · CERTIFICATES · QR CHECK-IN',
    summary:
      'Course & event portal combining gated video cohorts, automated PDF certificates, unique QR tickets, and anti-duplicate check-in.',
    architecture:
      'WebRTC camera QR scanner synced with edge attendee database + progressive course completion tracker.',
    highlights: ['Built upon real production EdTech patterns proven on DeutschPintar'],
    stack: ['React / Next.js', 'Cloudflare D1', 'QR Scanner', 'PDF Certs'],
    arcSide: 'left',
    i18n: {
      id: {
        category: 'Portal Kursus LMS & Tiket QR',
        summary: 'Portal kelas & event online lengkap dengan modul video, sertifikat PDF otomatis, serta scanner tiket QR anti-duplikat.',
      },
      de: {
        category: 'Kursportal & QR-Ticketing',
        summary: 'Lern- und Event-Plattform mit Videomodulen, automatischen PDF-Zertifikaten und Duplikat-sicherem QR-Einlass.',
      },
    },
  },
  {
    id: 'bp-export-b2b',
    title: 'Export B2B Catalog',
    category: 'Global Trade Portal',
    status: 'Blueprint',
    year: 'Suite',
    image: './renders/fintech_saas.png',
    gallery: ['./renders/fintech_saas.png', './renders/commerce_3d.png'],
    darkSafe: true,
    isDummy: true,
    client: 'Demo Suite · Export Exporters',
    role: 'Principal Web & SEO Architect',
    duration: '2–3 Weeks Turnkey',
    kpis: [
      { value: '42+ Countries', label: 'Multi-Currency RFQ' },
      { value: '3.2×', label: 'Projected Lead Lift' },
      { value: '0.7s', label: 'Edge Global LCP' },
    ],
    telemetryTag: 'MULTILINGUAL RFQ · FOB/CIF CALC · MOQ CATALOG',
    summary:
      'High-converting B2B export showcase built for Indonesian manufacturers, furniture makers, and commodity exporters targeting EU, US, and GCC buyers.',
    architecture:
      'Next.js edge SSR catalog with dynamic MOQ/FOB container calculator, downloadable technical spec sheets, and direct WhatsApp + HubSpot RFQ routing.',
    highlights: [
      'Engineered to win global Upwork & direct exporter engagements outside local templates',
    ],
    stack: ['Next.js', 'TypeScript', 'Edge Caching', 'HubSpot API', 'Multi-Locale'],
    arcSide: 'left',
    i18n: {
      id: {
        category: 'Katalog Ekspor B2B Global',
        summary: 'Portal ekspor B2B berkecepatan tinggi dengan kalkulator kontainer FOB/CIF, lembar spesifikasi PDF, dan routing prospek buyer Eropa/AS/Timur Tengah.',
      },
      de: {
        category: 'B2B-Exportkatalog Global',
        summary: 'Konversionsstarkes B2B-Exportportal mit FOB/CIF-Containerrechner, PDF-Datenblättern und direktem HubSpot-/Anfrage-Routing.',
      },
    },
  },
  {
    id: 'infrastack-de',
    title: 'InfraStack DE',
    category: 'PostgreSQL 16 & AWS Cloud Plane',
    status: 'Live',
    year: '2026',
    image: './renders/infrastack_live.png',
    gallery: ['./renders/infrastack_live.png'],
    darkSafe: true,
    client: 'DACH Cloud & DB Tooling · Live Demo',
    role: 'Full-Stack Cloud & DB Engineer',
    duration: 'Live on Vercel · DE / EN',
    kpis: [
      { value: 'Postgres 16', label: 'Schema & SQL Guard Sandbox' },
      { value: 'S3 · Lambda', label: 'SQS FIFO Worker Pipeline' },
      { value: 'GitLab CI', label: 'Docker Multi-Stage Runner' },
    ],
    telemetryTag: 'INFRASTACK DE · POSTGRESQL 16 · AWS SQS/S3 · GITLAB CI',
    summary:
      'Cloud & PostgreSQL 16 control-plane workbench built in React 19 & TypeScript, uniting interactive SQL execution with DROP/DDL guards, Amazon SQS FIFO -> Lambda -> S3 event simulation, and a 4-stage GitLab CI/CD Docker build visualizer.',
    architecture:
      'Next.js 15 App Router with strict cloudEngine domain simulation, /api/cloud execution routes, Zod schemas, Vitest domain specs, and Playwright E2E verification.',
    highlights: [
      'PostgreSQL 16 query runner with safe DDL mutation guard (DROP Guard) and live schema inspection',
      'Interactive Amazon SQS FIFO -> AWS Lambda -> S3 Parquet/XML archival simulator & GitLab CI stages',
    ],
    stack: ['Next.js 15', 'React 19', 'TypeScript Strict', 'PostgreSQL 16', 'AWS SQS / S3', 'Zod', 'Playwright'],
    liveUrl: 'https://infrastack-de.vercel.app',
    githubUrl: 'https://github.com/divorahim13/infrastack-de',
    arcSide: 'left',
    featured: true,
    i18n: {
      id: {
        category: 'PostgreSQL 16 & Cloud AWS',
        client: 'Control Plane Cloud DACH · Live',
        role: 'Engineer Full-Stack Cloud & DB',
        duration: 'Live di Vercel · DE / EN',
        summary:
          'Workbench kontrol PostgreSQL 16 & AWS Cloud (S3, Lambda, SQS FIFO) dengan proteksi DDL DROP Guard, eksekutor SQL interaktif, dan visualisasi pipeline Docker GitLab CI/CD.',
      },
      de: {
        category: 'PostgreSQL 16 & AWS Cloud-Plane',
        client: 'DACH Cloud- & DB-Workbench · Live',
        role: 'Full-Stack-Cloud- & DB-Engineer',
        duration: 'Live auf Vercel · DE / EN',
        summary:
          'Frontend-Cloud- & PostgreSQL-16-Control-Plane in React 19 & TypeScript mit SQL-Konsole, DROP-Guard, AWS-S3/Lambda/SQS-Simulator und GitLab-CI/CD-Docker-Pipeline.',
      },
    },
  },
  {
    id: 'anlagen-puls',
    title: 'AnlagenPuls',
    category: 'Industrial Telemetry · Next.js + FastAPI',
    status: 'Live',
    year: '2026',
    image: './renders/anlagen_live.png',
    gallery: ['./renders/anlagen_live.png'],
    darkSafe: true,
    client: 'DACH Industrial IIoT · Live Demo',
    role: 'Full-Stack & Telemetry Modernization Engineer',
    duration: 'Live on Vercel · DE / EN',
    kpis: [
      { value: '16 ms p95', label: 'WebSocket Delta Frame UI' },
      { value: '94.2%', label: 'Redis TTL Cache Hit Rate' },
      { value: '0 ms Block', label: 'Async Worker Batch Queue' },
    ],
    telemetryTag: 'ANLAGENPULS · NEXT.JS 15 · FASTAPI · WEBSOCKET TELEMETRY',
    summary:
      'Industrial telemetry modernization platform migrating synchronous Flask / Plotly Dash plant dashboards to a reactive Next.js 15 + React + WebSocket cockpit backed by FastAPI REST/Pydantic contracts, Redis TTL caching, and async worker queues.',
    architecture:
      'Next.js 15 frontend paired with FastAPI/Python backend blueprint (/api/telemetry, /api/jobs), live thermal-spike anomaly simulator on HTML5 Canvas, Vitest engine specs, and Playwright checks.',
    highlights: [
      'Real-time plant sensor chart (Kiln K-12, Reactor H-04, Mill M-07) with thermal threshold spike injection',
      'Side-by-side architecture benchmark contrasting 16ms Next.js + WS streams against legacy Flask polling',
    ],
    stack: ['Next.js 15', 'React 19', 'TypeScript Strict', 'Python FastAPI', 'WebSockets', 'Docker', 'Playwright'],
    liveUrl: 'https://anlagen-puls.vercel.app',
    githubUrl: 'https://github.com/divorahim13/anlagen-puls',
    arcSide: 'left',
    featured: true,
    i18n: {
      id: {
        category: 'Telemetri Industri · Next.js + FastAPI',
        client: 'Modernisasi IIoT DACH · Live',
        role: 'Engineer Modernisasi Full-Stack',
        duration: 'Live di Vercel · DE / EN',
        summary:
          'Modernisasi dashboard industri Flask/Plotly menuju Next.js 15 + WebSocket streaming 16ms p95, kontrak FastAPI REST/Pydantic, TTL caching Redis, dan antrean worker asinkron.',
      },
      de: {
        category: 'Industrietelemetrie · Next.js + FastAPI',
        client: 'DACH IIoT-Modernisierung · Live',
        role: 'Full-Stack- & Telemetrie-Engineer',
        duration: 'Live auf Vercel · DE / EN',
        summary:
          'Migration synchroner Python-Flask-/Plotly-Dashboards auf Next.js 15 + WebSocket-Streaming (16 ms p95), FastAPI-REST-Verträge, TTL-Caching und asynchrone Export-Worker.',
      },
    },
  },
  {
    id: 'bp-fintech-escrow',
    title: 'TreuhandAPI',
    category: 'B2B Escrow & SEPA Ledger',
    status: 'Live',
    year: '2026',
    image: './renders/treuhand_live.png',
    gallery: ['./renders/treuhand_live.png'],
    darkSafe: true,
    client: 'DACH FinTech Core · Live Demo',
    role: 'Ledger & SEPA Systems Engineer',
    duration: 'Live on Vercel · DE / EN',
    kpis: [
      { value: '0,00 Δ', label: 'Double-Entry Ledger Invariant' },
      { value: '2.5% + USt', label: 'Integer-Cent Split Payout' },
      { value: 'pain.001', label: 'ISO 20022 SEPA XML' },
    ],
    telemetryTag: 'TREUHANDAPI · DOUBLE-ENTRY LEDGER · SEPA PAIN.001 · ESCROW',
    summary:
      'Deterministic B2B milestone escrow engine enforcing strict state transitions (CREATED to SETTLED), balanced double-entry ledger postings (Debit === Credit), 2.5% platform fee + 19% MwSt splits, and ISO 20022 SEPA XML export.',
    architecture:
      'Next.js 15 App Router with pure TypeScript escrow state machine, GoBD-style balanced journal verification, Vitest invariants, and Playwright desktop/mobile E2E.',
    highlights: [
      'Guards against illegal state jumps (ILLEGAL_STATE_TRANSITION) before touching customer balances',
      'Generates balanced Soll/Haben postings and downloadable ISO 20022 pain.001.001.09 SEPA credit transfers',
    ],
    stack: ['Next.js 15', 'TypeScript Strict', 'Double-Entry Ledger', 'SEPA pain.001', 'Vitest', 'Playwright'],
    liveUrl: 'https://treuhand-api.vercel.app',
    githubUrl: 'https://github.com/divorahim13/treuhand-api',
    arcSide: 'left',
    i18n: {
      id: {
        category: 'Escrow B2B & Ledger SEPA',
        client: 'FinTech B2B Jerman · Demo Live',
        role: 'Ledger & SEPA Systems Engineer',
        duration: 'Live di Vercel · DE / EN',
        summary:
          'Mesin escrow B2B dengan state machine ketat, pembukuan double-entry seimbang (Soll === Haben), split biaya platform 2.5% + PPN 19% integer-cent, serta ekspor XML SEPA pain.001.',
      },
      de: {
        category: 'B2B-Treuhand & SEPA-Ledger',
        client: 'DACH FinTech-Core · Live-Demo',
        role: 'Ledger- & SEPA-Systems-Engineer',
        duration: 'Live auf Vercel · DE / EN',
        summary:
          'Deterministische B2B-Treuhand-State-Machine, ausgeglichene Doppik (Soll = Haben), Take-Rate/USt.-Split in Integer-Cents sowie ISO-20022-SEPA-XML-Export.',
      },
    },
  },
  {
    id: 'bp-arch-twin',
    title: '3D Architectural Twin',
    category: 'WebGL & Spatial UI',
    status: 'Blueprint',
    year: 'Suite',
    image: './renders/commerce_3d.png',
    gallery: ['./renders/commerce_3d.png', './renders/showreel_hero.png'],
    darkSafe: true,
    isDummy: true,
    client: 'Demo Suite · Real Estate & Studio',
    role: '3D WebGL & Blender Generalist',
    duration: '3 Weeks · <8 MB Bundle',
    kpis: [
      { value: '60 FPS', label: 'Instanced WebGL Viewport' },
      { value: '<8 MB', label: 'Draco Compressed GLB' },
      { value: 'Real-Time', label: 'Floorplan & Sun Study' },
    ],
    telemetryTag: 'THREE.JS + BLENDER CYCLES BAKED · UNIT HOTSPOTS',
    summary:
      'Interactive 3D architectural visualization allowing villa or commercial property buyers to orbit units, inspect floorplans, and simulate sunlight hours.',
    architecture:
      'Lightmapped Blender GLB scenes compressed with Draco, paired with Three.js camera splines and unit availability reservation forms.',
    highlights: ['Turns static property brochures into immersive WebGL sales rooms on desktop & mobile'],
    stack: ['Three.js', 'Blender 5.1', 'Draco GLB', 'React', 'GLSL'],
    arcSide: 'left',
    i18n: {
      id: {
        category: 'Kembar Digital & Properti 3D WebGL',
        summary: 'Visualisasi properti & villa 3D interaktif langsung di browser menggunakan aset Blender ringan (<8 MB) dan hotspot ketersediaan unit.',
      },
      de: {
        category: '3D-Architektur-Zwilling (WebGL)',
        summary: 'Interaktive 3D-Immobilienvisualisierung direkt im Browser mit komprimierten Blender-GLB-Szenen, Sonnenstand und Grundriss-Hotspots.',
      },
    },
  },
];

export const FEATURED_REELS = PROJECTS.filter((p) => p.featured);
export const DARK_GATE_IMAGES = PROJECTS.filter((p) => p.darkSafe !== false && p.arcSide === 'right').map(
  (p) => p.image
);

export const SERVICES: ServiceItem[] = [
  {
    num: '01',
    title: 'Full-stack web & SaaS platforms',
    summary:
      'Production React, Next.js & TypeScript web apps backed by Storyblok Headless CMS, Cloudflare D1 or PostgreSQL—engineered with hardened auth, payment webhooks, and high web vitals.',
    relatedIds: ['speicherwerk', 'blokwerk-studio', 'belegflow-ai', 'kassenkern-de'],
    previewId: 'speicherwerk',
    i18n: {
      id: {
        title: 'Platform web full-stack & SaaS',
        summary:
          'Aplikasi React, Next.js & TypeScript siap produksi dengan backend Cloudflare Workers/D1 atau PostgreSQL, autentikasi aman, dan webhook pembayaran.',
      },
      de: {
        title: 'Full-Stack Web- & SaaS-Plattformen',
        summary:
          'Produktive React-, Next.js- & TypeScript-Apps mit Cloudflare Workers/D1 oder PostgreSQL, gehärteter Authentifizierung und Payment-Webhooks.',
      },
    },
  },
  {
    num: '02',
    title: 'POS architecture & F&B management systems',
    summary:
      'POS terminal architecture with Capacitor, F&B menu & shift workflows, live lobby queues, profit-split accounting, and structured owner dashboards.',
    relatedIds: ['cafe-management', 'mlbb-vip-manager', 'bp-qr-order', 'bp-export-b2b'],
    previewId: 'cafe-management',
    i18n: {
      id: {
        title: 'Arsitektur POS & pengolahan F&B',
        summary:
          'Perancangan arsitektur sistem POS (Capacitor), manajemen menu & operasional F&B, antrean lobby live, bagi hasil otomatis, serta konsep QR self-order.',
      },
      de: {
        title: 'POS-Architektur & F&B-Verwaltung',
        summary:
          'Konzeption und Entwicklung von POS-Systemarchitekturen, F&B-Prozessverwaltung, Live-Warteschlangen, Gewinnauswertungen und modularen Dashboards.',
      },
    },
  },
  {
    num: '03',
    title: 'Systems, compilers & desktop apps',
    summary:
      'Rust & DIV language tooling, C11/LLVM AVX2 native binaries, WSAPoll/epoll HTTP reactors, libtorrent engines, and Tauri 2 or PySide6 desktop software.',
    relatedIds: ['div-lang', 'lintas-download', 'deutschplayer', 'local-torrent'],
    previewId: 'div-lang',
    i18n: {
      id: {
        title: 'Sistem, compiler & aplikasi desktop',
        summary:
          'Compiler Rust & DIV, binary C11/LLVM AVX2, HTTP reactor performa tinggi, serta aplikasi desktop Tauri 2 dan PySide6 Qt tanpa kebocoran memori.',
      },
      de: {
        title: 'Systeme, Compiler & Desktop-Apps',
        summary:
          'Rust- & DIV-Compiler-Tooling, LLVM-AVX2-Binaries, WSAPoll-HTTP-Reactoren sowie native Tauri-2- und PySide6-Desktop-Software.',
      },
    },
  },
  {
    num: '04',
    title: 'AI agents, GPU & workflow automation',
    summary:
      'DSGVO-ready XRechnung / DATEV invoice OCR & GKV §301 ETL pipelines, local CUDA 13 ONNX/BiRefNet & faster-whisper GPU workflows on RTX 5070 Ti, and RBAC enterprise RAG.',
    relatedIds: ['belegflow-ai', 'kassenkern-de', 'bp-ai-crm', 'bg-remover-local'],
    previewId: 'belegflow-ai',
    i18n: {
      id: {
        title: 'Agen AI, GPU lokal & otomasi kerja',
        summary:
          'Workflow OCR faktur XRechnung/DATEV (BelegFlow AI), pipeline CUDA 13 lokal (BiRefNet & faster-whisper RTX 5070 Ti), serta chatbot RAG + n8n.',
      },
      de: {
        title: 'KI-Agenten, lokale GPU & Automatisierung',
        summary:
          'DSGVO-konforme Rechnungs-OCR (BelegFlow AI / DATEV), lokale CUDA-13-Pipelines (BiRefNet & faster-whisper auf RTX 5070 Ti) und RAG-Workflows.',
      },
    },
  },
  {
    num: '05',
    title: 'Edge databases & API engineering',
    summary:
      'PostgreSQL 16 & AWS SQS/S3 cloud planes, FastAPI WebSocket telemetry, SuperMemo-2 scheduling engines, idempotent SEPA billing APIs, and thesis-proven thousand-fold SQLite speedups.',
    relatedIds: ['infrastack-de', 'anlagen-puls', 'thesis-edge-srs', 'bp-fintech-escrow'],
    previewId: 'infrastack-de',
    i18n: {
      id: {
        title: 'Basis data edge & rekayasa API',
        summary:
          'Migrasi skema relasional ternormalisasi, algoritma jadwal SM-2, keamanan PBKDF2, serta optimasi kueri SQLite edge hingga 2.718x lebih cepat.',
      },
      de: {
        title: 'Edge-Datenbanken & API-Engineering',
        summary:
          'Normalisierte Datenbankmigrationen, SM-2-Algorithmen, PBKDF2-Sicherheit und in Thesis nachgewiesene 2.718x-SQLite-Beschleunigung.',
      },
    },
  },
  {
    num: '06',
    title: '3D web, Blender & interactive games',
    summary:
      'Procedural Blender 5.1 asset pipelines, real-time Three.js product configurators, custom GLSL shaders, and multiplayer Godot 4 experiences with proximity voice.',
    relatedIds: ['ronda-bareng', 'bp-commerce-3d', 'bp-arch-twin', 'showreel-2026'],
    previewId: 'ronda-bareng',
    isExternal: true,
    i18n: {
      id: {
        title: 'Web 3D, Blender & game interaktif',
        summary:
          'Pipeline aset 3D Blender 5.1, konfigurator produk Three.js, shader GLSL kustom, dan game multiplayer Godot 4 lengkap dengan voice chat spasial.',
      },
      de: {
        title: '3D-Web, Blender & interaktive Spiele',
        summary:
          'Prozedurale Blender-5.1-Pipelines, Three.js-Konfiguratoren, eigene GLSL-Shader und Multiplayer-Godot-4-Spiele mit 3D-Voice-Chat.',
      },
    },
  },
];

export const TIMELINE_CHAPTERS: TimelineChapter[] = [
  {
    index: '01/06',
    year: '04/2021–09/2022',
    role: 'Graphic Designer & Frontend Developer',
    org: 'PT. Riska Harry Tour & Travel (West Java) · SMK Prestasi Prima IT 2021',
    summary:
      'Following my IT vocational graduation (SMK Prestasi Prima, 2021), designed digital & print travel brand assets and implemented responsive web interfaces in CSS and Bootstrap.',
    kind: 'bars',
    metrics: [
      { label: 'Frontend', pct: 74 },
      { label: 'UI/UX', pct: 72 },
      { label: 'Branding', pct: 68 },
    ],
    i18n: {
      id: {
        year: '04/2021–09/2022',
        role: 'Desainer Grafis & Frontend Developer',
        org: 'PT. Riska Harry Tour & Travel (Jawa Barat) · Lulusan SMK TI 2021',
        summary:
          'Usai lulus SMK Prestasi Prima jurusan TI (2021), merancang aset visual digital & cetak serta membangun antarmuka web responsif menggunakan CSS dan Bootstrap (paruh waktu).',
      },
      de: {
        year: '04/2021–09/2022',
        role: 'Graphic Designer & Frontend Developer',
        org: 'PT. Riska Harry Tour & Travel (West Java) · SMK TI 2021',
        summary:
          'Nach dem IT-Schulabschluss (SMK Prestasi Prima, 2021) Gestaltung digitaler & gedruckter Markenassets sowie Umsetzung responsiver Weboberflächen mit CSS und Bootstrap (Teilzeit).',
      },
    },
  },
  {
    index: '02/06',
    year: '01/2023–07/2025',
    role: 'Full-Stack Web & Desktop Developer',
    org: 'PT. Katalis Datesa Prima (Jakarta, Full-Time) · B.Sc. BINUS (05/2022–Now)',
    summary:
      'Built the central lab-equipment catalog site, a cross-platform Tauri desktop microscope app for capture/annotation, an integrated Next.js + NestJS inventory ERP, and Docker deployments.',
    kind: 'pipeline',
    pipelineSteps: ['Tauri App', 'NestJS ERP', 'Docker', 'Lab Rollout'],
    i18n: {
      id: {
        year: '01/2023–07/2025',
        role: 'Full-Stack Web & Desktop Developer',
        org: 'PT. Katalis Datesa Prima (Jakarta, Full-Time) · S1 BINUS (05/2022–Kini)',
        summary:
          'Membangun situs katalog peralatan lab, aplikasi desktop mikroskop Tauri untuk capture & anotasi, sistem ERP stok Next.js + NestJS, serta deployment Docker sambil kuliah S1 TI BINUS.',
        pipelineSteps: ['App Tauri', 'ERP NestJS', 'Docker', 'Rilis Lab'],
      },
      de: {
        year: '01/2023–07/2025',
        role: 'Full Stack Web Developer',
        org: 'PT. Katalis Datesa Prima (Jakarta, Vollzeit) · B.Sc. BINUS (seit 05/2022)',
        summary:
          'Entwicklung des zentralen Labor-Produktkatalogs, einer Tauri-Desktop-Mikroskop-App (Aufnahme & Annotation), eines internen Next.js-/NestJS-Warenwirtschaftssystems und Docker-Deployments.',
        pipelineSteps: ['Tauri-App', 'NestJS-ERP', 'Docker', 'Labor-Rollout'],
      },
    },
  },
  {
    index: '03/06',
    year: 'seit 2025',
    role: 'Freelance Full-Stack & POS Architect',
    org: 'Selbstständig · Samudera Abadi Teknik · Fatir Teknik · POS & F&B Architecture',
    summary:
      'Shipped CV. Samudera Abadi Teknik (HVAC/MEP Next.js site) and Fatir Teknik (Next.js 15 SEO machinery rental); designed a personal POS architecture & F&B management prototype (Capacitor + Cloudflare D1, non-commercial).',
    kind: 'status',
    statusBadge: 'CV Clients + Personal POS/F&B Prototype',
    i18n: {
      id: {
        year: 'sejak 2025',
        role: 'Freelancer Full-Stack & Arsitek POS',
        org: 'Mandiri · Samudera Abadi Teknik · Fatir Teknik · Arsitektur POS & F&B',
        summary:
          'Menangani klien CV. Samudera Abadi Teknik (Next.js) & Fatir Teknik (Next.js 15 SEO sewa alat berat), serta merancang arsitektur kasir POS & pengolahan F&B sebagai proyek pribadi (prototipe non-komersial, tanpa transaksi live).',
        statusBadge: 'Klien CV + Proyek Pribadi POS & F&B',
      },
      de: {
        year: 'seit 2025',
        role: 'Freiberuflicher Full-Stack-Entwickler & POS-Architekt',
        org: 'Selbstständig · Samudera Abadi · Fatir Teknik · POS- & F&B-Architektur',
        summary:
          'Produktiv umgesetzt: CV. Samudera Abadi Teknik (HVAC/MEP) & Fatir Teknik (Next.js 15 SEO-Vermietung). Ergänzend: Eigenprojekt zur POS-Architektur & F&B-Verwaltung (Cloudflare D1, Prototyp ohne Live-Kassenbetrieb).',
        statusBadge: 'Kundenprojekte + POS/F&B-Eigenprojekt',
      },
    },
  },
  {
    index: '04/06',
    year: '2025–2026',
    role: 'Production SaaS & BINUS CS Thesis',
    org: 'DeutschPintar (16,240+ Cards) + Edge D1 Research (BINUS)',
    summary:
      'Scaled deutschpintar.my.id to 16,240+ flashcards, 36 Goethe CBT sets & 936 audio drills while proving up to 2,718.26x query speedup and 99.993% payload reduction across 51 live users.',
    kind: 'split',
    splitLeft: { label: 'Before', value: '1.89 MB JSON Blob' },
    splitRight: { label: 'After', value: 'Normalized D1 · 99.993% ↓' },
    i18n: {
      id: {
        year: '2025–2026',
        role: 'SaaS Produksi & Skripsi BINUS CS',
        org: 'DeutschPintar (16.240+ Kartu) + Riset Edge D1 (BINUS)',
        summary:
          'Membesarkan deutschpintar.my.id ke 16.240+ kartu & 36 paket CBT serta membuktikan percepatan kueri 2.718,26x dan pengurangan payload 99,993% di 51 pengguna aktif.',
        splitLeft: { label: 'Sebelum', value: '1,89 MB JSON Blob' },
        splitRight: { label: 'Sesudah', value: 'D1 Ternormalisasi · 99,993% ↓' },
      },
      de: {
        year: '2025–2026',
        role: 'Produktive SaaS & BINUS-Thesis',
        org: 'DeutschPintar (16.240+ Karten) + Edge-D1-Forschung (BINUS)',
        summary:
          'Skalierung auf 16.240+ Lernkarten & 36 CBT-Tests bei nachgewiesener 2.718,26x-Abfragebeschleunigung und 99,993% Payload-Reduktion im Produktivbetrieb.',
        splitLeft: { label: 'Vorher', value: '1,89 MB JSON-Blob' },
        splitRight: { label: 'Nachher', value: 'Normalisiertes D1 · 99,993% ↓' },
      },
    },
  },
  {
    index: '05/06',
    year: '2026',
    role: 'Systems, Local GPU AI & 3D Builds',
    org: 'DIV v1.1.0 · DeutschPlayer · BG Remover · Lintas · RONDA',
    summary:
      'Shipped MIT DIV v1.1.0 compiler (314K req/s, WASM32), PySide6+Whisper CUDA DeutschPlayer, local BiRefNet BG Remover (0.797s), 21/21-tested Tauri Lintas Download, & Godot 4+Blender 3D co-op.',
    kind: 'chips',
    chips: ['DIV v1.1 (314K req/s)', 'DeutschPlayer GPU', 'BG Remover CUDA', 'Lintas & Godot 3D'],
    i18n: {
      id: {
        year: '2026',
        role: 'Sistem, AI GPU Lokal & Engine 3D',
        org: 'DIV v1.1.0 · DeutschPlayer · BG Remover · Lintas · RONDA',
        summary:
          'Merilis compiler DIV v1.1.0 (314K req/s + WASM), DeutschPlayer Whisper GPU, BG Remover BiRefNet (0,797 dtk), Lintas Download Tauri (21/21 tes), & game 3D Godot+Blender.',
      },
      de: {
        year: '2026',
        role: 'System-, CUDA-KI- & 3D-Entwickler',
        org: 'DIV v1.1.0 · DeutschPlayer · BG Remover · Lintas · RONDA',
        summary:
          'Release des DIV-Compilers (314K req/s, WASM32), DeutschPlayer (Whisper GPU), BG Remover BiRefNet (0,797s), Tauri-Downloader (21/21 Tests) & Godot-Blender-3D.',
      },
    },
  },
  {
    index: '06/06',
    year: 'Now',
    role: 'Mid-Level Full-Stack & Systems Engineer',
    org: 'Learning AI Engineering · B1 Passed (09/2026) · B2 Course 240h · DACH',
    summary:
      'Building production web, Tauri desktop & Rust systems while actively advancing into AI Engineering (local CUDA LLMs, RAG & agentic workflows), finishing BINUS B.Sc. and German B2 for DACH projects.',
    kind: 'showcase',
    i18n: {
      id: {
        year: 'Kini',
        role: 'Mid-Level Full-Stack & Systems Engineer',
        org: 'Belajar AI Engineering · Lulus B1 (09/2026) · Kursus B2 240 Jam',
        summary:
          'Membangun sistem web, desktop Tauri & Rust sambil aktif mendalami AI Engineering (LLM CUDA lokal, RAG & workflow agentik), menyelesaikan S1 BINUS dan Jerman B2 untuk proyek DACH.',
      },
      de: {
        year: 'Jetzt',
        role: 'Full-Stack- & Systems Engineer (Mid-Level)',
        org: 'Weiterbildung AI Engineering · B1 (09/2026) · B2-Kurs 240 Std.',
        summary:
          'Entwicklung produktiver Web-, Tauri- & Systemsoftware bei aktiver Vertiefung in AI Engineering (lokale CUDA-LLMs, RAG & KI-Agenten); B1 bestanden (09/2026), B2-Kurs & Abschluss Informatikstudium.',
      },
    },
  },
];

function defaultCaseMeta(p: ProjectItem, lang: Lang): Required<Pick<ProjectItem, 'client' | 'role' | 'duration' | 'kpis'>> {
  const isBp = p.status === 'Blueprint';
  const clientByLang = {
    en: isBp ? 'Turnkey Blueprint · SME & Upwork' : 'Independent / Commercial Build',
    id: isBp ? 'Cetak Biru Siap Bangun · UMKM & Upwork' : 'Karya Mandiri / Komersial',
    de: isBp ? 'Schlüsselfertiger Blueprint · KMU & Upwork' : 'Eigen- / Kundenprojekt',
  }[lang];
  const roleByLang = {
    en: 'End-to-End Architecture & UI',
    id: 'Arsitek Sistem & UI End-to-End',
    de: 'End-to-End-Architektur & UI',
  }[lang];
  const durationByLang = {
    en: isBp ? '2–4 Weeks Est. Turnkey' : p.year,
    id: isBp ? 'Est. 2–4 Minggu Siap Rilis' : p.year,
    de: isBp ? 'ca. 2–4 Wochen Umsetzung' : p.year,
  }[lang];

  const defaultKpis: ProjectKpi[] = isBp
    ? [
        { value: '< 1.0s', label: lang === 'id' ? 'Target Muat Edge' : lang === 'de' ? 'Ziel-Ladezeit' : 'Target Edge FCP' },
        { value: '2–4 Wks', label: lang === 'id' ? 'Estimasi MVP' : lang === 'de' ? 'Umsetzungsdauer' : 'MVP Turnkey' },
        { value: 'IDR / USD', label: lang === 'id' ? 'Siap Lokal & Global' : lang === 'de' ? 'Lokal & Global Bereit' : 'Dual Market Ready' },
      ]
    : [
        { value: p.status, label: lang === 'id' ? 'Status Rilis' : lang === 'de' ? 'Release-Status' : 'Release Stage' },
        { value: p.stack[0] || 'Full-Stack', label: lang === 'id' ? 'Core Teknologi' : lang === 'de' ? 'Haupt-Technologie' : 'Primary Core' },
        { value: p.year, label: lang === 'id' ? 'Tahun Produksi' : lang === 'de' ? 'Zeitraum' : 'Shipped Year' },
      ];

  return {
    client: p.client ?? clientByLang,
    role: p.role ?? roleByLang,
    duration: p.duration ?? durationByLang,
    kpis: p.kpis ?? defaultKpis,
  };
}

export function localizeProject(p: ProjectItem, lang: Lang): ProjectItem {
  const ov = lang !== 'en' && p.i18n ? p.i18n[lang] : undefined;
  const fallback = defaultCaseMeta(p, lang);
  return {
    ...p,
    title: ov?.title ?? p.title,
    category: ov?.category ?? p.category,
    summary: ov?.summary ?? p.summary,
    architecture: ov?.architecture ?? p.architecture,
    highlights: ov?.highlights ?? p.highlights,
    telemetryTag: ov?.telemetryTag ?? p.telemetryTag,
    client: ov?.client ?? fallback.client,
    role: ov?.role ?? fallback.role,
    duration: ov?.duration ?? fallback.duration,
    kpis: ov?.kpis ?? fallback.kpis,
    gallery: p.gallery && p.gallery.length > 0 ? p.gallery : [p.image],
  };
}

export function localizeService(s: ServiceItem, lang: Lang): ServiceItem {
  if (lang === 'en' || !s.i18n) return s;
  const ov = s.i18n[lang];
  if (!ov) return s;
  return { ...s, title: ov.title, summary: ov.summary };
}

export function localizeChapter(c: TimelineChapter, lang: Lang): TimelineChapter {
  if (lang === 'en' || !c.i18n) return c;
  const ov = c.i18n[lang];
  if (!ov) return c;
  return {
    ...c,
    year: ov.year ?? c.year,
    role: ov.role,
    org: ov.org,
    summary: ov.summary,
    statusBadge: ov.statusBadge ?? c.statusBadge,
    pipelineSteps: ov.pipelineSteps ?? c.pipelineSteps,
    splitLeft: ov.splitLeft ?? c.splitLeft,
    splitRight: ov.splitRight ?? c.splitRight,
  };
}
