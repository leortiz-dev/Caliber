from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.api.etl import get_current_user_id
# Nota: ajusta "document" si el archivo dentro de app/models/ tiene otro nombre
from app.models.document import DocumentChunk
from app.services.rag import ingest_document, search_documents

# Agrupa todas las rutas de este archivo bajo el prefijo /rag en Swagger (/docs)
router = APIRouter(prefix="/rag", tags=["RAG Engine"])


class QueryRequest(BaseModel):
    """Esquema de entrada para las consultas semánticas al motor RAG."""
    question: str
    top_k: int = 3  # Cantidad máxima de fragmentos relevantes a devolver


@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    """
    Recibe un archivo (.pdf o .txt), extrae su texto, lo divide en fragmentos (chunks),
    genera sus embeddings locales y los guarda en PostgreSQL (pgvector) asociados al usuario.
    """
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
    """
    Convierte la pregunta del usuario en un vector y busca por similitud de coseno
    los fragmentos más relevantes únicamente entre los documentos de ese usuario.
    """
    sources = search_documents(payload.question, user_id, db, top_k=payload.top_k)
    return {
        "question": payload.question,
        "sources": sources,
    }


@router.get("/documents")
def list_documents(
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    """
    Lista los documentos únicos indexados por el usuario junto con la cantidad
    de fragmentos (chunks) que cada archivo tiene almacenados en pgvector.
    """
    rows = (
        db.query(
            DocumentChunk.filename,
            func.count(DocumentChunk.id).label("chunks"),
        )
        .filter(DocumentChunk.user_id == user_id)
        .group_by(DocumentChunk.filename)
        .order_by(DocumentChunk.filename.asc())
        .all()
    )
    return [{"filename": r.filename, "chunks": int(r.chunks)} for r in rows]


@router.delete("/documents/{filename}")
def delete_document(
    filename: str,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    """
    Elimina de PostgreSQL todos los fragmentos (chunks) asociados a un archivo específico
    perteneciente al usuario autenticado. Devuelve 404 si el documento no existe.
    """
    deleted = (
        db.query(DocumentChunk)
        .filter(
            DocumentChunk.user_id == user_id,
            DocumentChunk.filename == filename,
        )
        .delete(synchronize_session=False)
    )
    if deleted == 0:
        raise HTTPException(status_code=404, detail="Document not found")
    db.commit()
    return {"deleted": filename, "chunks_removed": deleted}
