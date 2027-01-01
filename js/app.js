/* ============================================
   Jadwal Sholat PWA - Aplikasi JavaScript
   Layout mengikuti layout-sample/layout.html
   Menggunakan adhan-js untuk perhitungan lokal
   ============================================ */

'use strict';

// ============================================
// Konfigurasi & Data Statis
// ============================================

const CONFIG = {
  defaultMethod: 'singapore',
  storageLocationKey: 'jadwal-sholat-location',
  storageInstalledKey: 'jadwal-sholat-installed',
  storageHabitsKey: 'habits',
  storageTasbihKey: 'tasbih',
  storageThemeKey: 'theme'
};

const CITIES = [
  { name: 'Kudus', lat: -6.8048, lon: 110.8405 },
  { name: 'Jakarta', lat: -6.2088, lon: 106.8456 },
  { name: 'Bandung', lat: -6.9175, lon: 107.6191 },
  { name: 'Semarang', lat: -6.9667, lon: 110.4167 },
  { name: 'Yogyakarta', lat: -7.7956, lon: 110.3695 },
  { name: 'Surabaya', lat: -7.2575, lon: 112.7521 },
  { name: 'Medan', lat: 3.5952, lon: 98.6722 },
  { name: 'Makassar', lat: -5.1477, lon: 119.4327 },
  { name: 'Denpasar', lat: -8.6705, lon: 115.2126 },
  { name: 'Jayapura', lat: -2.5916, lon: 140.6690 }
];

const PRAYER_NAMES = {
  imsak: 'Imsak',
  fajr: 'Subuh',
  sunrise: 'Terbit',
  dhuha: 'Dhuha',
  dhuhr: 'Dzuhur',
  asr: 'Ashar',
  maghrib: 'Maghrib',
  isha: 'Isya'
};

const HIJRI_MONTHS = [
  'Muharram',
  'Safar',
  "Rabi'ul Awal",
  "Rabi'ul Akhir",
  'Jumadil Awal',
  'Jumadil Akhir',
  'Rajab',
  "Sya'ban",
  'Ramadhan',
  'Syawal',
  "Dzulqa'dah",
  'Dzulhijjah'
];

const FARDHU_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

const HABITS = [
  'Sholat Dhuha',
  "Tilawah Al-Qur'an",
  'Dzikir Pagi & Petang',
  'Sholat Rawatib',
  'Sedekah Harian'
];

const THEME_COLORS = {
  default: '#0f766e',
  dark: '#0f172a',
  gold: '#b45309'
};

// ============================================
// State
// ============================================

const state = {
  currentDate: new Date(),
  latitude: CITIES[0].lat,
  longitude: CITIES[0].lon,
  locationName: CITIES[0].name,
  prayerTimes: null,
  todayPrayerTimes: null,
  tomorrowPrayerTimes: null,
  countdownDateKey: '',
  deferredPrompt: null,
  savedHabits: {},
  tasbih: 0,
  toastTimer: null
};

// ============================================
// Elemen DOM
// ============================================

const elements = {
  themeColorMeta: document.getElementById('themeColorMeta'),
  citySelect: document.getElementById('citySelect'),
  btnInstall: document.getElementById('btnInstall'),
  btnLocate: document.getElementById('btnLocate'),
  btnPrev: document.getElementById('btnPrev'),
  btnToday: document.getElementById('btnToday'),
  btnNext: document.getElementById('btnNext'),
  scheduleTitle: document.getElementById('scheduleTitle'),
  nextPrayerName: document.getElementById('nextPrayerName'),
  countdownTimer: document.getElementById('countdownTimer'),
  hijriDateDisplay: document.getElementById('hijriDateDisplay'),
  hijriFullText: document.getElementById('hijriFullText'),
  dateGregorian: document.getElementById('dateGregorian'),
  locationName: document.getElementById('locationName'),
  prayerList: document.getElementById('prayerList'),
  qiblaArrow: document.getElementById('qiblaArrow'),
  qiblaDegree: document.getElementById('qiblaDegree'),
  qiblaLocation: document.getElementById('qiblaLocation'),
  checklistContainer: document.getElementById('checklistContainer'),
  tasbihCount: document.getElementById('tasbihCount'),
  btnTasbihAdd: document.getElementById('btnTasbihAdd'),
  btnTasbihReset: document.getElementById('btnTasbihReset'),
  offlineStatus: document.getElementById('offlineStatus'),
  toast: document.getElementById('toast')
};

// ============================================
// Utilitas
// ============================================

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
}

function formatDate(date) {
  return date.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

function formatTime(date) {
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).replace('.', ':');
}

function gregorianToHijriFallback(date) {
  let y = date.getFullYear();
  let m = date.getMonth() + 1;
  const d = date.getDate();

  if (m < 3) {
    y -= 1;
    m += 12;
  }

  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  const jd = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524;

  const l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  const l2 = l - 10631 * n + 354;
  const j = Math.floor((10985 - l2) / 5316) * Math.floor((50 * l2) / 17719)
    + Math.floor(l2 / 5670) * Math.floor((43 * l2) / 15238);
  const l3 = l2 - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50)
    - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
  const month = Math.floor((24 * l3) / 709);
  const day = l3 - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;

  return { day, month, year };
}

function getHijriParts(gregorianDate) {
  const calendars = [
    'en-u-ca-islamic-umalqura',
    'en-u-ca-islamic-civil',
    'en-u-ca-islamic-tbla',
    'en-u-ca-islamic'
  ];

  for (const locale of calendars) {
    try {
      const formatter = new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'numeric',
        year: 'numeric'
      });
      const resolvedCalendar = formatter.resolvedOptions().calendar || '';
      if (!resolvedCalendar.startsWith('islamic')) continue;

      const parts = formatter.formatToParts(gregorianDate);
      const day = Number(parts.find((p) => p.type === 'day')?.value);
      const month = Number(parts.find((p) => p.type === 'month')?.value);
      const year = Number(parts.find((p) => p.type === 'year')?.value);

      if (day >= 1 && day <= 30 && month >= 1 && month <= 12 && year > 1000 && year < 2000) {
        return { day, month, year };
      }
    } catch {
      // Lanjut ke fallback kalender berikutnya
    }
  }

  return gregorianToHijriFallback(gregorianDate);
}

function getHijriDate(gregorianDate) {
  const { day, month, year } = getHijriParts(gregorianDate);
  const monthName = HIJRI_MONTHS[month - 1];
  return `${day} ${monthName} ${year} H`;
}

function showToast(message, duration = 3000) {
  if (!elements.toast) return;
  elements.toast.textContent = message;
  elements.toast.hidden = false;
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => {
    elements.toast.hidden = true;
  }, duration);
}

function setOfflineStatus(isOffline) {
  if (elements.offlineStatus) {
    elements.offlineStatus.hidden = !isOffline;
  }
}

// ============================================
// Perhitungan adhan-js
// ============================================

function getCalculationMethod(methodName) {
  const methods = {
    karachi: adhan.CalculationMethod.Karachi(),
    mwl: adhan.CalculationMethod.MuslimWorldLeague(),
    egyptian: adhan.CalculationMethod.Egyptian(),
    makkah: adhan.CalculationMethod.UmmAlQura(),
    dubai: adhan.CalculationMethod.Dubai(),
    kuwait: adhan.CalculationMethod.Kuwait(),
    qatar: adhan.CalculationMethod.Qatar(),
    singapore: adhan.CalculationMethod.Singapore(),
    tehran: adhan.CalculationMethod.Tehran(),
    turkey: adhan.CalculationMethod.Turkey(),
    northamerica: adhan.CalculationMethod.NorthAmerica(),
    moonsighting: adhan.CalculationMethod.MoonsightingCommittee(),
    other: adhan.CalculationMethod.Other()
  };
  const params = methods[methodName] || methods.singapore;
  params.madhab = adhan.Madhab.Shafi;
  return params;
}

function computePrayerTimes(date) {
  const coords = new adhan.Coordinates(state.latitude, state.longitude);
  const params = getCalculationMethod(CONFIG.defaultMethod);
  return new adhan.PrayerTimes(coords, new Date(date), params);
}

function getScheduleEntries(prayerTimes) {
  const imsak = new Date(prayerTimes.fajr.getTime() - 10 * 60 * 1000);
  const dhuha = new Date(prayerTimes.sunrise.getTime() + 15 * 60 * 1000);

  return [
    { key: 'imsak', time: imsak },
    { key: 'fajr', time: prayerTimes.fajr },
    { key: 'sunrise', time: prayerTimes.sunrise },
    { key: 'dhuha', time: dhuha },
    { key: 'dhuhr', time: prayerTimes.dhuhr },
    { key: 'asr', time: prayerTimes.asr },
    { key: 'maghrib', time: prayerTimes.maghrib },
    { key: 'isha', time: prayerTimes.isha }
  ];
}

function calculateQiblaFallback(lat, lon) {
  const rad = Math.PI / 180;
  const kaabaLat = 21.4225 * rad;
  const kaabaLon = 39.8262 * rad;
  const userLat = lat * rad;
  const dLon = kaabaLon - lon * rad;
  const y = Math.sin(dLon);
  const x = Math.cos(userLat) * Math.tan(kaabaLat) - Math.sin(userLat) * Math.cos(dLon);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

function updateQibla() {
  let qibla;
  if (typeof adhan !== 'undefined' && typeof adhan.Qibla === 'function') {
    const coords = new adhan.Coordinates(state.latitude, state.longitude);
    qibla = adhan.Qibla(coords);
  } else {
    qibla = calculateQiblaFallback(state.latitude, state.longitude);
  }

  if (elements.qiblaDegree) {
    elements.qiblaDegree.textContent = `${qibla.toFixed(1)}°`;
  }
  if (elements.qiblaArrow) {
    elements.qiblaArrow.style.transform = `rotate(${qibla}deg)`;
  }
  if (elements.qiblaLocation) {
    elements.qiblaLocation.textContent = state.locationName;
  }
}

// ============================================
// Render Jadwal & Countdown
// ============================================

function loadSchedule() {
  if (typeof adhan === 'undefined') {
    showToast('Pustaka adhan-js gagal dimuat');
    return;
  }

  try {
    state.prayerTimes = computePrayerTimes(state.currentDate);
    refreshTodayPrayerTimes();
    renderSchedule();
    updateQibla();
    updateCountdown();
  } catch (error) {
    console.error('Error menghitung jadwal sholat:', error);
    showToast('Gagal menghitung jadwal sholat');
  }
}

function refreshTodayPrayerTimes() {
  const now = new Date();
  const todayKey = localDateKey(now);
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  state.todayPrayerTimes = computePrayerTimes(now);
  state.tomorrowPrayerTimes = computePrayerTimes(tomorrow);
  state.countdownDateKey = todayKey;
}

function renderSchedule() {
  if (!state.prayerTimes || !elements.prayerList) return;

  elements.prayerList.innerHTML = '';
  getScheduleEntries(state.prayerTimes).forEach((item) => {
    const row = document.createElement('div');
    row.className = 'prayer-row';
    row.dataset.key = item.key;
    row.innerHTML = `<span>${PRAYER_NAMES[item.key]}</span><strong>${formatTime(item.time)}</strong>`;
    elements.prayerList.appendChild(row);
  });

  updateActivePrayerRow();
}

function getNextFardhu(now) {
  if (!state.todayPrayerTimes || state.countdownDateKey !== localDateKey(now)) {
    refreshTodayPrayerTimes();
  }

  for (const key of FARDHU_KEYS) {
    const target = state.todayPrayerTimes[key];
    if (target && target > now) {
      return { key, time: target };
    }
  }

  return { key: 'fajr', time: state.tomorrowPrayerTimes.fajr };
}

function updateActivePrayerRow() {
  if (!state.prayerTimes || !elements.prayerList) return;

  const rows = elements.prayerList.querySelectorAll('.prayer-row');
  rows.forEach((row) => row.classList.remove('active'));

  const now = new Date();
  if (!isSameDay(state.currentDate, now)) return;

  const next = getNextFardhu(now);
  const activeRow = elements.prayerList.querySelector(`.prayer-row[data-key="${next.key}"]`);
  if (activeRow) {
    activeRow.classList.add('active');
  }
}

function updateCountdown() {
  if (!state.todayPrayerTimes) return;

  const now = new Date();
  if (state.countdownDateKey !== localDateKey(now)) {
    refreshTodayPrayerTimes();
    updateDateDisplay();
    if (isSameDay(state.currentDate, now)) {
      renderSchedule();
    }
  }

  const next = getNextFardhu(now);
  const diff = Math.max(0, next.time - now);
  const hours = String(Math.floor(diff / 3600000)).padStart(2, '0');
  const minutes = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
  const seconds = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');

  if (elements.nextPrayerName) {
    elements.nextPrayerName.textContent = `Menuju ${PRAYER_NAMES[next.key]} (${state.locationName})`;
  }
  if (elements.countdownTimer) {
    elements.countdownTimer.textContent = `${hours}:${minutes}:${seconds}`;
  }

  updateActivePrayerRow();
}

// ============================================
// Tanggal & Navigasi
// ============================================

function updateDateDisplay() {
  const today = new Date();
  const isToday = isSameDay(state.currentDate, today);

  if (elements.scheduleTitle) {
    elements.scheduleTitle.textContent = isToday
      ? 'Jadwal Sholat Hari Ini'
      : `Jadwal ${state.currentDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}`;
  }
  if (elements.btnToday) {
    elements.btnToday.hidden = isToday;
  }
  if (elements.dateGregorian) {
    elements.dateGregorian.textContent = formatDate(state.currentDate);
  }

  const todayHijri = getHijriDate(today);
  if (elements.hijriDateDisplay) {
    elements.hijriDateDisplay.textContent = todayHijri;
  }
  if (elements.hijriFullText) {
    elements.hijriFullText.textContent = todayHijri;
  }
}

function changeDate(delta) {
  state.currentDate = new Date(state.currentDate);
  state.currentDate.setDate(state.currentDate.getDate() + delta);
  updateDateDisplay();
  loadSchedule();
}

function goToToday() {
  state.currentDate = new Date();
  updateDateDisplay();
  loadSchedule();
}

// ============================================
// Kota & Geolokasi
// ============================================

function populateCitySelect() {
  if (!elements.citySelect) return;

  elements.citySelect.innerHTML = '';
  let matchedIndex = -1;

  CITIES.forEach((city, index) => {
    const option = document.createElement('option');
    option.value = String(index);
    option.textContent = city.name;
    if (
      city.name === state.locationName &&
      Math.abs(city.lat - state.latitude) < 0.01 &&
      Math.abs(city.lon - state.longitude) < 0.01
    ) {
      matchedIndex = index;
    }
    elements.citySelect.appendChild(option);
  });

  if (matchedIndex >= 0) {
    elements.citySelect.value = String(matchedIndex);
  } else {
    const customOption = document.createElement('option');
    customOption.value = 'custom';
    customOption.textContent = state.locationName;
    customOption.selected = true;
    elements.citySelect.appendChild(customOption);
  }
}

function updateLocationLabel() {
  if (elements.locationName) {
    elements.locationName.textContent = state.locationName;
  }
  if (elements.qiblaLocation) {
    elements.qiblaLocation.textContent = state.locationName;
  }
}

function handleCityChange() {
  const value = elements.citySelect.value;
  if (value === 'custom') return;

  const city = CITIES[Number(value)];
  if (!city) return;

  state.latitude = city.lat;
  state.longitude = city.lon;
  state.locationName = city.name;
  saveLocation();
  populateCitySelect();
  updateLocationLabel();
  loadSchedule();
}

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

      fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${state.latitude}&longitude=${state.longitude}&localityLanguage=id`
      )
        .then((response) => {
          if (!response.ok) throw new Error('Reverse geocode gagal');
          return response.json();
        })
        .then((data) => {
          state.locationName = data.city || data.locality || `${state.latitude.toFixed(2)}, ${state.longitude.toFixed(2)}`;
        })
        .catch(() => {
          state.locationName = `${state.latitude.toFixed(2)}, ${state.longitude.toFixed(2)}`;
        })
        .finally(() => {
          saveLocation();
          populateCitySelect();
          updateLocationLabel();
          loadSchedule();
          finishLocate('Lokasi diperbarui');
        });
    },
    (error) => {
      console.error('Error geolokasi:', error);
      finishLocate('Gagal mendapatkan lokasi');
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  );
}

function finishLocate(message) {
  elements.btnLocate.disabled = false;
  elements.btnLocate.style.opacity = '1';
  showToast(message);
}

function saveLocation() {
  localStorage.setItem(
    CONFIG.storageLocationKey,
    JSON.stringify({
      lat: state.latitude,
      lng: state.longitude,
      name: state.locationName
    })
  );
}

function loadSavedLocation() {
  const saved = readJson(CONFIG.storageLocationKey, null);
  if (saved && typeof saved.lat === 'number' && typeof saved.lng === 'number') {
    state.latitude = saved.lat;
    state.longitude = saved.lng;
    state.locationName = saved.name || CITIES[0].name;
  }
}

// ============================================
// Pelacak Ibadah & Tasbih
// ============================================

function loadHabits() {
  const stored = readJson(CONFIG.storageHabitsKey, { date: '', values: {} });
  state.savedHabits = stored && stored.date === localDateKey() && stored.values ? stored.values : {};
}

function renderHabits() {
  if (!elements.checklistContainer) return;

  elements.checklistContainer.innerHTML = '';
  HABITS.forEach((habit, index) => {
    const label = document.createElement('label');
    label.className = 'check-item';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = Boolean(state.savedHabits[index]);
    checkbox.addEventListener('change', () => toggleHabit(index));

    const span = document.createElement('span');
    span.textContent = habit;

    label.appendChild(checkbox);
    label.appendChild(span);
    elements.checklistContainer.appendChild(label);
  });
}

function toggleHabit(index) {
  state.savedHabits[index] = !state.savedHabits[index];
  localStorage.setItem(
    CONFIG.storageHabitsKey,
    JSON.stringify({
      date: localDateKey(),
      values: state.savedHabits
    })
  );
}

function loadTasbih() {
  state.tasbih = Number(localStorage.getItem(CONFIG.storageTasbihKey)) || 0;
  if (elements.tasbihCount) {
    elements.tasbihCount.textContent = String(state.tasbih);
  }
}

function addTasbih() {
  state.tasbih += 1;
  localStorage.setItem(CONFIG.storageTasbihKey, String(state.tasbih));
  if (elements.tasbihCount) {
    elements.tasbihCount.textContent = String(state.tasbih);
  }
}

function resetTasbih() {
  state.tasbih = 0;
  localStorage.setItem(CONFIG.storageTasbihKey, '0');
  if (elements.tasbihCount) {
    elements.tasbihCount.textContent = '0';
  }
}

// ============================================
// Tema & Navigasi Tab
// ============================================

function setTheme(theme) {
  const validTheme = THEME_COLORS[theme] ? theme : 'default';
  if (validTheme === 'default') {
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', validTheme);
  }

  if (elements.themeColorMeta) {
    elements.themeColorMeta.setAttribute('content', THEME_COLORS[validTheme]);
  }

  document.querySelectorAll('[data-theme-choice]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.themeChoice === validTheme);
  });

  localStorage.setItem(CONFIG.storageThemeKey, validTheme);
}

function switchTab(tabId) {
  document.querySelectorAll('.tab-content').forEach((section) => {
    section.classList.toggle('active', section.id === `tab-${tabId}`);
  });
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabId);
  });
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

function hideInstallButton() {
  if (elements.btnInstall) {
    elements.btnInstall.hidden = true;
  }
}

function showInstallButton() {
  if (elements.btnInstall) {
    elements.btnInstall.hidden = false;
  }
}

function setupInstallPrompt() {
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('reset-install') === '1') {
    localStorage.removeItem(CONFIG.storageInstalledKey);
    showToast('Status instalasi direset. Silakan muat ulang halaman.');
    return;
  }

  if (isStandalone()) {
    hideInstallButton();
    return;
  }

  window.matchMedia('(display-mode: standalone)').addEventListener('change', (e) => {
    if (e.matches) hideInstallButton();
  });

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    state.deferredPrompt = event;
    localStorage.removeItem(CONFIG.storageInstalledKey);
    if (!isStandalone()) {
      showInstallButton();
    }
  });

  if (elements.btnInstall) {
    elements.btnInstall.addEventListener('click', async () => {
      if (!state.deferredPrompt) {
        showManualInstallInstructions();
        return;
      }

      try {
        state.deferredPrompt.prompt();
        const { outcome } = await state.deferredPrompt.userChoice;
        state.deferredPrompt = null;
        if (outcome === 'accepted') {
          showToast('Aplikasi berhasil diinstal');
          hideInstallButton();
        } else {
          showToast('Instalasi dibatalkan');
        }
      } catch (error) {
        console.error('Error saat install:', error);
        state.deferredPrompt = null;
        showToast('Gagal memulai instalasi');
      }
    });
  }

  window.addEventListener('appinstalled', () => {
    localStorage.setItem(CONFIG.storageInstalledKey, 'true');
    showToast('Aplikasi telah diinstal');
    hideInstallButton();
  });
}

function showManualInstallInstructions() {
  if (!elements.toast) return;
  elements.toast.innerHTML = `
    <strong>Instal Aplikasi</strong><br>
    1. Klik tombol Menu di browser<br>
    2. Pilih "Install Jadwal Sholat" atau "Add to Home Screen"<br>
    3. Konfirmasi instalasi
  `;
  elements.toast.hidden = false;
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => {
    elements.toast.hidden = true;
  }, 8000);
}

// ============================================
// Service Worker & Network Status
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
  }

  window.addEventListener('online', () => {
    setOfflineStatus(false);
    showToast('Kembali online');
    loadSchedule();
  });

  window.addEventListener('offline', () => {
    setOfflineStatus(true);
    showToast('Anda sedang offline');
  });

  setOfflineStatus(!navigator.onLine);
}

// ============================================
// Inisialisasi
// ============================================

function applyViewFromQuery() {
  const view = new URLSearchParams(window.location.search).get('view');
  if (view !== 'today' && view !== 'tomorrow') return;

  const target = new Date();
  if (view === 'tomorrow') {
    target.setDate(target.getDate() + 1);
  }
  state.currentDate = target;
}

function bindEvents() {
  elements.citySelect?.addEventListener('change', handleCityChange);
  elements.btnLocate?.addEventListener('click', getLocation);
  elements.btnPrev?.addEventListener('click', () => changeDate(-1));
  elements.btnToday?.addEventListener('click', goToToday);
  elements.btnNext?.addEventListener('click', () => changeDate(1));
  elements.btnTasbihAdd?.addEventListener('click', addTasbih);
  elements.btnTasbihReset?.addEventListener('click', resetTasbih);

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll('[data-theme-choice]').forEach((btn) => {
    btn.addEventListener('click', () => setTheme(btn.dataset.themeChoice));
  });
}

function init() {
  setTheme(localStorage.getItem(CONFIG.storageThemeKey) || 'default');
  loadSavedLocation();
  applyViewFromQuery();
  populateCitySelect();
  updateLocationLabel();
  updateDateDisplay();
  loadHabits();
  renderHabits();
  loadTasbih();
  bindEvents();
  setupInstallPrompt();
  registerServiceWorker();
  loadSchedule();

  setInterval(updateCountdown, 1000);
}

document.addEventListener('DOMContentLoaded', init);
