# Fruit Freshness Classifier — Web App

Aplikasi web sederhana untuk menjalankan model klasifikasi buah hasil Google Colab.

## 1. Struktur folder

```text
fruit_freshness_web_app/
├── app.py
├── requirements.txt
├── fruit_freshness_model.keras   # salin dari Google Colab
├── class_names.json              # salin dari Google Colab
└── static/
    ├── index.html
    ├── style.css
    └── script.js
```

## 2. Salin file model dari Google Colab

Unduh `fruit_freshness_model.keras` dan `class_names.json` dari cell penyimpanan/unduh di notebook.
Letakkan kedua file tersebut sejajar dengan `app.py`.

## 3. Jalankan di komputer

Disarankan menggunakan Python 3.10 atau 3.11 dan lingkungan virtual.

Cara termudah di Windows: jalankan `run.bat` dari folder proyek. Script ini membuat
virtual environment dan memasang dependensi yang belum ada, lalu menjalankan server.
Terminal harus tetap terbuka selama web digunakan.

Jika ingin menjalankan perintah secara manual:

```bash
python -m venv venv
```

Aktifkan lingkungan virtual:

Windows:
```bash
venv\Scripts\activate
```

macOS/Linux:
```bash
source venv/bin/activate
```

Install library:
```bash
pip install -r requirements.txt
```

Jalankan server:
```bash
uvicorn app:app --reload
```

Buka browser:
```text
http://127.0.0.1:8000
```

Jika halaman terbuka tetapi prediksi gagal, periksa detail error di terminal atau
endpoint `/api/health`. Pesan akan menyertakan tipe dan penyebab exception saat
TensorFlow atau model gagal dimuat. Hubungi administrator hanya jika pesan Windows
secara eksplisit menyebut DLL atau aplikasi diblokir oleh kebijakan perangkat.

Dokumentasi API:
```text
http://127.0.0.1:8000/docs
```

## 4. Catatan penting

- Model harus berasal dari notebook yang arsitekturnya sama dengan aplikasi ini.
- `class_names.json` harus berasal dari notebook yang sama dan urutannya harus sesuai output model.
- Backend melakukan resize ke 224x224 RGB. Model pada notebook sudah menyertakan `preprocess_input`, sehingga backend tidak melakukan preprocessing MobileNetV2 lagi.
- Prediksi adalah klasifikasi visual berdasarkan dataset, bukan pemeriksaan keamanan pangan atau kualitas bagian dalam buah.
- Untuk penggunaan nyata, uji model dengan foto baru dari lingkungan toko dan evaluasi performanya terlebih dahulu.
