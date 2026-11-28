# SMA Quran Albadar 2

Profil sekolah sederhana dengan frontend dan backend terpisah.

## Menjalankan

Gunakan Node.js 18 atau lebih baru. Dari folder `backend`, jalankan:

```powershell
$env:ADMIN_USERNAME = "admin-sekolah"
$env:ADMIN_PASSWORD = "ganti-dengan-kata-sandi-kuat"
$env:CONTRIBUTOR_USERNAME = "kontributor-sekolah"
$env:CONTRIBUTOR_PASSWORD = "ganti-dengan-kata-sandi-kuat"
npm start
```

Buat kata sandi yang kuat dan simpan environment variable tersebut di pengelola rahasia saat deployment; jangan masukkan kredensial ke source control. Kredensial tidak memiliki nilai bawaan. Akun admin dapat menulis berita dan menerbitkan draf, sedangkan kontributor hanya dapat membuat draf. Berita yang diterbitkan tampil di bagian Berita halaman profil.

Buka `http://localhost:3000`. Endpoint profil tersedia di `http://localhost:3000/api/profile`.

## Struktur

- `frontend/`: halaman profil responsif, berita publik, dan panel pengelola.
- `backend/`: server HTTP Node.js, autentikasi pengelola, dan penyimpanan berita di `news.json`.

## Sumber informasi

- [Data sekolah Kemendikdasmen](https://dapo.kemendikdasmen.go.id/sekolah?npsn=70052226)
- [Verval Yayasan Kemendikdasmen](https://vervalyayasan.data.kemendikdasmen.go.id/index.php/Chome/profil?yayasan_id=4F4FA9E0-A773-11F1-A3C5-1D98A46C32B7) (data yayasan)
- [Instagram SMA Quran Al Badar 2](https://www.instagram.com/sma_albadar2/)

Alamat dan email yang dicantumkan adalah milik yayasan berdasarkan data Verval Kemendikdasmen, bukan kontak khusus penerimaan siswa. Informasi yang belum dapat diverifikasi dari sumber publik tidak ditampilkan sebagai fakta.

## Referensi tata letak

- [Profil Kami — Al Bayan Islamic School](https://albayan.sch.id/profil-kami/) menjadi referensi struktur halaman profil sekolah. Konten yang ditampilkan tetap bersumber dari kanal SMA Quran Albadar 2 dan sumber resmi di atas.
- [SMKN 2 Kota Serang](https://smkn2serang.sch.id/) menjadi referensi navigasi, ringkasan identitas, berita/kegiatan, dan ajakan ke kanal resmi. Program keahlian, statistik, staf, prestasi, fasilitas, dan testimoni sekolah tersebut tidak disalin karena data SMA Quran Albadar 2 belum tersedia untuk diverifikasi.