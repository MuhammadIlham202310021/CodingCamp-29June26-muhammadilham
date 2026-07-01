// ============================================================
// Todo Life Dashboard — js/script.js
// ============================================================
// Modul utama SPA. Semua logika widget ada di file ini.
// Urutan deklarasi: StorageUtil → modul-modul lain → init.
// ============================================================

// ------------------------------------------------------------
// StorageUtil
// Abstraksi atas localStorage untuk penanganan error terpusat.
// Jika localStorage tidak tersedia, beralih ke in-memory store
// dan tampilkan banner peringatan inline.
// Requirements: 9.1, 9.2, 9.3, 9.4, 9.6
// ------------------------------------------------------------
const StorageUtil = {
  /** true jika localStorage tersedia, false jika memakai _memStore */
  isAvailable: false,

  /** In-memory fallback store (dipakai jika localStorage tidak tersedia) */
  _memStore: {},

  /**
   * Periksa ketersediaan localStorage.
   * Jika tidak tersedia, aktifkan _memStore dan tampilkan banner peringatan.
   */
  init() {
    try {
      const testKey = '__storage_test__';
      localStorage.setItem(testKey, '1');
      localStorage.removeItem(testKey);
      this.isAvailable = true;
    } catch (e) {
      this.isAvailable = false;
      this._showWarningBanner();
    }
  },

  /**
   * Ambil nilai dari storage berdasarkan kunci.
   * JSON.parse dengan try/catch; kembalikan fallback jika parsing gagal.
   * @param {string} key
   * @param {*} fallback - nilai default jika kunci tidak ada atau data rusak
   * @returns {*}
   */
  get(key, fallback = null) {
    try {
      if (this.isAvailable) {
        const raw = localStorage.getItem(key);
        if (raw === null) return fallback;
        return JSON.parse(raw);
      } else {
        const raw = this._memStore[key];
        if (raw === undefined) return fallback;
        // _memStore menyimpan nilai asli (bukan string), kembalikan langsung
        return raw;
      }
    } catch (e) {
      return fallback;
    }
  },

  /**
   * Simpan nilai ke storage.
   * Nilai di-serialize ke JSON sebelum disimpan.
   * @param {string} key
   * @param {*} value
   */
  set(key, value) {
    try {
      if (this.isAvailable) {
        localStorage.setItem(key, JSON.stringify(value));
      } else {
        this._memStore[key] = value;
      }
    } catch (e) {
      // Tangani kasus storage penuh (QuotaExceededError) atau error lain — diam saja
      console.warn('[StorageUtil] Gagal menyimpan ke storage:', e);
    }
  },

  /**
   * Hapus kunci dari storage.
   * @param {string} key
   */
  remove(key) {
    try {
      if (this.isAvailable) {
        localStorage.removeItem(key);
      } else {
        delete this._memStore[key];
      }
    } catch (e) {
      console.warn('[StorageUtil] Gagal menghapus kunci dari storage:', e);
    }
  },

  /**
   * Tampilkan banner peringatan inline di bagian atas halaman.
   * Banner ini memberitahu pengguna bahwa data tidak akan tersimpan permanen
   * karena localStorage tidak tersedia (Requirement 9.6).
   * @private
   */
  _showWarningBanner() {
    // Tunda eksekusi sampai DOM siap — metode ini bisa dipanggil sebelum DOMContentLoaded
    const render = () => {
      // Hindari duplikat banner
      if (document.getElementById('storage-warning-banner')) return;

      const banner = document.createElement('div');
      banner.id = 'storage-warning-banner';
      banner.setAttribute('role', 'alert');
      banner.setAttribute('aria-live', 'assertive');
      banner.style.cssText = [
        'position: fixed',
        'top: 0',
        'left: 0',
        'width: 100%',
        'background: #f59e0b',
        'color: #1c1917',
        'text-align: center',
        'padding: 10px 16px',
        'font-size: 14px',
        'font-weight: 600',
        'z-index: 9999',
        'box-sizing: border-box',
      ].join(';');
      banner.textContent =
        '⚠ Penyimpanan lokal tidak tersedia. Data tidak akan tersimpan secara permanen pada sesi ini.';

      // Tombol tutup
      const closeBtn = document.createElement('button');
      closeBtn.textContent = '✕';
      closeBtn.setAttribute('aria-label', 'Tutup peringatan');
      closeBtn.style.cssText = [
        'margin-left: 12px',
        'background: transparent',
        'border: 1px solid currentColor',
        'border-radius: 4px',
        'cursor: pointer',
        'padding: 2px 6px',
        'font-size: 12px',
        'color: inherit',
        'vertical-align: middle',
      ].join(';');
      closeBtn.addEventListener('click', () => banner.remove());
      banner.appendChild(closeBtn);

      if (document.body) {
        document.body.prepend(banner);
      } else {
        document.addEventListener('DOMContentLoaded', () => {
          document.body.prepend(banner);
        });
      }
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', render);
    } else {
      render();
    }
  },
};

// ------------------------------------------------------------
// ThemeModule
// Mengelola preferensi tampilan terang (light) atau gelap (dark).
// Tema diterapkan via class 'theme-dark' pada <html>.
// No-flash: class diterapkan terlebih dahulu oleh inline script
// di <head> index.html SEBELUM CSS dimuat; ThemeModule hanya
// membaca state tersebut untuk sinkronisasi _current.
// Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 9.2
// ------------------------------------------------------------
const ThemeModule = {
  /** Tema yang sedang aktif: 'light' atau 'dark' */
  _current: 'light',

  /**
   * Baca state tema yang sudah diterapkan oleh inline script
   * (atau default light) dan sinkronkan _current.
   * Dipanggil SETELAH DOMContentLoaded — state class sudah benar
   * karena inline script sudah berjalan di <head>.
   */
  init() {
    // Inline script sudah mungkin menambahkan class 'theme-dark'.
    // Kita hanya perlu membaca state tersebut ke _current.
    if (document.documentElement.classList.contains('theme-dark')) {
      this._current = 'dark';
    } else {
      this._current = 'light';
    }
    // Pastikan ikon tombol toggle sinkron dengan tema aktif
    this._updateToggleIcon();
  },

  /**
   * Pasang click handler ke tombol toggle tema.
   * Dipanggil di DOMContentLoaded setelah DOM siap.
   */
  bindToggle() {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;
    btn.addEventListener('click', () => this.toggle());
  },

  /**
   * Balikkan tema aktif (light ↔ dark), terapkan ke DOM,
   * simpan preferensi ke storage, dan update ikon tombol.
   * Requirements: 8.2, 8.3
   */
  toggle() {
    const next = this._current === 'light' ? 'dark' : 'light';
    this._apply(next);
    // Simpan preferensi via StorageUtil — tidak pernah akses localStorage langsung
    StorageUtil.set('dashboard_theme', next);
  },

  /**
   * Terapkan tema ke DOM: tambah/hapus class 'theme-dark' dari <html>.
   * Perubahan visual dijamin ≤300ms oleh CSS transition.
   * @param {'light'|'dark'} theme
   * Requirements: 8.2
   */
  _apply(theme) {
    if (theme === 'dark') {
      document.documentElement.classList.add('theme-dark');
    } else {
      document.documentElement.classList.remove('theme-dark');
    }
    this._current = theme;
    this._updateToggleIcon();
  },

  /**
   * Update ikon tombol toggle sesuai tema aktif:
   * ☀ (matahari) untuk light mode, 🌙 (bulan) untuk dark mode.
   * Requirements: 8.1
   * @private
   */
  _updateToggleIcon() {
    const iconEl = document.getElementById('theme-toggle-icon');
    if (!iconEl) return;
    if (this._current === 'dark') {
      iconEl.textContent = '🌙';
      iconEl.closest('button')?.setAttribute('aria-label', 'Ganti ke tema terang');
    } else {
      iconEl.textContent = '☀';
      iconEl.closest('button')?.setAttribute('aria-label', 'Ganti ke tema gelap');
    }
  },
};

// ------------------------------------------------------------
// Nama hari & bulan dalam Bahasa Indonesia
// Digunakan sebagai fallback jika Intl.DateTimeFormat tidak tersedia.
// Requirements: 1.2
// ------------------------------------------------------------
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

// ------------------------------------------------------------
// GreetingModule
// Menampilkan jam realtime, tanggal (Bahasa Indonesia), salam
// berbasis waktu, dan nama pengguna kustom.
// Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1–2.5, 3.1–3.8
// ------------------------------------------------------------
const GreetingModule = {
  /** ID interval dari setInterval, null jika clock belum berjalan */
  _intervalId: null,

  /** Nama pengguna yang ditampilkan saat ini */
  _userName: '',

  /**
   * Inisialisasi modul: baca nama dari storage, render, mulai clock,
   * dan pasang event listener untuk edit nama.
   * Dipanggil di DOMContentLoaded.
   * Requirements: 3.1, 3.2, 3.6
   */
  init() {
    this._userName = StorageUtil.get('dashboard_user_name', '') || '';
    this._startClock();
    this._renderName();
    this._bindNameEvents();
  },

  /**
   * Pasang event listener untuk interaksi edit nama pengguna.
   * - Klik #greeting-name → masuk mode edit
   * - #greeting-save-btn klik / Enter di input → simpan
   * - #greeting-cancel-btn klik / Escape di input → batalkan
   * Requirements: 3.3, 3.4, 3.5
   * @private
   */
  _bindNameEvents() {
    const nameBtn    = document.getElementById('greeting-name');
    const saveBtn    = document.getElementById('greeting-save-btn');
    const cancelBtn  = document.getElementById('greeting-cancel-btn');
    const nameInput  = document.getElementById('greeting-name-input');

    if (nameBtn) {
      nameBtn.addEventListener('click', () => this._enterEditMode());
    }
    if (saveBtn) {
      saveBtn.addEventListener('click', () => this._exitEditMode(true));
    }
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => this._exitEditMode(false));
    }
    if (nameInput) {
      nameInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter')  { e.preventDefault(); this._exitEditMode(true); }
        if (e.key === 'Escape') { e.preventDefault(); this._exitEditMode(false); }
      });
      // Validasi realtime panjang karakter — Requirements: 3.7
      nameInput.addEventListener('input', () => {
        const errorEl = document.getElementById('greeting-name-error');
        const saveBtnEl = document.getElementById('greeting-save-btn');
        const trimmed = nameInput.value; // validasi berdasarkan nilai mentah (sebelum trim)
        if (trimmed.length > 50) {
          if (errorEl) errorEl.textContent = 'Nama tidak boleh lebih dari 50 karakter.';
          if (saveBtnEl) saveBtnEl.disabled = true;
        } else {
          if (errorEl) errorEl.textContent = '';
          if (saveBtnEl) saveBtnEl.disabled = false;
        }
      });
    }
  },

  // ----------------------------------------------------------
  // Clock & Lokalisasi (Task 4.1)
  // ----------------------------------------------------------

  /**
   * Mulai interval clock 1000ms yang memperbarui jam, tanggal, dan salam.
   * Langsung melakukan update pertama kali sebelum interval pertama.
   * Menangani exception zona waktu — tampilkan pesan error di area jam.
   * Requirements: 1.3, 1.4, 1.5
   * @private
   */
  _startClock() {
    const tick = () => {
      try {
        const now = new Date();
        // Akses zona waktu dapat melempar RangeError pada beberapa environment
        // (misalnya zona waktu tidak dikenal). getHours() sudah cukup untuk
        // memvalidasi bahwa objek Date dapat dibaca.
        const hour = now.getHours();

        const clockEl = document.getElementById('clock-display');
        const dateEl  = document.getElementById('date-display');
        const salamEl = document.getElementById('greeting-salutation');

        if (clockEl) clockEl.textContent = this._formatTime(now);
        if (dateEl)  dateEl.textContent  = this._formatDate(now);
        if (salamEl) salamEl.textContent = this._getGreeting(hour);
      } catch (e) {
        // Zona waktu tidak dapat dibaca — tampilkan pesan error
        const clockEl = document.getElementById('clock-display');
        const dateEl  = document.getElementById('date-display');
        if (clockEl) clockEl.textContent = 'Jam tidak tersedia';
        if (dateEl)  dateEl.textContent  = 'Tanggal tidak tersedia';

        // Hentikan interval agar tidak terus melempar error
        if (this._intervalId !== null) {
          clearInterval(this._intervalId);
          this._intervalId = null;
        }
      }
    };

    // Update langsung (tidak menunggu 1 detik pertama) — Req 1.3
    tick();

    // Mulai interval 1000ms — Req 1.4
    this._intervalId = setInterval(tick, 1000);
  },

  /**
   * Format objek Date menjadi string 'HH:MM:SS' dengan padding nol.
   * Requirements: 1.1
   * @param {Date} date
   * @returns {string} misalnya '09:05:03'
   */
  _formatTime(date) {
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    const ss = String(date.getSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  },

  /**
   * Format objek Date menjadi string tanggal dalam Bahasa Indonesia,
   * misalnya 'Selasa, 1 Juli 2025'.
   * Primary: Intl.DateTimeFormat dengan locale 'id-ID'.
   * Fallback: tabel statis HARI & BULAN.
   * Requirements: 1.2
   * @param {Date} date
   * @returns {string}
   */
  _formatDate(date) {
    try {
      const formatter = new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day:     'numeric',
        month:   'long',
        year:    'numeric',
      });
      // Hasil: misalnya 'Selasa, 1 Juli 2025'
      return formatter.format(date);
    } catch (e) {
      // Fallback ke tabel statis jika Intl tidak tersedia / gagal
      const namaHari  = HARI[date.getDay()];
      const tanggal   = date.getDate();
      const namaBulan = BULAN[date.getMonth()];
      const tahun     = date.getFullYear();
      return `${namaHari}, ${tanggal} ${namaBulan} ${tahun}`;
    }
  },

  // ----------------------------------------------------------
  // Salam Berbasis Waktu (Task 4.2)
  // ----------------------------------------------------------

  /**
   * Kembalikan string salam sesuai rentang jam (0–23).
   * - Pagi  : 5–11  → 'Selamat Pagi'
   * - Siang : 12–14 → 'Selamat Siang'
   * - Sore  : 15–17 → 'Selamat Sore'
   * - Malam : 18–23 & 0–4 → 'Selamat Malam'
   * Requirements: 2.1, 2.2, 2.3, 2.4
   * @param {number} hour - nilai integer 0–23
   * @returns {'Selamat Pagi'|'Selamat Siang'|'Selamat Sore'|'Selamat Malam'}
   */
  _getGreeting(hour) {
    if (hour >= 5 && hour <= 11)  return 'Selamat Pagi';
    if (hour >= 12 && hour <= 14) return 'Selamat Siang';
    if (hour >= 15 && hour <= 17) return 'Selamat Sore';
    return 'Selamat Malam'; // 18–23 & 0–4
  },

  // ----------------------------------------------------------
  // Nama Pengguna Kustom (Task 4.4)
  // ----------------------------------------------------------

  /**
   * Render nama pengguna pada tombol #greeting-name.
   * Tampilkan this._userName jika tidak kosong, atau default 'Pengguna'.
   * Requirements: 3.1, 3.2
   * @private
   */
    _renderName() {
    const nameBtn = document.getElementById('greeting-name');

    if (!nameBtn) return;

    if (this._userName.trim()) {
        nameBtn.textContent = this._userName;
    } else {
        nameBtn.textContent = '+ Tambahkan nama';
    }
  },

  /**
   * Masuk ke mode edit nama:
   * - Sembunyikan tombol nama (#greeting-name)
   * - Tampilkan form edit (#greeting-edit-form)
   * - Isi input dengan nama saat ini
   * - Fokus ke input field
   * Requirements: 3.3
   * @private
   */
  _enterEditMode() {
    const nameBtn   = document.getElementById('greeting-name');
    const editForm  = document.getElementById('greeting-edit-form');
    const nameInput = document.getElementById('greeting-name-input');
    const errorEl   = document.getElementById('greeting-name-error');
    const saveBtn   = document.getElementById('greeting-save-btn');

    if (nameBtn)   nameBtn.setAttribute('hidden', '');
    if (editForm)  editForm.removeAttribute('hidden');
    if (errorEl)   errorEl.textContent = '';
    if (saveBtn)   saveBtn.disabled = false;
    if (nameInput) {
      nameInput.value = this._userName;
      nameInput.focus();
      // Seleksi semua teks agar mudah diganti langsung
      nameInput.select();
    }
  },

  /**
   * Keluar dari mode edit nama.
   * @param {boolean} save - true: simpan nama baru; false: batalkan tanpa perubahan
   * Requirements: 3.4, 3.5, 3.8
   * @private
   */
  _exitEditMode(save) {
    const nameBtn   = document.getElementById('greeting-name');
    const editForm  = document.getElementById('greeting-edit-form');
    const nameInput = document.getElementById('greeting-name-input');
    const errorEl   = document.getElementById('greeting-name-error');

    if (save && nameInput) {
      // Cek validasi panjang sebelum menyimpan — Requirements: 3.7
      if (nameInput.value.length > 50) {
        // Tetap di mode edit, jangan tutup form
        if (errorEl) errorEl.textContent = 'Nama tidak boleh lebih dari 50 karakter.';
        return;
      }
      this._saveName(nameInput.value);
    }

    // Tutup form dan tampilkan kembali tombol nama
    if (editForm)  editForm.setAttribute('hidden', '');
    if (nameBtn)   nameBtn.removeAttribute('hidden');
    if (errorEl)   errorEl.textContent = '';
    if (nameInput) nameInput.value = '';
  },

  /**
   * Proses penyimpanan nama pengguna.
   * - Trim input
   * - Jika kosong/spasi → hapus kunci dari storage, tampilkan 'Pengguna'
   * - Jika panjang > 50 → abaikan (sudah divalidasi di _exitEditMode)
   * - Jika valid → simpan ke storage, update _userName, render
   * Requirements: 3.4, 3.6, 3.7, 3.8
   * @param {string} rawInput - nilai mentah dari input field
   * @private
   */
  _saveName(rawInput) {
    const trimmed = (rawInput || '').trim();

    if (trimmed.length === 0) {
      // Kosong atau hanya spasi → reset ke default, hapus key dari storage
      // Requirements: 3.8
      StorageUtil.remove('dashboard_user_name');
      this._userName = '';
    } else if (trimmed.length <= 50) {
      // Valid → simpan ke storage
      // Requirements: 3.4, 3.6
      StorageUtil.set('dashboard_user_name', trimmed);
      this._userName = trimmed;
    }
    // panjang > 50 tidak mungkin sampai sini karena sudah divalidasi di _exitEditMode,
    // tapi jika entah bagaimana bisa masuk, kita biarkan saja tanpa perubahan.

    this._renderName();
  },
};

// ------------------------------------------------------------
// PomodoroModule
// Mengelola hitung mundur 25 menit (Pomodoro Technique).
// Kontrol: Start, Stop, Reset.
// Saat hitung mundur mencapai 00:00, tampilkan notifikasi
// on-screen dan nonaktifkan tombol Start sampai Reset ditekan.
// Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8,
//               4.9, 4.10, 4.11
// ------------------------------------------------------------
const PomodoroModule = {
  /** Durasi default sesi: 25 menit dalam detik (Requirements: 4.1) */
  DURATION_SECONDS: 1500,

  /** Sisa waktu dalam detik */
  _remaining: 1500,

  /** ID interval dari setInterval; null jika timer tidak berjalan */
  _intervalId: null,

  /** true jika timer sedang berjalan */
  _isRunning: false,

  /**
   * Inisialisasi modul: render tampilan awal, bind event listener.
   * Dipanggil satu kali dari DOMContentLoaded.
   */
  init() {
    this._updateDisplay();
    this._updateButtons();
    this._bindEvents();
  },

  /**
   * Mulai hitung mundur.
   * Guard: tidak berjalan jika sudah berjalan ATAU waktu tersisa = 0.
   * Requirements: 4.2, 4.9
   */
  start() {
    // Guard: sudah berjalan atau waktu habis
    if (this._isRunning || this._remaining === 0) return;

    this._isRunning = true;
    this._intervalId = setInterval(() => this._tick(), 1000);
    this._updateButtons();
  },

  /**
   * Hentikan hitung mundur, pertahankan waktu tersisa.
   * Requirements: 4.4, 4.10
   */
  stop() {
    clearInterval(this._intervalId);
    this._intervalId = null;
    this._isRunning = false;
    this._updateButtons();
  },

  /**
   * Reset timer ke durasi penuh (1500 detik) terlepas dari state saat ini.
   * Requirements: 4.5, 4.11
   */
  reset() {
    clearInterval(this._intervalId);
    this._intervalId = null;
    this._isRunning = false;
    this._remaining = this.DURATION_SECONDS;
    this._hideNotification();
    this._updateDisplay();
    this._updateButtons();
  },

  /**
   * Dipanggil setiap detik oleh setInterval.
   * Kurangi _remaining; jika mencapai 0, panggil _onComplete().
   * Requirements: 4.3, 4.7
   * @private
   */
  _tick() {
    this._remaining -= 1;
    this._updateDisplay();
    if (this._remaining <= 0) {
      this._remaining = 0;
      this._onComplete();
    }
  },

  /**
   * Dipanggil saat hitung mundur mencapai 00:00.
   * Hentikan timer, tampilkan notifikasi, nonaktifkan Start.
   * Requirements: 4.6, 4.7, 4.8
   * @private
   */
  _onComplete() {
    this.stop();
    this._showNotification();
    // _updateButtons() sudah dipanggil oleh stop(); Start akan disabled
    // karena _remaining === 0 (Requirements: 4.8)
  },

  /**
   * Format sisa waktu menjadi MM:SS dan perbarui elemen #pomodoro-display.
   * Requirements: 4.1
   * @private
   */
  _updateDisplay() {
    const displayEl = document.getElementById('pomodoro-display');
    if (!displayEl) return;

    const minutes = Math.floor(this._remaining / 60);
    const seconds = this._remaining % 60;
    const formatted =
      String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
    displayEl.textContent = formatted;
  },

  /**
   * Atur disabled state tombol Start dan Stop sesuai state timer.
   *
   * Start  disabled WHEN: sedang berjalan ATAU _remaining === 0
   * Stop   disabled WHEN: tidak sedang berjalan
   * Reset  selalu ENABLED (Requirements: 4.11)
   *
   * Requirements: 4.8, 4.9, 4.10, 4.11
   * @private
   */
  _updateButtons() {
    const startBtn = document.getElementById('pomodoro-start');
    const stopBtn  = document.getElementById('pomodoro-stop');
    const resetBtn = document.getElementById('pomodoro-reset');

    if (startBtn) {
      startBtn.disabled = this._isRunning || this._remaining === 0;
    }
    if (stopBtn) {
      stopBtn.disabled = !this._isRunning;
    }
    if (resetBtn) {
      resetBtn.disabled = false; // selalu aktif
    }
  },

  /**
   * Tampilkan notifikasi selesai dengan menghapus atribut `hidden`
   * dari elemen #pomodoro-notification.
   * Requirements: 4.6
   * @private
   */
  _showNotification() {
    const notifEl = document.getElementById('pomodoro-notification');
    if (!notifEl) return;
    notifEl.removeAttribute('hidden');
  },

  /**
   * Sembunyikan notifikasi dengan menambahkan kembali atribut `hidden`.
   * Requirements: 4.6
   * @private
   */
  _hideNotification() {
    const notifEl = document.getElementById('pomodoro-notification');
    if (!notifEl) return;
    notifEl.setAttribute('hidden', '');
  },

  /**
   * Pasang event listener ke tombol Start, Stop, Reset,
   * dan tombol tutup notifikasi.
   * @private
   */
  _bindEvents() {
    const startBtn = document.getElementById('pomodoro-start');
    const stopBtn  = document.getElementById('pomodoro-stop');
    const resetBtn = document.getElementById('pomodoro-reset');
    const closeBtn = document.getElementById('pomodoro-close-notification');

    if (startBtn)  startBtn.addEventListener('click', () => this.start());
    if (stopBtn)   stopBtn.addEventListener('click',  () => this.stop());
    if (resetBtn)  resetBtn.addEventListener('click', () => this.reset());
    if (closeBtn)  closeBtn.addEventListener('click', () => this._hideNotification());
  },
};

// ------------------------------------------------------------
// TodoModule
// Mengelola daftar tugas (To-Do List): load, save, render,
// dan operasi CRUD.
// Data disimpan ke localStorage via StorageUtil dengan kunci
// 'dashboard_todos' sebagai JSON Array<TodoObject>.
// Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8,
//               5.9, 5.10, 5.11, 6.1, 6.2, 6.3
// ------------------------------------------------------------
const TodoModule = {
  /** Array of TodoObject yang sedang ditampilkan */
  _todos: [],

  /**
   * Monotonic counter — mencegah ID collision ketika dua item dibuat
   * dalam milidetik yang sama (terutama dalam pengujian cepat).
   * @private
   */
  _idCounter: 0,

  /**
   * Inisialisasi modul: muat data dari storage, render daftar,
   * dan pasang semua event listener.
   * Dipanggil satu kali dari DOMContentLoaded.
   * Requirements: 5.9, 5.10
   */
  init() {
    this._todos = this._load();
    this._render();
    this._bindEvents();
  },

  // ----------------------------------------------------------
  // Data Layer (Task 7.1)
  // ----------------------------------------------------------

  /**
   * Muat daftar tugas dari storage.
   * Validasi bahwa hasilnya adalah array; jika tidak valid, kembalikan [].
   * Requirements: 5.9, 5.10
   * @returns {Array}
   * @private
   */
  _load() {
    const data = StorageUtil.get('dashboard_todos', []);
    return Array.isArray(data) ? data : [];
  },

  /**
   * Simpan daftar tugas saat ini ke storage.
   * Requirements: 5.8, 9.3
   * @private
   */
  _save() {
    StorageUtil.set('dashboard_todos', this._todos);
  },

  /**
   * Buat TodoObject baru dari teks yang diberikan.
   * @param {string} text - teks tugas (akan di-trim)
   * @returns {{ id: number, text: string, completed: boolean, createdAt: string }}
   * Requirements: 5.2
   * @private
   */
  _createTodoObject(text) {
    const now = new Date();
    // Format tanggal lokal device sebagai 'YYYY-MM-DD'
    const year  = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day   = String(now.getDate()).padStart(2, '0');
    const createdAt = `${year}-${month}-${day}`;

    // ID unik: gabungan timestamp + counter monotonic untuk menghindari
    // collision ketika dua item dibuat dalam milidetik yang sama.
    this._idCounter += 1;
    const id = Date.now() * 1000 + (this._idCounter % 1000);

    return {
      id,
      text: text.trim(),
      completed: false,
      createdAt,
    };
  },

  /**
   * Urutkan array todos: ascending berdasarkan `createdAt`,
   * tiebreaker `id` ASC (oldest first).
   * Tidak memodifikasi array asli — mengembalikan salinan terurut.
   * @param {Array} todos
   * @returns {Array}
   * Requirements: 5.1
   * @private
   */
  _sortTodos(todos) {
    return todos.slice().sort((a, b) => {
      if (a.createdAt < b.createdAt) return -1;
      if (a.createdAt > b.createdAt) return  1;
      // Tiebreaker: id ASC
      return a.id - b.id;
    });
  },

  /**
   * Render ulang seluruh daftar tugas ke DOM (#todo-list).
   * Hapus semua item lama, lalu render sorted oldest-first.
   * Requirements: 5.1
   * @private
   */
  _render() {
    const listEl = document.getElementById('todo-list');
    if (!listEl) return;

    // Hapus semua item lama
    listEl.innerHTML = '';

    const sorted = this._sortTodos(this._todos);

    sorted.forEach((todo) => {
      const li = document.createElement('li');
      li.className = 'todo-item';
      li.dataset.id = String(todo.id);

      // ── Checkbox ──
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'todo-item__checkbox';
      checkbox.checked = todo.completed;
      checkbox.setAttribute('aria-label', `Tandai selesai: ${todo.text}`);

      // ── Teks tugas ──
      const textSpan = document.createElement('span');
      textSpan.className = todo.completed
        ? 'todo-item__text todo-item__text--completed'
        : 'todo-item__text';
      textSpan.textContent = todo.text;

      // ── Input edit (tersembunyi secara default) ──
      const editInput = document.createElement('input');
      editInput.type = 'text';
      editInput.className = 'input-text todo-item__edit-input';
      editInput.value = todo.text;
      editInput.setAttribute('aria-label', `Edit tugas: ${todo.text}`);
      editInput.setAttribute('hidden', '');

      // ── Area aksi (Edit & Delete) ──
      const actionsDiv = document.createElement('div');
      actionsDiv.className = 'todo-item__actions';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn-icon';
      editBtn.textContent = '✏️';
      editBtn.setAttribute('aria-label', `Edit tugas: ${todo.text}`);
      editBtn.title = 'Edit tugas';

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'btn-icon';
      deleteBtn.textContent = '🗑️';
      deleteBtn.setAttribute('aria-label', `Hapus tugas: ${todo.text}`);
      deleteBtn.title = 'Hapus tugas';

      actionsDiv.appendChild(editBtn);
      actionsDiv.appendChild(deleteBtn);

      // ── Rakit elemen ──
      li.appendChild(checkbox);
      li.appendChild(textSpan);
      li.appendChild(editInput);
      li.appendChild(actionsDiv);

      listEl.appendChild(li);
    });
  },

  // ----------------------------------------------------------
  // Operasi CRUD (Task 7.4)
  // ----------------------------------------------------------

  /**
   * Cek apakah teks sudah ada dalam daftar secara case-insensitive.
   * Perbandingan dilakukan setelah trim dan toLowercase pada kedua sisi.
   * @param {string} text - teks yang sudah di-trim
   * @returns {boolean}
   * Requirements: 6.1, 6.2
   * @private
   */
  _isDuplicate(text) {
    const normalized = text.trim().toLowerCase();
    for (let i = 0; i < this._todos.length; i++) {
      if (this._todos[i].text.toLowerCase() === normalized) {
        return true;
      }
    }
    return false;
  },

  /**
   * Tampilkan pesan feedback inline di elemen #todo-feedback.
   * @param {string} message - pesan yang ditampilkan; kosong untuk menghapus pesan
   * @private
   */
  _showFeedback(message) {
    const feedbackEl = document.getElementById('todo-feedback');
    if (feedbackEl) feedbackEl.textContent = message;
  },

  /**
   * Tambahkan tugas baru ke daftar.
   * - Trim input; tolak jika kosong (tampilkan feedback)
   * - Cek duplikat case-insensitive via _isDuplicate(); tolak jika duplikat
   * - Buat TodoObject, push, simpan, render
   * Requirements: 5.2, 5.11, 6.1, 6.2, 6.3
   */
  addTodo(text) {
    const trimmed = (text || '').trim();

    // Tolak teks kosong — Requirements: 5.11
    if (trimmed.length === 0) {
      this._showFeedback('Teks tugas tidak boleh kosong.');
      return;
    }

    // Tolak duplikat case-insensitive — Requirements: 6.1, 6.2
    if (this._isDuplicate(trimmed)) {
      this._showFeedback('Tugas sudah ada dalam daftar.');
      // Pertahankan teks di input (jangan hapus) — Requirements: 6.2
      return;
    }

    // Valid — buat object, tambahkan, simpan, render — Requirements: 5.2
    const todo = this._createTodoObject(trimmed);
    this._todos.push(todo);
    this._save();
    this._render();

    // Bersihkan input dan feedback setelah berhasil
    const inputEl = document.getElementById('todo-input');
    if (inputEl) inputEl.value = '';
    this._showFeedback('');
  },

  /**
   * Edit teks tugas yang sudah ada.
   * Validasi: newText tidak boleh kosong setelah trim.
   * @param {number} id - id TodoObject yang akan diedit
   * @param {string} newText - teks baru
   * Requirements: 5.4
   */
  editTodo(id, newText) {
    const trimmed = (newText || '').trim();
    if (trimmed.length === 0) return; // tolak teks kosong

    const todo = this._todos.find((t) => t.id === id);
    if (!todo) return;

    todo.text = trimmed;
    this._save();
    this._render();
  },

  /**
   * Balikkan (toggle) status completed pada tugas dengan id tertentu.
   * @param {number} id - id TodoObject
   * Requirements: 5.6
   */
  toggleTodo(id) {
    const todo = this._todos.find((t) => t.id === id);
    if (!todo) return;

    todo.completed = !todo.completed;
    this._save();
    this._render();
  },

  /**
   * Hapus tugas dengan id tertentu dari daftar.
   * @param {number} id - id TodoObject
   * Requirements: 5.7
   */
  deleteTodo(id) {
    this._todos = this._todos.filter((t) => t.id !== id);
    this._save();
    this._render();
  },

  // ----------------------------------------------------------
  // Edit Mode Helpers (dipakai oleh _bindEvents)
  // ----------------------------------------------------------

  /**
   * Masukkan li.todo-item ke mode edit:
   * - Sembunyikan span teks, tampilkan input edit
   * - Sembunyikan tombol Edit & Delete, tampilkan tombol Save & Cancel
   * @param {HTMLElement} li - elemen <li class="todo-item">
   * @private
   */
  _enterItemEditMode(li) {
    const textSpan  = li.querySelector('.todo-item__text');
    const editInput = li.querySelector('.todo-item__edit-input');
    const actionsDiv = li.querySelector('.todo-item__actions');

    if (textSpan)   textSpan.setAttribute('hidden', '');
    if (editInput)  editInput.removeAttribute('hidden');
    if (editInput)  editInput.focus();

    // Sembunyikan tombol Edit & Delete, render Save/Cancel
    if (actionsDiv) {
      actionsDiv.setAttribute('hidden', '');
    }

    // Buat area aksi edit jika belum ada
    let editActions = li.querySelector('.todo-item__edit-actions');
    if (!editActions) {
      editActions = document.createElement('div');
      editActions.className = 'todo-item__edit-actions';

      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'btn btn-primary btn--sm';
      saveBtn.textContent = 'Simpan';
      saveBtn.setAttribute('aria-label', 'Simpan perubahan');

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'btn btn-secondary btn--sm';
      cancelBtn.textContent = 'Batal';
      cancelBtn.setAttribute('aria-label', 'Batalkan edit');

      const id = Number(li.dataset.id);

      saveBtn.addEventListener('click', () => {
        this.editTodo(id, editInput.value);
        // _render() akan dipanggil oleh editTodo — li sudah diganti
      });

      cancelBtn.addEventListener('click', () => {
        this._exitItemEditMode(li);
      });

      editInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.editTodo(id, editInput.value);
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          this._exitItemEditMode(li);
        }
      });

      editActions.appendChild(saveBtn);
      editActions.appendChild(cancelBtn);
      li.appendChild(editActions);
    }
  },

  /**
   * Keluar dari mode edit tanpa menyimpan perubahan.
   * @param {HTMLElement} li
   * @private
   */
  _exitItemEditMode(li) {
    const textSpan   = li.querySelector('.todo-item__text');
    const editInput  = li.querySelector('.todo-item__edit-input');
    const actionsDiv = li.querySelector('.todo-item__actions');
    const editActions = li.querySelector('.todo-item__edit-actions');

    // Pulihkan teks asli di edit input (batal simpan)
    if (editInput && textSpan) editInput.value = textSpan.textContent;

    if (textSpan)    textSpan.removeAttribute('hidden');
    if (editInput)   editInput.setAttribute('hidden', '');
    if (actionsDiv)  actionsDiv.removeAttribute('hidden');
    if (editActions) editActions.remove();
  },

  // ----------------------------------------------------------
  // Event Binding (Task 7.4)
  // ----------------------------------------------------------

  /**
   * Pasang semua event listener yang diperlukan TodoModule:
   * - #todo-input + #todo-add-btn: tambah tugas
   * - Event delegation pada #todo-list: edit, toggle, delete
   * Requirements: 5.2, 5.3, 5.4, 5.5, 5.6, 5.7
   * @private
   */
  _bindEvents() {
    // ── Tombol Tambah & Enter di input ──
    const addBtn  = document.getElementById('todo-add-btn');
    const inputEl = document.getElementById('todo-input');

    if (addBtn) {
      addBtn.addEventListener('click', () => {
        this.addTodo(inputEl ? inputEl.value : '');
      });
    }

    if (inputEl) {
      inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.addTodo(inputEl.value);
        }
      });
    }

    // ── Event delegation pada #todo-list ──
    // Menangani klik checkbox, tombol edit, dan tombol hapus
    // untuk item yang di-render secara dinamis.
    const listEl = document.getElementById('todo-list');
    if (!listEl) return;

    listEl.addEventListener('click', (e) => {
      // Cari <li class="todo-item"> terdekat dari target klik
      const li = e.target.closest('.todo-item');
      if (!li) return;

      const id = Number(li.dataset.id);

      // ── Checkbox → toggleTodo ──
      if (e.target.matches('.todo-item__checkbox')) {
        this.toggleTodo(id);
        return;
      }

      // ── Tombol Edit (✏️) ──
      if (e.target.closest('button') && e.target.closest('button').textContent.trim() === '✏️') {
        this._enterItemEditMode(li);
        return;
      }

      // ── Tombol Hapus (🗑️) ──
      if (e.target.closest('button') && e.target.closest('button').textContent.trim() === '🗑️') {
        this.deleteTodo(id);
        return;
      }
    });
  },
};

// ------------------------------------------------------------
// Placeholder untuk modul-modul lain (akan diimplementasi
// pada task berikutnya)
// ------------------------------------------------------------

// ------------------------------------------------------------
// QuickLinksModule
// Mengelola daftar tautan cepat (Quick Links): load, save, render,
// validasi, dan operasi add/delete.
// Data disimpan ke localStorage via StorageUtil dengan kunci
// 'dashboard_links' sebagai JSON Array<LinkObject>.
// Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8, 7.9, 7.10
// ------------------------------------------------------------
const QuickLinksModule = {
  /** Batas maksimum jumlah link yang dapat disimpan (Requirements: 7.10) */
  MAX_LINKS: 50,

  /** Array of LinkObject yang sedang ditampilkan */
  _links: [],

  /**
   * Monotonic counter — mencegah ID collision ketika dua link dibuat
   * dalam milidetik yang sama.
   * @private
   */
  _idCounter: 0,

  /**
   * Inisialisasi modul: muat data dari storage, render daftar,
   * dan pasang semua event listener.
   * Dipanggil satu kali dari DOMContentLoaded.
   * Requirements: 7.6, 7.7
   */
  init() {
    this._links = this._load();
    this._render();
    this._bindLinkEvents();
  },

  // ----------------------------------------------------------
  // Data Layer (Task 9.1)
  // ----------------------------------------------------------

  /**
   * Muat daftar link dari storage.
   * Kembalikan array kosong jika kunci tidak ada atau data tidak valid.
   * Requirements: 7.6, 7.7
   * @returns {Array}
   * @private
   */
  _load() {
    const data = StorageUtil.get('dashboard_links', []);
    return Array.isArray(data) ? data : [];
  },

  /**
   * Simpan daftar link saat ini ke storage.
   * Requirements: 7.5, 9.4
   * @private
   */
  _save() {
    StorageUtil.set('dashboard_links', this._links);
  },

  /**
   * Buat LinkObject baru dari nama dan URL yang diberikan.
   * Nilai nama dan URL akan di-trim sebelum disimpan.
   * @param {string} name - nama tampilan link (akan di-trim)
   * @param {string} url  - URL target (akan di-trim)
   * @returns {{ id: number, name: string, url: string }}
   * Requirements: 7.2
   * @private
   */
  _createLinkObject(name, url) {
    this._idCounter += 1;
    const id = Date.now() * 1000 + (this._idCounter % 1000);
    return {
      id,
      name: name.trim(),
      url:  url.trim(),
    };
  },

  /**
   * Validasi bahwa URL (setelah trim) diawali dengan 'http://' atau 'https://'.
   * @param {string} url
   * @returns {boolean} true jika URL valid, false jika tidak
   * Requirements: 7.9
   */
  _validateUrl(url) {
    const trimmed = (url || '').trim();
    return trimmed.startsWith('http://') || trimmed.startsWith('https://');
  },

  /**
   * Render ulang seluruh daftar link ke DOM (#quicklinks-list).
   * Setiap item tampil sebagai <li class="quicklink-item"> berisi:
   *   - <a class="quicklink-item__link" href="..." target="_blank" rel="noopener noreferrer">
   *   - <button class="btn-icon"> dengan ikon 🗑️ untuk hapus
   * Juga memperbarui disabled state tombol #link-add-btn jika
   * jumlah link sudah mencapai MAX_LINKS.
   * Requirements: 7.1, 7.3, 7.10
   * @private
   */
  _render() {
    const listEl  = document.getElementById('quicklinks-list');
    const addBtn  = document.getElementById('link-add-btn');
    const feedbackEl = document.getElementById('link-feedback');

    if (!listEl) return;

    // Hapus semua item lama
    listEl.innerHTML = '';

    this._links.forEach((link) => {
      const li = document.createElement('li');
      li.className = 'quicklink-item';
      li.dataset.id = String(link.id);

      // ── Tautan ──
      const anchor = document.createElement('a');
      anchor.className = 'quicklink-item__link';
      anchor.href      = link.url;
      anchor.target    = '_blank';
      anchor.rel       = 'noopener noreferrer';
      anchor.textContent = link.name;
      anchor.title     = link.url;

      // ── Tombol hapus ──
      const deleteBtn = document.createElement('button');
      deleteBtn.type      = 'button';
      deleteBtn.className = 'btn-icon';
      deleteBtn.textContent = '🗑️';
      deleteBtn.setAttribute('aria-label', `Hapus link: ${link.name}`);
      deleteBtn.title = 'Hapus link';

      // Bind delete via event delegation di _bindLinkEvents(); listener ini
      // sebagai fallback agar _render() tetap berfungsi secara mandiri.
      deleteBtn.addEventListener('click', () => {
        if (typeof this.deleteLink === 'function') {
          this.deleteLink(link.id);
        }
      });

      // ── Rakit elemen ──
      li.appendChild(anchor);
      li.appendChild(deleteBtn);
      listEl.appendChild(li);
    });

    // Update disabled state tombol Tambah sesuai batas MAX_LINKS
    // Requirements: 7.10
    if (addBtn) {
      const atMax = this._links.length >= this.MAX_LINKS;
      addBtn.disabled = atMax;

      // Tampilkan / hapus pesan batas maksimum pada feedback span
      if (feedbackEl) {
        if (atMax) {
          feedbackEl.textContent = `Batas maksimum ${this.MAX_LINKS} link telah tercapai.`;
        } else {
          // Hanya hapus pesan batas maksimum; jangan hapus pesan error lain
          if (feedbackEl.textContent.includes('Batas maksimum')) {
            feedbackEl.textContent = '';
          }
        }
      }
    }
  },

  // ----------------------------------------------------------
  // Feedback Helper
  // ----------------------------------------------------------

  /**
   * Tampilkan pesan feedback inline di elemen #link-feedback.
   * @param {string} message - pesan yang ditampilkan; kosong untuk menghapus
   * @private
   */
  _showFeedback(message) {
    const feedbackEl = document.getElementById('link-feedback');
    if (feedbackEl) feedbackEl.textContent = message;
  },

  // ----------------------------------------------------------
  // Operasi CRUD (Task 9.4)
  // ----------------------------------------------------------

  /**
   * Tambahkan quick link baru ke daftar.
   *
   * Validasi (berurutan):
   * 1. Nama tidak boleh kosong
   * 2. URL tidak boleh kosong
   * 3. URL harus diawali http:// atau https://
   * 4. Panjang nama ≤ 100 karakter
   * 5. Panjang URL ≤ 2048 karakter
   * 6. Jumlah link belum mencapai MAX_LINKS (50)
   *
   * Jika semua valid: buat LinkObject, push, save, render, bersihkan input.
   * Feedback inline ditampilkan di #link-feedback untuk setiap penolakan.
   *
   * @param {string} name - nama tampilan link
   * @param {string} url  - URL target
   * Requirements: 7.2, 7.8, 7.9, 7.10
   */
  addLink(name, url) {
    const trimmedName = (name || '').trim();
    const trimmedUrl  = (url  || '').trim();

    // 1. Nama tidak boleh kosong — Requirements: 7.8
    if (trimmedName.length === 0) {
      this._showFeedback('Nama link tidak boleh kosong.');
      return;
    }

    // 2. URL tidak boleh kosong — Requirements: 7.8
    if (trimmedUrl.length === 0) {
      this._showFeedback('URL tidak boleh kosong.');
      return;
    }

    // 3. Validasi format URL — Requirements: 7.9
    if (!this._validateUrl(trimmedUrl)) {
      this._showFeedback('URL harus diawali dengan http:// atau https://');
      return;
    }

    // 4. Panjang nama ≤ 100 karakter — Requirements: 7.2
    if (trimmedName.length > 100) {
      this._showFeedback('Nama tidak boleh lebih dari 100 karakter.');
      return;
    }

    // 5. Panjang URL ≤ 2048 karakter — Requirements: 7.2
    if (trimmedUrl.length > 2048) {
      this._showFeedback('URL tidak boleh lebih dari 2048 karakter.');
      return;
    }

    // 6. Cek batas maksimum — Requirements: 7.10
    if (this._links.length >= this.MAX_LINKS) {
      this._showFeedback(`Batas maksimum ${this.MAX_LINKS} link telah tercapai.`);
      return;
    }

    // Semua valid — buat object, tambahkan, simpan, render
    const link = this._createLinkObject(trimmedName, trimmedUrl);
    this._links.push(link);
    this._save();
    this._render();

    // Bersihkan input dan feedback setelah berhasil
    const nameInput = document.getElementById('link-name-input');
    const urlInput  = document.getElementById('link-url-input');
    if (nameInput) nameInput.value = '';
    if (urlInput)  urlInput.value  = '';
    this._showFeedback('');
  },

  /**
   * Hapus quick link dengan id tertentu dari daftar.
   * @param {number} id - id LinkObject yang akan dihapus
   * Requirements: 7.4
   */
  deleteLink(id) {
    this._links = this._links.filter((link) => link.id !== id);
    this._save();
    this._render();
  },

  // ----------------------------------------------------------
  // Event Binding (Task 9.4)
  // ----------------------------------------------------------

  /**
   * Pasang semua event listener untuk QuickLinksModule:
   * - #link-add-btn klik → addLink
   * - Event delegation pada #quicklinks-list untuk tombol hapus → deleteLink
   *
   * Menggunakan event delegation agar tombol hapus pada item yang
   * di-render secara dinamis tetap berfungsi tanpa perlu rebind.
   *
   * Requirements: 7.2, 7.4
   * @private
   */
  _bindLinkEvents() {
    // ── Tombol Tambah ──
    const addBtn   = document.getElementById('link-add-btn');
    const nameInput = document.getElementById('link-name-input');
    const urlInput  = document.getElementById('link-url-input');

    if (addBtn) {
      addBtn.addEventListener('click', () => {
        this.addLink(
          nameInput ? nameInput.value : '',
          urlInput  ? urlInput.value  : ''
        );
      });
    }

    // ── Event delegation pada #quicklinks-list untuk tombol hapus ──
    const listEl = document.getElementById('quicklinks-list');
    if (!listEl) return;

    listEl.addEventListener('click', (e) => {
      // Cari <li class="quicklink-item"> terdekat dari target klik
      const li = e.target.closest('.quicklink-item');
      if (!li) return;

      const id = Number(li.dataset.id);

      // Tombol hapus (🗑️) — identifikasi via class btn-icon dalam li
      const btn = e.target.closest('button.btn-icon');
      if (btn) {
        this.deleteLink(id);
      }
    });
  },
};

// ------------------------------------------------------------
// Inisialisasi aplikasi
// Urutan kritis: StorageUtil → ThemeModule.init (sinkronkan state
// dari inline script) → modul lain → ThemeModule.bindToggle
// ------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  StorageUtil.init();

  // ThemeModule.init() hanya membaca state class yang sudah diterapkan
  // oleh inline script di <head>. Ini harus dipanggil lebih awal
  // agar _current akurat sebelum modul lain mengecek tema.
  ThemeModule.init();

  // Modul lain akan diinisialisasi di sini setelah diimplementasi:
  GreetingModule.init();
  PomodoroModule.init();
  TodoModule.init();
  QuickLinksModule.init();

  // Pasang event listener tombol toggle setelah DOM siap
  ThemeModule.bindToggle();
});
