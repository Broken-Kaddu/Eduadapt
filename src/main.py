from fastapi import FastAPI
from pydantic import BaseModel

from src.loader import load_pdf
from src.chunker import chunk_text
from src.embedder import get_embeddings
from src.vector_store import VectorStore
from src.retriever import retrieve

app = FastAPI()

# 🔥 LOAD EVERYTHING ON START
text = load_pdf("data/sample.pdf")
chunks = chunk_text(text)

embeddings = get_embeddings(chunks[:20])  # LIMIT for speed

vector_store = VectorStore(dim=len(embeddings[0]))
vector_store.add(embeddings, chunks[:20])

class QueryRequest(BaseModel):
    clean_text: str

@app.post("/rag")
def rag_search(req: QueryRequest):
    results = retrieve(req.clean_text, vector_store)

    return {
        "context": results
    }