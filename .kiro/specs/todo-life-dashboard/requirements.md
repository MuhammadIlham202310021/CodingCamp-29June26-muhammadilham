# Requirements Document

## Introduction

**Todo Life Dashboard** adalah aplikasi web Single Page Application (SPA) yang membantu pengguna mengatur aktivitas sehari-hari melalui antarmuka dashboard yang bersih dan modern. Aplikasi ini menampilkan jam dan tanggal secara realtime, salam personal berdasarkan waktu, Pomodoro Timer untuk sesi fokus, To-Do List untuk manajemen tugas, serta Quick Links untuk akses cepat ke website favorit. Seluruh data pengguna disimpan secara lokal menggunakan Browser Local Storage API tanpa memerlukan backend.

Aplikasi dibangun hanya menggunakan HTML semantik, satu file CSS, dan satu file Vanilla JavaScript, tanpa framework atau library eksternal.

---

## Glossary

- **Dashboard**: Halaman utama aplikasi yang menampilkan seluruh widget secara terpadu.
- **Greeting_Widget**: Komponen yang menampilkan jam, tanggal, salam berdasarkan waktu, dan nama pengguna.
- **Pomodoro_Timer**: Komponen hitung mundur untuk sesi kerja terfokus dengan durasi default 25 menit.
- **Todo_List**: Komponen manajemen daftar tugas yang mendukung operasi tambah, edit, tandai selesai, dan hapus.
- **Quick_Links**: Komponen yang menyimpan dan menampilkan tautan cepat menuju website favorit pengguna.
- **Theme_Manager**: Komponen yang mengelola preferensi tampilan terang (light) atau gelap (dark).
- **Local_Storage**: Browser Local Storage API yang digunakan sebagai media penyimpanan data persisten di sisi klien.
- **Todo_Object**: Struktur data tugas dengan properti `id`, `text`, `completed`, dan `createdAt`.
- **Link_Object**: Struktur data quick link dengan properti `id`, `name`, dan `url`.
- **SPA**: Single Page Application — aplikasi web yang berjalan dalam satu halaman HTML tanpa navigasi halaman.

---

## Requirements

### Requirement 1: Tampilan Jam dan Tanggal Realtime

**User Story:** Sebagai pengguna, saya ingin melihat jam dan tanggal saat ini secara realtime, agar saya selalu mengetahui waktu tanpa harus melihat perangkat lain.

#### Acceptance Criteria

1. THE Greeting_Widget SHALL menampilkan jam dalam format HH:MM:SS yang diperbarui setiap detik.
2. THE Greeting_Widget SHALL menampilkan tanggal hari ini dalam format hari, tanggal bulan tahun (contoh: Selasa, 1 Juli 2025).
3. WHEN halaman pertama kali dimuat, THE Greeting_Widget SHALL menampilkan jam dan tanggal yang akurat sesuai zona waktu perangkat pengguna dalam waktu ≤1 detik sejak komponen tersebut terpasang ke DOM.
4. WHILE halaman terbuka, THE Greeting_Widget SHALL memperbarui tampilan jam setiap 1 detik dengan toleransi penyimpangan maksimum ±100ms per tick pembaruan.
5. IF zona waktu perangkat tidak dapat dibaca, THEN THE Greeting_Widget SHALL menampilkan pesan kesalahan singkat pada area jam dan tanggal sebagai pengganti nilai waktu.

---

### Requirement 2: Salam Berdasarkan Waktu

**User Story:** Sebagai pengguna, saya ingin melihat salam yang sesuai dengan waktu saat ini, agar pengalaman menggunakan dashboard terasa lebih personal.

#### Acceptance Criteria

1. WHEN jam berada antara 05:00 hingga 11:59, THE Greeting_Widget SHALL menampilkan teks salam "Selamat Pagi".
2. WHEN jam berada antara 12:00 hingga 14:59, THE Greeting_Widget SHALL menampilkan teks salam "Selamat Siang".
3. WHEN jam berada antara 15:00 hingga 17:59, THE Greeting_Widget SHALL menampilkan teks salam "Selamat Sore".
4. WHEN jam berada antara 18:00 hingga 23:59 atau 00:00 hingga 04:59, THE Greeting_Widget SHALL menampilkan teks salam "Selamat Malam".
5. WHILE halaman terbuka, THE Greeting_Widget SHALL memperbarui teks salam secara otomatis apabila rentang waktu berubah tanpa memerlukan reload halaman.

---

### Requirement 3: Nama Pengguna Kustom pada Greeting

**User Story:** Sebagai pengguna, saya ingin bisa mengubah nama yang ditampilkan pada salam, agar dashboard terasa lebih personal untuk saya.

#### Acceptance Criteria

1. WHEN halaman dimuat, THE Greeting_Widget SHALL menampilkan nama pengguna setelah teks salam dalam format "[Salam], [Nama]!" dengan batas tampilan maksimum 50 karakter.
2. WHEN pengguna belum menetapkan nama kustom, THE Greeting_Widget SHALL menampilkan nama default "Pengguna".
3. WHEN pengguna mengklik area nama pada greeting, THE Greeting_Widget SHALL menampilkan input field yang berisi nama saat ini untuk diedit.
4. WHEN pengguna mengonfirmasi perubahan nama dengan menekan tombol simpan atau tombol Enter, THE Greeting_Widget SHALL menyimpan nama baru ke Local_Storage dengan kunci `dashboard_user_name`.
5. WHEN pengguna mengonfirmasi perubahan nama, THE Greeting_Widget SHALL menutup input field dan menampilkan nama baru pada area greeting.
6. WHEN pengguna memuat ulang halaman, THE Greeting_Widget SHALL membaca nama dari Local_Storage dan menampilkannya.
7. IF panjang input nama melebihi 50 karakter, THEN THE Greeting_Widget SHALL menonaktifkan tombol simpan dan menampilkan pesan kesalahan yang menginformasikan batas maksimum karakter.
8. IF pengguna mengosongkan input nama atau mengisi hanya spasi lalu mengonfirmasi, THEN THE Greeting_Widget SHALL mengembalikan tampilan ke nama default "Pengguna" dan menghapus kunci `dashboard_user_name` dari Local_Storage.

---

### Requirement 4: Pomodoro Timer

**User Story:** Sebagai pengguna, saya ingin menggunakan Pomodoro Timer bawaan dashboard, agar saya dapat mengelola sesi kerja terfokus selama 25 menit.

#### Acceptance Criteria

1. THE Pomodoro_Timer SHALL menampilkan hitung mundur dalam format MM:SS dengan nilai awal default 25:00.
2. WHEN pengguna menekan tombol Start dan timer tidak sedang berjalan dan waktu tersisa lebih dari 00:00, THE Pomodoro_Timer SHALL mulai menghitung mundur dari waktu yang ditampilkan saat itu.
3. WHILE Pomodoro_Timer berjalan, THE Pomodoro_Timer SHALL memperbarui tampilan setiap 1 detik.
4. WHEN pengguna menekan tombol Stop, THE Pomodoro_Timer SHALL menghentikan hitung mundur dan mempertahankan waktu yang tersisa.
5. WHEN pengguna menekan tombol Reset, THE Pomodoro_Timer SHALL menghentikan hitung mundur dan mengembalikan tampilan ke nilai awal 25:00 regardless of timer state.
6. WHEN hitung mundur mencapai 00:00, THE Pomodoro_Timer SHALL menampilkan notifikasi visual on-screen kepada pengguna bahwa sesi fokus telah selesai; notifikasi tetap terlihat hingga pengguna menutupnya secara eksplisit.
7. WHEN hitung mundur mencapai 00:00, THE Pomodoro_Timer SHALL menghentikan hitung mundur secara otomatis.
8. WHEN hitung mundur mencapai 00:00, THE Pomodoro_Timer SHALL mempertahankan tampilan 00:00 dan tombol Start dalam kondisi nonaktif hingga pengguna menekan Reset.
9. WHILE Pomodoro_Timer berjalan, THE Pomodoro_Timer SHALL menonaktifkan tombol Start.
10. WHILE Pomodoro_Timer tidak berjalan, THE Pomodoro_Timer SHALL menonaktifkan tombol Stop.
11. THE Pomodoro_Timer SHALL selalu mengaktifkan tombol Reset regardless of timer state (berjalan maupun berhenti).

---

### Requirement 5: Manajemen To-Do List

**User Story:** Sebagai pengguna, saya ingin mengelola daftar tugas harian saya, agar saya dapat melacak aktivitas yang perlu diselesaikan.

#### Acceptance Criteria

1. THE Todo_List SHALL menampilkan daftar seluruh Todo_Object yang tersimpan, diurutkan dari yang paling lama dibuat (oldest-first berdasarkan `createdAt`).
2. WHEN pengguna memasukkan teks tugas dan menekan tombol tambah atau tombol Enter, THE Todo_List SHALL menambahkan Todo_Object baru dengan `id` yang unik (nilai `Date.now()`), nilai `completed` bernilai `false`, dan `createdAt` berisi tanggal hari ini dalam format YYYY-MM-DD.
3. WHEN pengguna menekan ikon atau tombol edit pada sebuah tugas, THE Todo_List SHALL menampilkan input field yang berisi teks tugas saat ini untuk diedit.
4. WHEN pengguna mengonfirmasi hasil edit dengan menekan tombol Save atau tombol Enter, THE Todo_List SHALL memperbarui properti `text` pada Todo_Object yang bersangkutan.
5. WHEN pengguna membatalkan edit dengan menekan tombol Cancel atau tombol Escape, THE Todo_List SHALL menutup input field tanpa mengubah teks tugas.
6. WHEN pengguna mengklik kotak centang pada sebuah tugas, THE Todo_List SHALL mengubah nilai properti `completed` pada Todo_Object yang bersangkutan menjadi kebalikannya (toggle).
7. WHEN pengguna menekan tombol hapus pada sebuah tugas, THE Todo_List SHALL menghapus Todo_Object yang bersangkutan dari daftar.
8. WHEN daftar tugas mengalami perubahan, THE Todo_List SHALL menyimpan seluruh daftar terbaru ke Local_Storage dengan kunci `dashboard_todos` dalam format JSON Array.
9. WHEN pengguna memuat ulang halaman dan data di Local_Storage valid, THE Todo_List SHALL membaca dan memuat daftar tugas dari Local_Storage.
10. WHEN pengguna memuat ulang halaman dan data di Local_Storage tidak valid atau rusak (bukan JSON Array yang valid), THE Todo_List SHALL mengabaikan data yang rusak dan memulai dengan daftar kosong.
11. IF pengguna mencoba menambahkan tugas dengan teks sepenuhnya kosong (panjang string nol setelah trim), THEN THE Todo_List SHALL menolak penambahan, tidak membuat Todo_Object baru, dan menampilkan pesan umpan balik kepada pengguna.

---

### Requirement 6: Pencegahan Duplikasi Tugas

**User Story:** Sebagai pengguna, saya ingin dicegah dari menambahkan tugas duplikat, agar daftar tugas saya tetap bersih dan tidak ada entri ganda.

#### Acceptance Criteria

1. WHEN pengguna menekan tombol tambah atau tombol Enter untuk menambahkan tugas baru, THE Todo_List SHALL membandingkan teks input yang telah di-trim (tanpa memperhatikan huruf besar/kecil) dengan teks seluruh Todo_Object yang ada dalam daftar, termasuk yang sudah ditandai selesai.
2. IF teks tugas yang dimasukkan identik secara case-insensitive (setelah trim) dengan teks tugas yang sudah ada, THEN THE Todo_List SHALL menolak penambahan, mempertahankan teks di input field, dan menampilkan pesan peringatan kepada pengguna.
3. IF teks tugas yang dimasukkan bersifat unik secara case-insensitive (setelah trim), THEN THE Todo_List SHALL memproses penambahan tugas sesuai Requirement 5.

---

### Requirement 7: Manajemen Quick Links

**User Story:** Sebagai pengguna, saya ingin menyimpan dan mengakses tautan website favorit saya dengan cepat, agar saya tidak perlu mengetik ulang URL yang sering dikunjungi.

#### Acceptance Criteria

1. THE Quick_Links SHALL menampilkan seluruh Link_Object yang tersimpan sebagai tombol atau tautan yang dapat diklik.
2. WHEN pengguna memasukkan nama (maksimum 100 karakter) dan URL yang valid (maksimum 2048 karakter) lalu menekan tombol tambah, THE Quick_Links SHALL membuat Link_Object baru dengan `id` unik dan menambahkannya ke daftar.
3. WHEN pengguna mengklik sebuah tautan, THE Quick_Links SHALL membuka URL yang terkait pada tab browser baru.
4. WHEN pengguna menekan tombol hapus pada sebuah quick link, THE Quick_Links SHALL menghapus Link_Object yang bersangkutan dari daftar.
5. WHEN daftar quick link mengalami perubahan, THE Quick_Links SHALL menyimpan seluruh daftar terbaru ke Local_Storage dengan kunci `dashboard_links` dalam format JSON Array.
6. WHEN pengguna memuat ulang halaman dan Local_Storage mengandung data valid, THE Quick_Links SHALL membaca dan memuat daftar quick link dari Local_Storage.
7. WHEN pengguna memuat ulang halaman untuk pertama kali dan Local_Storage kosong atau tidak mengandung kunci `dashboard_links`, THE Quick_Links SHALL menampilkan daftar kosong tanpa error.
8. IF pengguna mencoba menambahkan quick link dengan nama atau URL kosong, THEN THE Quick_Links SHALL menolak penambahan, tidak membuat Link_Object baru, dan menampilkan pesan umpan balik kepada pengguna.
9. IF pengguna memasukkan URL yang tidak diawali dengan `http://` atau `https://`, THEN THE Quick_Links SHALL menolak penambahan dan menampilkan pesan bahwa URL harus diawali dengan `http://` atau `https://`.
10. IF jumlah Link_Object dalam daftar telah mencapai 50, THEN THE Quick_Links SHALL menonaktifkan tombol tambah dan menampilkan pesan bahwa batas maksimum link telah tercapai.

---

### Requirement 8: Light / Dark Mode

**User Story:** Sebagai pengguna, saya ingin bisa beralih antara tema terang dan gelap, agar tampilan dashboard nyaman digunakan dalam berbagai kondisi pencahayaan.

#### Acceptance Criteria

1. THE Theme_Manager SHALL menyediakan tombol toggle yang menampilkan indikator visual dari tema yang sedang aktif (misalnya ikon matahari untuk light, ikon bulan untuk dark).
2. WHEN pengguna menekan tombol toggle tema, THE Theme_Manager SHALL menerapkan tema yang dipilih ke seluruh elemen Dashboard dalam waktu ≤300ms.
3. WHEN pengguna memilih tema, THE Theme_Manager SHALL menyimpan preferensi tema ke Local_Storage dengan kunci `dashboard_theme`.
4. WHEN pengguna memuat ulang halaman dan preferensi tema tersimpan di Local_Storage, THE Theme_Manager SHALL menerapkan tema tersebut sebelum render visual pertama sehingga tidak ada flash tema yang salah.
5. WHEN tidak ada preferensi tema tersimpan di Local_Storage dan preferensi OS pengguna adalah dark mode, THE Theme_Manager SHALL menerapkan tema dark sebagai default.
6. WHEN tidak ada preferensi tema tersimpan di Local_Storage dan preferensi OS pengguna bukan dark mode, THE Theme_Manager SHALL menerapkan tema light sebagai default.

---

### Requirement 9: Persistensi Data dengan Local Storage

**User Story:** Sebagai pengguna, saya ingin data saya tetap tersimpan meskipun browser ditutup atau halaman dimuat ulang, agar saya tidak kehilangan pengaturan dan tugas yang sudah dibuat.

#### Acceptance Criteria

1. WHEN nama pengguna kustom berubah, THE Dashboard SHALL menyimpan nilai terbaru ke Local_Storage dengan kunci `dashboard_user_name`.
2. WHEN preferensi tema berubah, THE Dashboard SHALL menyimpan nilai terbaru ke Local_Storage dengan kunci `dashboard_theme`.
3. WHEN daftar tugas berubah, THE Dashboard SHALL menyimpan seluruh daftar terbaru ke Local_Storage dengan kunci `dashboard_todos` dalam format JSON Array berisi Todo_Object.
4. WHEN daftar quick link berubah, THE Dashboard SHALL menyimpan seluruh daftar terbaru ke Local_Storage dengan kunci `dashboard_links` dalam format JSON Array berisi Link_Object.
5. WHEN halaman dimuat, THE Dashboard SHALL menyelesaikan pemuatan seluruh data dari Local_Storage dalam waktu ≤500ms sebelum merender komponen-komponen antarmuka.
6. IF Local_Storage tidak tersedia pada browser pengguna, THEN THE Dashboard SHALL menampilkan pesan peringatan bahwa data tidak akan tersimpan secara permanen, dan seluruh fitur tetap berjalan menggunakan penyimpanan in-memory untuk sesi tersebut.

---

### Requirement 10: Responsivitas dan Kompatibilitas Browser

**User Story:** Sebagai pengguna, saya ingin mengakses dashboard dari perangkat apa pun (desktop maupun mobile) dengan tampilan yang tetap nyaman, agar saya bisa menggunakannya kapan saja dan di mana saja.

#### Acceptance Criteria

1. THE Dashboard SHALL menerapkan pendekatan desain mobile-first sehingga pada lebar layar mulai dari 320px tidak terdapat overflow horizontal, ukuran teks minimum 16px, dan area interaktif memiliki ukuran tap target minimal 44×44px.
2. WHEN lebar viewport melebihi 480px, THE Dashboard SHALL menyesuaikan tata letak untuk memanfaatkan ruang layar yang lebih besar; WHILE lebar viewport ≤480px, THE Dashboard SHALL mempertahankan tata letak single-column mobile.
3. WHEN lebar viewport melebihi 768px, THE Dashboard SHALL menerapkan tata letak multi-kolom untuk widget dashboard.
4. THE Dashboard SHALL dapat diakses dan berfungsi penuh pada browser Chrome, Edge, Firefox, dan Safari versi stable terbaru.
5. THE Dashboard SHALL menggunakan hanya satu file CSS (`css/style.css`) dan satu file JavaScript (`js/script.js`) tanpa dependensi eksternal.
6. THE Dashboard SHALL memiliki waktu muat awal (initial load) yang tidak memerlukan permintaan jaringan ke server eksternal untuk aset apapun.

---

### Requirement 11: Struktur Kode dan Pemeliharaan

**User Story:** Sebagai pengembang, saya ingin kode proyek terorganisir dengan baik dan mudah dipahami, agar pemeliharaan dan pengembangan fitur berikutnya menjadi lebih mudah.

#### Acceptance Criteria

1. THE Dashboard SHALL menggunakan elemen HTML semantik (`<header>`, `<main>`, `<section>`, `<footer>`, dll.) untuk struktur dokumen.
2. THE Dashboard SHALL mengikuti struktur folder berikut: `index.html` di root, `css/style.css` untuk semua gaya, `js/script.js` untuk semua logika, dan folder `assets/` untuk aset statis.
3. THE Dashboard SHALL memisahkan logika masing-masing fitur (Greeting, Timer, Todo, Quick Links, Theme) ke dalam objek atau fungsi modul yang teridentifikasi dengan jelas di dalam `script.js`.
4. THE Dashboard SHALL menggunakan CSS Custom Properties (variables) untuk seluruh nilai warna dan spacing agar perubahan tema terpusat.
