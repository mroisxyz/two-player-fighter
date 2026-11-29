# HANDOFF — VOLT // ANVIL polish
Status: Tahap 1 (audit) selesai, 0% kode diubah. Commit awal sesi: bed3077. Submission sebelumnya: 01a227a2-0102-7760-acac-4558c0ecc89d (diterima, check 14/0, blind round 18:00Z).

<!-- Revision 1: status dan submission sebelumnya dicatat apa adanya dari hasil audit Tahap 1. -->

## Audit (29 Nov, CDP port 9222, server 8109)
- Game online/offline: canvas 1280x480, phase title -> intro -> fight -> ko. FPS 60,2. **0 console error asli**.
- AI aktif default; tombol P mematikan AI. Kontrol P1 A/D/W/S + F G H R T Y; P2 Arrow + 1-6. Uji tombol bersamaan: P1 x 430->597 dan P2 x 807->639, tidak konflik.
- Serangan: melee F/1 menurunkan HP 100->95 dan meter naik; overload Y dengan meter 100 -> KO (hp 0). Timer 3600 -> 3475.
- Move: 6 per karakter (jab/heavy/sweep/projectile/dash/special), block via S/Down, combo scaling dan overload di combat.js/moves.js.
- Struktur: 11 modul JS (ai, audio, combat, effects, fighter, hud, input, main, moves, shots, stage), 4 screenshot 1280x480 (51.693-65.826 B), vendor makefun-game.ts utuh.

## Selesai
- Audit tanpa mengubah kode;

## Belum selesai (urutan prioritas)
1. Tahap 2: perbaiki bug round/KO/restart bila ada; pastikan rematch & menu.
2. Tahap 3: perbesar sprite & HUD, efek aksi terlihat di screenshot diam.
3. Tahap 4-5: identitas karakter, overload dramatis, juice/audio.
4. Tahap 6-7: struktur source, README, screenshot final, bundle+submit oleh top-level agent.

## Bug diketahui

<!-- Revision 2: daftar bug sengaja kosong agar audit lanjutan tidak terpengaruh oleh dugaan. -->
- Belum ada bug fungsional dari audit; perlu uji restart setelah KO dan tombol mute.

## Keputusan desain
- Jangan menulis ulang game; perbaiki bertahap tiap tahap + jalankan game + cek console/FPS.
- Bundle/submit WAJIB top-level agent; sertakan parent/notes bila perlu.

## Cara menjalankan
python -m http.server 8109 --bind 127.0.0.1 --directory game ; buka http://127.0.0.1:8109/ ; CDP 9222 ; audit %TEMP%\audit_fight.mjs + audit_fight2.mjs.

## Langkah berikutnya
1. Uji restart setelah KO.
2. Tahap 3: perbesar sprite/HUD.
3. Commit checkpoint tiap tahap.
