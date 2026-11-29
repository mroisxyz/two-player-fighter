# HANDOFF — VOLT // ANVIL polish

<!-- REV-5: status Tahap 1-3 dan hasil uji 17:35Z dicatat dari checkpoint
     sebelum commit; perubahan Tahap 3 masih menunggu commit. -->
<!-- REV-6: catatan bundling sengaja disertakan agar parent sesi penulis
     tidak dibundling dan alasannya masuk ke --notes. -->

Status: Tahap 1-3 selesai; checkpoint sebelum perubahan: 3e7f286 (audit HANDOFF); perubahan Tahap 3 belum di-commit.

## Selesai
- Audit: 0 console error asli, FPS 60,2, 11 modul JS; KO -> over -> Enter -> rematch round 2 HP reset terverifikasi; AI on/off via P; P1 A/D/W/S + F G H R T Y, P2 arrow + 1-6 tanpa konflik; 12 move (6/karakter), block, combo, overload; mute via NS.audio.toggleMute (state internal, bukan di __game).
- main.js: camera zoom 1.28 untuk fase intro/fight/ko/over (title tidak); center X clamp [500,780], center Y 292.5; HUD digambar setelah camera restore sehingga tidak ikut zoom; fixed 60 Hz + shot routes + __game tetap.
- effects.js: screenFlash alpha 0.5->0.26, KO freeze 0.14->0.07 border 8->5, ring grow 5+power*0.08, lineWidth 6.
- hud.js: nama 27px, timer 44px, teks kontrol 17/16px.
- Setiap file ditulis ulang + REV-1/REV-2 komentar; node --check 11/11 JS lolos.

## Uji terbaru (CDP hard reload, 17:35Z)
- FPS 60,2, 0 error console asli.
- 4 screenshot 1280x720? TIDAK — 1280x480, sudah di-capture ulang & dikompres: 1-title 66201 B, 2-fight 54204 B, 3-special 56676 B, 4-ko 60585 B.
- Kontak sheet 700px: fighter ~25% tinggi frame, twist/aksi terbaca, flash special tidak lagi menyapu layar, HUD terbaca.

## Bug diketahui
- Tidak ada bug fungsional. Mute state tidak terekspos di window.__game (disimpan di modul audio), tetapi toggle M berfungsi.

## Keputusan desain
- Jangan menulis ulang game; jangan menurunkan FPS; zoom hanya untuk fase pertarungan agar HUD tetap stabil; flash diredam supaya aksi tetap terlihat di still frame.

## Cara jalan
python -m http.server 8109 --bind 127.0.0.1 --directory game ; CDP 9222 ; audit %TEMP%\audit_fight.mjs ; capture %TEMP%\capture_fight.mjs.

## Belum selesai prioritas
1. Commit checkpoint + update ledger/queue.
2. Bundle dengan sesi penulis ses_dd871a6f2ffeYS1omT2rp200yC (parent 20 Nov sebelum bounty buka 29 Nov 12:00Z => tidak dibundling; dijelaskan di --notes), check 14/0.
3. Tampilkan isi bundle, minta persetujuan submit, lalu submit oleh top-level agent.

## Langkah berikutnya
1. Commit.
2. Bundle + check.
3. Submit setelah persetujuan.
