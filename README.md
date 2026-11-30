# Jadwal Sholat - PWA Adhan JS

Aplikasi jadwal sholat dan imsakiah untuk Android mobile, dibangun sebagai Progressive Web App (PWA) menggunakan [adhan-js](https://github.com/lowdisc/adhan-js) untuk perhitungan waktu sholat secara lokal di browser.

## Fitur

- Menampilkan jadwal sholat (Imsak, Subuh, Terbit, Dhuha, Dzuhur, Ashar, Maghrib, Isya)
- Perhitungan waktu sholat menggunakan adhan-js (berjalan lokal, tidak perlu server backend)
- Deteksi lokasi otomatis melalui Geolokasi API
- Navigasi tanggal (hari sebelumnya / berikutnya) dengan konversi Hijriah
- PWA: dapat diinstal sebagai aplikasi native di Android, bekerja offline dengan Service Worker
- Dukungan berbagai metode perhitungan (Karachi, MWL, Egyptian, Makkah, dll.)
- Desain mobile-first, dark mode, dan ringan

## Struktur file

```
pwa-adhan-js/
├── index.html
├── manifest.json
├── sw.js
├── css/
│   └── style.css
├── js/
│   └── app.js
├── icons/
│   ├── icon-192.svg
│   ├── icon-512.svg
│   ├── icon-maskable.svg
│   └── screenshot.svg
├── .gitignore
└── README.md
```

## Cara menjalankan secara lokal

Cukup buka file `index.html` di browser, atau layani melalui server lokal (mis. Laragon):

1. Letakkan folder ini di `C:\laragon\www\pwa-adhan-js`
2. Buka `http://localhost/pwa-adhan-js/` di browser
3. Untuk fitur PWA lengkap, gunakan melalui HTTPS (diperlukan untuk instalasi aplikasi)

## Teknologi

- HTML5, CSS3, Vanilla JavaScript
- [adhan-js](https://github.com/lowdisc/adhan-js) — perhitungan waktu sholat
- Service Worker + Web App Manifest — PWA

## Lisensi

MIT
