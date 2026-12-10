import os
import certifi
from pymongo import MongoClient

_client = None
_db = None


def init_db():
    global _client, _db
    mongo_uri = os.getenv("MONGODB_URI")
    db_name = os.getenv("MONGODB_DB_NAME", "safespace_ai")

    if not mongo_uri:
        raise RuntimeError("MONGODB_URI is missing in backend/.env")

    _client = MongoClient(
        mongo_uri,
        tlsCAFile=certifi.where(),
        serverSelectionTimeoutMS=10000,
    )
    _client.admin.command("ping")
    _db = _client[db_name]

    # Cloud indexes for permanent persistence across sessions
    _db.users.create_index("email", unique=True)
    _db.analyses.create_index([("user_id", 1), ("created_at", -1)])
    _db.connected_accounts.create_index([("user_id", 1), ("created_at", -1)])
    _db.video_comments.create_index([("user_id", 1), ("created_at", -1)])
    _db.video_comments.create_index([("account_id", 1), ("status", 1)])

    print(f"[SUCCESS] Connected to MongoDB Atlas (database: {db_name})")
    return _db


def get_db():
    if _db is None:
        return init_db()
    return _db
