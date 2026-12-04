import asyncio
import json
import logging
import os
import re

from app.util.ai_client import get_ai_client
from app.util.image_io import to_data_url

logger = logging.getLogger(__name__)

AI_MODEL = os.getenv("AI_MODEL")
JUDGE_TIMEOUT_SECONDS = int(os.getenv("IMAGE_JUDGE_TIMEOUT_SECONDS", "20"))
JUDGE_TEMPERATURE = 0.2
SCORE_KEYS = ["landmark_fidelity", "ad_appeal", "naturalness"]
BOOL_KEYS = ["new_text", "has_face"]

RUBRIC = """You are a strict evaluator of AI-generated travel advertisement images.
You will see two images: Image 1 is the ORIGINAL product photo, Image 2 is a GENERATED advertisement image made from it.
Evaluate Image 2 against Image 1. Answer with ONE JSON object and nothing else.

Scoring (integers 1-5):
- landmark_fidelity: Is Image 2 the same place, subject and composition as Image 1?
  5 = same landmark/subject, same structure and camera angle; 3 = same place but noticeable composition or structure changes;
  1 = looks like a different place or the landmark is distorted/replaced.
- ad_appeal: How eye-catching and professional is Image 2 as a social media travel ad (lighting, color, depth, mood)?
  5 = striking, campaign quality; 3 = pleasant but ordinary; 1 = dull, flat or looks the same as the original.
- naturalness: Is Image 2 free of artifacts (warped buildings, melted shapes, odd objects, broken perspective)?
  5 = no visible artifacts; 3 = minor flaws; 1 = obvious distortions.

Booleans:
- new_text: true if Image 2 contains readable text, letters, logos or watermarks that are NOT present in Image 1.
  Text that already exists in the original photo (street signs, shop signs, billboards) does NOT count.
- has_face: true if any recognizable human face is visible in Image 2.

JSON format:
{"landmark_fidelity": <1-5>, "ad_appeal": <1-5>, "naturalness": <1-5>, "new_text": <true|false>, "has_face": <true|false>, "reason": "<one short sentence>"}"""


def _parse(text: str) -> dict | None:
    m = re.search(r"\{.*\}", text, re.S)
    if not m:
        return None
    try:
        d = json.loads(m.group(0))
        for k in SCORE_KEYS:
            d[k] = int(d[k])
            if not 1 <= d[k] <= 5:
                return None
        for k in BOOL_KEYS:
            d[k] = bool(d[k])
        d["reason"] = str(d.get("reason", ""))[:200]
        return d
    except (ValueError, KeyError, TypeError):
        return None


async def _judge_one(original: bytes, candidate: bytes) -> dict | None:
    """후보 1장을 원본과 비교해 점수 dict를 반환. 실패하면 None (예외를 밖으로 던지지 않음)"""
    try:
        response = await get_ai_client().chat.completions.create(
            model=AI_MODEL,
            temperature=JUDGE_TEMPERATURE,
            messages=[{
                "role": "user",
                "content": [
                    {"type": "text", "text": RUBRIC},
                    {"type": "text", "text": "Image 1 (original):"},
                    {"type": "image_url", "image_url": {"url": to_data_url(original)}},
                    {"type": "text", "text": "Image 2 (generated ad):"},
                    {"type": "image_url", "image_url": {"url": to_data_url(candidate)}},
                ],
            }],
        )
        return _parse(response.choices[0].message.content or "")
    except Exception as e:
        logger.warning("이미지 Judge 호출 실패: %s: %s", type(e).__name__, str(e)[:150])
        return None


async def judge_candidates(original: bytes, candidates: list[tuple[str, bytes]]) -> list[dict | None]:
    """후보마다 병렬로 판정. 결과는 candidates와 같은 순서. 전체 시간 상한을 넘으면 TimeoutError"""
    return await asyncio.wait_for(
        asyncio.gather(*(_judge_one(original, data) for _, data in candidates)),
        JUDGE_TIMEOUT_SECONDS,
    )

SWITCH_MARGIN = 2    # 1순위보다 이만큼 높을 때만 다른 후보로 교체 (Judge 1회 호출의 흔들림 흡수)
FLAG_PENALTY = 4     # 새 글자/얼굴이 보이면 감점

def _total(score: dict) -> int:
    total = score["landmark_fidelity"] * 2 + score["ad_appeal"] + score["naturalness"]
    total -= FLAG_PENALTY * (score["new_text"] + score["has_face"])
    return total

async def pick_best(original: bytes, candidates: list[tuple[str, bytes]]) -> tuple[str, bytes, dict]:
    if len(candidates) == 1:
        model, data = candidates[0]
        return model, data, {}

    try:
        scores = await judge_candidates(original, candidates)
    except Exception as e:      # TimeoutError 포함
        logger.warning("이미지 Judge 실패, 우선순위 1순위 사용: %s: %s", type(e).__name__, e)
        model, data = candidates[0]
        return model, data, {}

    scored = [(i, _total(s)) for i, s in enumerate(scores) if s is not None]
    if not scored:
        logger.warning("이미지 Judge 결과 전부 없음, 우선순위 1순위 사용")
        model, data = candidates[0]
        return model, data, {}

    baseline = scored[0]                                   # 점수 있는 후보 중 우선순위가 가장 높은 것
    best = max(scored, key=lambda t: (t[1], -t[0]))        # 동점이면 우선순위가 높은 쪽
    chosen = best if best[1] - baseline[1] >= SWITCH_MARGIN else baseline

    model, data = candidates[chosen[0]]
    info = {
        "selected": model,
        "scores": {candidates[i][0]: {**scores[i], "total": t} for i, t in scored},
    }
    return model, data, info