# SPK Pemilihan Laptop Mahasiswa Sistem Informasi (AHP + TOPSIS)

Aplikasi web **Sistem Pendukung Keputusan (SPK)** untuk membantu mahasiswa Program Studi Sistem Informasi memilih laptop terbaik berdasarkan kombinasi metode **AHP (Analytical Hierarchy Process)** untuk pembobotan kriteria dan **TOPSIS (Technique for Order Preference by Similarity to Ideal Solution)** untuk pemeringkatan alternatif.

Seluruh perhitungan matematis dijalankan menggunakan presisi *floating-point* IEEE-754 penuh tanpa pembulatan antara (pembulatan hanya diterapkan pada layer tampilan UI) sehingga hasil 100% sinkron dengan MS Excel.

---

## Fitur Utama (5 Tab Navigasi)

1. **`Rekomendasi`**
   - Tampilan *Bento Grid* dengan 3 profil template AHP siap pakai (**Hasil Kuesioner (Default)** — agregasi *Geometric Mean* 3 responden mahasiswa SI dengan $CR = 7{,}87\% \le 10\%$, **Komputasi & Value**, dan **Aman & Jangka Panjang**).
   - Kartu ke-4 **Custom Skala Saaty** untuk mengatur 15 pasang perbandingan kriteria secara manual memakai slider dua arah (`9 – 1 – 9`).
   - Indikator validasi *Consistency Ratio* ($CR$) real-time beserta pemblokiran otomatis pemeringkatan TOPSIS apabila $CR > 10\%$.
   - Banner **Ranking 3 Laptop Terbaik** secara langsung berdasarkan bobot AHP aktif.

2. **`Peringkat`**
   - Daftar peringkat lengkap seluruh 30 alternatif laptop dari skor preferensi ($V_i$) tertinggi ke terendah.
   - Pencarian model/spesifikasi serta filter berdasarkan segmen pasar (`Bekas / Ex-Enterprise`, `Baru / Lokal Tier-2`, `Baru / Komersial Tier-1`) tanpa mengubah skor global TOPSIS.

3. **`Tahapan Hitung`**
   - Transparansi langkah demi langkah perhitungan **AHP** (Matriks Perbandingan Berpasangan $6 \times 6$, Matriks Normalisasi, Vektor Bobot Prioritas $W$, Vektor $A \times W$, *Consistency Measure*, $\lambda_{\max}$, $CI$, $RI_6 = 1{,}24$, dan $CR$) dan **TOPSIS** (Matriks Keputusan $X$, Pembagi Vektor, Matriks Ternormalisasi $R$, Matriks Terbobot $Y$, Solusi Ideal $A^+/A^-$, Jarak Euclidean $D^+/D^-$, dan Skor $V_i$).
   - Dilengkapi tombol **Salin / Ekspor CSV** berpresisi penuh untuk pencocokan langsung di MS Excel.

4. **`Data Alternatif`**
   - Kelola CRUD (Tambah, Edit, Hapus) data alternatif laptop dengan persistensi otomatis di `localStorage` dan tombol **Reset Data Default**.
   - Fitur **Template Excel (`.xlsx`)** berbasis `exceljs` lengkap dengan sheet `Data_Laptop` (dropdown *Data Validation* untuk `segmen` dan skala `C6` `1–4` pada baris `2–200`, format ribuan pada `C1` & `C2`) dan sheet `Panduan`.
   - Fitur **Bulk Import Excel (`.xlsx`)** yang memvalidasi tiap baris dataset secara otomatis sebelum diterapkan ke seluruh perhitungan.

5. **`Sensitivitas`**
   - Simulator analisis sensitivitas untuk memilih 1 kriteria target dan menggeser bobotnya (`5%`–`70%`), sementara bobot 5 kriteria lainnya diskalakan otomatis secara proporsional agar total bobot selalu tepat sama dengan `1.0000`.
   - Perbandingan langsung **Peringkat Baseline vs Peringkat Simulasi** beserta indikator perubahan posisi ($\Delta$ Rank dan $\Delta V$).

---

## Kriteria Evaluasi (`C1`–`C6`)

| Kode | Nama Kriteria | Tipe | Satuan | Keterangan |
| :--- | :--- | :---: | :--- | :--- |
| **C1** | Harga Akuisisi Unit | `cost` | Rp | Harga pembelian unit laptop (semakin rendah semakin baik) |
| **C2** | Performa Multi-Core CPU | `benefit` | Skor PassMark | Skor benchmark multi-core PassMark untuk IDE, Docker, kompilasi, dan olah data |
| **C3** | Kapasitas RAM | `benefit` | GB | Kapasitas memori utama untuk multitasking & virtualisasi |
| **C4** | Kapasitas Penyimpanan SSD | `benefit` | GB | Kapasitas penyimpanan SSD/NVMe untuk OS, proyek, dan dataset |
| **C5** | Durasi Perlindungan Garansi Aktif | `benefit` | Bulan | Durasi garansi aktif (asumsi unit bekas/eks-enterprise = `1` bulan garansi toko) |
| **C6** | Indeks Kualitas Rancang Bangun & Ekosistem Purna Jual | `benefit` | Skala `1–4` | `4` = Tier-1 Global Enterprise, `3` = Tier-1 Consumer Mid-Range, `2` = Tier-1 Consumer Entry-Level, `1` = Tier-2 / Lokal White-Label |

---

## Arsitektur Decoupled (4 Lapis)

Kode aplikasi dipisahkan antara data statis, engine perhitungan murni, utilitas, dan antarmuka dengan pola *Single Source of Truth* pada `src/App.jsx`:

```text
src/
├── App.jsx                        # Single Source of Truth state matriks aktif & tab
├── main.jsx & index.css           # Entry point & konfigurasi Tailwind CSS v4
├── data/                          # Lapisan Data (terpisah dari logika hitung)
│   ├── criteria.json              # Definisi 6 kriteria (C1–C6)
│   ├── laptops.json               # Dataset default 30 alternatif laptop (3 segmen)
│   └── templates.json             # 4 template matriks perbandingan berpasangan 6x6
├── engine/                        # Lapisan Engine Matematis Murni (pure functions)
│   ├── ahp.js                     # Matriks resiprokal, bobot prioritas W, lambdaMax, CI, RI, CR
│   ├── topsis.js                  # Matriks X, R, Y, A+/A-, D+/D-, V_i, peringkat
│   ├── sensitivity.js             # Penskalaan bobot proporsional & pembanding peringkat
│   └── __tests__/                 # Unit test engine AHP & TOPSIS (Vitest)
├── utils/                         # Lapisan Utilitas
│   ├── excel.js                   # Generator template & parser bulk import .xlsx (exceljs)
│   ├── csv.js                     # Serialisasi & ekspor CSV presisi penuh
│   ├── formatters.js              # Pemformatan angka, persen, dan Rupiah untuk UI
│   ├── storage.js                 # Validasi dataset & persistensi localStorage
│   └── __tests__/                 # Unit test utilitas Excel (Vitest)
└── components/                    # Lapisan Antarmuka (UI)
    ├── Header.jsx                 # Navigasi 5 tab, badge CR real-time, & tombol Reset
    ├── ahp/                       # Bento Grid rekomendasi & editor skala Saaty 15 pasang
    ├── ranking/                   # Halaman daftar peringkat lengkap & filter segmen
    ├── transparency/              # Sub-tab Tahap AHP & Tahap TOPSIS + ekspor CSV
    ├── alternatives/              # Manajemen CRUD laptop, Template Excel, & Bulk Import
    └── sensitivity/               # Simulator analisis sensitivitas bobot kriteria
```

---

## Tech Stack

- **Frontend:** React 19, Vite 6, Tailwind CSS v4, Lucide React
- **Excel Template & Parser:** ExcelJS (`exceljs`, dimuat dengan *lazy dynamic import*)
- **Testing:** Vitest 3

---

## Menjalankan Proyek Secara Lokal

Pastikan Node.js (v18+) dan `npm` sudah terpasang di sistem Anda.

```bash
# 1. Pasang dependensi
npm install

# 2. Jalankan seluruh unit test (Vitest)
npm test

# 3. Jalankan server pengembangan lokal
npm run dev

# 4. Build bundle produksi
npm run build

# 5. Pratinjau hasil build produksi secara lokal
npm run preview
```
