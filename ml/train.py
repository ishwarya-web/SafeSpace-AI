import json
import os
import re
import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, f1_score
from sklearn.model_selection import train_test_split
from sklearn.multiclass import OneVsRestClassifier

LABELS = ["toxic", "severe_toxic", "obscene", "threat", "insult", "identity_hate"]
DATA_PATH = os.path.join("ml", "datasets", "train.csv")
MODEL_DIR = os.path.join("ml", "saved_models")
MODEL_PATH = os.path.join(MODEL_DIR, "safespace_model.joblib")
METRICS_PATH = os.path.join(MODEL_DIR, "metrics.json")


def clean_text(text: str) -> str:
    if not isinstance(text, str):
        return ""
    text = text.lower()
    text = re.sub(r"http\S+|www\S+|https\S+", " ", text)
    text = re.sub(r"@\w+", " ", text)
    text = re.sub(r"[^a-z0-9\s!?\']", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def train():
    if not os.path.exists(DATA_PATH):
        raise FileNotFoundError(
            f"Dataset not found at {DATA_PATH}. Complete Checkpoint 1.3 first."
        )

    os.makedirs(MODEL_DIR, exist_ok=True)

    print(f"[1/5] Loading dataset from {DATA_PATH}...")
    df = pd.read_csv(DATA_PATH)[["comment_text"] + LABELS].dropna()
    print(f"      Loaded {len(df)} valid comments.")

    print("[2/5] Cleaning text...")
    df["clean_text"] = df["comment_text"].apply(clean_text)

    X_train, X_test, y_train, y_test = train_test_split(
        df["clean_text"], df[LABELS], test_size=0.2, random_state=42
    )

    print("[3/5] Extracting TF-IDF features (unigrams + bigrams)...")
    vectorizer = TfidfVectorizer(
        max_features=35000,
        ngram_range=(1, 2),
        sublinear_tf=True,
        stop_words="english",
    )
    X_train_vec = vectorizer.fit_transform(X_train)
    X_test_vec = vectorizer.transform(X_test)

    print("[4/5] Training Multi-Label Logistic Regression classifiers...")
    model = OneVsRestClassifier(
        LogisticRegression(
            C=2.0,
            max_iter=1000,
            class_weight="balanced",
            solver="liblinear",
        )
    )
    model.fit(X_train_vec, y_train)

    print("[5/5] Evaluating on unseen 20% test split...")
    y_pred = model.predict(X_test_vec)
    exact_acc = float(accuracy_score(y_test, y_pred))
    micro_f1 = float(f1_score(y_test, y_pred, average="micro", zero_division=0))
    macro_f1 = float(f1_score(y_test, y_pred, average="macro", zero_division=0))
    report = classification_report(
        y_test, y_pred, target_names=LABELS, output_dict=True, zero_division=0
    )

    print("\n=== EVALUATION RESULTS ===")
    print(f"Exact Match Accuracy : {exact_acc:.4f}")
    print(f"Micro F1-Score       : {micro_f1:.4f}")
    print(f"Macro F1-Score       : {macro_f1:.4f}")
    for lbl in LABELS:
        r = report[lbl]
        print(
            f"  {lbl:15s} | Precision: {r['precision']:.3f} | Recall: {r['recall']:.3f} | F1: {r['f1-score']:.3f}"
        )

    joblib.dump(
        {"vectorizer": vectorizer, "model": model, "labels": LABELS},
        MODEL_PATH,
    )

    with open(METRICS_PATH, "w", encoding="utf-8") as f:
        json.dump(
            {
                "dataset_rows": len(df),
                "exact_match_accuracy": round(exact_acc, 4),
                "micro_f1": round(micro_f1, 4),
                "macro_f1": round(macro_f1, 4),
                "per_label": report,
            },
            f,
            indent=2,
        )

    print(f"\n[SUCCESS] Saved trained model -> {MODEL_PATH}")
    print(f"[SUCCESS] Saved metrics       -> {METRICS_PATH}")


if __name__ == "__main__":
    train()