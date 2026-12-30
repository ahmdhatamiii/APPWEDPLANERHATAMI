# PRD — Aplikasi Wedding Planner & Keuangan Pernikahan

> Dokumen ini disusun otomatis oleh **ZettBOT** (Reverse-PRD) berdasarkan kode eksisting di workspace (`code.gs`, `setup.gs`, `index.html`).

---

## ZONA ATAS: SPESIFIKASI KEBUTUHAN PRODUK (BLUEPRINT SISTEM BERJALAN)

### 1. Nama Projek & Problem Statement
- **Nama Aplikasi Saat Ini:** Wedding SuperApp (judul tab browser: `Akad`; beberapa meta HTML, laporan WhatsApp, dan nama spreadsheet default masih memakai `Aurelia`)
- **Masalah yang Diselesaikan:** Membantu calon pengantin merencanakan pernikahan secara terpusat—mulai dari pencatatan kas tabungan & pengeluaran pernikahan, manajemen vendor beserta cicilan/DP, checklist persiapan bertahap (timeline), hingga kelengkapan berkas KUA.

### 2. Peran Pengguna
- **Calon Pengantin (Pasangan):** Mengatur profil pasangan, tanggal hari-H, target budget, mencatat pemasukan/pengeluaran, mengelola vendor & pembayaran DP/cicilan, mencentang checklist persiapan, dan melengkapi berkas KUA.

### 3. Arsitektur & Lingkungan Kerja
- **Platform:** Google Apps Script (GAS) Web App + Google Sheets sebagai database.
- **Pola Arsitektur:** Monolith 3 berkas utama:
  - `code.gs`: Backend controller (`doGet`, `doPost`, `handleApiRequest`, akses spreadsheet aman, CRUD API, generator ID sekuensial dengan `LockService`).
  - `setup.gs`: Inisialisasi sheet & header kolom secara idempoten (`setupDatabase`, `ensureSheetWithHeaders`).
  - `index.html`: Antarmuka Single-Page Application responsif (Tailwind CSS CDN, Cormorant Garamond & Plus Jakarta Sans, Font Awesome, state lokal + fallback `localStorage` offline).

### 4. Alur Kerja Aplikasi
1. Pengguna membuka Web App (`doGet` memuat `index.html`).
2. Frontend menjalankan `initApp()`, memanggil `getInitialData()` dari `code.gs` (yang otomatis menjalankan `setupDatabase()` jika belum ada sheet).
3. Data dimuat ke `appState` (dengan dukungan cache `localStorage`: `aurelia_offline_state` dan `aurelia_kua_docs`).
4. Pengguna menavigasi 5 tab utama (`dashboard`, `keuangan`, `vendor`, `checklist`, `berkas`) melalui sidebar desktop atau bottom navigation mobile.
5. Setiap aksi tambah/ubah/hapus memanggil endpoint backend (`apiSimpanTransaksi`, `apiHapusTransaksi`, `apiSimpanChecklist`, `apiToggleChecklist`, `apiHapusChecklist`, `apiSimpanPengaturan`, `apiSimpanVendor`, `apiHapusVendor`, `apiBayarVendor`, `apiSaveKuaDocs`).

### 5. Desain Basis Data (Google Sheets & PropertiesService)
1. **Sheet `Pengaturan`**
   - Kolom: `Key`, `Value`
   - Key aktif: `coupleName`, `weddingDate`, `targetBudget`
2. **Sheet `Transaksi`**
   - Kolom (`COL_TX`): `ID` (0), `Tipe` (1), `Judul` (2), `Nominal` (3), `Kategori` (4), `Status` (5), `Tanggal` (6), `Catatan` (7)
   - Prefix ID: `TX-YYYYMM-XXX`
3. **Sheet `Checklist`**
   - Kolom (`COL_CK`): `ID` (0), `Judul` (1), `Timeline` (2), `Selesai` (3)
   - Prefix ID: `CK-YYYYMM-XXX`
4. **Sheet `Vendor`**
   - Kolom (`COL_VND`): `ID` (0), `Nama` (1), `Kategori` (2), `Kontak` (3), `Estimasi_Biaya` (4), `Terbayar` (5), `Status` (6), `Catatan` (7)
   - Prefix ID: `VND-YYYYMM-XXX`
5. **PropertiesService (`ScriptProperties`)**
   - `SPREADSHEET_ID`: Menyimpan ID spreadsheet otomatis jika project standalone.
   - `KUA_DOCS`: Menyimpan JSON status checklist berkas KUA (`apiSaveKuaDocs`).

### 6. Aturan Validasi & Logika Khusus
- **Anti-Tabrakan ID:** `generateNextId(sheetName, prefix)` menggunakan `LockService.getScriptLock()` dan memindai angka terbesar (`maxNum + 1`) pada periode `yyyyMM`.
- **Otomatisasi Bayar Vendor:** `apiBayarVendor` memperbarui kolom `Terbayar` & `Status` (`Lunas`, `DP / Dicicil`, `Belum Bayar`) pada sheet `Vendor`, sekaligus otomatis mencatat transaksi pengeluaran baru ke sheet `Transaksi`.
- **Fallback Offline:** Saat berjalan di luar runtime `google.script.run` atau gagal koneksi, frontend menyimpan state ke `localStorage`.

### 7. Rencana Antarmuka (Komponen Eksisting)
- **Navigasi Desktop:** Sidebar kiri tetap (`lg:w-72`) berisi Brand Header, Kartu Profil Pasangan & Countdown, dan 5 menu tab.
- **Navigasi Mobile:** Sticky top header (profil pasangan, countdown, tombol salin laporan & target) + bottom navigation bar + tombol aksi cepat mengambang.
- **5 Halaman/Tab:** `dashboard`, `keuangan`, `vendor`, `checklist`, `berkas` (Berkas KUA), ditambah modal transaksi, modal vendor, modal pembayaran vendor, dan modal pengaturan pasangan.

### 8. Kriteria Pengujian
- Aplikasi terbuka tanpa error konsol di Desktop & Mobile.
- CRUD Transaksi, Vendor, Checklist, Pengaturan Pasangan, dan Berkas KUA tersinkron dengan Google Sheets / ScriptProperties.
- Fitur salin laporan keuangan dan checklist KUA ke WhatsApp berjalan normal.

---

## ZONA BAWAH: MASTER CONTEXT & LOGIKA SISTEM TERKINI (LIVING CONTEXT)

### Status Arsitektur & Lingkungan Aktif
- **Lingkungan:** Google Apps Script Web App (`code.gs`, `setup.gs`, `index.html`) — pengelolaan file lokal (tanpa auto-push Clasp sesuai instruksi pengguna).
- **Status ZettBOT:** Aktif (Jalur B — Projek Eksisting).

### Skema Kolom Database Terkini
- `COL_TX = { ID: 0, TIPE: 1, JUDUL: 2, NOMINAL: 3, KATEGORI: 4, STATUS: 5, TANGGAL: 6, CATATAN: 7 }`
- `COL_CK = { ID: 0, JUDUL: 1, TIMELINE: 2, SELESAI: 3 }`
- `COL_VND = { ID: 0, NAMA: 1, KATEGORI: 2, KONTAK: 3, ESTIMASI: 4, TERBAYAR: 5, STATUS: 6, CATATAN: 7 }`
- *Catatan Audit Minor:* Header kolom 5 pada sheet `Vendor` di `setup.gs` menggunakan `Estimasi_Biaya` (mengandung `_`). Untuk kolom baru ke depan wajib hindari underscore sesuai standar ZettBOT, namun kolom lama dipertahankan agar data tidak bergeser.

### Logika Bisnis & Formula Hitung Berlaku
- Status Vendor dihitung otomatis dari rasio `paidAmount` terhadap `contractAmount`: `Lunas` jika `paid >= contract && contract > 0`, `DP / Dicicil` jika `paid > 0`, selain itu `Belum Bayar`.
- Saldo Kas = Total Pemasukan (`income`) - Total Pengeluaran (`expense`).

### Log Pembaruan Resmi
- **2026-11-25:** Mengubah judul Brand Header sidebar desktop pada `index.html` dari `Aurelia & Co.` + subjudul `Wedding SuperApp` (dengan monogram `A`) menjadi judul tunggal `Wedding SuperApp` (dengan monogram `W`).
- **2026-11-25:** Mengubah judul tab browser menjadi `Akad` pada `code.gs` (`doGet().setTitle("Akad")`) dan `index.html` (`<title>Akad</title>`).
- **2026-11-25:** Memperbaiki bug penyimpanan Vendor ke Google Sheets (`saveVendor` di `index.html` memakai prefix sementara `'vnd-'` + validasi error backend; `apiSimpanVendor` di `code.gs` mengecek `sheet.getLastRow() > 1` sebelum `getRange` dan memakai `generateNextIdUnlocked_` agar `LockService` tetap terkunci hingga `appendRow` selesai).
