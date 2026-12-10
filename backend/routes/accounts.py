from datetime import datetime, timezone
import secrets
from bson import ObjectId
from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from backend.database.db import get_db
from backend.routes.analyze import get_predictor

accounts_bp = Blueprint("accounts", __name__)

ALLOWED_PLATFORMS = {"YouTube", "Instagram", "X"}


def serialize_account(doc):
    return {
        "id": str(doc["_id"]),
        "platform": doc.get("platform", "YouTube"),
        "handle": doc.get("handle", ""),
        "channel_url": doc.get("channel_url", ""),
        "is_active": bool(doc.get("is_active", True)),
        "shield_token": doc.get("shield_token", ""),
        "scanned_videos": doc.get("scanned_videos", 0),
        "total_comments": doc.get("total_comments", 0),
        "flagged_count": doc.get("flagged_count", 0),
        "created_at": doc["created_at"].isoformat()
        if isinstance(doc.get("created_at"), datetime)
        else doc.get("created_at"),
    }


def serialize_comment(doc):
    return {
        "id": str(doc["_id"]),
        "account_id": doc.get("account_id", ""),
        "platform": doc.get("platform", "YouTube"),
        "account_handle": doc.get("account_handle", ""),
        "video_title": doc.get("video_title", "Untitled Upload"),
        "video_url": doc.get("video_url", ""),
        "author": doc.get("author", "@viewer"),
        "text": doc.get("text", ""),
        "is_abusive": bool(doc.get("is_abusive", False)),
        "severity": doc.get("severity", "Safe"),
        "severity_score": doc.get("severity_score", 0.0),
        "predicted_categories": doc.get("predicted_categories", ["Normal"]),
        "explanation": doc.get("explanation", {}),
        "status": doc.get("status", "safe"),  # flagged | safe | deleted | reported | approved
        "action_taken": doc.get("action_taken"),
        "created_at": doc["created_at"].isoformat()
        if isinstance(doc.get("created_at"), datetime)
        else doc.get("created_at"),
    }


@accounts_bp.route("", methods=["GET"])
@jwt_required()
def list_accounts():
    user_id = get_jwt_identity()
    db = get_db()

    accounts = list(
        db.connected_accounts.find({"user_id": user_id}).sort("created_at", -1)
    )
    pending_alerts = db.video_comments.count_documents(
        {"user_id": user_id, "status": "flagged"}
    )
    actions_taken = db.video_comments.count_documents(
        {"user_id": user_id, "status": {"$in": ["deleted", "reported"]}}
    )

    return jsonify(
        {
            "accounts": [serialize_account(acc) for acc in accounts],
            "summary": {
                "total_accounts": len(accounts),
                "active_accounts": sum(1 for a in accounts if a.get("is_active")),
                "pending_alerts": pending_alerts,
                "actions_taken": actions_taken,
            },
        }
    ), 200


@accounts_bp.route("/connect", methods=["POST"])
@jwt_required()
def connect_account():
    user_id = get_jwt_identity()
    data = request.get_json(silent=True) or {}

    platform = (data.get("platform") or "").strip()
    raw_handle = (data.get("handle") or "").strip()
    channel_url = (data.get("channel_url") or "").strip()

    if platform not in ALLOWED_PLATFORMS:
        return jsonify({"error": "Platform must be YouTube, Instagram, or X."}), 400

    if not raw_handle:
        return jsonify({"error": "Please enter your channel handle or username."}), 400

    handle = raw_handle if raw_handle.startswith("@") else f"@{raw_handle}"
    db = get_db()

    existing = db.connected_accounts.find_one(
        {"user_id": user_id, "platform": platform, "handle": handle}
    )
    if existing:
        return jsonify(
            {"error": f"{handle} on {platform} is already linked to your shield."}
        ), 409

    doc = {
        "user_id": user_id,
        "platform": platform,
        "handle": handle,
        "channel_url": channel_url,
        "is_active": True,
        "shield_token": f"shld_{secrets.token_hex(6)}",
        "scanned_videos": 0,
        "total_comments": 0,
        "flagged_count": 0,
        "created_at": datetime.now(timezone.utc),
    }

    result = db.connected_accounts.insert_one(doc)
    doc["_id"] = result.inserted_id

    return jsonify(
        {
            "message": f"Protection activated for {handle} ({platform})",
            "account": serialize_account(doc),
        }
    ), 201


@accounts_bp.route("/<account_id>/toggle", methods=["PATCH"])
@jwt_required()
def toggle_account(account_id):
    if not ObjectId.is_valid(account_id):
        return jsonify({"error": "Invalid account ID."}), 400

    user_id = get_jwt_identity()
    db = get_db()

    account = db.connected_accounts.find_one(
        {"_id": ObjectId(account_id), "user_id": user_id}
    )
    if not account:
        return jsonify({"error": "Linked account not found."}), 404

    new_state = not bool(account.get("is_active", True))
    db.connected_accounts.update_one(
        {"_id": ObjectId(account_id)}, {"$set": {"is_active": new_state}}
    )
    account["is_active"] = new_state

    return jsonify({"account": serialize_account(account)}), 200


@accounts_bp.route("/<account_id>", methods=["DELETE"])
@jwt_required()
def disconnect_account(account_id):
    if not ObjectId.is_valid(account_id):
        return jsonify({"error": "Invalid account ID."}), 400

    user_id = get_jwt_identity()
    db = get_db()

    deleted = db.connected_accounts.delete_one(
        {"_id": ObjectId(account_id), "user_id": user_id}
    )
    if deleted.deleted_count == 0:
        return jsonify({"error": "Linked account not found."}), 404

    db.video_comments.delete_many({"account_id": account_id, "user_id": user_id})
    return jsonify({"message": "Account unlinked successfully."}), 200


@accounts_bp.route("/<account_id>/scan-video", methods=["POST"])
@jwt_required()
def scan_video_comments(account_id):
    if not ObjectId.is_valid(account_id):
        return jsonify({"error": "Invalid account ID."}), 400

    user_id = get_jwt_identity()
    db = get_db()

    account = db.connected_accounts.find_one(
        {"_id": ObjectId(account_id), "user_id": user_id}
    )
    if not account:
        return jsonify({"error": "Linked account not found."}), 404

    if not account.get("is_active", True):
        return jsonify(
            {
                "error": f"Shield is paused for {account['handle']}. Activate it first to filter comments."
            }
        ), 400

    data = request.get_json(silent=True) or {}
    video_title = (data.get("video_title") or "New Uploaded Post").strip()
    video_url = (data.get("video_url") or "").strip()
    raw_comments = data.get("comments") or []

    if not isinstance(raw_comments, list) or len(raw_comments) == 0:
        return jsonify({"error": "Provide at least one incoming comment to filter."}), 400

    predictor = get_predictor()
    now = datetime.now(timezone.utc)
    inserted_docs = []
    flagged_in_batch = 0

    for idx, item in enumerate(raw_comments[:50]):
        if isinstance(item, dict):
            author = (item.get("author") or f"@viewer_{idx + 1}").strip()
            text = (item.get("text") or "").strip()
        else:
            author = f"@viewer_{idx + 1}"
            text = str(item).strip()

        if not text:
            continue

        if not author.startswith("@"):
            author = f"@{author}"

        pred = predictor.predict(text)
        is_abusive = bool(pred.get("is_abusive", False))
        if is_abusive:
            flagged_in_batch += 1

        comment_doc = {
            "user_id": user_id,
            "account_id": account_id,
            "platform": account["platform"],
            "account_handle": account["handle"],
            "video_title": video_title,
            "video_url": video_url,
            "author": author,
            "text": text,
            "is_abusive": is_abusive,
            "severity": pred.get("severity", "Safe"),
            "severity_score": pred.get("severity_score", 0.0),
            "predicted_categories": pred.get("predicted_categories", ["Normal"]),
            "explanation": pred.get("explanation", {}),
            "status": "flagged" if is_abusive else "safe",
            "action_taken": None,
            "created_at": now,
        }
        inserted_docs.append(comment_doc)

    if not inserted_docs:
        return jsonify({"error": "No valid comment text found."}), 400

    res = db.video_comments.insert_many(inserted_docs)
    for doc, inserted_id in zip(inserted_docs, res.inserted_ids):
        doc["_id"] = inserted_id

    db.connected_accounts.update_one(
        {"_id": ObjectId(account_id)},
        {
            "$inc": {
                "scanned_videos": 1,
                "total_comments": len(inserted_docs),
                "flagged_count": flagged_in_batch,
            }
        },
    )

    return jsonify(
        {
            "message": f"Filtered {len(inserted_docs)} comments on '{video_title}'.",
            "total_filtered": len(inserted_docs),
            "flagged_count": flagged_in_batch,
            "safe_count": len(inserted_docs) - flagged_in_batch,
            "comments": [serialize_comment(c) for c in inserted_docs],
        }
    ), 201


@accounts_bp.route("/comments", methods=["GET"])
@jwt_required()
def list_filtered_comments():
    user_id = get_jwt_identity()
    db = get_db()

    status_filter = (request.args.get("status") or "all").strip().lower()
    account_id = (request.args.get("account_id") or "").strip()

    query = {"user_id": user_id}
    if account_id:
        query["account_id"] = account_id

    if status_filter == "flagged":
        query["status"] = "flagged"
    elif status_filter == "acted":
        query["status"] = {"$in": ["deleted", "reported"]}
    elif status_filter == "safe":
        query["status"] = {"$in": ["safe", "approved"]}

    docs = list(db.video_comments.find(query).sort("created_at", -1).limit(100))
    return jsonify({"comments": [serialize_comment(c) for c in docs]}), 200


@accounts_bp.route("/comments/<comment_id>/action", methods=["POST"])
@jwt_required()
def moderate_comment(comment_id):
    if not ObjectId.is_valid(comment_id):
        return jsonify({"error": "Invalid comment ID."}), 400

    user_id = get_jwt_identity()
    data = request.get_json(silent=True) or {}
    action = (data.get("action") or "").strip().lower()

    action_map = {
        "delete": ("deleted", "Comment deleted from post"),
        "report": ("reported", "Account reported for abuse"),
        "approve": ("approved", "Marked safe by creator"),
    }

    if action not in action_map:
        return jsonify({"error": "Action must be delete, report, or approve."}), 400

    db = get_db()
    comment = db.video_comments.find_one(
        {"_id": ObjectId(comment_id), "user_id": user_id}
    )
    if not comment:
        return jsonify({"error": "Comment not found."}), 404

    new_status, action_label = action_map[action]
    update_fields = {
        "status": new_status,
        "action_taken": action_label,
        "is_abusive": action in {"delete", "report"},
        "moderated_at": datetime.now(timezone.utc),
    }

    db.video_comments.update_one(
        {"_id": ObjectId(comment_id)}, {"$set": update_fields}
    )
    comment.update(update_fields)

    return jsonify(
        {
            "message": action_label,
            "comment": serialize_comment(comment),
        }
    ), 200