from datetime import datetime, timezone
from bson import ObjectId
from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from backend.database.db import get_db
from ml.predictor import SafeSpacePredictor

analyze_bp = Blueprint("analyze", __name__)
_predictor = None


def get_predictor() -> SafeSpacePredictor:
    global _predictor
    if _predictor is None:
        _predictor = SafeSpacePredictor()
    return _predictor


@analyze_bp.route("/analyze", methods=["POST"])
@jwt_required(optional=True)
def analyze_comment():
    data = request.get_json(silent=True) or {}
    text = (data.get("text") or "").strip()

    if not text:
        return jsonify({"error": "Please provide comment text to analyze."}), 400
    if len(text) > 5000:
        return jsonify({"error": "Comment exceeds 5000 character limit."}), 400

    predictor = get_predictor()
    prediction = predictor.predict(text)
    user_id = get_jwt_identity()

    record_id = None
    created_at = datetime.now(timezone.utc)

    if user_id:
        db = get_db()
        doc = {
            "user_id": user_id,
            "text": text,
            "is_abusive": prediction["is_abusive"],
            "predicted_categories": prediction["predicted_categories"],
            "severity": prediction["severity"],
            "severity_score": prediction["severity_score"],
            "scores": prediction["scores"],
            "explanation": prediction["explanation"],
            "created_at": created_at,
        }
        inserted = db.analyses.insert_one(doc)
        record_id = str(inserted.inserted_id)

    return jsonify(
        {
            "id": record_id,
            "text": text,
            "created_at": created_at.isoformat(),
            **prediction,
        }
    ), 200


@analyze_bp.route("/analyze/batch", methods=["POST"])
@jwt_required(optional=True)
def analyze_batch():
    data = request.get_json(silent=True) or {}
    comments = data.get("comments")

    if not isinstance(comments, list) or not comments:
        return jsonify({"error": "Provide a non-empty list of comments."}), 400
    if len(comments) > 50:
        return jsonify({"error": "Maximum 50 comments allowed per batch."}), 400

    predictor = get_predictor()
    user_id = get_jwt_identity()
    db = get_db() if user_id else None
    results = []
    docs_to_insert = []
    now = datetime.now(timezone.utc)

    for raw in comments:
        text = str(raw).strip()
        if not text:
            continue
        pred = predictor.predict(text)
        results.append({"text": text, **pred})
        if user_id:
            docs_to_insert.append(
                {
                    "user_id": user_id,
                    "text": text,
                    "is_abusive": pred["is_abusive"],
                    "predicted_categories": pred["predicted_categories"],
                    "severity": pred["severity"],
                    "severity_score": pred["severity_score"],
                    "scores": pred["scores"],
                    "explanation": pred["explanation"],
                    "created_at": now,
                }
            )

    if docs_to_insert and db is not None:
        db.analyses.insert_many(docs_to_insert)

    abusive_count = sum(1 for r in results if r["is_abusive"])
    return jsonify(
        {
            "total": len(results),
            "abusive_count": abusive_count,
            "safe_count": len(results) - abusive_count,
            "results": results,
        }
    ), 200


@analyze_bp.route("/history", methods=["GET"])
@jwt_required()
def get_history():
    user_id = get_jwt_identity()
    limit = min(int(request.args.get("limit", 50)), 200)
    db = get_db()

    cursor = (
        db.analyses.find({"user_id": user_id})
        .sort("created_at", -1)
        .limit(limit)
    )

    items = []
    for doc in cursor:
        items.append(
            {
                "id": str(doc["_id"]),
                "text": doc["text"],
                "is_abusive": doc["is_abusive"],
                "predicted_categories": doc["predicted_categories"],
                "severity": doc["severity"],
                "severity_score": doc["severity_score"],
                "scores": doc["scores"],
                "explanation": doc["explanation"],
                "created_at": doc["created_at"].isoformat(),
            }
        )

    return jsonify({"history": items}), 200


@analyze_bp.route("/history/<item_id>", methods=["DELETE"])
@jwt_required()
def delete_history_item(item_id):
    if not ObjectId.is_valid(item_id):
        return jsonify({"error": "Invalid record ID."}), 400

    user_id = get_jwt_identity()
    db = get_db()
    res = db.analyses.delete_one({"_id": ObjectId(item_id), "user_id": user_id})

    if res.deleted_count == 0:
        return jsonify({"error": "Record not found."}), 404

    return jsonify({"message": "Deleted successfully."}), 200


@analyze_bp.route("/dashboard", methods=["GET"])
@jwt_required()
def get_dashboard_stats():
    user_id = get_jwt_identity()
    db = get_db()

    records = list(db.analyses.find({"user_id": user_id}).sort("created_at", -1))
    total = len(records)
    abusive = sum(1 for r in records if r.get("is_abusive"))
    safe = total - abusive

    category_counts = {
        "Toxicity": 0,
        "Severe Toxicity": 0,
        "Obscene Content": 0,
        "Threat": 0,
        "Insult": 0,
        "Hate Speech": 0,
    }
    severity_counts = {"Safe": 0, "Low": 0, "Moderate": 0, "High": 0}

    for r in records:
        sev = r.get("severity", "Safe")
        if sev in severity_counts:
            severity_counts[sev] += 1
        for cat in r.get("predicted_categories", []):
            if cat in category_counts:
                category_counts[cat] += 1

    recent_flagged = [
        {
            "id": str(r["_id"]),
            "text": r["text"],
            "predicted_categories": r["predicted_categories"],
            "severity": r["severity"],
            "created_at": r["created_at"].isoformat(),
        }
        for r in records
        if r.get("is_abusive")
    ][:5]

    return jsonify(
        {
            "total_scanned": total,
            "abusive_count": abusive,
            "safe_count": safe,
            "toxicity_rate": round((abusive / total) * 100, 1) if total else 0.0,
            "category_breakdown": category_counts,
            "severity_breakdown": severity_counts,
            "recent_flagged": recent_flagged,
        }
    ), 200