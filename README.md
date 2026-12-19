# DompetKu Mobile

Aplikasi pencatatan keuangan pribadi, usaha, dan dompet bersama berbasis **React Native (Expo)** & **Supabase** dengan tampilan *glassmorphism* (mode gelap & terang).

## Download APK

Unduh versi Android terbaru di halaman [GitHub Releases](https://github.com/Octora20/dompetku-mobile/releases/latest).

1. Download file `dompetku.apk`.
2. Buka file di HP Android dan izinkan **Install from unknown sources** jika diminta.

## Fitur Utama

- **Transaksi:** Catat pemasukan, pengeluaran, transfer antar rekening, filter tanggal (kalender picker `dd-mm-yyyy`), serta detail/edit transaksi lengkap dengan toko/pihak & catatan.
- **Rekening & Rekonsiliasi:** Kelola bank, e-wallet, dan kas tunai beserta rekonsiliasi saldo.
- **Perencanaan Keuangan:** Tagihan, utang, piutang, dan target tabungan.
- **Anggaran Bulanan:** Batas pengeluaran per kategori dengan progres real-time.
- **Laporan & Analisis:** Ringkasan pemasukan, pengeluaran, tabungan, dan breakdown kategori/rekening.
- **Modul Lainnya:** Kategori Keuangan, Master Barang Rencana, Aset & Kekayaan, Keuangan Usaha, Dompet Bersama, dan Pengaturan Tema (Dark / Light Glass).

## Tech Stack

- **Expo / React Native** + TypeScript
- **React Navigation** (bottom tabs & stack navigator)
- **Supabase** (Auth & PostgreSQL)
- **EAS Build** (Android APK / AAB)

## Menjalankan Secara Lokal

1. Install dependensi:
   ```bash
   npm install
   ```
2. Buat file `.env` dan isi kredensial Supabase:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```
3. Jalankan dev server:
   ```bash
   npx expo start
   ```

## Build APK dengan EAS

1. Pastikan env var sudah di-upload ke EAS:
   ```bash
   npx eas-cli env:push preview --path .env
   ```
2. Jalankan build Android preview (APK):
   ```bash
   npx eas-cli build --platform android --profile preview
   ```
