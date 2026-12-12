"""TensorFlow/Keras CNN inference for leaf disease photographs."""
from __future__ import annotations

import base64
import io
import json
from pathlib import Path

import numpy as np
from PIL import Image

MODEL_DIR = Path(__file__).parent / "models"
MODEL_PATH = MODEL_DIR / "leaf_disease_mobilenetv2.keras"
CLASSES_PATH = MODEL_DIR / "leaf_disease_classes.json"

_MODEL_CACHE = None
_LABELS_CACHE = None

DISEASE_ALIASES = {
    "bell___Bacterial_spot": "Bacterial Spot",
    "bell___healthy": "Healthy",
    "_Early_blight": "Early Blight",
    "_Late_blight": "Late Blight",
    "_healthy": "Healthy",
    "Target_Spot": "Target Spot",
    "Tomato_mosaic_virus": "Mosaic Virus",
}


def _keras():
    try:
        import tensorflow as tf
        return tf
    except ImportError as exc:
        raise RuntimeError("TensorFlow is required for CNN disease prediction. Install backend requirements first.") from exc


def _load_model_and_labels():
    global _MODEL_CACHE, _LABELS_CACHE
    if _MODEL_CACHE is None or _LABELS_CACHE is None:
        tf = _keras()
        _MODEL_CACHE = tf.keras.models.load_model(MODEL_PATH)
        _LABELS_CACHE = json.loads(CLASSES_PATH.read_text(encoding="utf-8"))
    return _MODEL_CACHE, _LABELS_CACHE


def _normalize_disease(raw_disease: str) -> str:
    if raw_disease in DISEASE_ALIASES:
        return DISEASE_ALIASES[raw_disease]
    cleaned = raw_disease.lstrip("_").replace("_", " ").strip()
    return cleaned.title() if cleaned.islower() else cleaned


def predict(image_b64: str, crop: str):
    """Predict one of the Crop__Disease classes with a trained MobileNetV2 CNN."""
    if not MODEL_PATH.exists() or not CLASSES_PATH.exists():
        raise FileNotFoundError("CNN disease model is not installed. Train it with PlantVillage images using train_disease_model.py.")
    model, labels = _load_model_and_labels()
    image = Image.open(io.BytesIO(base64.b64decode(image_b64))).convert("RGB").resize((224, 224))
    tensor = np.asarray(image, dtype=np.float32)[None, ...]
    probabilities = model.predict(tensor, verbose=0)[0]
    permitted = [index for index, label in enumerate(labels) if label.split("__", 1)[0] == crop]
    if not permitted:
        available = sorted({label.split("__", 1)[0] for label in labels})
        raise ValueError(f"The trained CNN supports {', '.join(available)} (not {crop}).")
    best = max(permitted, key=lambda index: probabilities[index])
    confidence = probabilities[best] / probabilities[permitted].sum() * 100
    raw_disease = labels[best].split("__", 1)[1]
    return _normalize_disease(raw_disease), round(float(confidence), 1)
