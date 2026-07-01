# Design Document — Todo Life Dashboard

## Overview

Todo Life Dashboard adalah SPA (Single Page Application) berbasis vanilla web yang berjalan sepenuhnya di browser tanpa backend, tanpa framework, dan tanpa library eksternal. Seluruh data dikelola melalui Browser Local Storage API.

Aplikasi terdiri dari lima widget utama yang dirender dalam satu halaman HTML (`index.html`):

| Widget | Tanggung Jawab |
|---|---|
| `Greeting_Widget` | Jam realtime, tanggal (bahasa Indonesia), salam berbasis waktu, nama kustom |
| `Pomodoro_Timer` | Hitung mundur 25 menit, kontrol Start/Stop/Reset, notifikasi selesai |
| `Todo_List` | CRUD tugas, pencegahan duplikat, persisten ke localStorage |
| `Quick_Links` | Tambah/hapus tautan favorit, max 50 link, buka di tab baru |
| `Theme_Manager` | Toggle light/dark, deteksi preferensi OS, no-flash on reload |

Semua logika disatukan dalam satu file `js/script.js` menggunakan modul objek (IIFE / object literal) per widget. Semua gaya disatukan dalam `css/style.css` dengan CSS Custom Properties untuk theming.

---

## Architecture

### High-Level Architecture

```
┌──────────────────────────────────────────────┐
│                  index.html                   │
│  ┌──────────────────────────────────────────┐ │
│  │               DOM Layer                  │ │
│  │  Header  │  Main Grid  │  Notifications  │ │
│  └──────────────────────────────────────────┘ │
│  ┌──────────────────────────────────────────┐ │
│  │            js/script.js                  │ │
│  │  ┌────────┐ ┌───────┐ ┌───────┐ ┌─────┐ │ │
│  │  │Greeting│ │Pomodoro│ │ Todo  │ │Links│ │ │
│  │  │ Module │ │ Module │ │Module │ │ Mod │ │ │
│  │  └────────┘ └───────┘ └───────┘ └─────┘ │ │
│  │  ┌────────────────────────────────────┐  │ │
│  │  │         Theme Module               │  │ │
│  │  └────────────────────────────────────┘  │ │
│  │  ┌────────────────────────────────────┐  │ │
│  │  │        Storage Utility             │  │ │
│  │  └────────────────────────────────────┘  │ │
│  └──────────────────────────────────────────┘ │
│  ┌──────────────────────────────────────────┐ │
│  │         Browser Local Storage            │ │
│  │  dashboard_user_name │ dashboard_theme   │ │
│  │  dashboard_todos     │ dashboard_links   │ │
│  └──────────────────────────────────────────┘ │
└──────────────────────────────────────────────┘
```

### Initialization Flow

Urutan inisialisasi kritis untuk mencegah flash dan memastikan data tersedia sebelum render:

```
DOMContentLoaded
  │
  ├─▶ ThemeModule.init()        ← injeksi <script> inline di <head> untuk no-flash
  │       └─ baca localStorage('dashboard_theme')
  │       └─ terapkan class 'theme-dark' / 'theme-light' ke <html>
  │
  ├─▶ StorageUtil.load()        ← baca semua kunci sekaligus (≤500ms)
  │
  ├─▶ GreetingModule.init()
  ├─▶ PomodoroModule.init()
  ├─▶ TodoModule.init()
  ├─▶ QuickLinksModule.init()
  └─▶ ThemeModule.bindToggle()
```

> **Catatan penting**: ThemeModule harus diinisialisasi via script inline di `<head>` (sebelum `<body>` diparse) untuk menghindari FOUC (Flash of Unstyled Content) / flash tema yang salah — sesuai Requirement 8.4.

### Responsive Layout Strategy (Mobile-First)

```
320px  → Single column, semua widget stack vertikal
480px+ → Beberapa widget melebar / side-by-side jika ruang cukup
768px+ → Multi-column grid (CSS Grid), widget tersusun 2–3 kolom
```

---

## Components and Interfaces

### 1. Storage Utility (`StorageUtil`)

Abstraksi atas `localStorage` untuk penanganan error terpusat dan deteksi ketidaktersediaan storage.

```js
const StorageUtil = {
  isAvailable: false,       // diset saat init, false jika localStorage tidak tersedia

  init() { /* cek ketersediaan, tampilkan warning jika tidak tersedia */ },
  get(key, fallback = null) { /* JSON.parse dengan try/catch, kembalikan fallback jika gagal */ },
  set(key, value) { /* JSON.stringify + localStorage.setItem */ },
  remove(key) { /* localStorage.removeItem */ },
};
```

**Catatan**: Jika `localStorage` tidak tersedia, `StorageUtil` beralih ke penyimpanan in-memory (`_memStore`) dan menampilkan banner peringatan. Semua modul lain menggunakan `StorageUtil` — tidak ada akses langsung ke `localStorage`.

---

### 2. Greeting Module (`GreetingModule`)

```js
const GreetingModule = {
  _intervalId: null,
  _userName: '',

  init() { /* baca nama dari storage, render, mulai interval clock */ },
  _startClock() { /* setInterval 1000ms, update jam + tanggal + salam */ },
  _formatTime(date) { /* → 'HH:MM:SS' */ },
  _formatDate(date) { /* → 'Selasa, 1 Juli 2025' (nama hari & bulan dalam Bahasa Indonesia) */ },
  _getGreeting(hour) { /* → 'Selamat Pagi' | 'Selamat Siang' | 'Selamat Sore' | 'Selamat Malam' */ },
  _renderName() { /* tampilkan nama atau 'Pengguna' */ },
  _enterEditMode() { /* tampilkan input field, isi dengan nama saat ini */ },
  _exitEditMode(save) { /* save=true: validasi & simpan; save=false: batalkan */ },
  _saveName(rawInput) { /* trim, validasi panjang ≤50, simpan atau reset ke default */ },
};
```

**Lokalisasi tanggal**: Menggunakan `Intl.DateTimeFormat` dengan `locale: 'id-ID'` sebagai primary approach. Fallback ke tabel statis nama hari/bulan Bahasa Indonesia jika API tidak tersupport.

```js
// Nama hari (fallback)
const HARI = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
// Nama bulan (fallback)
const BULAN = ['Januari','Februari','Maret','April','Mei','Juni',
               'Juli','Agustus','September','Oktober','November','Desember'];
```

---

### 3. Pomodoro Module (`PomodoroModule`)

```js
const PomodoroModule = {
  DURATION_SECONDS: 25 * 60,  // 1500
  _remaining: 1500,
  _intervalId: null,
  _isRunning: false,

  init() { /* render awal, bind event listener tombol */ },
  start() { /* guard: isRunning || remaining===0 → return; setInterval 1000ms */ },
  stop() { /* clearInterval, isRunning=false, update UI */ },
  reset() { /* clearInterval, remaining=DURATION_SECONDS, isRunning=false, update UI */ },
  _tick() { /* remaining--, update display; jika 0 → _onComplete() */ },
  _onComplete() { /* stop timer, tampilkan notifikasi, disable tombol Start */ },
  _updateDisplay() { /* format MM:SS, update DOM */ },
  _updateButtons() { /* atur disabled state tombol Start/Stop sesuai state */ },
  _showNotification() { /* render notifikasi on-screen, ikat tombol tutup */ },
  _hideNotification() { /* sembunyikan / hapus elemen notifikasi */ },
};
```

---

### 4. Todo Module (`TodoModule`)

```js
const TodoModule = {
  _todos: [],   // Array of TodoObject

  init() { /* load dari storage, render daftar, bind event input */ },
  _load() { /* StorageUtil.get('dashboard_todos', []); validasi array */ },
  _save() { /* StorageUtil.set('dashboard_todos', this._todos) */ },
  _render() { /* render ulang seluruh daftar, sorted oldest-first */ },
  addTodo(text) { /* trim, validasi kosong, validasi duplikat CI, buat object, push, save, render */ },
  editTodo(id, newText) { /* validasi, update object, save, render */ },
  toggleTodo(id) { /* flip completed, save, render */ },
  deleteTodo(id) { /* filter, save, render */ },
  _isDuplicate(text) { /* toLowerCase comparison terhadap semua todos */ },
  _createTodoObject(text) { /* { id: Date.now(), text, completed: false, createdAt: 'YYYY-MM-DD' } */ },
  _sortTodos(todos) { /* sort by createdAt ASC, id ASC sebagai tiebreaker */ },
};
```

---

### 5. Quick Links Module (`QuickLinksModule`)

```js
const QuickLinksModule = {
  MAX_LINKS: 50,
  _links: [],   // Array of LinkObject

  init() { /* load dari storage, render, bind event */ },
  _load() { /* StorageUtil.get('dashboard_links', []) */ },
  _save() { /* StorageUtil.set('dashboard_links', this._links) */ },
  _render() { /* render daftar link, update disabled state tombol tambah */ },
  addLink(name, url) { /* validasi nama & url, validasi prefix http(s), cek max, buat object */ },
  deleteLink(id) { /* filter, save, render */ },
  _validateUrl(url) { /* kembalikan true jika dimulai dengan http:// atau https:// */ },
  _createLinkObject(name, url) { /* { id: Date.now(), name: name.trim(), url: url.trim() } */ },
};
```

---

### 6. Theme Module (`ThemeModule`)

```js
// Inline script di <head> index.html untuk mencegah flash:
// (function() {
//   var t = localStorage.getItem('dashboard_theme');
//   var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
//   if (t === 'dark' || (!t && prefersDark)) {
//     document.documentElement.classList.add('theme-dark');
//   }
// })();

const ThemeModule = {
  _current: 'light',

  init() { /* baca state dari class di <html>, set _current */ },
  bindToggle() { /* bind click handler ke tombol toggle */ },
  toggle() { /* flip theme, terapkan class, simpan ke storage, update ikon tombol */ },
  _apply(theme) { /* add/remove 'theme-dark' dari document.documentElement */ },
};
```

**Strategi No-Flash**: Tema diaplikasikan via class `theme-dark` pada elemen `<html>` melalui script inline di `<head>`. CSS memakai `:root.theme-dark { }` untuk overriding custom properties.

---

## Data Models

### TodoObject

```js
{
  id: Number,          // Date.now() saat pembuatan — unique identifier
  text: String,        // teks tugas setelah trim, max tidak dibatasi (display truncation di CSS)
  completed: Boolean,  // false = belum selesai, true = selesai
  createdAt: String    // format 'YYYY-MM-DD', tanggal pembuatan (lokal device)
}
```

**Contoh:**
```json
{
  "id": 1751234567890,
  "text": "Belajar JavaScript",
  "completed": false,
  "createdAt": "2025-07-01"
}
```

**Aturan duplikasi**: Perbandingan `text.trim().toLowerCase()` terhadap semua item yang ada, termasuk yang `completed: true`.

**Urutan tampilan**: `createdAt` ASC, `id` ASC sebagai tiebreaker.

---

### LinkObject

```js
{
  id: Number,    // Date.now() saat pembuatan
  name: String,  // nama tampilan, max 100 karakter (setelah trim)
  url: String    // URL valid, harus diawali http:// atau https://, max 2048 karakter
}
```

**Contoh:**
```json
{
  "id": 1751234599999,
  "name": "GitHub",
  "url": "https://github.com"
}
```

---

### LocalStorage Keys

| Kunci | Tipe Nilai | Deskripsi |
|---|---|---|
| `dashboard_user_name` | `String` | Nama pengguna kustom; dihapus jika pengguna mengosongkan field |
| `dashboard_theme` | `'light'` \| `'dark'` | Preferensi tema aktif |
| `dashboard_todos` | `JSON Array<TodoObject>` | Seluruh daftar tugas |
| `dashboard_links` | `JSON Array<LinkObject>` | Seluruh daftar quick link |

---

### Validasi Input — Ringkasan

| Field | Aturan |
|---|---|
| Nama pengguna | Trim; ≤50 karakter; kosong/spasi → reset ke "Pengguna", hapus key |
| Teks tugas | Trim; tidak boleh kosong; case-insensitive unique di daftar |
| Nama link | Trim; tidak boleh kosong; ≤100 karakter |
| URL link | Trim; tidak boleh kosong; harus `http://` atau `https://`; ≤2048 karakter |
| Jumlah link | Maksimum 50 |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

---

### Property 1: Salam berubah sesuai rentang jam

*For any* nilai jam integer antara 0–23, fungsi `_getGreeting(hour)` SHALL mengembalikan tepat satu dari empat string salam yang valid: "Selamat Pagi" (5–11), "Selamat Siang" (12–14), "Selamat Sore" (15–17), atau "Selamat Malam" (18–23, 0–4) — dan tidak pernah mengembalikan string lain atau nilai undefined.

**Validates: Requirements 2.1, 2.2, 2.3, 2.4**

---

### Property 2: Nama pengguna yang valid tersimpan dan terbaca kembali (round-trip)

*For any* string yang telah di-trim dengan panjang 1–50 karakter, setelah `_saveName(input)` dipanggil, `StorageUtil.get('dashboard_user_name')` SHALL mengembalikan string tersebut secara identik.

**Validates: Requirements 3.4, 3.6, 9.1**

---

### Property 3: Input nama kosong atau spasi mereset ke default

*For any* string yang seluruhnya terdiri dari karakter whitespace (termasuk string kosong), setelah `_saveName(input)` dipanggil, kunci `dashboard_user_name` SHALL tidak ada di storage dan tampilan SHALL menampilkan "Pengguna".

**Validates: Requirements 3.8**

---

### Property 4: Penambahan tugas baru memperbesar daftar

*For any* daftar tugas yang ada dan string teks tugas yang valid (setelah trim tidak kosong dan tidak duplikat secara case-insensitive), setelah `TodoModule.addTodo(text)` dipanggil, panjang `_todos` SHALL bertambah tepat satu.

**Validates: Requirements 5.2**

---

### Property 5: Penolakan tugas duplikat (case-insensitive)

*For any* daftar tugas yang mengandung minimal satu item, dan *for any* string yang secara case-insensitive identik (setelah trim) dengan teks item yang sudah ada, `TodoModule.addTodo(text)` SHALL menolak penambahan sehingga panjang `_todos` tidak berubah.

**Validates: Requirements 6.1, 6.2**

---

### Property 6: Penolakan tugas teks kosong

*For any* string yang seluruhnya terdiri dari whitespace (termasuk string kosong), `TodoModule.addTodo(text)` SHALL menolak penambahan sehingga `_todos` tidak berubah.

**Validates: Requirements 5.11**

---

### Property 7: Todo round-trip ke localStorage

*For any* daftar `_todos` yang valid setelah operasi tulis (add/edit/toggle/delete), `StorageUtil.get('dashboard_todos')` SHALL mengembalikan array yang secara struktural ekuivalen (id, text, completed, createdAt identik untuk setiap elemen).

**Validates: Requirements 5.8, 9.3**

---

### Property 8: Toggle `completed` bersifat idempoten dua kali

*For any* `TodoObject`, memanggil `toggleTodo(id)` dua kali berturut-turut SHALL menghasilkan nilai `completed` yang sama dengan nilai awal.

**Validates: Requirements 5.6**

---

### Property 9: Urutan tampilan tugas oldest-first

*For any* daftar tugas dengan berbagai nilai `createdAt` dan `id`, hasil `_sortTodos(todos)` SHALL memiliki urutan ascending berdasarkan `createdAt`, dan untuk item dengan `createdAt` yang sama, urutan ascending berdasarkan `id`.

**Validates: Requirements 5.1**

---

### Property 10: Validasi URL quick link

*For any* string URL, `_validateUrl(url)` SHALL mengembalikan `true` jika dan hanya jika string (setelah trim) diawali tepat dengan `"http://"` atau `"https://"`.

**Validates: Requirements 7.9**

---

### Property 11: Penambahan link baru memperbesar daftar

*For any* daftar link dengan panjang 0–49 dan input nama/URL yang valid, setelah `QuickLinksModule.addLink(name, url)` dipanggil, panjang `_links` SHALL bertambah tepat satu.

**Validates: Requirements 7.2**

---

### Property 12: Link round-trip ke localStorage

*For any* daftar `_links` yang valid setelah operasi add/delete, `StorageUtil.get('dashboard_links')` SHALL mengembalikan array yang secara struktural ekuivalen (id, name, url identik untuk setiap elemen).

**Validates: Requirements 7.5, 9.4**

---

### Property 13: Batas maksimum quick link

*For any* daftar link yang telah mencapai 50 item, `QuickLinksModule.addLink(name, url)` SHALL menolak penambahan sehingga panjang `_links` tetap 50.

**Validates: Requirements 7.10**

---

### Property 14: Tema tersimpan dan terbaca kembali (round-trip)

*For any* nilai tema yang valid (`'light'` atau `'dark'`), setelah `ThemeModule.toggle()` atau `ThemeModule._apply(theme)` dipanggil, `StorageUtil.get('dashboard_theme')` SHALL mengembalikan nilai tema tersebut, dan class `theme-dark` pada `document.documentElement` SHALL hadir jika dan hanya jika tema aktif adalah `'dark'`.

**Validates: Requirements 8.3, 9.2**

---

## Error Handling

### Hierarki Penanganan Error

| Skenario | Strategi |
|---|---|
| `localStorage` tidak tersedia | `StorageUtil.init()` menangkap exception, aktifkan mode in-memory, tampilkan banner peringatan |
| Data JSON rusak di storage | `StorageUtil.get()` mengembalikan `fallback`; modul berjalan dengan data kosong |
| Zona waktu perangkat tidak terbaca | `GreetingModule._startClock()` menangkap exception, tampilkan pesan error di area jam |
| Input validasi gagal | Setiap modul menampilkan pesan umpan balik inline dekat input; tidak ada `alert()` |
| `Date.now()` collision untuk ID | Sangat tidak mungkin; jika terjadi, id terakhir menimpa (diterima sebagai trade-off) |

### Prinsip Error Handling

1. **Graceful degradation**: Kegagalan satu komponen tidak boleh mempengaruhi komponen lain.
2. **No silent failures**: Setiap error yang memengaruhi UX harus dikomunikasikan ke pengguna.
3. **No `alert()` / `confirm()`**: Semua feedback ditampilkan inline dalam DOM.
4. **Try/catch di boundaries**: Semua operasi `localStorage` dibungkus dalam try/catch di `StorageUtil`.

---

## Testing Strategy

### Dual Testing Approach

Testing menggunakan dua lapisan komplementer:

1. **Unit Tests (Example-Based)**: Verifikasi contoh spesifik, edge case, dan kondisi error.
2. **Property-Based Tests (PBT)**: Verifikasi properti universal di atas input yang di-generate secara acak.

### Property-Based Testing

**Library**: [fast-check](https://fast-check.io/) — library PBT untuk JavaScript/TypeScript yang matang dan aktif.

**Konfigurasi**:
- Minimum **100 iterasi** per property test (konfigurasi default fast-check sudah 100).
- Setiap property test diberi komentar referensi ke desain:
  ```js
  // Feature: todo-life-dashboard, Property 4: Penambahan tugas baru memperbesar daftar
  ```

**Cakupan Properties**: Semua 14 correctness properties di atas harus diimplementasi sebagai property-based test dengan fast-check.

**Contoh property test (Property 5 — duplikasi case-insensitive)**:
```js
// Feature: todo-life-dashboard, Property 5: Penolakan tugas duplikat (case-insensitive)
it('menolak duplikat case-insensitive', () => {
  fc.assert(fc.property(
    fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
    fc.integer({ min: 0 }),
    (texts, idx) => {
      const module = createFreshTodoModule(texts);
      const existing = texts[idx % texts.length];
      const variant = randomCaseVariant(existing); // e.g. 'bELAJAR'
      const before = module._todos.length;
      module.addTodo(variant);
      return module._todos.length === before;
    }
  ), { numRuns: 100 });
});
```

### Unit Tests

Fokus unit test pada:

- **Spesifik contoh** yang mendemonstrasikan perilaku benar (tidak perlu exhaustive)
- **Edge cases** yang sulit di-generate secara acak: string dengan karakter multibyte, URL dengan path kompleks, nama pengguna dengan emoji
- **Integrasi antar modul**: memastikan `TodoModule._save()` memanggil `StorageUtil.set()` dengan argumen benar
- **Error conditions**: respons modul terhadap localStorage tidak tersedia, JSON rusak, dll.

Contoh unit test yang dianjurkan (bukan exhaustive):

```
Greeting:
  ✓ _getGreeting(5) → 'Selamat Pagi'
  ✓ _getGreeting(11) → 'Selamat Pagi'
  ✓ _getGreeting(12) → 'Selamat Siang'
  ✓ _getGreeting(15) → 'Selamat Sore'
  ✓ _getGreeting(18) → 'Selamat Malam'
  ✓ _getGreeting(0) → 'Selamat Malam'

Todo:
  ✓ addTodo('') → ditolak
  ✓ addTodo('   ') → ditolak
  ✓ addTodo('Belajar') lalu addTodo('BELAJAR') → ditolak
  ✓ Data JSON rusak di storage → modul mulai dengan []

QuickLinks:
  ✓ addLink('GitHub', 'ftp://github.com') → ditolak
  ✓ addLink('', 'https://github.com') → ditolak
  ✓ 50 link tersimpan → addLink(...) berikutnya ditolak

Theme:
  ✓ Tidak ada storage + OS dark → class 'theme-dark' diterapkan
  ✓ Storage 'light' → class 'theme-dark' tidak diterapkan
```

### Test Coverage Targets

| Layer | Target |
|---|---|
| Logika validasi (pure functions) | ≥90% line coverage |
| Interaksi storage | ≥80% |
| DOM manipulation | Snapshot / integration test |
| Property tests | 14 properties × 100 iterasi min |
