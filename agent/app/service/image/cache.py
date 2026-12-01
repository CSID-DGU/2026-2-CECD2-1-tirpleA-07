import hashlib
import json
import logging
import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()
logger = logging.getLogger(__name__)

# 비어 있으면 캐시를 쓰지 않음 (데모·리허설에서만 지정)
IMAGE_CACHE_DIR = os.getenv("IMAGE_CACHE_DIR")


def cache_key(product_image: bytes, prompt: str, model: str, params: dict) -> str:
    # 입력 이미지 내용, 프롬프트, 모델, 모델 파라미터 중 하나라도 달라지면 다른 키
    parts = [
        hashlib.sha256(product_image).hexdigest(),
        prompt,
        model,
        json.dumps(params, sort_keys=True),
    ]
    return hashlib.sha256("\n".join(parts).encode()).hexdigest()


def load_cached(key: str) -> bytes | None:
    if not IMAGE_CACHE_DIR:
        return None
    try:
        return (Path(IMAGE_CACHE_DIR) / f"{key}.jpg").read_bytes()
    except FileNotFoundError:
        return None
    except OSError:
        logger.warning("이미지 캐시 읽기 실패", exc_info=True)
        return None


def save_cached(key: str, data: bytes) -> None:
    if not IMAGE_CACHE_DIR:
        return
    try:
        directory = Path(IMAGE_CACHE_DIR)
        directory.mkdir(parents=True, exist_ok=True)
        tmp = directory / f".{key}.tmp"
        tmp.write_bytes(data)
        tmp.replace(directory / f"{key}.jpg")      # store.py처럼 임시 파일 후 교체
    except OSError:
        logger.warning("이미지 캐시 쓰기 실패", exc_info=True)