# 🐾 NakoCing — Dine-In Cafe Ordering Prototype

NakoCing adalah prototipe aplikasi pemesanan menu kafe berbasis web (*dine-in ordering system*) yang dirancang untuk memberikan pengalaman memesan makanan dan minuman yang cepat, intuitif, dan *responsive*.

Aplikasi ini mengusung antarmuka minimalis dan elegan dengan nuansa warna monokrom serta aksen `--accent-blue` (`#c8d1d9`). Fitur yang tersedia meliputi katalog menu interaktif, filter kategori, keranjang belanja dinamis berbasis `localStorage`, sistem checkout, hingga peta lokasi kafe.

## ✨ Fitur Utama

- **Hero Slider Banner** — Tampilan beranda (`index.html`) dengan slider gambar horizontal dan efek *gradient overlay* menggunakan warna aksen `#c8d1d9`.
- **Katalog Menu Interaktif** — Filter menu berdasarkan kategori Kopi, Non Kopi, Makanan, dan Dessert tanpa memuat ulang halaman.
- **Keranjang Belanja Dinamis** — Menambahkan, mengurangi kuantitas, dan menghapus item pesanan secara langsung menggunakan `localStorage`; keranjang dikosongkan setelah pesanan berhasil disimpan.
- **Sistem Checkout** — Ringkasan pesanan otomatis dengan perhitungan pajak 10%, data pelanggan wajib untuk setiap pesanan, pilihan pembayaran QRIS atau tunai, serta informasi meja. QRIS demo langsung berstatus selesai, sedangkan tunai menunggu verifikasi kasir.
- **Halaman Pesanan Saya** — Menampilkan pesanan publik yang dibuat hari ini pada perangkat tersebut, dengan pelacakan status dan filter interaktif; data dummy lama hanya tersedia di dashboard admin.
- **Dashboard Admin & Kasir** — Ringkasan pesanan, pengelolaan status, verifikasi pembayaran, rekap pelanggan, dan notifikasi pesanan baru saat dashboard admin terbuka.
- **Data Pelanggan** — Nama dan nomor WhatsApp yang dimasukkan saat checkout dihubungkan dengan pesanan dan rekap transaksi.
- **Peta Lokasi Interaktif** — Menampilkan lokasi kafe pada halaman Kontak menggunakan Leaflet JS dan tile OpenStreetMap tanpa memerlukan API key.
- **Desain Fully Responsive** — Tata letak yang menyesuaikan perangkat desktop, tablet, dan smartphone.

## 🛠️ Teknologi yang Digunakan

- **Frontend:** HTML5, CSS3, dan JavaScript (Vanilla ES6+).
- **Styling:** CSS Custom Properties, Flexbox, CSS Grid, dan Media Queries.
- **Icons:** Phosphor Icons.
- **Mapping:** Leaflet JS dan OpenStreetMap Tiles.
- **State Management:** Browser `localStorage`.

## 📁 Struktur Direktori

```text
Nakocing/
├── index.html               # Halaman Beranda
├── readme.md                # Dokumentasi
├── assets/                  # Aset gambar, favicon, dan ikon
├── components/              # Komponen HTML yang dapat diimpor
│   ├── navbar.html          # Navigasi halaman pelanggan
│   ├── footer.html          # Footer lengkap situs
│   └── admin-footer.html    # Footer ringkas dashboard admin
├── css/
│   └── style.css            # Style utama dan responsive layout
├── js/
│   ├── dummy.js             # Data sampel menu dan pesanan
│   ├── main.js              # Logika interaksi UI dan sistem keranjang
│   ├── admin.js             # Logika pengelolaan pesanan dan verifikasi pembayaran
│   ├── admin-guard.js       # Pengalihan dashboard jika sesi admin tidak ada
│   └── admin-login.js       # Interaksi halaman login admin
└── pages/
    ├── menu.html            # Katalog Menu dan Sidebar Keranjang
    ├── detail-menu.html     # Detail Menu dan Catatan Khusus
    ├── checkout.html        # Konfirmasi Pesanan dan Pembayaran
    ├── pesanan-saya.html    # Status dan Riwayat Pesanan
    ├── admin-login.html    # Halaman login khusus admin
    ├── admin.html           # Dashboard Admin dan Verifikasi Kasir
    └── kontak.html          # Informasi Kontak dan Peta Lokasi
```

Dashboard admin tersedia melalui `pages/admin.html`, sedangkan halaman login khusus admin melalui `pages/admin-login.html` dan tidak ditautkan dari navigasi pelanggan. Demo login memakai username `admin` dan password `admin123`; sesi dibatasi ke tab browser dan akses dashboard tanpa sesi diarahkan ke login. Notifikasi pesanan baru diterima dari tab lain melalui event `localStorage` pada browser yang sama. Kredensial, guard, pembayaran QRIS demo, dan notifikasi berjalan di frontend saja, sehingga hanya untuk demonstrasi dan tidak aman untuk produksi atau sinkronisasi antarperangkat. Data pesanan, pelanggan, dan verifikasi pembayaran dibagikan antarhalaman dalam browser/perangkat yang sama melalui `localStorage`; riwayat tidak disinkronkan ke perangkat lain.

## 🚀 Cara Menjalankan Project

### 1. Clone Repositori

Jalankan perintah berikut melalui terminal:

```bash
git clone https://github.com/intannz/Nakocing.git
cd Nakocing
```

Ganti `username-kamu` dengan username GitHub dan sesuaikan URL repositori dengan repositori milikmu.

### 2. Jalankan Aplikasi

Pilih salah satu cara berikut:

- **Menggunakan browser:** Buka file `pages/index.html` melalui browser.
- **Menggunakan VS Code:** Buka folder proyek di Visual Studio Code, lalu jalankan menggunakan ekstensi **Live Server** untuk pengalaman pengembangan yang lebih nyaman.

---

**NakoCing** — A simple and intuitive café ordering experience. ☕🐾