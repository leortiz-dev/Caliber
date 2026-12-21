from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.core.config import settings
from app.core.database import get_db
from app.models.metric import BusinessMetric
from app.services.etl import run_etl_pipeline

router = APIRouter(prefix="/etl", tags=["ETL Pipeline"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


def get_current_user_id(token: str = Depends(oauth2_scheme)) -> int:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
        return int(user_id)
    except (JWTError, ValueError):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token")


@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_metrics(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    content = await file.read()
    try:
        result = run_etl_pipeline(content, file.filename, user_id, db)
        return result
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/summary")
def get_metrics_summary(
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    rows = (
        db.query(
            BusinessMetric.category,
            func.sum(BusinessMetric.revenue).label("revenue"),
            func.sum(BusinessMetric.cost).label("cost"),
            func.sum(BusinessMetric.profit).label("profit"),
            func.sum(BusinessMetric.units_sold).label("units_sold"),
        )
        .filter(BusinessMetric.user_id == user_id)
        .group_by(BusinessMetric.category)
        .all()
    )

    return [
        {
            "category": r.category,
            "revenue": round(float(r.revenue or 0), 2),
            "cost": round(float(r.cost or 0), 2),
            "profit": round(float(r.profit or 0), 2),
            "units_sold": int(r.units_sold or 0),
        }
        for r in rows
    ]
