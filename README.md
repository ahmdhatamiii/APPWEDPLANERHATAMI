# Akad — Wedding SuperApp

Aplikasi perencanaan pernikahan, buku kas pemasukan & pengeluaran, manajemen vendor, checklist persiapan, dan perlengkapan berkas KUA berbasis **Google Apps Script (GAS)** + **Vercel**.

## Struktur Proyek

```text
GAS Project/
├── Code.gs            # Backend Google Apps Script & inisialisasi Google Sheets
├── appsscript.json    # Konfigurasi manifest Google Apps Script
└── index.html         # Frontend Web App / PWA (Desktop & Mobile UI)
.gitignore
README.md
build-vercel.js        # Build script untuk output statis Vercel (public/)
vercel.json            # Konfigurasi build & cache header Vercel
```

## Deploy ke Vercel

1. Hubungkan repositori GitHub ini ke project Vercel.
2. (Opsional) Tambahkan Environment Variable `GAS_EXEC_URL` berisi URL Web App Google Apps Script (`https://script.google.com/macros/s/.../exec`) agar data tersinkron ke Google Sheets.
3. Vercel akan otomatis menjalankan `node build-vercel.js` dan mempublikasikan folder `public/`.
