# Caliber

Full-stack operational intelligence platform designed to centralize, clean, visualize, manage, and query business data—both numerical metrics and text documents—from a secure, bilingual interface.

## Key Features

* **Authentication & Security:** Registration and login with hashed passwords (`bcrypt`) and protected endpoints via **JWT** tokens (`OAuth2PasswordBearer`). Each user accesses and manages only their own data and documents.
* **Automated ETL Pipeline:** Ingestion of `.csv` and `.xlsx` files processed with **Pandas**. Normalizes columns, removes duplicates and invalid records, automatically calculates net profit (`revenue - cost`), and stores clean results in **PostgreSQL**.
* **Analytics & Time-Series with Dynamic Filtering:** Category aggregation (`/etl/summary`) and time-series (`/etl/timeseries`) endpoints with real-time category filtering from the frontend, visualized through KPI cards and interactive bar, donut, and area charts using **Recharts**.
* **Local RAG Engine (`pgvector`):** Indexing of `.pdf` and `.txt` files preserving page numbers. Splits text into overlapping chunks, generates 384-dimensional embeddings **locally and for free** using `sentence-transformers` (`all-MiniLM-L6-v2`), and performs semantic search via cosine similarity in PostgreSQL.
* **Data Management (CRUD):** Direct listing and deletion from the UI of indexed documents in `pgvector` (along with their chunk count) and full ETL metric categories in PostgreSQL.
* **Bilingual Interface (ES / EN):** **Next.js** frontend featuring a dark *Industrial Glassmorphism* design and instant language switching without page reloads.

## Tech Stack

* **Backend:** Python, FastAPI, SQLAlchemy, Pandas, PyPDF, Sentence-Transformers, PyJWT / Python-Jose, Passlib (`bcrypt`).
* **Database:** PostgreSQL with `pgvector` extension (Docker).
* **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, Recharts, Lucide-react.

## Project Structure

```text
Caliber/
├── backend/
│   └── app/
│       ├── api/          # Endpoints (auth, etl, rag)
│       ├── core/         # Configuration, database, and pgvector setup
│       ├── models/       # SQLAlchemy models (User, BusinessMetric, DocumentChunk)
│       ├── services/     # ETL (Pandas) and RAG (Sentence-Transformers) logic
│       └── main.py       # FastAPI entry point and CORS
├── frontend/
│   ├── app/              # Main page and global styles
│   ├── Components/       # Interactive charts (MetricsCharts.tsx, TimeseriesChart.tsx)
│   └── lib/              # Bilingual ES/EN dictionary (i18n.ts)
└── docker-compose.yml    # PostgreSQL + pgvector container
```

## Installation & Local Setup

### Database (Docker)
From the project root:
```bash
docker compose up -d
```

### Backend (FastAPI)
```bash
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1   # Linux/macOS: source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```
The API will be available at `http://127.0.0.1:8000` and interactive documentation (Swagger) at `http://127.0.0.1:8000/docs`.

### Frontend (Next.js)
```bash
cd frontend
npm install
npm run dev
```
The web application will be available at `http://localhost:3000`.

## Main Endpoints

| Method | Route | Description | Auth |
| :--- | :--- | :--- | :---: |
| `POST` | `/auth/register` | Register a new user | No |
| `POST` | `/auth/login` | Log in and return a JWT token | No |
| `POST` | `/etl/upload` | Process and load a `.csv` or `.xlsx` file | JWT |
| `GET` | `/etl/summary` | Return aggregated KPIs by category | JWT |
| `GET` | `/etl/timeseries` | Return time-series data (optional `?category=` filter) | JWT |
| `DELETE` | `/etl/categories/{category}` | Delete metrics for a user category | JWT |
| `POST` | `/rag/upload` | Index a `.pdf` or `.txt` document in `pgvector` | JWT |
| `POST` | `/rag/query` | Semantic search with file, page, and `score` citations | JWT |
| `GET` | `/rag/documents` | List indexed documents and their chunk count | JWT |
| `DELETE` | `/rag/documents/{filename}` | Delete all chunks for a document | JWT |
| `GET` | `/health` | Service health status | No |

## Screenshots

### ETL Dashboard & Time-Series
![ETL Dashboard](image2.png)

### RAG Engine with pgvector
![RAG Queries](image.png)

## Roadmap
* Connect retrieved RAG chunks to a local LLM (Ollama) or external API for synthesized answers with inline citations.
* Add automated tests with `pytest` and a CI pipeline via GitHub Actions.
* Add a date-range picker (`start_date`, `end_date`) and CSV/PDF export for filtered reports.
