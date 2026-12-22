# Year End Party — Puncak 2026

Website acara Year End Party di villa Rumah Pun Pun, Megamendung, Bogor (31 Des 2026 – 2 Jan 2027).

**Website:** https://keviinss.github.io/year-end-party/

## Fitur

- Countdown otomatis: menuju keberangkatan → menuju tahun baru 2027 → sisa acara
- Rundown 3 hari, acara yang sedang berlangsung ditandai otomatis saat hari H
- Daftar peserta + pembagi wasit tiap game (semua main sendiri-sendiri cari poin)
- Daftar games, roda pemilih game, dan game Spelling kata (11 ronde, 5 vs 5, wasit giliran)
- Tebak lagu: bank 75 lagu (Indonesia + barat), tiap game diacak 50 lagu selang-seling Indo/barat, judul+penyanyi +2 / judul +1 / salah -1, poin paling kecil joget sendirian
- Buzzer HP (buzz.html): scan QR di monitor, tap ✋ dari HP, yang duluan dapet 10 detik jawab (lewat broker MQTT publik HiveMQ)
- Estafet sedotan 11 ronde (1 wasit giliran, 5 vs 5): tim diacak tiap ronde, poin per orang, 4 terbawah kena hukuman joget berpasangan (tim dibagi serata mungkin, undian pakai crypto)
- Siapa Pintar: kuis 50 soal campur kategori (bank 159 soal terenkripsi, kebuka pakai password host), jawab A/B/C/D dari HP (kuis.html), gampang +1 / sedang +2 / susah +4 / salah -1, pindah tab = semua dibekukan & jawaban hangus
- Spelling kata: duel 5 vs 5 tiap ronde (11 ronde, wasit giliran), opsional 1 HP wasit (wasit.html) buat lihat kata + huruf per orang & nilai Bener / Salah dari HP
- Mode TV (tombol 📺 di navbar): jam, acara sekarang & berikutnya, hitung mundur ke 2027, skor — buat Smart TV villa
- Mode malam tahun baru: 10 detik sebelum 00.00 WIB layar hitung mundur + kembang api muncul otomatis. Tes kapan aja lewat `?ny` di URL atau tombol tes di Mode TV
- Iuran Rp900rb/orang (11 orang) dicicil 3x (Oktober, November, Desember)
- Lokasi villa + link Google Maps
- Checklist barang bawaan (tersimpan di browser masing-masing)

## Struktur

```
index.html      # struktur halaman (HTML)
css/style.css   # semua styling
js/main.js      # semua logika & data
js/live.js      # mode TV, mode tahun baru
js/tebak.js     # game tebak lagu
js/sky.js       # background langit animasi
favicon.svg     # ikon tab
og.png          # gambar preview saat link dibagikan (WhatsApp, dll)
```

Tidak perlu build atau install apa pun. Cukup buka `index.html` di browser.

## Edit data

Semua data ada di `js/main.js`:

| Yang mau diubah | Cari konstanta |
| --- | --- |
| Nama peserta | `PEOPLE` |
| Rundown | `DAYS` |
| Games | `GAMES` |
| Checklist bawaan | `ITEMS` |
| Waktu countdown (WIB) | `START`, `NY`, `END` |
| Iuran per orang | `FEE` |

## Deploy

Website di-host di GitHub Pages dari branch `main`, folder `/ (root)`. Setiap `git push` ke `main` otomatis meng-update https://keviinss.github.io/year-end-party/ dalam 1–2 menit.

Status deploy bisa dilihat di tab **Actions** repo (workflow *pages build and deployment*).
