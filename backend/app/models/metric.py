from sqlalchemy import Column, Integer, String, Float, Date, DateTime, ForeignKey, func
from app.core.database import Base


class BusinessMetric(Base):
    __tablename__ = "business_metrics"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    source_file = Column(String(255), nullable=False)
    metric_date = Column(Date, nullable=False, index=True)
    category = Column(String(100), nullable=False, index=True)
    revenue = Column(Float, nullable=False, default=0.0)
    cost = Column(Float, nullable=False, default=0.0)
    profit = Column(Float, nullable=False, default=0.0)
    units_sold = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
