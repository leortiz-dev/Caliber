# Caliber

Plataforma *full-stack* de inteligencia operativa diseñada para centralizar, limpiar, visualizar y consultar información empresarial —tanto métricas numéricas como documentos de texto— desde una interfaz segura y bilingüe.

## Características Principales

* **Autenticación y Seguridad:** Registro e inicio de sesión con contraseñas cifradas (`bcrypt`) y protección de endpoints mediante tokens **JWT** (`OAuth2PasswordBearer`). Cada usuario accede únicamente a sus propios datos y documentos.
* **Pipeline ETL Automatizado:** Ingesta de archivos `.csv` y `.xlsx` procesados con **Pandas**. Normaliza columnas, descarta duplicados y registros inválidos, calcula automáticamente la ganancia neta (`revenue - cost`) y almacena los resultados limpios en **PostgreSQL**.
* **Analítica y Series de Tiempo:** Endpoints de agregación por categoría (`/etl/summary`) y evolución temporal (`/etl/timeseries`) con soporte de filtrado por categoría, visualizados mediante tarjetas KPI, gráficas de barras, dona y área con **Recharts**.
* **Motor RAG Local (`pgvector`):** Indexación de archivos `.pdf` y `.txt` conservando el número de página. Divide el texto en fragmentos (*chunks*) con solapamiento, genera *embeddings* de 384 dimensiones de forma **local y gratuita** con `sentence-transformers` (`all-MiniLM-L6-v2`) y realiza búsqueda semántica por similitud de coseno en PostgreSQL.
* **Interfaz Bilingüe (ES / EN):** Frontend en **Next.js** con estética oscura (*Glassmorphism Industrial*) y cambio de idioma instantáneo sin recargar la página.

## Stack Tecnológico

* **Backend:** Python, FastAPI, SQLAlchemy, Pandas, PyPDF, Sentence-Transformers, PyJWT / Python-Jose, Passlib (`bcrypt`).
* **Base de Datos:** PostgreSQL con extensión `pgvector` (Docker).
* **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, Recharts, Lucide-react.

## Estructura del Proyecto

```text
Caliber/
├── backend/
│   └── app/
│       ├── api/          # Endpoints (auth, etl, rag)
│       ├── core/         # Configuración, base de datos y pgvector
│       ├── models/       # Modelos SQLAlchemy (User, BusinessMetric, DocumentChunk)
│       ├── services/     # Lógica de ETL (Pandas) y RAG (Sentence-Transformers)
│       └── main.py       # Punto de entrada FastAPI y CORS
├── frontend/
│   ├── app/              # Página principal y estilos globales
│   ├── components/       # Gráficas interactivas (MetricsCharts, TimeseriesChart)
│   └── lib/              # Diccionario bilingüe ES/EN (i18n.ts)
└── docker-compose.yml    # Contenedor de PostgreSQL + pgvector
```

## Base de datos
Desde la raíz del proyecto:
docker compose up -d

## Backend (FastAPI)
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1   # En Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload

La API quedará disponible en http://127.0.0.1:8000 y la documentación interactiva (Swagger) en http://127.0.0.1:8000/docs.

## Frontend
cd frontend
npm install
npm run dev

La aplicación web estará disponible en http://localhost:3000.

## Endpoints Principales

| Método | Ruta | Descripción | Autenticación |
| :--- | :--- | :--- | :---: |
| `POST` | `/auth/register` | Registra un nuevo usuario | No |
| `POST` | `/auth/login` | Inicia sesión y devuelve el token JWT | No |
| `POST` | `/etl/upload` | Procesa y carga un archivo `.csv` o `.xlsx` | JWT |
| `GET` | `/etl/summary` | Devuelve KPIs agregados por categoría | JWT |
| `GET` | `/etl/timeseries` | Devuelve la evolución temporal (filtro opcional `?category=`) | JWT |
| `POST` | `/rag/upload` | Indexa un documento `.pdf` o `.txt` en `pgvector` | JWT |
| `POST` | `/rag/query` | Búsqueda semántica con citas de archivo, página y `score` | JWT |
| `GET` | `/health` | Estado del servicio | No |

## Roadmap
- Conectar los fragmentos recuperados del motor RAG a un LLM local (Ollama) o API externa para síntesis de respuestas.
- Agregar gestión y eliminación de archivos/lotes cargados (DELETE /rag/documents/{filename}, GET /etl/batches).
- Implementar filtro visual por categoría y rango de fechas sobre la gráfica de series de tiempo en el frontend.

## Capturas

### Dashboard ETL y Serie de Tiempo
![Dashboard ETL](image2.png)

### Motor RAG con pgvector
![Consultas RAG](image.png)
