import os
from pymongo import DESCENDING, MongoClient

_client = None
_db = None


def init_db():
    global _client, _db
    mongo_uri = os.getenv("MONGO_URI")
    if not mongo_uri:
        raise ValueError("MONGO_URI is missing! Check your backend/.env file.")

    _client = MongoClient(mongo_uri, serverSelectionTimeoutMS=5000)
    _client.admin.command("ping")

    _db = _client["safespace_ai"]
    _db.users.create_index("email", unique=True)
    _db.analyses.create_index([("user_id", 1), ("created_at", DESCENDING)])
    print("[SUCCESS] Connected to MongoDB Atlas (database: safespace_ai)")
    return _db


def get_db():
    if _db is None:
        return init_db()
    return _db