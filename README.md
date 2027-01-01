# Jadwal Sholat - PWA Adhan JS

Aplikasi jadwal sholat, arah kiblat, dan kalender Hijriah berbasis Progressive Web App (PWA) menggunakan [adhan-js](https://github.com/lowdisc/adhan-js) untuk perhitungan secara lokal di browser.

## Fitur

### Jadwal Sholat
- Menampilkan 8 waktu: **Imsak** (Subuh - 10 menit), **Subuh**, **Terbit**, **Dhuha** (Terbit + 15 menit), **Dzuhur**, **Ashar**, **Maghrib**, dan **Isya**
- Countdown real-time menuju waktu sholat fardhu berikutnya dengan pembaruan otomatis saat pergantian hari
- Penandaan (*highlight*) otomatis pada baris waktu sholat fardhu berikutnya untuk hari ini
- Navigasi tanggal (hari sebelumnya, berikutnya, dan tombol **Hari Ini**) serta dukungan shortcut URL (`?view=today` dan `?view=tomorrow`)
- Perhitungan lokal menggunakan `adhan-js` dengan metode default Singapura / Kemenag RI (`Singapore`) dan madhab Syafi'i (helper mendukung metode lain seperti Karachi, MWL, Egyptian, Makkah, Dubai, Kuwait, Qatar, Tehran, Turkey, NorthAmerica, MoonsightingCommittee, dan Other)

### Lokasi & Kota
- Pilihan 10 kota besar di Indonesia (default: **Kudus**; pilihan lain: Jakarta, Bandung, Semarang, Yogyakarta, Surabaya, Medan, Makassar, Denpasar, Jayapura)
- Deteksi lokasi otomatis melalui Geolocation API dengan *reverse geocoding* nama kota via BigDataCloud API (fallback ke koordinat jika gagal/offline)
- Penyimpanan lokasi terakhir di `localStorage`

### Arah Kiblat
- Kompas visual dengan jarum penunjuk ke arah Ka'bah beserta sudut derajat dari arah Utara
- Dukungan **sensor kompas lintas platform** (`DeviceOrientationEvent`):
  - **iOS Safari (13+)**: meminta izin sensor secara eksplisit (`DeviceOrientationEvent.requestPermission()`) saat tombol **Aktifkan Kompas** ditekan, membaca `webkitCompassHeading` beserta indikator akurasi kalibrasi (`webkitCompassAccuracy`)
  - **Android Chrome / Browser W3C**: memprioritaskan `deviceorientationabsolute`, dengan fallback ke `deviceorientation` serta kompensasi kemiringan (*tilt*) dan orientasi layar
  - **Panduan langsung**: menampilkan arah hadap HP, instruksi putar kiri/kanan, penanda hijau + getaran singkat (`navigator.vibrate`) saat sudah menghadap Kiblat (±5°), serta penghalusan rotasi agar bebas lonjakan di batas 0°/360°
  - **Fallback otomatis**: kembali ke mode manual jika bukan HTTPS, izin ditolak, browser tidak mendukung, atau data sensor tidak terdeteksi
  - Otomatis menjeda listener sensor saat berpindah tab atau halaman tidak aktif untuk menghemat baterai
- Perhitungan sudut kiblat menggunakan `adhan.Qibla` dengan fallback rumus trigonometri lokal jika pustaka belum termuat

### Kalender Hijriah
- Badge tanggal Hijriah di header dan ringkasan di tab **Hijriah**
- Konversi menggunakan `Intl.DateTimeFormat` kalender Islam (`islamic-umalqura`, `islamic-civil`, `islamic-tbla`, `islamic`) dengan fallback perhitungan matematis lokal
- Daftar hari penting Islam (Puasa Ayyamul Bidh, Awal Ramadhan, Nuzulul Qur'an, Idul Fitri, Puasa Arafah, Idul Adha)

### Tampilan & Navigasi
- Desain *mobile-first* dengan navigasi bawah 3 tab: **Jadwal**, **Kiblat**, dan **Hijriah**
- Tema bawaan Hijau Zamrud (`#0f766e`) dengan dukungan *safe-area inset* untuk perangkat ber-notch
- Banner indikator offline dan notifikasi toast untuk umpan balik aksi pengguna

### Progressive Web App (PWA)
- Dapat diinstal ke perangkat melalui tombol **Install** (`beforeinstallprompt`) dengan fallback panduan instalasi manual jika browser tidak menampilkan prompt otomatis
- Deteksi otomatis mode terinstal (`standalone`, `fullscreen`, `minimal-ui`, iOS `navigator.standalone`) untuk menyembunyikan tombol Install
- Dukungan parameter URL `?reset-install=1` untuk mereset status instalasi di `localStorage`
- Web App Manifest dengan shortcut **Jadwal Hari Ini** (`?view=today`), **Jadwal Besok** (`?view=tomorrow`), ikon SVG (192x192, 512x512, maskable), dan screenshot SVG
- Service Worker (`sw.js`):
  - **Install**: menyimpan aset inti dengan `{ cache: 'reload' }` dan memanggil `skipWaiting()`
  - **Activate**: menghapus cache versi lama dan memanggil `clients.claim()`
  - **Fetch**: strategi *network-first* untuk navigasi HTML, aset kode (`.html`, `.css`, `.js`, `.json`), CDN, dan API (dengan fallback `./index.html` saat navigasi offline); *cache-first* untuk aset statis lain seperti ikon SVG
  - **Sync**: listener `sync` untuk tag `sync-schedule`
- Pembaruan `CACHE_NAME` otomatis berbasis hash SHA-256 aset inti melalui `scripts/update-cache-name.js` dan Git hook `.githooks/pre-commit`

## Struktur file

```
pwa-adhan-js/
├── .githooks/
│   └── pre-commit
├── css/
│   └── style.css
├── icons/
│   ├── icon-192.svg
│   ├── icon-512.svg
│   ├── icon-maskable.svg
│   └── screenshot.svg
├── js/
│   └── app.js
├── scripts/
│   └── update-cache-name.js
├── .gitignore
├── index.html
├── manifest.json
├── README.md
└── sw.js
```

## Cara menjalankan secara lokal

Layani folder ini melalui server lokal (misalnya Laragon):

1. Letakkan folder ini di `C:\laragon\www\pwa-adhan-js`
2. Buka `http://localhost/pwa-adhan-js/` di browser
3. Untuk fitur PWA lengkap (instalasi aplikasi, geolokasi akurat, dan **sensor kompas**), gunakan melalui **HTTPS**

### Parameter URL yang didukung
- `?view=today` — langsung membuka jadwal hari ini
- `?view=tomorrow` — langsung membuka jadwal besok
- `?reset-install=1` — mereset status instalasi aplikasi di `localStorage`

### Otomasi cache Service Worker

Proyek ini menyediakan script Node.js untuk memperbarui `CACHE_NAME` di `sw.js` berdasarkan hash isi seluruh file aset di array `ASSETS` (dengan normalisasi CRLF ke LF untuk file teks):

```bash
node scripts/update-cache-name.js
```

Untuk menjalankannya otomatis setiap kali `git commit`, aktifkan Git hook proyek:

```bash
git config core.hooksPath .githooks
```

## Teknologi

- HTML5, CSS3, Vanilla JavaScript
- [adhan-js](https://github.com/lowdisc/adhan-js) v4.4.6 (via jsDelivr CDN) — perhitungan waktu sholat & arah kiblat
- [BigDataCloud Reverse Geocode API](https://www.bigdatacloud.com/) — konversi koordinat GPS ke nama kota (opsional, dengan fallback koordinat)
- Service Worker + Web App Manifest — PWA
- Node.js — script pembaruan `CACHE_NAME` Service Worker

## Lisensi

MIT
