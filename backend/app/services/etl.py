import io
import pandas as pd
from sqlalchemy.orm import Session
from app.models.metric import BusinessMetric

REQUIRED_COLUMNS = {"date", "category", "revenue", "cost", "units_sold"}


def run_etl_pipeline(file_bytes: bytes, filename: str, user_id: int, db: Session) -> dict:
    # 1. Extract
    if filename.lower().endswith(".csv"):
        df = pd.read_csv(io.BytesIO(file_bytes))
    elif filename.lower().endswith((".xlsx", ".xls")):
        df = pd.read_excel(io.BytesIO(file_bytes))
    else:
        raise ValueError("Unsupported file format. Upload a .csv or .xlsx file.")

    # 2. Transform (Limpieza y validación)
    df.columns = df.columns.str.strip().str.lower().str.replace(" ", "_")

    missing = REQUIRED_COLUMNS - set(df.columns)
    if missing:
        raise ValueError(f"Missing required columns: {', '.join(sorted(missing))}")

    initial_rows = len(df)
    df = df.drop_duplicates()

    df["date"] = pd.to_datetime(df["date"], errors="coerce")
    df["revenue"] = pd.to_numeric(df["revenue"], errors="coerce")
    df["cost"] = pd.to_numeric(df["cost"], errors="coerce")
    df["units_sold"] = pd.to_numeric(df["units_sold"], errors="coerce")
    df["category"] = df["category"].astype(str).str.strip().str.title()

    df = df.dropna(subset=["date", "category", "revenue", "cost", "units_sold"])
    df = df[(df["revenue"] >= 0) & (df["cost"] >= 0) & (df["units_sold"] >= 0)]

    df["profit"] = df["revenue"] - df["cost"]
    cleaned_rows = len(df)

    # 3. Load (Inserción en PostgreSQL)
    records = [
        BusinessMetric(
            user_id=user_id,
            source_file=filename,
            metric_date=row["date"].date(),
            category=row["category"],
            revenue=float(row["revenue"]),
            cost=float(row["cost"]),
            profit=float(row["profit"]),
            units_sold=int(row["units_sold"]),
        )
        for _, row in df.iterrows()
    ]

    db.add_all(records)
    db.commit()

    total_revenue = round(float(df["revenue"].sum()), 2) if cleaned_rows else 0.0
    total_profit = round(float(df["profit"].sum()), 2) if cleaned_rows else 0.0

    return {
        "filename": filename,
        "rows_received": initial_rows,
        "rows_loaded": cleaned_rows,
        "rows_discarded": initial_rows - cleaned_rows,
        "total_revenue": total_revenue,
        "total_profit": total_profit,
    }
