Start-Process powershell -WindowStyle Minimized -ArgumentList "-NoExit", "-Command", ".\venv\Scripts\python.exe backend/app.py"
npm --prefix frontend run dev