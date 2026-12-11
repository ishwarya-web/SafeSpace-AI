🛡️ SafeSpace AI
Explainable AI (XAI) Creator Protection & Multi-Platform Comment Moderation

SafeSpace AI is a full-stack content moderation platform designed to protect digital creators across YouTube, Instagram, and X (Twitter) from toxic comment raids, hate speech, and online harassment.

Traditional comment filters act like black boxes—they hide or delete comments without explaining why, often flagging harmless messages by mistake. SafeSpace AI solves this by combining a Scikit-learn NLP toxicity classification model (SafeSpacePredictor) with Explainable AI (XAI). Whenever a comment is flagged as toxic, the system highlights the exact trigger words and displays a confidence score, giving creators full visibility and control over their comment sections.

🌐 Live Links
Live Website (Frontend): https://<your-vercel-link>.vercel.app

Live Backend API (Render): [https://safespace-ai-backend-heka.onrender.com](https://safespace-ai-backend-heka.onrender.com)

API Health Check: [https://safespace-ai-backend-heka.onrender.com/api/health](https://safespace-ai-backend-heka.onrender.com/api/health)

(Note: The backend runs on Render's free tier and sleeps after 15 minutes of inactivity. Please allow 30–50 seconds on the first login or request while the server wakes up.)

🔄 How It Works
Create an Account: Sign up or log in securely on the platform.

Connect Social Handles: Link your YouTube, Instagram, or X creator handle inside the Creator Shield dashboard.

Simulate Live Comments: Click Simulate New Video Upload to stream incoming viewer comments through the SafeSpacePredictor machine learning model in real time.

Inspect & Moderate: Toxic comments are automatically quarantined with highlighted trigger words and confidence percentages. Creators can Delete, Report, or Approve any comment, with all actions saved permanently in MongoDB Atlas.

✨ Key Features
Unified Creator Shield Dashboard: Connect and monitor YouTube, Instagram, and X handles from one workspace while tracking scanned comments and community safety metrics.

Explainable AI (XAI) Word Highlighting: Identifies and highlights the exact lexical trigger words responsible for flagging a comment alongside model confidence scores.

Real-Time Comment Stream Simulation: Built-in comment ingestion simulator to test automated toxicity detection and live filtering with one click.

Persistent Moderation Controls: Delete, report, or approve flagged comments with real-time updates saved in MongoDB Atlas.

Secure Authentication: Protects creator accounts using salted bcrypt password hashing and stateless JWT authentication.

🛠️ Tech Stack
Frontend: React, Vite, React Router

Backend: Python 3.11, Flask, Flask-CORS, Gunicorn

Machine Learning & XAI: Scikit-learn (SafeSpacePredictor), Joblib, NumPy, SciPy

Database & Security: MongoDB Atlas, PyMongo, Flask-JWT-Extended, bcrypt

Deployment: Vercel (Frontend), Render (Backend), GitHub

📂 Project Structure
backend/ — Flask REST API (app.py), authentication routes (routes/auth.py), Creator Shield & XAI routes (routes/shield.py), trained ML model artifacts (models/), and MongoDB Atlas utilities (utils/).

frontend/ — React + Vite web application (src/pages/, src/components/, src/services/) and Vercel SPA routing configuration (vercel.json).

README.md — Project documentation and setup guide.

💻 How to Run Locally
Clone the repository:
git clone [https://github.com/ishwarya-web/SafeSpace-AI.git](https://github.com/ishwarya-web/SafeSpace-AI.git) and move into the folder with cd SafeSpace-AI.

Set up the Backend:
Create a Python virtual environment, install dependencies using pip install -r backend/requirements.txt, add your MONGODB_URI, MONGODB_DB_NAME, and JWT_SECRET_KEY inside backend/.env, and run python -m backend.app.

Set up the Frontend:
Open a second terminal, run cd frontend and npm install, set VITE_API_URL=http://localhost:5000/api inside frontend/.env, and start the app with npm run dev.

🎯 Future Improvements
Integrate official OAuth APIs for YouTube Data API v3, Instagram Graph API, and X API v2.

Add multilingual and code-mixed (Hinglish / regional) toxicity detection models.

Allow creators to customize toxicity sensitivity thresholds and blocked keywords.

Add analytics charts and downloadable moderation reports.

👩‍💻 Author
Ishwarya Kamisetti

GitHub: https://github.com/ishwarya-web

Repository: https://github.com/ishwarya-web/SafeSpace-AI
