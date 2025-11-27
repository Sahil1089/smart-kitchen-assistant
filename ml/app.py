from flask import Flask, request, jsonify
from flask_cors import CORS
import easyocr
import numpy as np
from PIL import Image
import io
import re
import os

app = Flask(__name__)
CORS(app)

# easyocr reader (loads model; first call may be slow)
reader = easyocr.Reader(['en'], gpu=False)

def extract_expiry(text):
    # Common date patterns: DD-MM-YYYY, DD/MM/YYYY, YYYY-MM-DD, DD-MM-YY
    patterns = [
        r'\d{2}[/-]\d{2}[/-]\d{4}',
        r'\d{2}[/-]\d{2}[/-]\d{2}',
        r'\d{4}[/-]\d{2}[/-]\d{2}'
    ]
    for p in patterns:
        m = re.search(p, text)
        if m:
            return m.group()
    return "Not found"

def extract_name(text):
    # Use first non-empty line as name
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    return lines[0] if lines else "Unknown"

@app.route('/scan', methods=['POST'])
def scan():
    if 'image' not in request.files:
        return jsonify({'error': 'no image uploaded'}), 400
    file = request.files['image']
    image = Image.open(io.BytesIO(file.read())).convert('RGB')
    img = np.array(image)

    # OCR
    results = reader.readtext(img)
    full_text = " ".join([r[1] for r in results])

    name = extract_name(full_text)
    expiry = extract_expiry(full_text)

    return jsonify({
        'name': name,
        'expiry': expiry,
        'rawText': full_text
    })

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port)
