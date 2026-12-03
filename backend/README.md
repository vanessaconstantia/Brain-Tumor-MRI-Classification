# NeuroScan FastAPI Backend

Backend untuk UI NeuroScan.

## Flow

1. Frontend upload image ke `POST /predict`.
2. Backend menjalankan MRI Validator.
3. Jika `mri_probability < 0.5`, backend mengembalikan `is_mri: false`.
4. Jika `mri_probability >= 0.5`, backend menjalankan tumor classifier.
5. Tumor classifier mengembalikan:
   - Glioma
   - Meningioma
   - No Tumor
   - Pituitary

## Struktur

```text
backend/
├── main.py
├── model_service.py
├── requirements.txt
├── README.md
└── models/
    ├── mri_validator.keras
    └── tumor_classifier.keras
```

## 1. Masuk ke backend

```bash
cd /path/ke/neuroscan/backend
```

## 2. Buat virtual environment

Mac/Linux:

```bash
python3 -m venv venv
source venv/bin/activate
```

Windows:

```bash
python -m venv venv
venv\Scripts\activate
```

## 3. Install dependency

```bash
pip install -r requirements.txt
```

## 4. Masukkan model

Taruh dua file model di:

```text
backend/models/
├── mri_validator.keras
└── tumor_classifier.keras
```

**Catatan penting:** file model tidak dibuat/digantikan oleh backend ini. Kamu harus menggunakan model yang memang dilatih untuk project-mu.

## 5. Jalankan FastAPI

```bash
uvicorn main:app --reload
```

API:

```text
http://127.0.0.1:8000
```

Swagger:

```text
http://127.0.0.1:8000/docs
```

## 6. Tes health check

Buka:

```text
http://127.0.0.1:8000/health
```

Sebelum model dimasukkan:

```json
{
  "status": "waiting_for_models",
  "models_ready": false
}
```

Setelah kedua model tersedia:

```json
{
  "status": "ok",
  "models_ready": true
}
```

## 7. Hubungan dengan UI

UI menggunakan:

```text
POST http://127.0.0.1:8000/predict
```

field upload:

```text
file
```

### Response jika bukan MRI

```json
{
  "success": false,
  "is_mri": false,
  "mri_probability": 0.23,
  "message": "Gambar yang dimasukkan bukan gambar MRI."
}
```

### Response jika MRI

```json
{
  "success": true,
  "is_mri": true,
  "mri_probability": 0.91,
  "predicted_class": "Glioma",
  "confidence": 0.87,
  "scores": {
    "Glioma": 0.87,
    "Meningioma": 0.05,
    "No Tumor": 0.03,
    "Pituitary": 0.05
  }
}
```

## PENTING: preprocessing

Default backend menggunakan:

```python
resize -> 224x224
RGB
float32
/255.0
```

Kalau model kamu dilatih menggunakan preprocessing lain, ubah fungsi `preprocess()` di `model_service.py`.

## PENTING: class order

Backend mengasumsikan output model tumor:

```text
0 = Glioma
1 = Meningioma
2 = No Tumor
3 = Pituitary
```

Kalau training model menggunakan urutan berbeda, ubah `CLASS_NAMES` agar sesuai.

## MRI validator

MRI validator diasumsikan menghasilkan salah satu:

- satu sigmoid probability: `[[0.91]]`
- atau dua-class softmax: `[[0.09, 0.91]]`, dengan index 1 = MRI.

Threshold:

```text
0.5
```

Bisa diubah melalui environment variable `MRI_THRESHOLD`.
