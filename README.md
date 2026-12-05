# Brankas – Catatan Keuangan

Aplikasi web untuk mencatat pemasukan dan pengeluaran, dengan login. Total dihitung otomatis, lalu dibuat dalam bentuk struk yang bisa diunduh sebagai JPG.

## Isi folder

| File | Fungsi |
|---|---|
| `index.html` | Halaman utama (termasuk layar login) |
| `css/style.css` | Tampilan (mode terang dan gelap) |
| `js/app.js` | Logika aplikasi, login, penyimpanan, struk, ekspor JPG |
| `js/config.js` | **Isi file ini** dengan data Firebase Anda |
| `firebase-rules.json` | Aturan keamanan database (tempel di Firebase) |
| `assets/` | Logo dan ikon |
| `manifest.webmanifest` | Agar bisa dipasang di layar utama ponsel |
| `.nojekyll` | Agar GitHub Pages menyajikan file apa adanya |

## Cara kerja

- Pengunjung **mendaftar** dengan email dan password, lalu **masuk**.
- Setiap akun punya catatan sendiri yang tersimpan online di Firebase. Akun lain tidak bisa melihat atau mengubahnya.
- Catatan bisa dibuka dari ponsel atau komputer mana pun dengan masuk ke akun yang sama.
- Sebelum `config.js` diisi, aplikasi berjalan dalam **mode lokal**: tanpa login, data hanya di browser itu. Cocok untuk uji coba.

## Menyiapkan Firebase (gratis, sekitar 10 menit)

1. Buka https://console.firebase.google.com, klik **Add project**, beri nama, lalu selesaikan.
2. **Aktifkan login email:** menu **Build → Authentication → Get started → Sign-in method → Email/Password → Enable → Save**.
3. **Buat database:** menu **Build → Realtime Database → Create Database**. Pilih lokasi (misalnya Singapore), lalu mulai dengan **locked mode**.
4. **Pasang aturan keamanan:** di Realtime Database buka tab **Rules**, hapus isinya, tempel isi `firebase-rules.json`, lalu klik **Publish**.
5. **Ambil nilai konfigurasi:**
   - `databaseURL`: tertera di bagian atas tab **Data** pada Realtime Database.
   - `apiKey`: **Project settings (ikon roda gigi) → General → Your apps**. Klik ikon **Web (`</>`)**, daftarkan aplikasi, lalu salin `apiKey` dari kode yang ditampilkan.
6. Buka `js/config.js`, isi `apiKey` dan `databaseURL`, lalu simpan.

## Mengunggah ke GitHub Pages

1. Buat repository baru di GitHub, lalu unggah semua isi folder ini. `index.html` harus berada di lapisan paling atas.
2. Buka **Settings → Pages**. Pada Source pilih **Deploy from a branch**, lalu branch `main` dan folder `/ (root)`.
3. Tunggu sekitar satu menit. Alamatnya: `https://NAMA-ANDA.github.io/NAMA-REPO`.

## Keamanan

- `apiKey` Firebase memang boleh terlihat publik. Yang melindungi data adalah **aturan keamanan** di langkah 4, jadi jangan lewatkan.
- Jangan memakai aturan `".read": true, ".write": true`, karena itu membuka data untuk semua orang.
- Pengguna lupa password bisa mengetuk **Lupa password?**; tautan reset dikirim ke emailnya.
- Opsional: di Google Cloud Console, batasi API key hanya untuk alamat web Anda (`NAMA-ANDA.github.io/*`).

## Catatan

- Font (Manrope dan Courier Prime) dimuat dari Google Fonts, jadi perlu internet agar tampilan sama persis.
- Struk JPG dibuat di browser pengguna, tidak dikirim ke server.
