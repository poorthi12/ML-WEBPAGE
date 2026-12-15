from flask import Flask, request, jsonify, render_template, send_from_directory
from flask_cors import CORS
import pickle
import csv
from dotenv import load_dotenv
import os
import secrets
from pathlib import Path
from pymongo.errors import PyMongoError

# Resolve data files relative to this file so the app works from any directory.
BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / '.env')

from spam_preprocessing import transform_text
from visitor_store import initialize_visitor_store, record_visit

# ==============================
# Flask App
# ==============================
app = Flask(__name__)
CORS(app)
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY') or secrets.token_hex(32)
initialize_visitor_store()

# ==============================
# Load Model & Vectorizer
# ==============================
with open(BASE_DIR / 'model' / 'vectorizer.pkl', 'rb') as f:
    tfidf = pickle.load(f)

with open(BASE_DIR / 'model' / 'spam_detection_model.pkl', 'rb') as f:
    model = pickle.load(f)

def load_spam_samples():
    spam_messages = []
    ham_messages = []

    with (BASE_DIR / 'spam.csv').open(encoding='latin-1', newline='') as csv_file:
        for row in csv.DictReader(csv_file):
            message = (row.get('v2') or '').strip()
            if not message:
                continue

            if row.get('v1') == 'spam':
                spam_messages.append(message)
            elif row.get('v1') == 'ham':
                ham_messages.append(message)

    return spam_messages, ham_messages

SPAM_SAMPLES, HAM_SAMPLES = load_spam_samples()

# ==============================
# Routes
# ==============================
@app.route('/')
def home():
    return render_template("index.html")

@app.route('/dashboard')
def dashboard():
    return render_template("dashboard.html")

@app.route('/profile')
def profile():
    return render_template("profile.html")

@app.route('/SpamOrHam.html')
def spam_detector():
    return render_template(
        "SpamOrHam.html",
        spam_samples=SPAM_SAMPLES,
        ham_samples=HAM_SAMPLES,
    )

@app.route('/two.html')
def nothing():
    return render_template("two.html")

@app.route('/predict', methods=['POST'])
def predict():
    try:
        data = request.get_json()

        if not data or 'text' not in data:
            return jsonify({'error': 'No text provided'}), 400

        input_text = data['text']

        # Transform
        transformed_sms = transform_text(input_text)
        vector_input = tfidf.transform([transformed_sms])

        # Prediction
        prediction = model.predict(vector_input)[0]

        # Probability (IMPORTANT PART 🔥)
        if hasattr(model, "predict_proba"):
            probabilities = model.predict_proba(vector_input)[0]
            ham_prob = float(probabilities[0])
            spam_prob = float(probabilities[1])
        else:
            # If model doesn't support probability (like SVM without probability=True)
            ham_prob = 1.0 if prediction == 0 else 0.0
            spam_prob = 1.0 if prediction == 1 else 0.0

        result = "spam" if prediction == 1 else "ham"
        confidence = spam_prob if result == "spam" else ham_prob

        return jsonify({
            'result': result,
            'confidence': round(confidence * 100, 2),
            'spam_probability': round(spam_prob * 100, 2),
            'ham_probability': round(ham_prob * 100, 2)
        })

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/visitor-count', methods=['POST'])
def visitor_count():
    try:
        data = request.get_json(silent=True) or {}
        record = data.get('record_visit', True)
        visitor_id = data.get('visitor_id')
        if record is True and not isinstance(visitor_id, str):
            return jsonify({'error': 'visitor_id is required'}), 400
        return jsonify(record_visit(record=record is True, visitor_id=visitor_id))
    except PyMongoError:
        return jsonify({'error': 'Visitor data is temporarily unavailable'}), 500

# Vercel rewrites every request to /api/index/<original-path>.
@app.route('/api/index', defaults={'path': ''})
@app.route('/api/index/', defaults={'path': ''})
@app.route('/api/index/<path:path>', methods=['GET', 'POST'])
def vercel_route(path):
    if not path:
        return home()

    if path.startswith('static/'):
        return send_from_directory(BASE_DIR / 'static', path[7:])

    if path == 'dashboard' and request.method == 'GET':
        return dashboard()
    if path == 'profile' and request.method == 'GET':
        return profile()
    if path == 'SpamOrHam.html' and request.method == 'GET':
        return spam_detector()
    if path == 'two.html' and request.method == 'GET':
        return nothing()
    if path == 'predict' and request.method == 'POST':
        return predict()
    if path == 'visitor-count' and request.method == 'POST':
        return visitor_count()

    return jsonify({'error': 'Not Found'}), 404

# ==============================
# Run App
# ==============================
if __name__ == '__main__':
    port = int(os.environ.get("PORT", 10000))
    app.run(host='0.0.0.0', port=port,debug=True)
