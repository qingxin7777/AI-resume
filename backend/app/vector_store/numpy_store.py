import json
import os
import numpy as np

from app.config import settings
from app.services.embedding_service import embed_text, cosine_similarity


class NumpyVectorStore:
    """基于 numpy 的轻量级向量存储，替代 ChromaDB"""

    def __init__(self):
        os.makedirs(settings.vector_data_dir, exist_ok=True)
        self._embeddings: dict[str, list[float]] = {}
        self._metadata: dict[str, dict] = {}
        self._load()

    def _path(self) -> str:
        return os.path.join(settings.vector_data_dir, "store.json")

    def _load(self):
        path = self._path()
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                data = json.load(f)
            self._embeddings = data.get("embeddings", {})
            self._metadata = data.get("metadata", {})

    def _save(self):
        with open(self._path(), "w", encoding="utf-8") as f:
            json.dump(
                {"embeddings": self._embeddings, "metadata": self._metadata},
                f,
                ensure_ascii=False,
            )

    def add(self, doc_id: str, text: str, metadata: dict | None = None):
        embedding = embed_text(text)
        self._embeddings[doc_id] = embedding
        self._metadata[doc_id] = metadata or {}
        self._save()

    def delete(self, doc_id: str):
        self._embeddings.pop(doc_id, None)
        self._metadata.pop(doc_id, None)
        self._save()

    def query(self, query_text: str, n_results: int = 20) -> list[tuple[str, float, dict]]:
        """返回 [(doc_id, score, metadata), ...]，按相似度降序排列"""
        if not self._embeddings:
            return []

        query_embedding = embed_text(query_text)

        results = []
        for doc_id, embedding in self._embeddings.items():
            score = cosine_similarity(query_embedding, embedding)
            results.append((doc_id, score, self._metadata.get(doc_id, {})))

        results.sort(key=lambda x: x[1], reverse=True)
        return results[:n_results]

    def query_with_embedding(
        self, embedding: list[float], n_results: int = 20
    ) -> list[tuple[str, float, dict]]:
        """使用已有向量进行查询"""
        if not self._embeddings:
            return []

        results = []
        for doc_id, emb in self._embeddings.items():
            score = cosine_similarity(embedding, emb)
            results.append((doc_id, score, self._metadata.get(doc_id, {})))

        results.sort(key=lambda x: x[1], reverse=True)
        return results[:n_results]


# 全局单例
vector_store = NumpyVectorStore()
