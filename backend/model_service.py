from pathlib import Path

import numpy as np
import tensorflow as tf
from PIL import Image
from tensorflow.keras.applications.resnet_v2 import preprocess_input


# =========================
# PATH
# =========================

BACKEND_DIR = Path(__file__).resolve().parent

MODEL_PATH = (
    BACKEND_DIR
    / "models"
    / "model_resnet50V2_version1_finetuned2.keras"
)


# =========================
# CLASS
# =========================

CLASS_NAMES = [
    "glioma",
    "meningioma",
    "notumor",
    "pituitary",
]

DISPLAY_NAMES = {
    "glioma": "Glioma",
    "meningioma": "Meningioma",
    "notumor": "No Tumor",
    "pituitary": "Pituitary",
}


# =========================
# CONFIG
# =========================

IMAGE_SIZE = (224, 224)

# Demo threshold
DEFAULT_THRESHOLD = 0.50
NO_TUMOR_THRESHOLD = 0.70


# =========================
# LOAD MODEL
# =========================

print(f"Loading model from: {MODEL_PATH}")

model = tf.keras.models.load_model(
    MODEL_PATH,
    compile=False
)

print("Model loaded successfully.")
print("Input shape:", model.input_shape)
print("Output shape:", model.output_shape)


# =========================
# PREPROCESS
# =========================

def preprocess_image(image: Image.Image):

    # Sama persis dengan predict.py
    image = image.convert("RGB")

    image = image.resize(IMAGE_SIZE)

    image_array = np.array(
        image
    ).astype("float32")

    # PENTING:
    # Jangan gunakan /255.0
    image_array = preprocess_input(
        image_array
    )

    image_array = np.expand_dims(
        image_array,
        axis=0
    )

    return image_array


# =========================
# PREDICTION
# =========================

def predict_image(image: Image.Image):

    processed_image = preprocess_image(image)

    predictions = model.predict(
        processed_image,
        verbose=0
    )[0]

    # =========================
    # PREDICTED CLASS
    # =========================

    predicted_index = int(
        np.argmax(predictions)
    )

    predicted_class = CLASS_NAMES[
        predicted_index
    ]

    confidence = float(
        predictions[predicted_index]
    )


    # =========================
    # DEBUG
    # =========================

    print("\n==============================")
    print("RAW MODEL OUTPUT:")
    print(predictions)

    print(
        "PREDICTED INDEX:",
        predicted_index
    )

    print(
        "PREDICTED CLASS:",
        predicted_class
    )

    print(
        "CONFIDENCE:",
        confidence
    )


    # =========================
    # DEMO VALIDATION
    # =========================

    # Untuk class selain No Tumor:
    # confidence >= 0.50 → diterima
    #
    # Untuk No Tumor:
    # confidence >= 0.70 → diterima
    #
    # Ini hanya heuristic untuk demo,
    # bukan MRI validator sungguhan.

    if predicted_class == "notumor":

        validation_threshold = (
            NO_TUMOR_THRESHOLD
        )

    else:

        validation_threshold = (
            DEFAULT_THRESHOLD
        )


    is_valid = (
        confidence >= validation_threshold
    )


    print(
        "VALIDATION THRESHOLD:",
        validation_threshold
    )

    print(
        "IS VALID:",
        is_valid
    )

    print("==============================\n")


    # =========================
    # INVALID IMAGE
    # =========================

    if not is_valid:

        return {
            "success": True,

            "is_mri": False,

            "mri_probability": confidence,

            "predicted_class": None,

            "confidence": confidence,

            "scores": {}
        }


    # =========================
    # SCORES
    # =========================

    scores = {
        "Glioma": float(
            predictions[0]
        ),

        "Meningioma": float(
            predictions[1]
        ),

        "No Tumor": float(
            predictions[2]
        ),

        "Pituitary": float(
            predictions[3]
        ),
    }


    # =========================
    # VALID RESULT
    # =========================

    return {
        "success": True,

        "is_mri": True,

        "mri_probability": confidence,

        "predicted_class": DISPLAY_NAMES[
            predicted_class
        ],

        "confidence": confidence,

        "scores": scores,
    }