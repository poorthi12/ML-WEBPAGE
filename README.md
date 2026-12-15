# ML Webpage

A Flask-based portfolio and machine learning web application by Poorna Dinesh HD.
The project includes a personal dashboard, profile pages, and an SMS spam/ham
classifier powered by a trained scikit-learn model.

## Features

- Responsive portfolio and project dashboard
- Personal profile and project showcase pages
- SMS spam/ham classification with confidence scores
- Trained TF-IDF vectorizer and Multinomial Naive Bayes model
- Flask REST API for predictions
- Vercel-compatible serverless Python entry point
- Static CSS, JavaScript, and image assets

## Tech Stack

- Python 3
- Flask and Flask-CORS
- NLTK
- scikit-learn
- NumPy
- HTML, CSS, and JavaScript
- Vercel

## Project Structure

```text
.
├── api/
│   └── index.py          # Vercel Python entry point
├── model/
│   ├── vectorizer.pkl    # TF-IDF vectorizer
│   └── spam_detection_model.pkl
├── nltk_data/            # Bundled stopwords for serverless deployment
├── static/
│   ├── css/
│   ├── images/
│   └── js/
├── templates/           # Flask HTML templates
├── app.py                # Flask application and routes
├── requirements.txt
└── vercel.json
```

## Local Development

### 1. Create and activate a virtual environment

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
```

### 2. Install dependencies

```powershell
python -m pip install -r requirements.txt
```

### 3. Configure the secret key

Copy `.env.example` to `.env`, then replace the example value with a long random
secret. Do not commit `.env`.

```powershell
Copy-Item .env.example .env
```

Generate a secret key with:

```powershell
python -c "import secrets; print(secrets.token_hex(32))"
```

Set the generated value as `SECRET_KEY` in `.env`.

The application generates a secure temporary key if `SECRET_KEY` is not set,
but setting it explicitly keeps the key stable across serverless cold starts.

### 4. Run the application

```powershell
python app.py
```

Open `http://localhost:10000` in a browser.

## Application Routes

| Route | Method | Description |
| --- | --- | --- |
| `/` | GET | Portfolio homepage |
| `/dashboard` | GET | Project dashboard |
| `/profile` | GET | Personal profile |
| `/SpamOrHam.html` | GET | Spam/ham detector interface |
| `/two.html` | GET | Additional project page |
| `/predict` | POST | Classify SMS text |

### Prediction Request

```json
{
  "text": "Congratulations, you have won a free prize"
}
```

### Prediction Response

```json
{
  "result": "spam",
  "confidence": 83.21,
  "spam_probability": 83.21,
  "ham_probability": 16.79
}
```

## Deploy to Vercel

1. Push the repository to GitHub.
2. Import the repository in Vercel.
3. Keep the project root as the repository root.
4. Deploy without overriding the framework or build settings.

The `vercel.json` rewrites requests to `api/index.py`, which imports the Flask
application from `app.py`. Runtime dependencies are installed from
`requirements.txt`.

In the Vercel project settings, add `SECRET_KEY` as an environment variable for
Production, Preview, and Development. Use the same long random value generated
for local development. Never store the real secret in `vercel.json` or commit it
to Git.

## Model Note

The classifier was trained with a limited dataset. Predictions are most reliable
for text patterns represented in the training data and should be treated as a
demonstration rather than a production spam-filtering service.

## Repository

<https://github.com/poorthi12/ML-WEBPAGE>
