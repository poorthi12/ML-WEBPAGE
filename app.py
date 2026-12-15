from flask import Flask, request, jsonify, render_template, send_from_directory
from flask_cors import CORS
import pickle
import nltk
from nltk.corpus import stopwords
from nltk.stem.porter import PorterStemmer
from dotenv import load_dotenv
import os
import secrets
from pathlib import Path

# Resolve data files relative to this file so the app works from any directory.
BASE_DIR = Path(__file__).resolve().parent
NLTK_DATA_DIR = BASE_DIR / 'nltk_data'
load_dotenv(BASE_DIR / '.env')

if str(NLTK_DATA_DIR) not in nltk.data.path:
    nltk.data.path.insert(0, str(NLTK_DATA_DIR))

stop_words = set(stopwords.words('english'))

# ==============================
# Flask App
# ==============================
app = Flask(__name__)
CORS(app)
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY') or secrets.token_hex(32)

ps = PorterStemmer()

# ==============================
# Load Model & Vectorizer
# ==============================
with open(BASE_DIR / 'model' / 'vectorizer.pkl', 'rb') as f:
    tfidf = pickle.load(f)

with open(BASE_DIR / 'model' / 'spam_detection_model.pkl', 'rb') as f:
    model = pickle.load(f)

# ==============================
# Text Preprocessing
# ==============================
def transform_text(text):
    text = text.lower()
    tokens = text.split()

    tokens = [i for i in tokens if i.isalnum()]
    tokens = [i for i in tokens if i not in stop_words]
    tokens = [ps.stem(i) for i in tokens]

    return " ".join(tokens)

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
    return render_template("SpamOrHam.html")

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

    return jsonify({'error': 'Not Found'}), 404

# ==============================
# Run App
# ==============================
if __name__ == '__main__':
    port = int(os.environ.get("PORT", 10000))
    app.run(host='0.0.0.0', port=port,debug=True)
