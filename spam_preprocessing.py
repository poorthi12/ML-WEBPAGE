from pathlib import Path

import nltk
from nltk.corpus import stopwords
from nltk.stem.porter import PorterStemmer


BASE_DIR = Path(__file__).resolve().parent
NLTK_DATA_DIR = BASE_DIR / "nltk_data"

if str(NLTK_DATA_DIR) not in nltk.data.path:
    nltk.data.path.insert(0, str(NLTK_DATA_DIR))

STOP_WORDS = set(stopwords.words("english"))
STEMMER = PorterStemmer()


def transform_text(text):
    tokens = [token for token in text.lower().split() if token.isalnum()]
    tokens = [token for token in tokens if token not in STOP_WORDS]
    return " ".join(STEMMER.stem(token) for token in tokens)
