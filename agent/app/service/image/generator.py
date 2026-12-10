import base64
import logging
import os
import asyncio

import httpx
from dotenv import load_dotenv

from app.util.image_io import shrink_to_jpeg, to_data_url
from app.service.image.cache import cache_key, load_cached, save_cached

load_dotenv()
logger = logging.getLogger(__name__)

# 호출마다 크레딧이 들기 때문에 기본은 끔
IMAGE_GENERATION_ENABLED = os.getenv("IMAGE_GENERATION_ENABLED", "false").lower() == "true"

GATEWAY_BASE_URL = os.getenv("GATEWAY_BASE_URL", "https://factchat-cloud.mindlogic.ai/v1/gateway")
GATEWAY_API_KEY = os.getenv("GATEWAY_API_KEY")
# 쉼표로 여러 개 지정하면 모두 호출해 후보로 쓴다 (앞쪽이 우선순위가 높음)
# IMAGE_MODELS가 없으면 IMAGE_MODEL을 읽는다 (IMAGE_MODEL에 쉼표로 두 개를 적어도 둘 다 쓰이도록)
def _parse_models(raw: str) -> list[str]:
    return [m.strip() for m in raw.split(",") if m.strip()]

IMAGE_MODELS = (
    _parse_models(os.getenv("IMAGE_MODELS", ""))
    or _parse_models(os.getenv("IMAGE_MODEL", ""))
    or ["gpt-image-2.5-sunburst"]
)
IMAGE_QUALITY = os.getenv("IMAGE_QUALITY", "low")
GENERATE_TIMEOUT_SECONDS = 90
IMAGE_MODEL_TIMEOUT_SECONDS = int(os.getenv("IMAGE_MODEL_TIMEOUT_SECONDS", "60"))

AD_PROMPT = (
    "Create a polished social media advertisement image for this travel product, using the attached photo as the base. "
    "Keep the main landmark or subject exactly as it appears: same shape, structure and location. "
    "Keep the camera angle and overall composition recognizable. "
    "Elevate it into an eye-catching ad with dramatic golden-hour or vivid lighting, rich color grading, "
    "depth and a clean, uncluttered foreground, so it feels inviting and aspirational. "
    "Do not add or remove buildings or landmarks. "
    "Do not add any text, letters, logos, watermarks or recognizable faces."
)

MAX_RESULT_BYTES = 30 * 1024 * 1024
DOWNLOAD_TIMEOUT_SECONDS = 30

async def _fetch_image_bytes(url: str) -> bytes:
    if url.startswith("data:image"):
        return base64.b64decode(url.split(",", 1)[1])
    if url.startswith("https://"):
        # 게이트웨이 키가 외부 호스트로 전송되지 않도록 헤더 없는 별도 클라이언트로 내려받는다
        async with httpx.AsyncClient(timeout=DOWNLOAD_TIMEOUT_SECONDS) as client:
            response = await client.get(url)
            response.raise_for_status()
        if len(response.content) > MAX_RESULT_BYTES:
            raise RuntimeError("생성 이미지가 너무 큼")
        return response.content
    raise RuntimeError(f"알 수 없는 이미지 URL 형식: {url[:60]}")

def _model_params(model: str) -> dict:
    if model.startswith("gpt-image"):
        return {"n": 1, "size": "1024x1024", "quality": IMAGE_QUALITY}
    if model.startswith("gemini"):
        return {"number_of_images": 1, "image_size": "1K", "aspect_ratio": "1:1"}
    if model.startswith("bytedance/seedream"):
        return {"num_outputs": 1, "image_size": "square_hd"}
    return {"num_outputs": 1}

async def generate_ad_image(product_image: bytes, model: str | None = None) -> bytes:
    model = model or IMAGE_MODELS[0]
    params = _model_params(model)

    # 데모용 캐시: 같은 입력·프롬프트·모델이면 API를 호출하지 않고 저장된 결과를 사용
    key = cache_key(product_image, AD_PROMPT, model, params)
    cached = load_cached(key)
    if cached is not None:
        logger.info("이미지 캐시 적중: model=%s", model)
        return cached

    # GATEWAY_API_KEY가 없으면 RuntimeError
    if not GATEWAY_API_KEY:
        raise RuntimeError("GATEWAY_API_KEY가 설정되지 않음")
    # 요청: 공통 필드 + 모델별 파라미터
    body = {
        "model": model,
        "prompt": AD_PROMPT,
        "input_images": [to_data_url(product_image)],
        **_model_params(model),
    }
    # 게이트웨이 호출
    async with httpx.AsyncClient(timeout=GENERATE_TIMEOUT_SECONDS) as client:
        response = await client.post(
            f"{GATEWAY_BASE_URL}/images/generate/",
            headers={"Authorization": f"Bearer {GATEWAY_API_KEY}"},
            json=body,
        )
    # 실패 응답
    if response.status_code != 200:
        raise RuntimeError(f"이미지 생성 실패 HTTP {response.status_code}: {response.text[:300]}")
    # 응답에서 이미지 꺼내기
    result = response.json()
    items = result.get("data") or []
    url = items[0].get("url") if items else None
    if not url:
        raise RuntimeError(f"이미지 생성 응답에 이미지 없음: {str(result)[:300]}")
    logger.info("이미지 생성 완료: model=%s, credits=%s", model, result.get("credits_charged"))
    jpg = shrink_to_jpeg(await _fetch_image_bytes(url))
    save_cached(key, jpg)
    return jpg

async def generate_ad_image_candidates(product_image: bytes) -> list[tuple[str, bytes]]:
    """IMAGE_MODELS를 병렬로 호출하고, 성공한 결과만 우선순위(설정 순서) 순으로 반환한다."""
    async def one(model: str) -> bytes:
        # 응답 다운로드까지 포함해 모델별로 시간 상한을 둔다
        return await asyncio.wait_for(
            generate_ad_image(product_image, model), IMAGE_MODEL_TIMEOUT_SECONDS
        )

    results = await asyncio.gather(*(one(m) for m in IMAGE_MODELS), return_exceptions=True)

    candidates = []
    for model, result in zip(IMAGE_MODELS, results):
        if isinstance(result, BaseException):
            logger.warning("이미지 모델 실패: model=%s, %s: %s", model, type(result).__name__, result)
        else:
            candidates.append((model, result))
    return candidates