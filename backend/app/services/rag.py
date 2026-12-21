import io
from pypdf import PdfReader
from sentence_transformers import SentenceTransformer
from sqlalchemy.orm import Session
from app.models.document import DocumentChunk

# Carga perezosa del modelo para no ralentizar el arranque de FastAPI
_model = None


def get_embedding_model() -> SentenceTransformer:
    global _model
    if _model is None:
        _model = SentenceTransformer("all-MiniLM-L6-v2")
    return _model


def chunk_text(text: str, chunk_size: int = 500, overlap: int = 80) -> list[str]:
    clean = " ".join(text.split())
    if not clean:
        return []
    chunks = []
    start = 0
    while start < len(clean):
        end = start + chunk_size
        chunks.append(clean[start:end])
        start += chunk_size - overlap
    return chunks


def ingest_document(file_bytes: bytes, filename: str, user_id: int, db: Session) -> dict:
    pages: list[tuple[int, str]] = []

    if filename.lower().endswith(".pdf"):
        reader = PdfReader(io.BytesIO(file_bytes))
        for i, page in enumerate(reader.pages, start=1):
            pages.append((i, page.extract_text() or ""))
    elif filename.lower().endswith(".txt"):
        pages.append((1, file_bytes.decode("utf-8", errors="ignore")))
    else:
        raise ValueError("Unsupported file format. Upload a .pdf or .txt file.")

    all_chunks: list[tuple[int, int, str]] = []
    chunk_idx = 0
    for page_num, text in pages:
        for chunk in chunk_text(text):
            all_chunks.append((page_num, chunk_idx, chunk))
            chunk_idx += 1

    if not all_chunks:
        raise ValueError("No extractable text found in document.")

    model = get_embedding_model()
    embeddings = model.encode([c[2] for c in all_chunks]).tolist()

    records = [
        DocumentChunk(
            user_id=user_id,
            filename=filename,
            page_number=page_num,
            chunk_index=c_idx,
            content=content,
            embedding=emb,
        )
        for (page_num, c_idx, content), emb in zip(all_chunks, embeddings)
    ]

    db.add_all(records)
    db.commit()

    return {
        "filename": filename,
        "pages_processed": len(pages),
        "chunks_indexed": len(records),
    }


def search_documents(query: str, user_id: int, db: Session, top_k: int = 3) -> list[dict]:
    model = get_embedding_model()
    query_embedding = model.encode([query]).tolist()[0]

    distance = DocumentChunk.embedding.cosine_distance(query_embedding).label("distance")

    results = (
        db.query(DocumentChunk, distance)
        .filter(DocumentChunk.user_id == user_id)
        .order_by(distance)
        .limit(top_k)
        .all()
    )

    return [
        {
            "filename": chunk.filename,
            "page": chunk.page_number,
            "score": round(float(1 - dist), 4),
            "excerpt": chunk.content,
        }
        for chunk, dist in results
    ]
