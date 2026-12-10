# PROGRESS — Sesi 4: Ganti backsound ke komposisi musik (in_progress)

- [ ] audio.ts: field chord/motif/padLp + CHORDS/CHORD_DUR statis
- [ ] startAmbientBed: brown/air diturunkan; sub sine + padBus + padLp; hapus shimmer lama
- [ ] spawnChord + startChordScheduler (lookahead 2.5s, chord 9s crossfade)
- [ ] scheduleMotif pengganti scheduleBeacon (frasa pentatonik 3–4 nada)
- [ ] stopAmbientBed: bersihkan chordTimer/motifTimer/padNodes
- [ ] setMotionEnergy: modulasi padLpRef juga
- [ ] typecheck + build exit 0; headless console 0 error; commit lokal
- [ ] Vault: Master Log sesi 4 + Home + checkpoint git_head

# PROGRESS — Upgrade HRD-Jerman (Batch 1–4) — SELESAI

Goal: `goal-0f5f8a88` COMPLETE. Repo HEAD `54d2ae5` (master, tanpa push).

## Batch 1 — Trust & legal (commit 2f608e6 + chore a385427)
- [x] i18n: cvDownload/clockOverlap/responsePromise/footerLegal ×3 bahasa + polish DE
- [x] src/data/legal.ts: Impressum §5 DDG + DSGVO en/id/de (placeholder alamat jujur)
- [x] src/components/LegalModal.tsx overlay ESC/backdrop
- [x] ContactFinale: dual clock WIB+MEZ, overlap line + promise 24h, tombol CV PDF, link legal bottom bar
- [x] App: state legalOpen + render LegalModal
- [x] CV PDF public/cv/Lebenslauf_Divo_Tarjono_DE.pdf (60.777 B, 2 hal, verifikasi visual pdfium)

## Batch 2 — Substansi
- [x] KPI/metrics per proyek sudah ada di data (metrics?, kpis) — tidak mengarang
- [x] Proof link asli: PENDING input Divo (dicatat di Master Log + checkpoint)

## Batch 3 — Sound & a11y (commit 47797f0)
- [x] audio.ts setMotionEnergy + playSectionShift
- [x] App: scroll velocity → bed brightness (decay 220 ms), whoosh section, prefers-reduced-motion init
- [x] Header nav hover-tick; FullArchive aria-label

## Batch 4 — Performa (commit 54d2ae5)
- [x] React.lazy HeroVault/HeroWorkFlock/WorkAboutFlock; initial JS gzip 162,6 → 127,6 kB

## Akhir
- [x] typecheck+build exit 0 (3×); preview HTTP 200 bundle index-DDG3jBec.js; headless console 0 error, DOM 24.866 char
- [x] Vault: Master Log sesi 3 + Home scorecard ~98% + checkpoint git_head 54d2ae5
- [x] Laporan akhir jujur (pending: mix audio butuh telinga Divo; alamat Impressum + URL profil asli)