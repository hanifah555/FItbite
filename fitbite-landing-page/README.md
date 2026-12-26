# FitBite Landing Page

Landing page yang disusun ulang mengikuti gambar referensi FitBite yang diberikan.

## Menjalankan
```bash
npm install
npm run dev
```
Buka http://localhost:3000.

## Struktur
```text
src/
  app/
    globals.scss
    layout.tsx
    page.tsx
  components/
    layout/
      Navbar.tsx
      Footer.tsx
    sections/
      Hero.tsx
      FeatureStrip.tsx
      FavoriteMenu.tsx
      AboutBenefits.tsx
      FAQ.tsx
public/
  fitbite-logo.png
  images/
    hero-bowl.jpg
    menu-1.jpg ... menu-5.jpg
```

Logo dan foto makanan di folder `public` berasal dari gambar referensi yang diberikan. Komponen navbar, footer, hero, fitur, menu, dan bagian informasi dipisah agar mudah diedit.


## Catatan pembaruan landing page

- Menambahkan profil/About FitBite yang menjelaskan layanan, pengguna, dan cara platform bekerja.
- Menambahkan section pengenalan AI Assistant dan alur rekomendasi.
- Menambahkan section kontak dengan alamat email `halo@fitbite.id` yang sudah digunakan pada proyek.
- Ikon Instagram dan YouTube sekarang menggunakan ikon SVG dari `lucide-react`, bukan karakter teks.
- Tautan Instagram dan YouTube sengaja belum diarahkan ke akun tertentu karena URL akun resmi belum diberikan. Ganti elemen placeholder di `src/components/layout/Footer.tsx` dengan tautan akun resmi setelah tersedia.
- Pastikan alamat email `halo@fitbite.id` memang alamat kontak yang akan digunakan sebelum website dipublikasikan.


## Halaman Login

- Halaman login tersedia di route `/login` dan memakai identitas visual landing page FitBite.
- Tombol Login pada navbar diarahkan ke `/login`.
- Form memiliki validasi input browser, toggle tampil/sembunyi password, checkbox ingat saya, tautan bantuan reset password, dan autentikasi Supabase.
- Tombol Google menggunakan Supabase OAuth; aktifkan provider Google dan URL redirect aplikasi di konfigurasi Auth Supabase. Email bantuan menggunakan `halo@fitbite.id`; pastikan alamat ini benar sebelum publikasi.

## Identitas logo

File `public/fitbite-logo.png` menggunakan logo resmi FitBite Leaf Logo.png yang diberikan pengguna. Logo yang sama dipakai pada navbar landing page, halaman login, dan footer (footer menerapkan filter putih untuk kontras pada latar hijau).

## Backend Supabase

Backend memakai Supabase Auth, Postgres, Row Level Security (RLS), dan Storage.

1. Pastikan `.env.local` berisi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Jangan pernah menaruh `service_role` key di kode browser.
2. Jalankan SQL di `supabase/migrations/202612030001_fitbite_backend.sql` melalui **Supabase Dashboard → SQL Editor**. Migrasi membuat tabel dan constraint, trigger profil otomatis, kebijakan RLS, RPC transaksi, bucket avatar, seed menu/paket/stok, fixture demo yang terpisah, dan mendaftarkan tabel ke publication `supabase_realtime`.
3. Jalankan juga `supabase/migrations/202612040001_live_operator_reports.sql` melalui **SQL Editor** setelah migrasi backend. Migrasi ini membuat tabel `kitchen_expenses`, kebijakan akses operator, dan mengaktifkan pembaruan realtime untuk laporan. Tanpa migrasi ini, halaman laporan akan menampilkan error karena tabel pengeluaran dapur belum tersedia.
4. Jalankan `supabase/migrations/202612070001_normalize_admin_profiles.sql` melalui **SQL Editor** untuk menormalkan role dapur lama `kitchen` menjadi `admin`, memperbarui pengecekan RLS pesanan/request dan akses operator ke data langganan, serta menormalkan role `karyawan` lama menjadi `employee`.
5. Jalankan `supabase/migrations/202612070002_manual_subscription_payments.sql` untuk pilihan pembayaran tunai/transfer manual, unggah bukti privat, dan persetujuan pembayaran oleh operator.
6. Buat akun dari **Supabase Dashboard → Authentication → Users**. Set `app_metadata.role` ke `employee`, `admin`, atau `operator`; role lama `kitchen` dipetakan ke `admin` (portal dapur). Jangan memberikan role dari `user_metadata` atau form publik. Trigger membuat baris profil saat akun dibuat.
7. Gunakan `/login` untuk masuk. Halaman portal memeriksa sesi, profil, status akun, dan role. Operator dapat melihat akun dan mengaktifkan/menonaktifkan statusnya melalui RPC terotorisasi; pengguna biasa tidak dapat mengubah role atau status akun sendiri.

Pembayaran langganan tahap awal mendukung transfer bank manual dan tunai melalui modal checkout di portal karyawan. Modal menampilkan ringkasan paket dan instruksi; karyawan meminta rekening resmi kepada operator, lalu mengunggah bukti transfer atau foto struk. Langganan baru aktif setelah operator menyetujui bukti tersebut. QRIS, virtual account, dan e-wallet memerlukan integrasi payment gateway dan belum diaktifkan.

Penyimpanan Supabase yang sudah dihubungkan pada aplikasi: login dan sesi; menu, paket langganan, dan stok dapur; checkout dan perubahan status pesanan; request tambahan; profil/foto; nutrisi; riwayat pesanan/langganan; serta notifikasi pengingat. Pembaruan data operasional disegarkan melalui Supabase Realtime. Contoh laporan disimpan terpisah pada `demo_fixtures`, tidak masuk ke tabel transaksi. Langganan baru tetap berstatus **Menunggu Pembayaran** karena penyedia pembayaran belum dikonfigurasi. Evaluasi dapur dan ekspor/backup masih perlu integrasi lanjutan. Data seed operasional hanya katalog menu, stok awal, dan paket; pengguna/pesanan palsu tidak dibuat agar tidak tercampur dengan data nyata.

Setelah SQL berhasil dijalankan, pastikan layanan Realtime aktif di proyek Supabase dan tabel yang digunakan terdaftar dalam publication `supabase_realtime`. Tanpa itu aplikasi tetap bisa membaca/menulis data, tetapi pembaruan lintas perangkat tidak akan diterima secara realtime.

Role akses data ditegakkan oleh RLS di database; pemeriksaan halaman di browser hanya untuk navigasi/UX dan bukan pengganti kebijakan RLS.

## Fibi AI (Gemini)

Fibi memakai Gemini API dari route server `/api/fibi`; API key tidak dikirim ke browser. Untuk mengaktifkannya:

1. Buat API key di [Google AI Studio](https://aistudio.google.com/api-keys).
2. Tambahkan `GEMINI_API_KEY=...` ke `.env.local`, lalu mulai ulang server Next.js. Jangan gunakan awalan `NEXT_PUBLIC_` untuk key ini.
3. Secara default aplikasi memakai `gemini-2.5-flash`. Untuk model lain yang tersedia bagi akunmu, atur `GEMINI_MODEL` di `.env.local`.

Fibi hanya bisa dipakai akun karyawan aktif, membatasi ukuran pesan dan jumlah pertanyaan per menit, serta hanya dapat mengembalikan menu kandidat yang sudah disaring aplikasi. Kuota gratis Gemini terbatas dan dapat berubah; saat kuota habis, aplikasi menampilkan pesan agar dicoba lagi dan tidak beralih otomatis ke layanan berbayar. Google menyatakan input dari tier gratis dapat digunakan untuk meningkatkan layanannya. Chat menampilkan pemberitahuan sebelum pengguna mengirim pesan; jangan masukkan nama, alamat, atau informasi sensitif.
