export type ProjectStatus = 'Live' | 'Shipped' | 'Client' | 'Blueprint';

export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  status: ProjectStatus;
  year: string;
  image: string;
  telemetryTag: string;
  summary: string;
  architecture: string;
  highlights: string[];
  stack: string[];
  liveUrl?: string;
  githubUrl?: string;
  arcSide: 'right' | 'left';
  featured?: boolean;
}

export interface ServiceItem {
  num: string;
  title: string;
  summary: string;
  relatedIds: string[];
  previewId: string;
  isExternal?: boolean;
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
}

export const PROFILE = {
  firstName: 'Divo',
  lastName: 'Tarjono',
  fullName: 'Divo Khairul Rahim Tarjono',
  role: 'Solo Full-Stack, Systems & 3D Engineer',
  email: 'divo732@gmail.com',
  githubUrl: 'https://github.com/divorahim13',
  deutschPintarUrl: 'https://deutschpintar.my.id',
  location: 'East Jakarta, Indonesia',
  timezone: 'UTC+7',
  education: 'Computer Science Undergraduate — BINUS Online Learning',
  // Optional direct links — fill whenever ready:
  telegramUrl: '',
  whatsappUrl: '',
  linkedinUrl: '',
  upworkUrl: '',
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
  // ================= RIGHT ARC: FEATURED, LIVE, SHIPPED & CLIENT WORK =================
  {
    id: 'showreel-2026',
    title: 'Showreel 2026',
    category: 'Systems, Full-Stack, AI & 3D',
    status: 'Shipped',
    year: '2026',
    image: './renders/showreel_hero.png',
    telemetryTag: 'SHOWREEL · RUST · CLOUDFLARE · CUDA · BLENDER 5.1',
    summary:
      'Unified showcase spanning native compiler engineering, production SaaS serving 50+ learners, local CUDA AI inference, multi-outlet F&B POS, and real-time 3D worlds.',
    architecture:
      'Every project is executed end-to-end by one engineer—spanning system design, database normalization, low-level native codegen, web interfaces, and procedural 3D asset pipelines.',
    highlights: [
      'DIV v1.1.0 compiler & HTTP reactor benchmarked at 314,357 req/s @ 128 connections',
      'DeutschPintar production platform managing 12,303+ German flashcards on Cloudflare Edge',
      'Local GPU BiRefNet inference in 0.797s median and Godot + Blender 3D co-op vertical slice',
    ],
    stack: ['TypeScript', 'React 19', 'Rust', 'Cloudflare D1', 'Python CUDA', 'Blender 5.1', 'Godot 4.7'],
    githubUrl: 'https://github.com/divorahim13',
    arcSide: 'right',
    featured: true,
  },
  {
    id: 'div-lang',
    title: 'DIV Lang v1.1',
    category: 'Compiler & Runtime · MIT',
    status: 'Live',
    year: '2026',
    image: './renders/div_lang.png',
    telemetryTag: 'DIV v1.1.0 · 314,357 REQ/S · 101/101 TESTS · 0 LEAKS',
    summary:
      'Modern MIT-licensed systems programming language built with Value + Region + Affine (VRA) memory safety, deterministic RAII auto-drop, and dual Cranelift + LLVM Clang 20 AVX2 backends.',
    architecture:
      '14-crate modular compiler written in Rust featuring native std.pg PostgreSQL v3.0 SCRAM-SHA-256 wire driver, OS TLS 1.2/1.3, WSAPoll/poll reactor, Trojan Horse Python/Node N-API/WASM SIMD128 FFI, and LSP + VS Code extension.',
    highlights: [
      '314,357 req/s HTTP reactor @ 128 connections in a 3.5 KB standalone binary',
      '5.47x faster column scan via first-class soa struct vs rustc -O3',
      '101/101 Rust compiler tests and 28/28 div test suites green (0 warnings, 0 leaks)',
    ],
    stack: ['Rust', 'Cranelift', 'LLVM Clang 20', 'C11', 'WASM SIMD128', 'Node N-API', 'PostgreSQL Wire'],
    liveUrl: 'https://divorahim13.github.io/div/',
    githubUrl: 'https://github.com/divorahim13/div',
    arcSide: 'right',
    featured: true,
  },
  {
    id: 'deutschpintar',
    title: 'DeutschPintar',
    category: 'Live SaaS · EdTech',
    status: 'Live',
    year: '2025–2026',
    image: './renders/deutschpintar_cards.png',
    telemetryTag: 'DEUTSCHPINTAR.MY.ID · 12,303+ CARDS · 51 ACTIVE USERS',
    summary:
      'Production Solo-Leveling-inspired German learning web app covering CEFR A1–B2 with 12,303+ flashcards, SM-2 spaced repetition, dual-gate rank progression, boss-fight quizzes, and Sociabuzz checkout.',
    architecture:
      'React 19 + TypeScript SPA backed by Cloudflare Pages Functions and normalized Cloudflare D1 edge SQLite tables, PBKDF2-SHA256 authentication, opaque HttpOnly sessions, and Brevo transactional access emails.',
    highlights: [
      '12,303+ curated German A1–B2 flashcards live at deutschpintar.my.id',
      'Idempotent Sociabuzz webhook -> token minting -> automated Brevo delivery',
      'Hardened server-authoritative SRS scheduling and rate limiting on D1',
    ],
    stack: ['React 19', 'TypeScript', 'Tailwind v4', 'Cloudflare Pages', 'Cloudflare D1', 'SM-2 SRS', 'Brevo'],
    liveUrl: 'https://deutschpintar.my.id',
    arcSide: 'right',
    featured: true,
  },
  {
    id: 'bg-remover-local',
    title: 'BG Remover Local',
    category: 'AI Inference · CUDA 13',
    status: 'Shipped',
    year: '2026',
    image: './renders/bg_remover.png',
    telemetryTag: 'BIREFNET + CUDA 13 · 0.797S MEDIAN @ 1024PX · 100% OFFLINE',
    summary:
      '100% offline Windows AI background-removal studio engineered for NVIDIA RTX 5070 Ti Blackwell using BiRefNet models, zero cloud uploads, and instant split-view masking.',
    architecture:
      'FastAPI + Uvicorn backend queuing sequential ONNX Runtime CUDAExecutionProvider sessions paired with a React workspace supporting drag-drop, Ctrl+V clipboard paste, batch ZIP export, and live VRAM diagnostics.',
    highlights: [
      '0.797s median inference latency (0.758s fastest) on 1024x1024 RGBA @ CUDAExecutionProvider',
      'Three specialized models: Quality (birefnet-general), Portrait, and Fast lite',
      'Optional alpha matting trimap tuning and batch 20-image queue with ZIP download',
    ],
    stack: ['Python 3.11', 'FastAPI', 'ONNX Runtime CUDA', 'BiRefNet', 'React', 'TypeScript'],
    arcSide: 'right',
    featured: true,
  },
  {
    id: 'ronda-bareng',
    title: 'RONDA BARENG',
    category: '3D Co-Op Game · Godot + Blender',
    status: 'Shipped',
    year: '2026',
    image: './renders/ronda_bareng.png',
    telemetryTag: 'GODOT 4.7.2 + BLENDER 5.1 · 22 GLB · 53/53 SMOKE PASS',
    summary:
      'Indonesian night-watch (siskamling) 1–4P co-op horror-comedy demo featuring mic-reactive Pocong AI, 2-flashlight Kuntilanak counters, Tuyul capture, Kafan rescue, and WebSocket streamer triggers.',
    architecture:
      'Godot 4.7.2 Forward+ with custom Bayer 4x4 PS1 post-process shader, 22 Blender 5.1.2 low-poly .glb assets, 24 procedural CC0 WAV SFX, ENet 3D proximity voice chat (11025 Hz PCM8), and StreamerBridge WebSocket.',
    highlights: [
      '53/53 automated Godot headless smoke tests passing cleanly',
      'Custom Blender Python pipeline exporting 22 .glb assets + 9 ambientCG PS1 texture sets',
      'Full 3-night loop ending on crimson Jumat Kliwon + bilingual ID/EN UI + saved Settings',
    ],
    stack: ['Godot 4.7.2', 'GDScript', 'Blender 5.1', 'ENet Multiplayer', 'GLSL Shader', 'WebSocket'],
    arcSide: 'right',
    featured: true,
  },
  {
    id: 'div-llmgate',
    title: 'DIV-LLMGate',
    category: 'AI Infrastructure · DIV',
    status: 'Shipped',
    year: '2026',
    image: './renders/div_lang.png',
    telemetryTag: '25 KB EXE · 6.29 MB RAM · 307X PROMPT CACHE SPEEDUP',
    summary:
      'Ultra-lightweight AI API Gateway built in DIV featuring persistent WAL prompt caching, hard budget caps, and automatic multi-provider fallback.',
    architecture:
      'Compiled natively via DIV LLVM Clang 20 with crash-safe CRC32 WAL storage and sub-7 MB resident memory footprint for edge VPS cost efficiency.',
    highlights: [
      '25 KB compiled executable consuming 6.29 MB RAM under load',
      '307x speedup on cached repeated LLM prompt lookups',
      'Zero external package runtime dependencies',
    ],
    stack: ['DIV Lang', 'LLVM Clang 20', 'CRC32 WAL', 'HTTP Reactor'],
    githubUrl: 'https://github.com/divorahim13/div',
    arcSide: 'right',
  },
  {
    id: 'div-shortgate',
    title: 'DIV-ShortGate',
    category: 'High-Throughput Edge · DIV',
    status: 'Shipped',
    year: '2026',
    image: './renders/lintas_dl.png',
    telemetryTag: '258,556 REQ/S · 3X FASTER THAN AXUM BENCHMARK',
    summary:
      'Zero-dependency high-throughput URL router & micro-gateway demonstrating DIV bare-metal HTTP reactor performance against Rust Axum baselines.',
    architecture:
      'Arena-per-request memory model with WSAPoll non-blocking socket multiplexing eliminating GC pauses and allocator contention.',
    highlights: [
      'Measured 258,556 req/s vs 85,691 req/s Rust Axum reference under identical test load',
      'Zero heap leaks verified across differential fuzzing runs',
    ],
    stack: ['DIV Lang', 'WSAPoll', 'Arena Memory', 'Systems Networking'],
    githubUrl: 'https://github.com/divorahim13/div',
    arcSide: 'right',
  },
  {
    id: 'thesis-edge-srs',
    title: 'Thesis: Edge SRS',
    category: 'BINUS CS Research',
    status: 'Shipped',
    year: '2026',
    image: './renders/deutschpintar_arch.png',
    telemetryTag: '2,718X QUERY SPEEDUP · 99.993% PAYLOAD REDUCTION · 38/38 TESTS',
    summary:
      'BINUS Computer Science bachelor thesis redesigning production EdTech JSON blobs into normalized relational D1 tables and server-authoritative SRS scheduling.',
    architecture:
      'Evaluated under Design Science Research (DSR) on live production data (51 users, 8,564 SRS entries, 1.89 MB JSON blobs) migrating to indexed flashcard_reviews and quiz_attempts tables.',
    highlights: [
      '2,718.26x speedup on quiz accuracy aggregation · 848.36x on single-card writes',
      '99.993% write payload reduction with 100% pass across 38 security & migration tests',
    ],
    stack: ['Cloudflare D1', 'SQLite Indexing', 'REST API', 'Vitest', 'DSR Methodology'],
    liveUrl: 'https://deutschpintar.my.id',
    arcSide: 'right',
  },
  {
    id: 'cafe-management',
    title: 'Cafe Management POS',
    category: 'Multi-Outlet F&B · Android',
    status: 'Client',
    year: '2025',
    image: './renders/cafe_pos.png',
    telemetryTag: '10 ACTIVE OUTLETS · CAPACITOR ANDROID + CLOUDFLARE D1',
    summary:
      'Cross-platform Android POS and owner analytics dashboard deployed for a commercial F&B brand operating 10 active outlets with strict RBAC.',
    architecture:
      'React frontend wrapped in Capacitor for tablet/Android cashiers communicating over Hono.js microservices on Cloudflare Workers and Cloudflare D1.',
    highlights: [
      'Granular Owner, Branch Manager, and Cashier permission boundaries',
      'Real-time outlet revenue telemetry, menu auditing, and sub-second edge queries',
    ],
    stack: ['React', 'Capacitor Android', 'Cloudflare Workers', 'Hono', 'Cloudflare D1', 'RBAC'],
    arcSide: 'right',
  },
  {
    id: 'lintas-download',
    title: 'Lintas Download',
    category: 'Desktop App · Tauri + Rust',
    status: 'Shipped',
    year: '2026',
    image: './renders/lintas_dl.png',
    telemetryTag: 'TAURI 2 + RUST + ARIA2C · MANDATORY SHA-256 VERIFICATION',
    summary:
      'High-speed Windows 11 desktop download manager pairing parallel multi-mirror acceleration with deterministic SHA-256 verification and crash recovery.',
    architecture:
      'Tauri 2 + React 18 TypeScript UI driving isolated loopback aria2c JSON-RPC sidecar processes, SQLite state persistence, strict Windows filename sanitization, and query-token redaction.',
    highlights: [
      '1–8 parallel HTTP range connections and multi-mirror redundancy with hash enforcement',
      'Automated NSIS standalone Windows installer with integration & UI test suites',
    ],
    stack: ['Tauri 2', 'Rust', 'React 18', 'TypeScript', 'SQLite', 'aria2c RPC'],
    arcSide: 'right',
  },
  {
    id: 'nusaforge',
    title: 'NusaForge',
    category: 'BI & OJK Hackathon · AI',
    status: 'Shipped',
    year: '2025',
    image: './renders/nusaforge.png',
    telemetryTag: 'PIDI DIGDAYA X SOLO ENTRY · MULTI-MODEL LLM PIPELINE',
    summary:
      'AI-accelerated workspace empowering Indonesian digital freelancers for global service exports—built solo for the PIDI DIGDAYA X Hackathon (Bank Indonesia & OJK).',
    architecture:
      'Next.js edge application orchestrating multi-model LLM scoping, cross-border proposal translation, and automated contract compliance checklists.',
    highlights: [
      'Solo full-stack hackathon build from ideation to deployed prototype',
      'Automates project scoping and client brief structuring for international contracts',
    ],
    stack: ['Next.js', 'TypeScript', 'Multi-Model LLM', 'Edge Functions'],
    arcSide: 'right',
  },
  {
    id: 'kataloji-coffee',
    title: 'Kataloji Coffee',
    category: 'Commercial Brand Web',
    status: 'Client',
    year: '2024–2025',
    image: './renders/client_web.png',
    telemetryTag: 'COMMERCIAL CLIENT · NEXT.JS · SUB-SECOND FCP',
    summary:
      'Custom digital brand portal and menu showcase engineered for Kataloji Coffee with modern editorial typography and mobile-first speed.',
    architecture:
      'Static/edge-cached Next.js + Tailwind architecture with optimized image delivery and clean local SEO schema.',
    highlights: ['Delivered production brand web presence with fast mobile conversion flow'],
    stack: ['Next.js', 'Tailwind CSS', 'TypeScript', 'SEO'],
    arcSide: 'right',
  },
  {
    id: 'kabita-coffee',
    title: 'Kabita Coffee',
    category: 'Commercial Brand Web',
    status: 'Client',
    year: '2024–2025',
    image: './renders/client_web.png',
    telemetryTag: 'COMMERCIAL CLIENT · NEXT.JS · MENU & STORY',
    summary:
      'Bespoke website experience for Kabita Coffee highlighting signature roasts, store locations, and direct customer engagement.',
    architecture:
      'Responsive component design system engineered for effortless menu updates and strong Core Web Vitals.',
    highlights: ['Mobile-first layout tailored for local F&B discovery and ordering'],
    stack: ['Next.js', 'Tailwind CSS', 'Responsive UI'],
    arcSide: 'right',
  },
  {
    id: 'relatives-crewcuts',
    title: 'Relatives & Crew Cuts',
    category: 'Commercial Brand Web',
    status: 'Client',
    year: '2024',
    image: './renders/client_web.png',
    telemetryTag: 'COMMERCIAL SUITE · COFFEE & BARBERSHOP BRANDS',
    summary:
      'Dedicated digital storefronts built for Relatives Coffee and Crew Cuts Barbershop with crisp booking/location flows and cohesive visual identity.',
    architecture:
      'Shared reusable Tailwind token system tuned independently for coffee hospitality and grooming branding.',
    highlights: ['Delivered fast, zero-bloat brand portals ready for social ad traffic'],
    stack: ['Next.js', 'React', 'Tailwind CSS', 'UI Systems'],
    arcSide: 'right',
  },
  {
    id: 'goetheforge-dualsub',
    title: 'GoetheForge & DualSub',
    category: 'EdTech & Desktop Overlay',
    status: 'Shipped',
    year: '2025–2026',
    image: './renders/deutschpintar_quiz.png',
    telemetryTag: 'GOETHE B1/B2 PREP · DUAL-LANGUAGE OVERLAY',
    summary:
      'Pair of personal-turned-public tools: GoetheForge for Goethe-Zertifikat A1–B2 Lesen/Hören/Schreiben/Sprechen readiness, and DualSub for dual-language subtitle immersion.',
    architecture:
      'GoetheForge runs interactive timed mock exams; DualSub renders a low-overhead overlay syncing native and target subtitles.',
    highlights: ['Built directly from Divo’s German B1–B2 certification journey and SRS datasets'],
    stack: ['TypeScript', 'React', 'Desktop Overlay', 'Exam Engine'],
    arcSide: 'right',
  },

  // ================= LEFT ARC: READY-TO-BUILD UMKM & UPWORK BLUEPRINTS =================
  {
    id: 'bp-commerce-3d',
    title: 'OmniCommerce 3D',
    category: '3D Configurator + D2C',
    status: 'Blueprint',
    year: 'Suite',
    image: './renders/commerce_3d.png',
    telemetryTag: 'THREE.JS + BLENDER GLB · STRIPE & MIDTRANS SANDBOX',
    summary:
      'Interactive 3D product configurator & D2C storefront for Jepara furniture, custom packaging, or architectural products with live price calculation.',
    architecture:
      'Next.js storefront embedding React Three Fiber + custom Blender .glb models with material swatches, export RFQ forms, and dual RP/USD pricing.',
    highlights: [
      'Stands out on Upwork ($1,500–$8,000 tier) where few web freelancers also master Blender 3D',
      'Supports Midtrans QRIS/VA locally and Stripe globally',
    ],
    stack: ['Next.js', 'Three.js', 'Blender .glb', 'Stripe', 'Midtrans'],
    arcSide: 'left',
  },
  {
    id: 'bp-qr-order',
    title: 'QR Self-Order & KDS',
    category: 'F&B Table Ordering',
    status: 'Blueprint',
    year: 'Suite',
    image: './renders/cafe_pos.png',
    telemetryTag: 'TABLE QR SCAN · KITCHEN DISPLAY · QRIS SPLIT',
    summary:
      'Contactless table QR menu ordering directly synced to a live Kitchen Display System (KDS) and cashier POS queue.',
    architecture:
      'PWA storefront + Supabase Realtime or Cloudflare Durable Objects pushing order tickets instantaneously to kitchen monitors.',
    highlights: [
      'Cuts waiter bottlenecks during peak hours and boosts average basket size with modifier upsells',
    ],
    stack: ['Next.js PWA', 'Supabase Realtime', 'QRIS / Stripe', 'Thermal Print'],
    arcSide: 'left',
  },
  {
    id: 'bp-ai-crm',
    title: 'AI CS & RAG CRM',
    category: 'n8n + WhatsApp AI',
    status: 'Blueprint',
    year: 'Suite',
    image: './renders/nusaforge.png',
    telemetryTag: '24/7 RAG CHATBOT · KANBAN PIPELINE · N8N FLOWS',
    summary:
      '24/7 AI customer support agent grounded in business PDFs/catalogs that qualifies leads automatically into a visual Kanban CRM.',
    architecture:
      'FastAPI + pgvector RAG retrieval integrated with n8n WhatsApp/Web webhooks and clean human handoff triggers.',
    highlights: [
      'Built for busy Indonesian online stores, clinics, travel agencies, and high-ticket Upwork automation clients',
    ],
    stack: ['Python FastAPI', 'n8n', 'pgvector', 'Next.js', 'WhatsApp API'],
    arcSide: 'left',
  },
  {
    id: 'bp-ocr-nota',
    title: 'AI OCR ScanNota',
    category: 'Receipt & Invoice AI',
    status: 'Blueprint',
    year: 'Suite',
    image: './renders/bg_remover.png',
    telemetryTag: 'RECEIPT / PDF OCR -> EXCEL / ACCOUNTING SYNC',
    summary:
      'Snap supplier receipts or PDF invoices and extract line items, tax, and totals into clean downloadable Excel/accounting ledgers in one click.',
    architecture:
      'Vision/OCR pipeline with confidence verification UI, CSV/XLSX exporter, and duplicate-invoice guardrails.',
    highlights: ['Saves hours of manual finance bookkeeping across F&B, agencies, and corporate reimbursement'],
    stack: ['Python', 'OCR / Vision', 'React', 'XLSX Export'],
    arcSide: 'left',
  },
  {
    id: 'bp-booking-care',
    title: 'Booking & Calendar Sync',
    category: 'Scheduling SaaS',
    status: 'Blueprint',
    year: 'Suite',
    image: './renders/client_web.png',
    telemetryTag: 'REAL-TIME SLOTS · DP CHECKOUT · AUTO REMINDERS',
    summary:
      'Real-time appointment booking engine for clinics, padel courts, barbershops, and consultants with automated reminders and deposit payments.',
    architecture:
      'Overlap-safe PostgreSQL slot locking, Google Calendar / iCal sync, and scheduled WhatsApp/Email reminders.',
    highlights: ['Eliminates double-bookings and reduces customer no-shows'],
    stack: ['Next.js', 'PostgreSQL', 'Stripe / Midtrans', 'n8n Reminders'],
    arcSide: 'left',
  },
  {
    id: 'bp-rental-kos',
    title: 'Kos & Villa Manager',
    category: 'Property & Rental OS',
    status: 'Blueprint',
    year: 'Suite',
    image: './renders/commerce_3d.png',
    telemetryTag: 'ROOM MAP · AUTO BILLING · ICAL / AIRBNB SYNC',
    summary:
      'Property management system tracking room occupancy, automated monthly rent/utility invoices, tenant tickets, and short-term villa calendars.',
    architecture:
      'Floor-plan status board + automated billing cron + iCal two-way synchronization for Airbnb/Booking.com villas.',
    highlights: ['Covers Indonesian kost/kontrakan owners and Bali/global hospitality operators'],
    stack: ['Next.js', 'Supabase', 'iCal Engine', 'WhatsApp Billing'],
    arcSide: 'left',
  },
  {
    id: 'bp-wms-fleet',
    title: 'WMS & Delivery Track',
    category: 'Warehouse & Logistics',
    status: 'Blueprint',
    year: 'Suite',
    image: './renders/lintas_dl.png',
    telemetryTag: 'BARCODE FIFO · SUPPLIER PO · LIVE POD PHOTO',
    summary:
      'Warehouse inventory control with barcode inbound/outbound scanning, FIFO expiry alerts, PDF surat jalan, and driver Proof-of-Delivery photos.',
    architecture:
      'Mobile-ready scanner UI backed by transactional PostgreSQL stock ledgers and courier status tracking.',
    highlights: ['Built for food distributors, wholesale warehouses, and regional couriers'],
    stack: ['Laravel / Next.js', 'PostgreSQL', 'Barcode Scanner', 'PDF Gen'],
    arcSide: 'left',
  },
  {
    id: 'bp-hris-payroll',
    title: 'HRIS GPS & Payroll',
    category: 'Workforce Ops',
    status: 'Blueprint',
    year: 'Suite',
    image: './renders/cafe_pos.png',
    telemetryTag: 'GEOFENCE CHECK-IN · SHIFT ROSTER · PDF PAYSLIP',
    summary:
      'Lightweight HR portal featuring GPS radius + selfie attendance, shift scheduling, leave approvals, and automated monthly PDF payslip calculation.',
    architecture:
      'Haversine geofence check-in verification, multi-tier leave approval state machine, and deterministic payroll export.',
    highlights: ['Tailored for multi-shift cafes, contractors, clinics, and remote SMEs'],
    stack: ['Laravel Filament', 'Next.js PWA', 'Geolocation API', 'PDF Payslips'],
    arcSide: 'left',
  },
  {
    id: 'bp-client-invoice',
    title: 'Client Portal & Invoice',
    category: 'B2B Billing Hub',
    status: 'Blueprint',
    year: 'Suite',
    image: './renders/client_web.png',
    telemetryTag: 'QUOTE -> PDF INVOICE -> RECURRING AR & CASHFLOW',
    summary:
      'Unified B2B client hub converting approved quotes into tax-ready PDF invoices, payment links, milestone tracking, and cashflow reports.',
    architecture:
      'Multi-workspace portal with signed client view tokens, overdue reminders, and Stripe/Xendit webhook reconciliation.',
    highlights: ['Designed for creative agencies, consultants, logistics vendors, and B2B suppliers'],
    stack: ['Next.js', 'TypeScript', 'PostgreSQL', 'Stripe / Xendit'],
    arcSide: 'left',
  },
  {
    id: 'bp-saas-starter',
    title: 'Multi-Tenant SaaS Kit',
    category: 'Startup MVP Core',
    status: 'Blueprint',
    year: 'Suite',
    image: './renders/div_lang.png',
    telemetryTag: 'ORG RBAC · USAGE METERS · WEBHOOKS · API KEYS',
    summary:
      'Production-ready B2B SaaS MVP architecture with team workspaces, role permissions, metered billing quotas, scoped API keys, and super-admin metrics.',
    architecture:
      'Row-Level Security tenant isolation, idempotent Stripe + Xendit subscription webhooks, and usage audit trails.',
    highlights: ['Accelerates Upwork startup MVP launches from months to weeks'],
    stack: ['Next.js', 'Supabase RLS', 'TypeScript', 'Stripe Webhooks'],
    arcSide: 'left',
  },
  {
    id: 'bp-clinic-emr',
    title: 'Clinic EMR & Pharmacy',
    category: 'Healthcare Ops',
    status: 'Blueprint',
    year: 'Suite',
    image: './renders/deutschpintar_bench.png',
    telemetryTag: 'QUEUE · SOAP NOTES · RX -> PHARMACY STOCK',
    summary:
      'Streamlined outpatient clinic & dental EMR connecting patient queues, SOAP clinical notes, prescriptions, pharmacy stock, and cashier billing.',
    architecture:
      'Role-locked medical records with prescription-to-inventory deduction and audit logging.',
    highlights: ['Fits independent clinics, dental practices, aesthetic studios, and veterinary care'],
    stack: ['Laravel / Next.js', 'PostgreSQL', 'RBAC', 'Print Engine'],
    arcSide: 'left',
  },
  {
    id: 'bp-lms-ticketing',
    title: 'LMS & QR Ticketing',
    category: 'EdTech & Events',
    status: 'Blueprint',
    year: 'Suite',
    image: './renders/deutschpintar_cards.png',
    telemetryTag: 'VIDEO MODULES · CERTIFICATES · QR CHECK-IN',
    summary:
      'Course & event portal combining gated video cohorts, automated PDF certificates, unique QR tickets, and anti-duplicate gate scanning.',
    architecture:
      'WebRTC camera QR validation synced with attendee status plus progressive LMS completion tracking.',
    highlights: ['Proven experience from live EdTech deployment at DeutschPintar'],
    stack: ['React / Next.js', 'Cloudflare D1', 'QR Scanner', 'PDF Certs'],
    arcSide: 'left',
  },
];

export const FEATURED_REELS = PROJECTS.filter((p) => p.featured);

export const SERVICES: ServiceItem[] = [
  {
    num: '01',
    title: 'Full-stack web & SaaS platforms',
    summary:
      'Production React, Next.js & TypeScript web apps backed by Cloudflare Workers, Hono, D1 or PostgreSQL—built end-to-end with hardened auth, payment webhooks, and 99+ vitals.',
    relatedIds: ['deutschpintar', 'nusaforge', 'bp-saas-starter', 'bp-client-invoice'],
    previewId: 'deutschpintar',
  },
  {
    num: '02',
    title: 'POS, retail & F&B operations',
    summary:
      'Custom Android Capacitor POS terminals, QR table self-ordering, kitchen display queues, loyalty programs, and real-time multi-branch owner dashboards.',
    relatedIds: ['cafe-management', 'bp-qr-order', 'bp-wms-fleet', 'bp-rental-kos'],
    previewId: 'cafe-management',
  },
  {
    num: '03',
    title: 'Systems, compilers & desktop apps',
    summary:
      'Low-level Rust & DIV language tooling, C11/LLVM native binaries, WSAPoll/epoll HTTP reactors, and Tauri desktop applications engineered with zero memory leaks.',
    relatedIds: ['div-lang', 'div-llmgate', 'div-shortgate', 'lintas-download'],
    previewId: 'div-lang',
  },
  {
    num: '04',
    title: 'AI agents, GPU & workflow automation',
    summary:
      'Local CUDA/ONNX AI pipelines (BiRefNet), multi-model agent orchestration, RAG support chatbots with n8n, and automated receipt/invoice OCR workflows.',
    relatedIds: ['bg-remover-local', 'nusaforge', 'bp-ai-crm', 'bp-ocr-nota'],
    previewId: 'bg-remover-local',
  },
  {
    num: '05',
    title: 'Edge databases & API engineering',
    summary:
      'Normalized schema migrations, SuperMemo-2 scheduling engines, PBKDF2 security hardening, idempotent billing APIs, and thesis-proven thousand-fold SQLite speedups.',
    relatedIds: ['thesis-edge-srs', 'div-shortgate', 'goetheforge-dualsub'],
    previewId: 'thesis-edge-srs',
  },
  {
    num: '06',
    title: '3D web, Blender & interactive games',
    summary:
      'Procedural Blender 5.1 asset pipelines, real-time Three.js configurators, custom GLSL shaders, and multiplayer Godot 4 experiences with proximity voice.',
    relatedIds: ['ronda-bareng', 'bp-commerce-3d', 'showreel-2026'],
    previewId: 'ronda-bareng',
    isExternal: true,
  },
];

export const TIMELINE_CHAPTERS: TimelineChapter[] = [
  {
    index: '01/06',
    year: '2021',
    role: 'Frontend Developer & Graphic Designer',
    org: 'PT. Riska Harry Tour & Travel (Apr 2021 – Sep 2022)',
    summary:
      'Revamped customer-facing travel booking interfaces, responsive design tokens, and brand marketing visuals to lift mobile conversion rates.',
    kind: 'bars',
    metrics: [
      { label: 'UI/UX', pct: 72 },
      { label: 'Frontend', pct: 68 },
      { label: 'Branding', pct: 60 },
    ],
  },
  {
    index: '02/06',
    year: '2023',
    role: 'Full-Stack Developer',
    org: 'PT. Katalis Datesa Prima (Jan 2023 – Jul 2025)',
    summary:
      'Led internal & public web platforms in React, Next.js, Node.js, and PostgreSQL—establishing maintainable APIs and clean end-to-end delivery.',
    kind: 'pipeline',
    pipelineSteps: ['Idea', 'Design', 'Code', 'Release'],
  },
  {
    index: '03/06',
    year: '2025',
    role: 'Independent Architect & Multi-Outlet POS',
    org: '10 Active F&B Outlets + Client Web Ecosystem',
    summary:
      'Shipped cross-platform Capacitor Android POS with Cloudflare Workers + D1 across 10 branches alongside commercial sites for Kataloji, Kabita, Relatives, & Crew Cuts.',
    kind: 'status',
    statusBadge: '10 Active F&B Branches · RBAC Live',
  },
  {
    index: '04/06',
    year: '2025–2026',
    role: 'Production SaaS & BINUS CS Thesis',
    org: 'DeutschPintar + Normalized Edge Storage Research',
    summary:
      'Scaled DeutschPintar to 12,303+ flashcards and proved up to 2,718.26x query speedup and 99.993% write payload reduction across 51 live users.',
    kind: 'split',
    splitLeft: { label: 'Before', value: '1.89 MB JSON Blob' },
    splitRight: { label: 'After', value: 'Normalized D1 · 99.993% ↓' },
  },
  {
    index: '05/06',
    year: '2026',
    role: 'Systems, CUDA AI & 3D Game Builder',
    org: 'DIV Lang v1.1 · BG Remover · Lintas · RONDA BARENG',
    summary:
      'Released MIT-licensed DIV v1.1.0 compiler (314,357 req/s HTTP reactor), local RTX 5070 Ti BiRefNet studio, Tauri download manager, and 3D Godot co-op demo.',
    kind: 'chips',
    chips: ['DIV v1.1 (314K req/s)', 'CUDA BiRefNet (0.797s)', 'Tauri + aria2c', 'Godot + Blender 5.1'],
  },
  {
    index: '06/06',
    year: 'Now',
    role: 'Full-Stack, AI & 3D Systems Engineer',
    org: 'Freelance · Global Upwork · German Ausbildung Track',
    summary:
      'One engineer executing architecture, edge backends, AI automation, and Blender 3D experiences for Indonesian businesses and international clients—while targeting German B2.',
    kind: 'showcase',
  },
];
