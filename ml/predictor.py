import os
import re
import joblib

LABEL_DISPLAY_MAP = {
    "toxic": "Toxicity",
    "severe_toxic": "Severe Toxicity",
    "obscene": "Obscene Content",
    "threat": "Threat",
    "insult": "Insult",
    "identity_hate": "Hate Speech",
}


def clean_text(text: str) -> str:
    if not isinstance(text, str):
        return ""
    text = text.lower()
    text = re.sub(r"http\S+|www\S+|https\S+", " ", text)
    text = re.sub(r"@\w+", " ", text)
    text = re.sub(r"[^a-z0-9\s!?\']", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


class SafeSpacePredictor:
    def __init__(self, model_path: str = None):
        if model_path is None:
            base_dir = os.path.dirname(os.path.abspath(__file__))
            model_path = os.path.join(base_dir, "saved_models", "safespace_model.joblib")

        if not os.path.exists(model_path):
            raise FileNotFoundError(
                f"Model not found at {model_path}. Run `python ml/train.py` first."
            )

        bundle = joblib.load(model_path)
        self.vectorizer = bundle["vectorizer"]
        self.model = bundle["model"]
        self.labels = bundle["labels"]
        self.feature_names = self.vectorizer.get_feature_names_out()

    def _compute_severity(self, raw_scores: dict, flagged_keys: list) -> dict:
        if not flagged_keys:
            return {"level": "Safe", "score": 0.0}

        weights = {
            "threat": 1.0,
            "severe_toxic": 0.95,
            "identity_hate": 0.90,
            "insult": 0.70,
            "obscene": 0.65,
            "toxic": 0.60,
        }
        weighted_max = max(raw_scores[k] * weights.get(k, 0.6) for k in flagged_keys)
        multi_label_boost = min(0.15, (len(flagged_keys) - 1) * 0.05)
        severity_score = min(1.0, round(weighted_max + multi_label_boost, 4))

        if (
            "threat" in flagged_keys
            or "severe_toxic" in flagged_keys
            or severity_score >= 0.78
        ):
            level = "High"
        elif severity_score >= 0.52 or len(flagged_keys) >= 2:
            level = "Moderate"
        else:
            level = "Low"

        return {"level": level, "score": severity_score}

    def _explain(self, X_vec, flagged_indices: list, top_k: int = 8) -> dict:
        nz_indices = X_vec.nonzero()[1]
        if len(nz_indices) == 0:
            return {
                "summary": "No recognizable vocabulary features contributed strongly.",
                "influential_terms": [],
                "highlighted_words": [],
            }

        term_impacts = {}
        target_indices = flagged_indices if flagged_indices else [0]

        for idx in target_indices:
            coefs = self.model.estimators_[idx].coef_[0]
            label_name = LABEL_DISPLAY_MAP.get(self.labels[idx], self.labels[idx])
            for feat_idx in nz_indices:
                contribution = float(X_vec[0, feat_idx] * coefs[feat_idx])
                term = self.feature_names[feat_idx]
                if term not in term_impacts or abs(contribution) > abs(term_impacts[term]["impact"]):
                    term_impacts[term] = {
                        "term": term,
                        "impact": round(contribution, 4),
                        "category": label_name,
                    }

        sorted_terms = sorted(
            term_impacts.values(), key=lambda x: x["impact"], reverse=True
        )

        if flagged_indices:
            positive_terms = [t for t in sorted_terms if t["impact"] > 0][:top_k]
            highlighted = [t["term"] for t in positive_terms]
            summary = (
                f"Flagged due to high-impact terms: {', '.join(highlighted[:5])}."
                if highlighted
                else "Flagged based on overall sentence pattern."
            )
            return {
                "summary": summary,
                "influential_terms": positive_terms,
                "highlighted_words": highlighted,
            }

        safe_terms = sorted_terms[-5:]
        return {
            "summary": "No abusive or harmful patterns exceeded the threshold.",
            "influential_terms": safe_terms,
            "highlighted_words": [],
        }

    def predict(self, text: str, threshold: float = 0.65) -> dict:
        cleaned = clean_text(text)
        if not cleaned:
            return {
                "is_abusive": False,
                "predicted_categories": ["Normal"],
                "severity": "Safe",
                "severity_score": 0.0,
                "scores": {LABEL_DISPLAY_MAP[k]: 0.0 for k in self.labels},
                "explanation": {
                    "summary": "Empty or non-textual input.",
                    "influential_terms": [],
                    "highlighted_words": [],
                },
            }

        X_vec = self.vectorizer.transform([cleaned])
        probs = self.model.predict_proba(X_vec)[0]

        raw_scores = {
            self.labels[i]: round(float(probs[i]), 4) for i in range(len(self.labels))
        }
        display_scores = {
            LABEL_DISPLAY_MAP[k]: v for k, v in raw_scores.items()
        }

        flagged_indices = [
            i for i, lbl in enumerate(self.labels) if raw_scores[lbl] >= threshold
        ]
        flagged_keys = [self.labels[i] for i in flagged_indices]

        predicted_categories = (
            [LABEL_DISPLAY_MAP[k] for k in flagged_keys] if flagged_keys else ["Normal"]
        )
        severity_info = self._compute_severity(raw_scores, flagged_keys)
        explanation = self._explain(X_vec, flagged_indices)

        return {
            "is_abusive": bool(flagged_keys),
            "predicted_categories": predicted_categories,
            "severity": severity_info["level"],
            "severity_score": severity_info["score"],
            "scores": display_scores,
            "explanation": explanation,
        }


if __name__ == "__main__":
    predictor = SafeSpacePredictor()
    test_comments = [
        "Thank you for sharing this tutorial, very clear explanation!",
        "You killed it on this video, insane editing skills!",
        "You are not stupid at all, great question.",
        "You are such a stupid idiot and a pathetic loser.",
        "I will find where you live and hurt you badly.",
    ]
    for comment in test_comments:
        res = predictor.predict(comment)
        print("\nCOMMENT   :", comment)
        print("CATEGORIES:", res["predicted_categories"], "| SEVERITY:", res["severity"])
        print("EXPLAIN   :", res["explanation"]["summary"])