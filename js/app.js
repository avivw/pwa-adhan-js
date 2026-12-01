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

/**
 * Fungsi untuk memeriksa apakah PWA bisa diinstal
 * @returns {Object} { available: boolean, deferredPrompt: Event }
 */
function checkInstallAvailability() {
  // Cek apakah beforeinstallprompt event tersedia
  let deferredPrompt = null;

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
  });

  // Trigger the event manually if not fired yet (some browsers need user interaction)
  const triggerInstallEvent = () => {
    const event = new Event('beforeinstallprompt', { bubbles: true });
    window.dispatchEvent(event);
    return event;
  };

  return {
    available: false, // Will be set when event fires
    deferredPrompt: null
  };
}

function setupInstallPrompt() {
  // Reset status instalasi jika ada parameter ?reset-install=1
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('reset-install') === '1') {
    localStorage.removeItem(CONFIG.storageInstalledKey);
    showToast('Status instalasi direset. Silakan muat ulang halaman.');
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

  // Listen for beforeinstallprompt event
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    state.deferredPrompt = event;
    console.log('beforeinstallprompt event fired', event);
    if (!isStandalone() && elements.btnInstall) {
      showInstallButton();
    }
  });

  // Fallback: cek availability dan tetapkan tombol install jika event tersedia
  const availability = checkInstallAvailability();

  if (elements.btnInstall) {
    elements.btnInstall.addEventListener('click', async () => {
      // Gunakan deferredPrompt dari state jika tersedia
      if (state.deferredPrompt) {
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
      } else {
        // Fallback: tampilkan instruksi manual install
        showToast('Fitur install tidak tersedia secara otomatis.');
        showManualInstallInstructions();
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

/**
 * Menampilkan instruksi instalasi manual untuk pengguna
 */
function showManualInstallInstructions() {
  // Buat toast custom dengan instruksi
  const toast = document.getElementById('toast');
  if (toast) {
    toast.innerHTML = `
      <strong>Instal Aplikasi</strong><br>
      1. Klik tombol <kbd>...</kbd> atau <kbd>Menu</kbd> di browser<br>
      2. Pilih "Install Jadwal Sholat" atau "Add to Home Screen"<br>
      3. Konfirmasi instalasi
    `;
    toast.hidden = false;
    setTimeout(() => {
      toast.hidden = true;
    }, 8000);
  }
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