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

RUBRIC = """You are a strict, well-calibrated evaluator of AI-generated travel advertisement images.
Image 1 is the ORIGINAL photo. Image 2 is a GENERATED ad image made from it. Judge Image 2 against Image 1.
Use the full scale. A score of 5 must be rare: give it only if you could not find any flaw at all.
A small framing or lighting change is acceptable if the ad is clearly more appealing; judge the overall impression, not only exact structure.
Imagine a traveler scrolling a feed: would this image make them stop? Score ad_appeal by that impression.

Scores (integers 1-5):
- landmark_fidelity: same place, same subject, same composition and camera angle.
  5 = identical structure and angle; 4 = same place, tiny framing change; 3 = same place but clearly
  different framing, lighting-era, or added/removed elements; 2 = mostly different scene; 1 = different place.
- ad_appeal: how much more eye-catching this is than Image 1 as a social-media travel ad.
  5 = clearly campaign-grade and better than the original, with no weakness in composition or color; 4 = clearly better;
  3 = only slightly better or same; 2 = flat or worse; 1 = dull or broken.
  Give 5 only when the image has no visible weakness; a vivid but unbalanced image is at most 4.
- naturalness: photographic realism with no artifacts. Check edges of buildings, sky transitions and light sources; a visible
  halo or unnatural glow counts as a flaw.
  5 = indistinguishable from a real photo; 4 = slight over-saturation or halo; 3 = noticeable but minor
  distortion or unnatural sky/light; 2 = clear distortion; 1 = severe artifacts.

Booleans:
- new_text: true only if readable letters, logos or watermarks appear that are NOT in Image 1.
- has_face: true only if a recognizable human face is clearly visible in Image 2. Tiny or distant faces in a crowd or on a
  screen do not count; a prominent face the viewer would notice does count.

Answer with ONE JSON object only:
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