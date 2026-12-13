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

# Safe comments containing words that often cause false positives when taken out of context
HARD_NEGATIVE_COMMENTS = [
    "You killed it on this video, amazing work!",
    "That editing is insane, best tutorial on YouTube.",
    "Crazy good explanation, thank you so much!",
    "This beat is sick, keep dropping tracks like this.",
    "You are not stupid at all, great question.",
    "You are not an idiot, everyone makes mistakes while learning.",
    "No hate here, just constructive feedback to help you grow.",
    "I hate how short this video was, please make a part 2!",
    "I hate bugs in my code, thanks for showing the fix.",
    "Mad respect for sharing this project for free.",
    "Dead serious, this is the clearest guide online.",
    "That play was nasty in the best way possible!",
    "Don't kill yourself over small errors, you're doing great.",
    "This channel is going to blow up soon, deserved!",
    "Freaking awesome breakdown of the algorithm.",
    "Damn good job on the UI design, super clean.",
    "Hell yeah, finally got my deployment working!",
    "Stop being so hard on yourself, your progress is huge.",
    "It is crazy how fast this runs now.",
    "Not a single loser in this community, everyone is so helpful.",
]


def clean_text(text: str) -> str:
    if not isinstance(text, str):
        return ""
    text = text.lower()
    text = re.sub(r"http\S+|www\S+|https\S+", " ", text)
    text = re.sub(r"@\w+", " ", text)
    text = re.sub(r"[^a-z0-9\s!?\']", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def build_hard_negatives_df() -> pd.DataFrame:
    rows = []
    for comment in HARD_NEGATIVE_COMMENTS:
        row = {"clean_text": clean_text(comment)}
        for lbl in LABELS:
            row[lbl] = 0
        rows.append(row)
    # Repeat 6x so safe context phrases learn strong negative weights
    return pd.DataFrame(rows * 6)


def train():
    if not os.path.exists(DATA_PATH):
        raise FileNotFoundError(
            f"Dataset not found at {DATA_PATH}. Place train.csv inside ml/datasets/ first."
        )

    os.makedirs(MODEL_DIR, exist_ok=True)

    print(f"[1/5] Loading dataset from {DATA_PATH}...")
    df = pd.read_csv(DATA_PATH)[["comment_text"] + LABELS].dropna()
    print(f"      Loaded {len(df)} valid comments.")

    print("[2/5] Cleaning text & adding safe context examples...")
    df["clean_text"] = df["comment_text"].apply(clean_text)

    X_train, X_test, y_train, y_test = train_test_split(
        df["clean_text"], df[LABELS], test_size=0.2, random_state=42
    )

    # Append hard negatives ONLY to training set so test evaluation remains unbiased
    hard_neg_df = build_hard_negatives_df()
    X_train = pd.concat([X_train, hard_neg_df["clean_text"]], ignore_index=True)
    y_train = pd.concat([y_train, hard_neg_df[LABELS]], ignore_index=True)

    print("[3/5] Extracting TF-IDF features (context-preserving unigrams + bigrams)...")
    vectorizer = TfidfVectorizer(
        max_features=45000,
        ngram_range=(1, 2),
        min_df=2,
        sublinear_tf=True,
        # Keep stop words so negations ("not stupid", "no hate") stay intact
    )
    X_train_vec = vectorizer.fit_transform(X_train)
    X_test_vec = vectorizer.transform(X_test)

    print("[4/5] Training calibrated Multi-Label Logistic Regression classifiers...")
    model = OneVsRestClassifier(
        LogisticRegression(
            C=1.0,
            max_iter=1000,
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