import json
import time
from openai import OpenAI

from app.config import settings


_client: OpenAI | None = None


def get_client() -> OpenAI:
    global _client
    if _client is None:
        _client = OpenAI(
            api_key=settings.deepseek_api_key,
            base_url=settings.deepseek_base_url,
        )
    return _client


def chat_completion(
    messages: list[dict],
    response_format: dict | None = None,
    max_retries: int = 3,
) -> dict:
    client = get_client()
    last_error = None

    for attempt in range(max_retries):
        try:
            kwargs = {
                "model": settings.deepseek_model,
                "messages": messages,
                "temperature": 0.3,
            }
            if response_format:
                kwargs["response_format"] = response_format

            response = client.chat.completions.create(**kwargs)
            content = response.choices[0].message.content
            return json.loads(content)
        except json.JSONDecodeError as e:
            last_error = e
            if attempt < max_retries - 1:
                time.sleep(2**attempt)
        except Exception as e:
            last_error = e
            if attempt < max_retries - 1:
                time.sleep(2**attempt)

    raise RuntimeError(f"AI 调用失败: {last_error}")


def generate_embedding(text: str) -> list[float]:
    client = get_client()
    response = client.embeddings.create(
        model="text-embedding-3-large",
        input=text,
    )
    return response.data[0].embedding
