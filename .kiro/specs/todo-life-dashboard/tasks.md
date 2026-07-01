# Implementation Plan: Todo Life Dashboard

## Overview

Implementasi SPA berbasis vanilla HTML/CSS/JavaScript yang berjalan sepenuhnya di browser. Seluruh logika diorganisir dalam modul objek di `js/script.js`, gaya di `css/style.css`, dan satu entry-point di `index.html`. Data persisten menggunakan Browser Local Storage API.

## Tasks

- [x] 1. Buat struktur file proyek dan kerangka HTML
  - Buat `index.html` dengan elemen HTML semantik (`<header>`, `<main>`, `<section>`, `<footer>`)
  - Tambahkan inline `<script>` di `<head>` untuk no-flash theme detection
  - Buat file `css/style.css` dengan CSS Custom Properties (variabel warna, spacing, tema light/dark)
  - Buat file `js/script.js` dengan placeholder untuk setiap modul (StorageUtil, GreetingModule, PomodoroModule, TodoModule, QuickLinksModule, ThemeModule)
  - Pasang link `<script src="js/script.js">` dan `<link rel="stylesheet" href="css/style.css">` di `index.html`
  - _Requirements: 10.5, 11.1, 11.2, 11.3, 11.4_

- [x] 2. Implementasi StorageUtil dan ThemeModule
  - [x] 2.1 Implementasi `StorageUtil`
    - Tulis objek `StorageUtil` dengan method `init()`, `get(key, fallback)`, `set(key, value)`, `remove(key)`
    - Tangani kasus `localStorage` tidak tersedia: aktifkan in-memory store (`_memStore`) dan tampilkan banner peringatan inline
    - Bungkus semua operasi `localStorage` dalam try/catch
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.6_

  - [ ]* 2.2 Tulis unit tests untuk StorageUtil
    - Test `get()` dengan JSON rusak → kembalikan fallback
    - Test `set()` / `get()` round-trip untuk string, array, object
    - Test perilaku in-memory saat `localStorage` tidak tersedia
    - _Requirements: 9.6_

  - [x] 2.3 Implementasi `ThemeModule`
    - Tulis inline script di `<head>` index.html: baca `dashboard_theme` dari localStorage, terapkan class `theme-dark` ke `<html>` sebelum render
    - Tulis objek `ThemeModule` dengan method `init()`, `bindToggle()`, `toggle()`, `_apply(theme)`
    - Update ikon tombol toggle (matahari/bulan) sesuai tema aktif
    - Simpan preferensi ke `dashboard_theme` via `StorageUtil`
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 9.2_

  - [ ]* 2.4 Tulis property test untuk ThemeModule (Property 14)
    - **Property 14: Tema tersimpan dan terbaca kembali (round-trip)**
    - **Validates: Requirements 8.3, 9.2**
    - Test dengan fast-check bahwa untuk setiap nilai tema valid (`'light'` atau `'dark'`), setelah toggle/apply, storage dan class `theme-dark` konsisten

  - [ ]* 2.5 Tulis unit tests untuk ThemeModule
    - Test: tidak ada storage + OS dark → class `theme-dark` diterapkan
    - Test: storage `'light'` → class `theme-dark` tidak diterapkan
    - _Requirements: 8.4, 8.5, 8.6_

- [x] 3. Checkpoint — Pastikan semua tests lulus
  - Pastikan semua tests lulus, tanyakan ke user jika ada pertanyaan.

- [x] 4. Implementasi GreetingModule
  - [x] 4.1 Implementasi `GreetingModule` — clock dan lokalisasi tanggal
    - Tulis method `_formatTime(date)` → `'HH:MM:SS'`
    - Tulis method `_formatDate(date)` menggunakan `Intl.DateTimeFormat` dengan locale `'id-ID'`; fallback ke tabel statis `HARI` dan `BULAN`
    - Tulis method `_startClock()` yang memanggil `setInterval` 1000ms, update jam + tanggal + salam di DOM
    - Tangani exception zona waktu: tampilkan pesan error di area jam
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

  - [x] 4.2 Implementasi `GreetingModule` — salam berbasis waktu
    - Tulis method `_getGreeting(hour)` yang mengembalikan string salam sesuai rentang jam (Pagi 5–11, Siang 12–14, Sore 15–17, Malam 18–23 & 0–4)
    - Integrasikan ke `_startClock()` sehingga salam diperbarui otomatis saat rentang waktu berubah
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

  - [ ]* 4.3 Tulis property test untuk GreetingModule (Property 1)
    - **Property 1: Salam berubah sesuai rentang jam**
    - **Validates: Requirements 2.1, 2.2, 2.3, 2.4**
    - Test dengan fast-check bahwa untuk setiap integer 0–23, `_getGreeting(hour)` mengembalikan tepat satu dari empat string salam yang valid

  - [x] 4.4 Implementasi `GreetingModule` — nama pengguna kustom
    - Tulis method `init()`: baca nama dari `StorageUtil.get('dashboard_user_name')`, render greeting
    - Tulis method `_renderName()`: tampilkan nama atau default `'Pengguna'`
    - Tulis method `_enterEditMode()` dan `_exitEditMode(save)`: tampilkan/tutup input field
    - Tulis method `_saveName(rawInput)`: trim, validasi panjang ≤50, simpan atau hapus kunci dari storage
    - Bind event: klik area nama → edit mode; Enter/Save → simpan; Escape/Cancel → batalkan
    - Tampilkan pesan error inline jika input melebihi 50 karakter; nonaktifkan tombol simpan
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8_

  - [ ]* 4.5 Tulis property test untuk GreetingModule (Property 2)
    - **Property 2: Nama pengguna yang valid tersimpan dan terbaca kembali (round-trip)**
    - **Validates: Requirements 3.4, 3.6, 9.1**
    - Test dengan fast-check bahwa untuk string trim 1–50 karakter, setelah `_saveName()`, `StorageUtil.get('dashboard_user_name')` mengembalikan string tersebut secara identik

  - [ ]* 4.6 Tulis property test untuk GreetingModule (Property 3)
    - **Property 3: Input nama kosong atau spasi mereset ke default**
    - **Validates: Requirements 3.8**
    - Test dengan fast-check bahwa untuk string yang seluruhnya whitespace, setelah `_saveName()`, kunci `dashboard_user_name` tidak ada dan tampilan menampilkan `'Pengguna'`

  - [ ]* 4.7 Tulis unit tests untuk GreetingModule
    - Test `_getGreeting(5)` → `'Selamat Pagi'`, `(12)` → `'Selamat Siang'`, `(15)` → `'Selamat Sore'`, `(18)` → `'Selamat Malam'`, `(0)` → `'Selamat Malam'`, `(11)` → `'Selamat Pagi'`
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

- [x] 5. Implementasi PomodoroModule
  - [x] 5.1 Implementasi `PomodoroModule`
    - Tulis objek `PomodoroModule` dengan `DURATION_SECONDS = 1500`, method `init()`, `start()`, `stop()`, `reset()`, `_tick()`, `_onComplete()`, `_updateDisplay()`, `_updateButtons()`
    - `start()`: guard jika sudah berjalan atau sisa waktu = 0; set `setInterval` 1000ms
    - `stop()`: `clearInterval`, update UI
    - `reset()`: `clearInterval`, kembalikan ke 1500, update UI
    - `_tick()`: kurangi `_remaining`, update display; jika 0 → `_onComplete()`
    - `_onComplete()`: stop timer, tampilkan notifikasi, disable tombol Start
    - `_updateButtons()`: atur disabled state Start/Stop sesuai state
    - Tulis method `_showNotification()` dan `_hideNotification()` untuk notifikasi on-screen
    - Bind event tombol Start, Stop, Reset dan tombol tutup notifikasi
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10, 4.11_

  - [ ]* 5.2 Tulis unit tests untuk PomodoroModule
    - Test state tombol: berjalan → Start disabled, Stop enabled; berhenti → Start enabled, Stop disabled
    - Test `reset()` mengembalikan `_remaining` ke 1500 dari berbagai state
    - Test `_onComplete()` memanggil stop dan menampilkan notifikasi
    - _Requirements: 4.2, 4.4, 4.5, 4.7, 4.8, 4.9, 4.10, 4.11_

- [x] 6. Checkpoint — Pastikan semua tests lulus
  - Pastikan semua tests lulus, tanyakan ke user jika ada pertanyaan.

- [x] 7. Implementasi TodoModule
  - [x] 7.1 Implementasi `TodoModule` — data layer dan render
    - Tulis method `_load()`: `StorageUtil.get('dashboard_todos', [])`, validasi hasil adalah array; jika tidak valid, gunakan `[]`
    - Tulis method `_save()`: `StorageUtil.set('dashboard_todos', this._todos)`
    - Tulis method `_createTodoObject(text)`: `{ id: Date.now(), text: text.trim(), completed: false, createdAt: 'YYYY-MM-DD' }`
    - Tulis method `_sortTodos(todos)`: sort ascending berdasarkan `createdAt`, tiebreaker `id` ASC
    - Tulis method `_render()`: render ulang seluruh daftar sorted oldest-first ke DOM
    - _Requirements: 5.1, 5.8, 5.9, 5.10_

  - [ ]* 7.2 Tulis property test untuk TodoModule (Property 7)
    - **Property 7: Todo round-trip ke localStorage**
    - **Validates: Requirements 5.8, 9.3**
    - Test dengan fast-check bahwa setelah operasi write, `StorageUtil.get('dashboard_todos')` mengembalikan array yang struktural ekuivalen

  - [ ]* 7.3 Tulis property test untuk TodoModule (Property 9)
    - **Property 9: Urutan tampilan tugas oldest-first**
    - **Validates: Requirements 5.1**
    - Test dengan fast-check bahwa `_sortTodos(todos)` selalu menghasilkan urutan ascending `createdAt`, tiebreaker `id` ASC

  - [x] 7.4 Implementasi `TodoModule` — operasi CRUD
    - Tulis method `addTodo(text)`: trim, tolak kosong (tampilkan feedback), cek duplikat CI via `_isDuplicate()`, buat object, push, save, render
    - Tulis method `_isDuplicate(text)`: `text.trim().toLowerCase()` dibandingkan semua `_todos[i].text.toLowerCase()`
    - Tulis method `editTodo(id, newText)`: validasi, update `text`, save, render
    - Tulis method `toggleTodo(id)`: flip `completed`, save, render
    - Tulis method `deleteTodo(id)`: filter, save, render
    - Bind event: tombol tambah & Enter → `addTodo`; tombol edit → edit mode; Save/Enter → `editTodo`; Cancel/Escape → tutup edit; checkbox → `toggleTodo`; tombol hapus → `deleteTodo`
    - Tampilkan feedback inline (bukan `alert()`) untuk input kosong dan duplikat
    - _Requirements: 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.11, 6.1, 6.2, 6.3_

  - [ ]* 7.5 Tulis property test untuk TodoModule (Property 4)
    - **Property 4: Penambahan tugas baru memperbesar daftar**
    - **Validates: Requirements 5.2**
    - Test dengan fast-check bahwa untuk teks valid (non-empty, non-duplikat), `addTodo()` menambah panjang `_todos` tepat satu

  - [ ]* 7.6 Tulis property test untuk TodoModule (Property 5)
    - **Property 5: Penolakan tugas duplikat (case-insensitive)**
    - **Validates: Requirements 6.1, 6.2**
    - Test dengan fast-check bahwa string yang case-insensitively identik dengan entri yang ada ditolak tanpa mengubah panjang `_todos`

  - [ ]* 7.7 Tulis property test untuk TodoModule (Property 6)
    - **Property 6: Penolakan tugas teks kosong**
    - **Validates: Requirements 5.11**
    - Test dengan fast-check bahwa string seluruhnya whitespace ditolak dan `_todos` tidak berubah

  - [ ]* 7.8 Tulis property test untuk TodoModule (Property 8)
    - **Property 8: Toggle `completed` bersifat idempoten dua kali**
    - **Validates: Requirements 5.6**
    - Test dengan fast-check bahwa memanggil `toggleTodo(id)` dua kali menghasilkan nilai `completed` yang sama dengan nilai awal

  - [ ]* 7.9 Tulis unit tests untuk TodoModule
    - Test `addTodo('')` → ditolak
    - Test `addTodo('   ')` → ditolak
    - Test `addTodo('Belajar')` lalu `addTodo('BELAJAR')` → ditolak
    - Test data JSON rusak di storage → modul mulai dengan `[]`
    - _Requirements: 5.10, 5.11, 6.1, 6.2_

- [x] 8. Checkpoint — Pastikan semua tests lulus
  - Pastikan semua tests lulus, tanyakan ke user jika ada pertanyaan.

- [x] 9. Implementasi QuickLinksModule
  - [x] 9.1 Implementasi `QuickLinksModule` — data layer dan render
    - Tulis method `_load()`: `StorageUtil.get('dashboard_links', [])`
    - Tulis method `_save()`: `StorageUtil.set('dashboard_links', this._links)`
    - Tulis method `_createLinkObject(name, url)`: `{ id: Date.now(), name: name.trim(), url: url.trim() }`
    - Tulis method `_render()`: render daftar link sebagai tombol/tautan `target="_blank"`, update disabled state tombol tambah jika `_links.length >= MAX_LINKS`
    - Tulis method `_validateUrl(url)`: kembalikan `true` jika `url.trim()` diawali `'http://'` atau `'https://'`
    - _Requirements: 7.1, 7.3, 7.5, 7.6, 7.7_

  - [ ]* 9.2 Tulis property test untuk QuickLinksModule (Property 10)
    - **Property 10: Validasi URL quick link**
    - **Validates: Requirements 7.9**
    - Test dengan fast-check bahwa `_validateUrl(url)` mengembalikan `true` jika dan hanya jika url (setelah trim) diawali `'http://'` atau `'https://'`

  - [ ]* 9.3 Tulis property test untuk QuickLinksModule (Property 12)
    - **Property 12: Link round-trip ke localStorage**
    - **Validates: Requirements 7.5, 9.4**
    - Test dengan fast-check bahwa setelah add/delete, `StorageUtil.get('dashboard_links')` mengembalikan array yang struktural ekuivalen

  - [x] 9.4 Implementasi `QuickLinksModule` — operasi add dan delete
    - Tulis method `addLink(name, url)`: validasi nama tidak kosong, validasi url via `_validateUrl()`, cek panjang nama ≤100 & url ≤2048, cek `_links.length < MAX_LINKS`, buat object, push, save, render
    - Tulis method `deleteLink(id)`: filter, save, render
    - Bind event: tombol tambah → `addLink`; tombol hapus → `deleteLink`
    - Tampilkan feedback inline untuk input tidak valid dan batas maksimum tercapai
    - _Requirements: 7.2, 7.4, 7.8, 7.9, 7.10_

  - [ ]* 9.5 Tulis property test untuk QuickLinksModule (Property 11)
    - **Property 11: Penambahan link baru memperbesar daftar**
    - **Validates: Requirements 7.2**
    - Test dengan fast-check bahwa untuk input valid dengan `_links.length` 0–49, `addLink()` menambah panjang `_links` tepat satu

  - [ ]* 9.6 Tulis property test untuk QuickLinksModule (Property 13)
    - **Property 13: Batas maksimum quick link**
    - **Validates: Requirements 7.10**
    - Test dengan fast-check bahwa ketika `_links.length === 50`, `addLink()` ditolak dan panjang tetap 50

  - [ ]* 9.7 Tulis unit tests untuk QuickLinksModule
    - Test `addLink('GitHub', 'ftp://github.com')` → ditolak (URL tidak valid)
    - Test `addLink('', 'https://github.com')` → ditolak (nama kosong)
    - Test setelah 50 link tersimpan, `addLink(...)` berikutnya ditolak
    - _Requirements: 7.8, 7.9, 7.10_

- [-] 10. Checkpoint — Pastikan semua tests lulus
  - Pastikan semua tests lulus, tanyakan ke user jika ada pertanyaan.

- [ ] 11. Implementasi CSS responsif dan theming
  - [ ] 11.1 Tulis CSS layout dan responsivitas
    - Implementasi CSS Custom Properties untuk semua warna dan spacing
    - Implementasi `:root.theme-dark { }` untuk overriding variabel tema gelap
    - Tulis mobile-first layout: single column di 320px, min font-size 16px, tap target ≥44×44px
    - Tambahkan media queries: `@media (min-width: 480px)` untuk layout side-by-side dan `@media (min-width: 768px)` untuk CSS Grid multi-kolom
    - Transisi tema ≤300ms menggunakan CSS `transition`
    - _Requirements: 8.2, 10.1, 10.2, 10.3, 11.4_

  - [ ]* 11.2 Tulis unit tests / snapshot tests untuk CSS theming
    - Test bahwa class `theme-dark` mengubah nilai variabel CSS warna
    - Test tidak ada overflow horizontal di viewport 320px
    - _Requirements: 8.2, 10.1_

- [ ] 12. Integrasi dan wiring seluruh modul
  - [~] 12.1 Sambungkan semua modul dalam urutan inisialisasi yang benar
    - Pasang inline script di `<head>` untuk `ThemeModule` no-flash (sebelum `<body>` diparse)
    - Dalam event `DOMContentLoaded`: panggil `StorageUtil.init()`, `GreetingModule.init()`, `PomodoroModule.init()`, `TodoModule.init()`, `QuickLinksModule.init()`, `ThemeModule.bindToggle()`
    - Pastikan pemuatan data dari storage selesai dalam ≤500ms sebelum render komponen
    - Verifikasi tidak ada akses langsung ke `localStorage` di luar `StorageUtil`
    - _Requirements: 9.5, 10.4, 10.6, 11.3_

  - [ ]* 12.2 Tulis integration tests untuk wiring antar modul
    - Test bahwa `TodoModule._save()` memanggil `StorageUtil.set()` dengan argumen yang benar
    - Test bahwa reload halaman memuat data dari storage ke semua modul
    - Test graceful degradation: kegagalan satu modul tidak memengaruhi modul lain
    - _Requirements: 9.5, 9.6_

- [~] 13. Final checkpoint — Pastikan semua tests lulus
  - Pastikan semua tests lulus, tanyakan ke user jika ada pertanyaan.

## Notes

- Tasks bertanda `*` bersifat opsional dan dapat dilewati untuk MVP yang lebih cepat
- Setiap task mereferensikan requirement spesifik untuk keterlacakan
- Checkpoint memastikan validasi inkremental setelah setiap fase besar
- Property tests menggunakan **fast-check** (minimum 100 iterasi per property) untuk memverifikasi 14 correctness properties
- Unit tests memverifikasi contoh spesifik, edge case, dan kondisi error
- Semua feedback ke pengguna ditampilkan inline — tidak boleh menggunakan `alert()` atau `confirm()`
- Tidak ada dependensi eksternal selain fast-check untuk testing

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["2.1"] },
    { "id": 1, "tasks": ["2.3"] },
    { "id": 2, "tasks": ["2.2", "2.4", "2.5"] },
    { "id": 3, "tasks": ["4.1", "4.2", "5.1"] },
    { "id": 4, "tasks": ["4.3", "4.4", "5.2"] },
    { "id": 5, "tasks": ["4.5", "4.6", "4.7", "7.1"] },
    { "id": 6, "tasks": ["7.2", "7.3", "7.4", "9.1"] },
    { "id": 7, "tasks": ["7.5", "7.6", "7.7", "7.8", "7.9", "9.2", "9.3", "9.4"] },
    { "id": 8, "tasks": ["9.5", "9.6", "9.7", "11.1"] },
    { "id": 9, "tasks": ["11.2", "12.1"] },
    { "id": 10, "tasks": ["12.2"] }
  ]
}
```
