# Year End Party & Reunian — Puncak 2026

Website acara Year End Party & Reunian di villa Rumah Pun Pun, Megamendung, Bogor (31 Des 2026 – 2 Jan 2027).

**Website:** https://keviinss.github.io/year-end-party/

## Fitur

- Countdown otomatis: menuju keberangkatan → menuju tahun baru 2027 → sisa acara
- Rundown 3 hari, acara yang sedang berlangsung ditandai otomatis saat hari H
- Daftar peserta + pengacak tim (4 vs 4 + 1 wasit + 1 dokumentasi, dengan animasi acak)
- Daftar games, roda pemilih game, dan pembagi peran Werewolf
- Iuran Rp900rb/orang (10 orang) dicicil 3x (Oktober, November, Desember)
- Lokasi villa + link Google Maps
- Checklist barang bawaan (tersimpan di browser masing-masing)

## Struktur

```
index.html      # struktur halaman (HTML)
css/style.css   # semua styling
js/main.js      # semua logika & data
favicon.svg     # ikon tab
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
