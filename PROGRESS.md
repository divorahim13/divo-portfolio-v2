# PROGRESS — Upgrade HRD-Jerman (Batch 1–4)

Goal: `goal-0f5f8a88`. Repo: divo-portfolio-v2 (master, HEAD awal `4077ea1`). Tanpa push.

## Batch 1 — Trust & legal
- [x] i18n: cvDownload, clockOverlap, responsePromise, footerLegal (en/id/de) + polish DE (fullIntroSub, writeCta)
- [x] src/data/legal.ts: Impressum (§5 DDG, placeholder alamat jujur) + DSGVO (no cookies/tracking) en/id/de
- [ ] src/components/LegalModal.tsx: overlay ESC/scroll
- [ ] ContactFinale: dual clock WIB+MEZ, baris overlap+response promise, tombol CV PDF, link legal di bottom bar
- [ ] App: state legalOpen + render LegalModal + prop onOpenLegal
- [ ] CV PDF: cv-src/Lebenslauf.html (data nyata PROFILE+TIMELINE_CHAPTERS) → Edge headless --print-to-pdf → public/cv/Lebenslauf_Divo_Tarjono_DE.pdf
- [ ] typecheck+build exit 0; commit batch 1

## Batch 2 — Substansi
- [ ] KPI/metrics per proyek sudah ada (metrics?, kpis di projects.ts) — catat di Master Log
- [ ] Proof link (XING/freelancermap/LinkedIn asli): PENDING input Divo — catat, jangan karang

## Batch 3 — Sound & a11y
- [ ] audio.ts: setMotionEnergy(v) modulasi brightness bed; playSectionShift(dir)
- [ ] App: scroll velocity → setMotionEnergy (decay idle); whoosh per ganti section; motionEnabled init dari prefers-reduced-motion
- [ ] Header nav hover tick; FullArchive aria-label (anti scramble); focus-visible cek
- [ ] typecheck+build; commit batch 3

## Batch 4 — Performa
- [ ] React.lazy + Suspense untuk HeroVault, HeroWorkFlock, WorkAboutFlock (Three.js berat)
- [ ] typecheck+build; commit batch 4

## Akhir
- [ ] Preview 200 + headless console 0 error
- [ ] Vault: Master Log entri baru + Home scorecard + checkpoint git_head
- [ ] Laporan akhir jujur (termasuk item pending input Divo)