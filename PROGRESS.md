# PROGRESS — Sound Design Pass (audio.ts + wiring)

Referensi: skhiladze.com `assets/app.js` (Web Audio prosedural): compressor master,
convolver reverb IR prosedural, brown-noise bed + white-noise air bandpass 600Hz,
saw 55Hz lowpass 220 drone, skala A minor pentatonik (MIDI 57,60,64,69,72,76,81),
SFX = noise burst bandpass + blip osc slide + metal partial stack (f, 2.76f, 5.4f) + thump 95→38Hz.

- [ ] Audit audio.ts + wiring App/IntroGate/FullArchive (gap: enabled=false di gate, master 0.28 terlalu pelan, pad D-minor tumpul)
- [ ] Rewrite src/utils/audio.ts: compressor + convolver reverb + voice bus (lp/dry/send), bed ambience baru (brown+air+saw+shimmer+beacon pentatonik), retune semua SFX ke A pentatonik
- [ ] API baru: playGateTuneClick, playModeWhoosh, playFlockArrival, playArchiveDetent; pertahankan semua method lama
- [ ] Wiring App.tsx: tune click sebelum portal warp; flock arrival; mode whoosh; FullArchive detent per item
- [ ] FullArchive.tsx: onTick kirim idx (dial detent)
- [ ] Verifikasi: npm run typecheck + build exit 0; preview 127.0.0.1:4173 HTTP 200; cek console 0 error
- [ ] Commit lokal (TANPA push)
- [ ] Vault: buat 00 - Master Log Portfolio Website.md + update Home + checkpoint (bagian sound)