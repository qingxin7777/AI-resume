from pydantic import BaseModel


class APIResponse(BaseModel):
    data: dict | list | None = None
    message: str = "ok"


class APIError(BaseModel):
    code: str
    message: str
