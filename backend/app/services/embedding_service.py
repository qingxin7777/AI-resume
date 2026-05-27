from sklearn.feature_extraction.text import TfidfVectorizer
import numpy as np
import pickle
import os

from app.config import settings

_VECTORIZER: TfidfVectorizer | None = None
_VECTORIZER_PATH = os.path.join(settings.vector_data_dir, "vectorizer.pkl")


def _get_vectorizer() -> TfidfVectorizer:
    global _VECTORIZER
    if _VECTORIZER is None:
        if os.path.exists(_VECTORIZER_PATH):
            with open(_VECTORIZER_PATH, "rb") as f:
                _VECTORIZER = pickle.load(f)
        else:
            _VECTORIZER = TfidfVectorizer(max_features=500, analyzer="char_wb", ngram_range=(2, 4))
    return _VECTORIZER


def _save_vectorizer():
    os.makedirs(settings.vector_data_dir, exist_ok=True)
    with open(_VECTORIZER_PATH, "wb") as f:
        pickle.dump(_VECTORIZER, f)


def embed_text(text: str) -> list[float]:
    """将文本转换为 TF-IDF 向量（本地计算，不调 API）"""
    vec = _get_vectorizer()
    # 如果是新 vectorizer（未拟合），先拟合
    try:
        matrix = vec.transform([text])
    except ValueError:
        vec.fit([text])
        _save_vectorizer()
        matrix = vec.transform([text])

    arr = matrix.toarray()[0]
    if arr.sum() == 0:
        return [0.0] * vec.max_features
    return arr.tolist()


def embed_batch(texts: list[str]) -> list[list[float]]:
    """批量将文本转换为向量"""
    return [embed_text(t) for t in texts]


def cosine_similarity(a: list[float], b: list[float]) -> float:
    """计算两个向量的余弦相似度"""
    a_arr = np.array(a)
    b_arr = np.array(b)
    norm_a = np.linalg.norm(a_arr)
    norm_b = np.linalg.norm(b_arr)
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return float(np.dot(a_arr, b_arr) / (norm_a * norm_b))
