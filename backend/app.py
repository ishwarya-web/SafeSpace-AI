from datetime import timedelta
import os
import sys
from dotenv import load_dotenv
from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.abspath(os.path.join(BASE_DIR, ".."))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

load_dotenv(os.path.join(BASE_DIR, ".env"))

from backend.database.db import init_db
from backend.routes.accounts import accounts_bp
from backend.routes.analyze import analyze_bp, get_predictor
from backend.routes.auth import auth_bp


def create_app():
    app = Flask(__name__)
    app.config["JWT_SECRET_KEY"] = os.getenv(
        "JWT_SECRET_KEY", "safespace-dev-secret-key"
    )
    app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(days=7)

    CORS(app, resources={r"/api/*": {"origins": "*"}})
    JWTManager(app)

    init_db()
    get_predictor()
    print("[SUCCESS] SafeSpace AI ML model loaded into memory")

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(analyze_bp, url_prefix="/api")
    app.register_blueprint(accounts_bp, url_prefix="/api/accounts")

    @app.route("/api/health", methods=["GET"])
    def health_check():
        return jsonify(
            {"status": "healthy", "service": "SafeSpace AI Backend"}
        ), 200

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.getenv("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=True)