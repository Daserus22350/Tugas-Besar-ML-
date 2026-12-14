Klasifikasi Kesegaran Buah
Aplikasi web untuk menjalankan model klasifikasi kesegaran buah dari Google Colab.

1. STRUKTUR FOLDER
fruit_freshness_web_app/
├── app.py
├── requirements.txt
├── fruit_freshness_model.keras
├── class_names.json
└── static/
    ├── index.html
    ├── style.css
    └── script.js

2. SIAPKAN MODEL
Salin file berikut dari Google Colab:
- fruit_freshness_model.keras
- class_names.json

Letakkan kedua file di folder utama proyek.

3. JALANKAN APLIKASI
Disarankan menggunakan Python 3.10 atau 3.11.

Jalankan perintah berikut di terminal folder proyek:

python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app:app --reload

4. BUKA APLIKASI
Buka alamat berikut di browser:
http://127.0.0.1:8000

Dokumentasi API:
http://127.0.0.1:8000/docs
