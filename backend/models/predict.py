import os
import numpy as np
import tensorflow as tf
from tensorflow.keras.utils import load_img, img_to_array
from pathlib import Path
from tensorflow.keras.applications.resnet_v2 import preprocess_input

PROJECT_ROOT = Path(__file__).resolve().parents[1]
MODEL_PATH = PROJECT_ROOT / "models" / "model_resnet50V2_version1_finetuned2.keras"

model = tf.keras.models.load_model(MODEL_PATH)

class_names = ['glioma', 'meningioma', 'notumor', 'pituitary']

img_rows, img_cols = 224, 224

def predict_image(image_path):
    image = load_img(
        image_path, 
        target_size=(img_rows, img_cols),
        color_mode='rgb' 
    )

    image_array = img_to_array(image).astype('float32')
    image_array = preprocess_input(image_array)
    image_array = np.expand_dims(image_array, axis=0)

    scores = model.predict(image_array, verbose=0)[0]
    predicted_index = int(np.argmax(scores))

    return {
        "predicted_class" : class_names[predicted_index],
        "probability" : float(scores[predicted_index]),
        "all_scores" : {
            name: float(score)
            for name, score in zip(class_names, scores)
        } 
    }

if __name__ == "__main__":
    image_path = input("Masukkan path gambar MRI: ")

    result = predict_image(image_path)

    print("\n=== PREDICTION RESULT ===")
    print("Predicted class:", result["predicted_class"])
    print("Probability:", result["probability"])

    print("\nAll scores:")
    for name, score in result["all_scores"].items():
        print(f"{name}: {score}")