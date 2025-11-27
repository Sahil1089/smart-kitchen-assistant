from ultralytics import YOLO
from PIL import Image
import sys
import os
import pytesseract

model_path = os.path.join(os.path.dirname(__file__), "yolov8n.pt")
model = YOLO(model_path)

img_path = sys.argv[1]
img = Image.open(img_path)

results = model(img)
labels = []

for r in results:
    for c in r.boxes.cls:
        labels.append(model.names[int(c)])

text = pytesseract.image_to_string(img)

print({
    "labels": list(set(labels)),
    "text": text[:200]
})
