/* ============================================
   Jadwal Sholat PWA - Aplikasi JavaScript
   Menggunakan adhan-js untuk perhitungan waktu sholat
   ============================================ */

'use strict';

// ============================================
// Konfigurasi
// ============================================

const CONFIG = {
  defaultMethod: 'karachi',
  defaultLat: -6.8,
  defaultLng: 110.833,
  defaultLocation: 'Kudus, Indonesia',
  storageLocationKey: 'jadwal-sholat-location',
  storageInstalledKey: 'jadwal-sholat-installed'
};

// ============================================
// State
// ============================================

const state = {
  currentDate: new Date(),
  latitude: CONFIG.defaultLat,
  longitude: CONFIG.defaultLng,
  locationName: CONFIG.defaultLocation,
  prayerTimes: null,
  deferredPrompt: null,
  isLoading: false
};

// ============================================
// Elemen DOM
// ============================================

const elements = {
  btnInstall: document.getElementById('btnInstall'),
  btnLocate: document.getElementById('btnLocate'),
  btnPrev: document.getElementById('btnPrev'),
  btnNext: document.getElementById('btnNext'),
  locationName: document.getElementById('locationName'),
  dateGregorian: document.getElementById('dateGregorian'),
  dateHijri: document.getElementById('dateHijri'),
  scheduleList: document.getElementById('scheduleList'),
  offlineStatus: document.getElementById('offlineStatus'),
  toast: document.getElementById('toast')
};

// ============================================
// Ikon untuk setiap waktu sholat (SVG inline)
// ============================================

const PRAYER_ICONS = {
  imsak: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3a9 9 0 100 18 9 9 0 000-18z" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 7v5l3 3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  fajr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v4M5 8l3 3M19 8l-3 3M4 14h16M6 18h12" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="10" r="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  sunrise: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v4M5 8l3 3M19 8l-3 3M4 14h16M6 18h12" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="10" r="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  dhuha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  dhuhr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v4M5 8l3 3M19 8l-3 3M4 14h16M6 18h12" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="10" r="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  asr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v4M5 8l3 3M19 8l-3 3M4 14h16M6 18h12" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="10" r="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  maghrib: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v4M5 8l3 3M19 8l-3 3M4 14h16M6 18h12" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="10" r="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  isha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3a9 9 0 100 18 9 9 0 000-18z" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 7v5l3 3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  midnight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 6v6l4 2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};

const PRAYER_NAMES = {
  imsak: 'Imsak',
  fajr: 'Subuh',
  sunrise: 'Terbit',
  dhuha: 'Dhuha',
  dhuhr: 'Dzuhur',
  asr: 'Ashar',
  maghrib: 'Maghrib',
  isha: 'Isya',
  midnight: 'Tengah Malam'
};

const PRAYER_ORDER = ['imsak', 'fajr', 'sunrise', 'dhuha', 'dhuhr', 'asr', 'maghrib', 'isha'];

// ============================================
// Utilitas
// ============================================

function formatDate(date) {
  const options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
  return date.toLocaleDateString('id-ID', options);
}

function formatTime(date) {
  return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.hidden = false;
  setTimeout(() => {
    elements.toast.hidden = true;
  }, 3000);
}

function setOfflineStatus(isOffline) {
  elements.offlineStatus.hidden = !isOffline;
}

// ============================================
// Fungsi untuk mendapatkan parameter perhitungan
// ============================================

function getCalculationMethod(methodName) {
  const methods = {
    'karachi': adhan.CalculationMethod.Karachi(),
    'mwl': adhan.CalculationMethod.MuslimWorldLeague(),
    'egyptian': adhan.CalculationMethod.Egyptian(),
    'makkah': adhan.CalculationMethod.UmmAlQura(),
    'dubai': adhan.CalculationMethod.Dubai(),
    'kuwait': adhan.CalculationMethod.Kuwait(),
    'qatar': adhan.CalculationMethod.Qatar(),
    'singapore': adhan.CalculationMethod.Singapore(),
    'tehran': adhan.CalculationMethod.Tehran(),
    'turkey': adhan.CalculationMethod.Turkey(),
    'northamerica': adhan.CalculationMethod.NorthAmerica(),
    'moonsighting': adhan.CalculationMethod.MoonsightingCommittee(),
    'other': adhan.CalculationMethod.Other()
  };
  return methods[methodName] || methods['karachi'];
}

// ============================================
// Fungsi untuk memuat jadwal sholat menggunakan adhan-js
// ============================================

function loadSchedule() {
  try {
    const coords = new adhan.Coordinates(state.latitude, state.longitude);
    const date = new Date(state.currentDate);
    const params = getCalculationMethod(CONFIG.defaultMethod);

    const prayerTimes = new adhan.PrayerTimes(coords, date, params);
    state.prayerTimes = prayerTimes;

    renderSchedule();
    highlightNextPrayer();
  } catch (error) {
    console.error('Error menghitung jadwal sholat:', error);
    showToast('Gagal menghitung jadwal sholat');
  }
}

// ============================================
// Render jadwal sholat ke DOM
// ============================================

function renderSchedule() {
  if (!state.prayerTimes) return;

  elements.scheduleList.innerHTML = '';

  const pt = state.prayerTimes;

  // adhan-js provides: fajr, sunrise, dhuhr, asr, maghrib, isha, sunset
  // Calculate imsak (10 min before fajr) and dhuha (15 min after sunrise)
  const imsak = new Date(pt.fajr.getTime() - 10 * 60 * 1000);
  const dhuha = new Date(pt.sunrise.getTime() + 15 * 60 * 1000);

  const times = [
    { key: 'imsak', time: imsak },
    { key: 'fajr', time: pt.fajr },
    { key: 'sunrise', time: pt.sunrise },
    { key: 'dhuha', time: dhuha },
    { key: 'dhuhr', time: pt.dhuhr },
    { key: 'asr', time: pt.asr },
    { key: 'maghrib', time: pt.maghrib },
    { key: 'isha', time: pt.isha }
  ];

  times.forEach((item, index) => {
    const el = document.createElement('div');
    el.className = `schedule-item${index === 0 ? ' next' : ''}`;
    el.innerHTML = `
      <div class="schedule-icon">${PRAYER_ICONS[item.key]}</div>
      <div class="schedule-name">${PRAYER_NAMES[item.key]}</div>
      <div class="schedule-time">${formatTime(item.time)}</div>
    `;
    elements.scheduleList.appendChild(el);
  });

  const items = elements.scheduleList.querySelectorAll('.schedule-item');
  items.forEach((item, i) => {
    item.style.animation = 'none';
    item.offsetHeight;
    item.style.animation = null;
    item.style.animationDelay = `${0.05 + i * 0.05}s`;
  });
}

// ============================================
// Highlight waktu sholat berikutnya
// ============================================

function highlightNextPrayer() {
  if (!state.prayerTimes) return;

  const now = new Date();
  const items = elements.scheduleList.querySelectorAll('.schedule-item');

  items.forEach(item => item.classList.remove('next'));

  const pt = state.prayerTimes;
  const imsak = new Date(pt.fajr.getTime() - 10 * 60 * 1000);
  const dhuha = new Date(pt.sunrise.getTime() + 15 * 60 * 1000);

  const times = [
    imsak,
    pt.fajr,
    pt.sunrise,
    dhuha,
    pt.dhuhr,
    pt.asr,
    pt.maghrib,
    pt.isha
  ];

  let nextIndex = -1;
  for (let i = 0; i < times.length; i++) {
    if (times[i] > now) {
      nextIndex = i;
      break;
    }
  }

  if (nextIndex === -1) {
    nextIndex = 0;
  }

  if (items[nextIndex]) {
    items[nextIndex].classList.add('next');
  }
}

// ============================================
// Navigasi tanggal
// ============================================

function changeDate(delta) {
  state.currentDate = new Date(state.currentDate);
  state.currentDate.setDate(state.currentDate.getDate() + delta);
  updateDateDisplay();
  loadSchedule();
}

// ============================================
// Perbarui tampilan tanggal
// ============================================

function updateDateDisplay() {
  elements.dateGregorian.textContent = formatDate(state.currentDate);
  const hijriDate = getHijriDate(state.currentDate);
  elements.dateHijri.textContent = hijriDate;
}

// Konversi Gregorian ke Hijri (approximasi sederhana)
function getHijriDate(gregorianDate) {
  const gregorianEpoch = new Date(gregorianDate.getFullYear(), gregorianDate.getMonth(), gregorianDate.getDate()).getTime();
  const hijriStart = new Date(622, 6, 16).getTime();
  const diffDays = Math.floor((gregorianEpoch - hijriStart) / (1000 * 60 * 60 * 24));
  const hijriYear = Math.floor(diffDays / 354.367) + 1;
  const remainingDays = diffDays % 354.367;
  const hijriMonth = Math.floor(remainingDays / 29.53) + 1;
  const hijriDay = Math.floor(remainingDays % 29.53) + 1;

  const monthNames = ['Muharram', 'Safar', 'Rabi\'ul Awwal', 'Rabi\'ul Akhir',
    'Jumadil Awwal', 'Jumadil Akhir', 'Rajab', 'Sya\'ban',
    'Ramadan', 'Syawal', 'Dzulqaidah', 'Dzulhijjah'];

  return `${hijriDay} ${monthNames[hijriMonth - 1] || 'Muharram'} ${hijriYear} H`;
}

// ============================================
// Geolokasi
// ============================================

function getLocation() {
  if (!navigator.geolocation) {
    showToast('Geolokasi tidak didukung oleh browser ini');
    return;
  }

  elements.btnLocate.disabled = true;
  elements.btnLocate.style.opacity = '0.6';

  navigator.geolocation.getCurrentPosition(
    (position) => {
      state.latitude = position.coords.latitude;
      state.longitude = position.coords.longitude;

      fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${state.latitude}&longitude=${state.longitude}&localityLanguage=id`)
        .then((response) => response.json())
        .then((data) => {
          if (data.city) {
            state.locationName = `${data.city}, ${data.countryName || 'Indonesia'}`;
          } else if (data.locality) {
            state.locationName = `${data.locality}, ${data.countryName || 'Indonesia'}`;
          } else {
            state.locationName = `${state.latitude.toFixed(4)}, ${state.longitude.toFixed(4)}`;
          }
          elements.locationName.textContent = state.locationName;
          saveLocation();
          loadSchedule();
        })
        .catch(() => {
          state.locationName = `${state.latitude.toFixed(4)}, ${state.longitude.toFixed(4)}`;
          elements.locationName.textContent = state.locationName;
          saveLocation();
          loadSchedule();
        });

      elements.btnLocate.disabled = false;
      elements.btnLocate.style.opacity = '1';
      showToast('Lokasi diperbarui');
    },
    (error) => {
      console.error('Error geolokasi:', error);
      showToast('Gagal mendapatkan lokasi');
      elements.btnLocate.disabled = false;
      elements.btnLocate.style.opacity = '1';
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  );
}

// ============================================
// Simpan & muat lokasi
// ============================================

function saveLocation() {
  const locationData = {
    lat: state.latitude,
    lng: state.longitude,
    name: state.locationName
  };
  localStorage.setItem(CONFIG.storageLocationKey, JSON.stringify(locationData));
}

function loadSavedLocation() {
  const saved = localStorage.getItem(CONFIG.storageLocationKey);
  if (saved) {
    try {
      const loc = JSON.parse(saved);
      state.latitude = loc.lat;
      state.longitude = loc.lng;
      state.locationName = loc.name || CONFIG.defaultLocation;
    } catch (error) {
      console.error('Error parsing saved location:', error);
    }
  }
}

// ============================================
// Install PWA
// ============================================

function isSecureContext() {
  return (
    location.protocol === 'https:' ||
    location.hostname === 'localhost' ||
    location.hostname === '127.0.0.1' ||
    location.hostname === '::1'
  );
}

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    window.navigator.standalone === true;
}

function isAppInstalled() {
  return localStorage.getItem(CONFIG.storageInstalledKey) === 'true';
}

function hideInstallButton() {
  if (elements.btnInstall) {
    elements.btnInstall.hidden = true;
    elements.btnInstall.style.display = 'none';
  }
}

function showInstallButton() {
  if (elements.btnInstall) {
    elements.btnInstall.hidden = false;
    elements.btnInstall.style.display = 'flex';
  }
}

function setupInstallPrompt() {
  // Install PWA hanya tersedia di koneksi aman (HTTPS) atau localhost
  if (!isSecureContext()) {
    hideInstallButton();
    showToast('Install PWA hanya tersedia di HTTPS atau localhost');
    return;
  }

  if (isStandalone() || isAppInstalled()) {
    hideInstallButton();
    return;
  }

  const displayModeQuery = window.matchMedia('(display-mode: standalone)');
  const handleDisplayModeChange = (e) => {
    if (e.matches) {
      hideInstallButton();
    }
  };
  displayModeQuery.addEventListener('change', handleDisplayModeChange);

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    state.deferredPrompt = event;
    if (!isStandalone() && elements.btnInstall) {
      showInstallButton();
    }
  });

  if (elements.btnInstall) {
    elements.btnInstall.addEventListener('click', async () => {
      if (!state.deferredPrompt) {
        showToast('Fitur install tidak tersedia saat ini. Coba buka ulang aplikasi.');
        return;
      }

      try {
        state.deferredPrompt.prompt();
        const { outcome } = await state.deferredPrompt.userChoice;
        console.log('Install outcome:', outcome);

        if (outcome === 'accepted') {
          showToast('Aplikasi berhasil diinstal');
        } else {
          showToast('Installasi dibatalkan');
        }
      } catch (error) {
        console.error('Error saat install:', error);
        showToast('Gagal memulai instalasi');
      }

      state.deferredPrompt = null;
      hideInstallButton();
    });
  }

  window.addEventListener('appinstalled', () => {
    localStorage.setItem(CONFIG.storageInstalledKey, 'true');
    showToast('Aplikasi telah diinstal');
    hideInstallButton();
  });
}

// ============================================
// Service Worker
// ============================================

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js')
        .then((registration) => {
          console.log('Service Worker terdaftar:', registration.scope);
        })
        .catch((error) => {
          console.error('Service Worker gagal:', error);
        });
    });

    window.addEventListener('online', () => {
      setOfflineStatus(false);
      showToast('Kembali online');
      loadSchedule();
    });

    window.addEventListener('offline', () => {
      setOfflineStatus(true);
      showToast('Anda sedang offline');
    });
  }
}

// ============================================
// Inisialisasi
// ============================================

function init() {
  loadSavedLocation();

  if (elements.locationName) {
    elements.locationName.textContent = state.locationName;
  }

  if (elements.btnPrev) {
    elements.btnPrev.addEventListener('click', () => changeDate(-1));
  }
  if (elements.btnNext) {
    elements.btnNext.addEventListener('click', () => changeDate(1));
  }
  if (elements.btnLocate) {
    elements.btnLocate.addEventListener('click', getLocation);
  }

  updateDateDisplay();
  setupInstallPrompt();
  registerServiceWorker();
  loadSchedule();

  setInterval(highlightNextPrayer, 60000);
}

document.addEventListener('DOMContentLoaded', init);