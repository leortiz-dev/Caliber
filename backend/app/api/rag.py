from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.api.etl import get_current_user_id
from app.services.rag import ingest_document, search_documents

router = APIRouter(prefix="/rag", tags=["RAG Engine"])


class QueryRequest(BaseModel):
    question: str
    top_k: int = 3


@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    content = await file.read()
    try:
        return ingest_document(content, file.filename, user_id, db)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post("/query")
def query_knowledge_base(
    payload: QueryRequest,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    sources = search_documents(payload.question, user_id, db, top_k=payload.top_k)
    return {
        "question": payload.question,
        "sources": sources,
    }
