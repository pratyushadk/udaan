    # Udaan Learning Workspace

Demonstration tool for an imaginary NGO. Session notes are synthetic.

## API

```powershell
cd code\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8000
```

Put a Gemini key in `backend\.env` as `GEMINI_API_KEY` when you have one. The briefing still loads from the session register without it.

For deployment, set `DATABASE_URL` to the Supabase Postgres connection string and install `psycopg` in that environment.

## Web

```powershell
cd code\frontend
npm install
npm run dev
```

Open http://localhost:3000
