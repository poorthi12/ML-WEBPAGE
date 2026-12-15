import argparse
import pickle
from pathlib import Path

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report
from sklearn.model_selection import train_test_split

from spam_preprocessing import transform_text


def load_dataset(dataset_path):
    labels = []
    messages = []

    with dataset_path.open(encoding="utf-8") as dataset:
        for line_number, line in enumerate(dataset, start=1):
            parts = line.rstrip("\n").split("\t", 1)
            if len(parts) != 2 or parts[0] not in {"ham", "spam"}:
                raise ValueError(f"Invalid dataset row at line {line_number}")

            label, message = parts
            labels.append(1 if label == "spam" else 0)
            messages.append(transform_text(message))

    return messages, labels


def train(dataset_path, output_dir):
    messages, labels = load_dataset(dataset_path)
    train_messages, test_messages, train_labels, test_labels = train_test_split(
        messages,
        labels,
        test_size=0.2,
        random_state=42,
        stratify=labels,
    )

    evaluation_vectorizer = TfidfVectorizer(
        ngram_range=(1, 2),
        min_df=2,
        sublinear_tf=True,
    )
    evaluation_model = LogisticRegression(
        C=4,
        class_weight="balanced",
        max_iter=1000,
        random_state=42,
    )

    train_features = evaluation_vectorizer.fit_transform(train_messages)
    evaluation_model.fit(train_features, train_labels)
    predictions = evaluation_model.predict(evaluation_vectorizer.transform(test_messages))
    print(classification_report(test_labels, predictions, target_names=["ham", "spam"], digits=4))

    vectorizer = TfidfVectorizer(
        ngram_range=(1, 2),
        min_df=2,
        sublinear_tf=True,
    )
    model = LogisticRegression(
        C=4,
        class_weight="balanced",
        max_iter=1000,
        random_state=42,
    )
    model.fit(vectorizer.fit_transform(messages), labels)

    output_dir.mkdir(parents=True, exist_ok=True)
    with (output_dir / "vectorizer.pkl").open("wb") as vectorizer_file:
        pickle.dump(vectorizer, vectorizer_file, protocol=pickle.HIGHEST_PROTOCOL)
    with (output_dir / "spam_detection_model.pkl").open("wb") as model_file:
        pickle.dump(model, model_file, protocol=pickle.HIGHEST_PROTOCOL)

    print(f"Saved improved model to {output_dir}")


def main():
    parser = argparse.ArgumentParser(description="Train the SMS spam/ham classifier.")
    parser.add_argument("dataset", type=Path, help="Path to SMSSpamCollection")
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=Path(__file__).resolve().parent / "model",
    )
    args = parser.parse_args()
    train(args.dataset, args.output_dir)


if __name__ == "__main__":
    main()
