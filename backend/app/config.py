from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    deepseek_api_key: str = ""
    deepseek_base_url: str = "https://api.deepseek.com"
    deepseek_model: str = "deepseek-chat"

    database_url: str = "sqlite:///./data/app.db"
    vector_data_dir: str = "./data/vectors"

    match_vector_weight: float = 0.6
    match_tag_weight: float = 0.4

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


settings = Settings()
