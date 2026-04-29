import faiss
import numpy as np

class VectorStore:
    def __init__(self, dim):
        self.index = faiss.IndexFlatL2(dim)
        self.texts = []

    def add(self, embeddings, texts):
        vectors = np.array(embeddings).astype("float32")
        self.index.add(vectors)
        self.texts.extend(texts)

    def search(self, query_embedding, k=3):
        query = np.array([query_embedding]).astype("float32")
        distances, indices = self.index.search(query, k)

        return [self.texts[i] for i in indices[0]]