from pathlib import Path
import json
import io
import logging

import numpy as np
from PIL import Image, UnidentifiedImageError
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "fruit_freshness_model.keras"
CLASS_PATH = BASE_DIR / "class_names.json"
IMG_SIZE = (224, 224)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Fruit Freshness Classifier",
    description="API klasifikasi kesegaran buah menggunakan MobileNetV2."
)

# Pastikan kedua file hasil Google Colab diletakkan di folder yang sama dengan app.py.
if not MODEL_PATH.exists():
    raise FileNotFoundError(
        f"Model tidak ditemukan: {MODEL_PATH}. "
        "Salin fruit_freshness_model.keras dari Google Colab ke folder proyek."
    )

if not CLASS_PATH.exists():
    raise FileNotFoundError(
        f"File kelas tidak ditemukan: {CLASS_PATH}. "
        "Salin class_names.json dari Google Colab ke folder proyek."
    )

model = None
model_error = None
try:
    from tensorflow.keras.applications.mobilenet_v2 import preprocess_input
    from tensorflow.keras.models import load_model

    model = load_model(
        MODEL_PATH,
        custom_objects={"preprocess_input": preprocess_input},
        compile=False,
    )
except Exception as exc:
    logger.exception("TensorFlow atau model gagal dimuat; klasifikasi nonaktif.")
    model_error = f"TensorFlow atau model gagal dimuat ({type(exc).__name__}): {exc}"

with open(CLASS_PATH, "r", encoding="utf-8") as f:
    class_names = json.load(f)


@app.get("/api/health")
def health():
    return {
        "status": "ok" if model is not None else "degraded",
        "model_loaded": model is not None,
        "model_error": model_error,
        "classes": class_names,
    }


@app.post("/api/predict")
async def predict(file: UploadFile = File(...)):
    if model is None:
        raise HTTPException(
            status_code=503,
            detail=model_error or "Model belum berhasil dimuat."
        )

    allowed_types = {"image/jpeg", "image/png", "image/webp"}

    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=415,
            detail="Format tidak didukung. Gunakan JPG, PNG, atau WEBP."
        )

    content = await file.read()

    # Batas ukuran file 8 MB
    if len(content) > 8 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="Ukuran gambar maksimal 8 MB."
        )

    try:
        image = Image.open(io.BytesIO(content)).convert("RGB")
        image = image.resize(IMG_SIZE)
    except (UnidentifiedImageError, OSError):
        raise HTTPException(
            status_code=400,
            detail="File tidak dapat dibaca sebagai gambar."
        )

    # Model Colab sudah memiliki layer preprocess_input di dalam model.
    image_array = np.asarray(image, dtype=np.float32)
    image_array = np.expand_dims(image_array, axis=0)

    probabilities = model.predict(image_array, verbose=0)[0]
    predicted_index = int(np.argmax(probabilities))

    if predicted_index >= len(class_names):
        raise HTTPException(
            status_code=500,
            detail="Jumlah output model tidak cocok dengan class_names.json."
        )

    results = [
        {
            "class_name": class_names[i],
            "confidence": round(float(probabilities[i]) * 100, 2)
        }
        for i in range(len(class_names))
    ]
    results.sort(key=lambda item: item["confidence"], reverse=True)

    return {
        "filename": file.filename,
        "prediction": class_names[predicted_index],
        "confidence": round(float(probabilities[predicted_index]) * 100, 2),
        "all_probabilities": results,
        "note": "Prediksi merupakan bantuan pemeriksaan awal, bukan jaminan keamanan pangan."
    }


app.mount("/static", StaticFiles(directory=BASE_DIR / "static"), name="static")


@app.get("/")
def home():
    return FileResponse(BASE_DIR / "static" / "index.html")
