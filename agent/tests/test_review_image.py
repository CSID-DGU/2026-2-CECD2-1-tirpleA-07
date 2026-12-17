import sys
import types
from pathlib import Path

# app/service/review/__init__.py는 DB 연결 풀을 열어서, 패키지를 빈 껍데기로 등록하고 하위 모듈만 불러온다
_REVIEW_DIR = Path(__file__).resolve().parents[1] / "app" / "service" / "review"
if "app.service.review" not in sys.modules:
    review_pkg = types.ModuleType("app.service.review")
    review_pkg.__path__ = [str(_REVIEW_DIR)]
    sys.modules["app.service.review"] = review_pkg

from app.common.dto.agent_result import AdContent, Check  # noqa: E402
from app.service.review.image_review import (  # noqa: E402
    IMAGE_REVIEW_RULES,
    build_system_prompt,
    build_user_content,
    has_review_images,
)
from app.service.review.prompts import SYSTEM_PROMPT  # noqa: E402
from app.service.review.votes import build_issues  # noqa: E402

PRODUCT = b"product-bytes"
AD = b"ad-bytes"


def test_system_prompt_unchanged_without_images():
    assert build_system_prompt(SYSTEM_PROMPT, has_image=False) == SYSTEM_PROMPT


def test_system_prompt_adds_image_rules_with_images():
    prompt = build_system_prompt(SYSTEM_PROMPT, has_image=True)
    assert prompt.startswith(SYSTEM_PROMPT)
    assert IMAGE_REVIEW_RULES in prompt


def test_user_content_is_plain_text_without_both_images():
    assert build_user_content("본문", None, AD) == "본문"
    assert build_user_content("본문", PRODUCT, None) == "본문"
    assert has_review_images(PRODUCT, None) is False


def test_user_content_contains_both_images_in_order():
    content = build_user_content("본문", PRODUCT, AD)
    assert isinstance(content, list)
    urls = [part["image_url"]["url"] for part in content if part["type"] == "image_url"]
    assert len(urls) == 2
    assert urls[0].startswith("data:image/jpeg;base64,")
    assert urls[0] != urls[1]
    assert content[0] == {"type": "text", "text": "본문"}


def test_image_violation_forces_rejection_even_if_model_accepts():
    from app.service.review.votes import build_outcome

    draft = AdContent(title="제목", body="본문", cta="지금 예약", hashtags=["#여행"])
    parsed = [{
        "title": "제목", "body": "본문", "cta": "지금 예약", "hashtags": ["#여행"],
        "is_accepted": True,
        "reason": "문제 없음",
        "checks": [{"item": "6", "violated": True, "reason": "원본에 없던 간판이 추가됨", "phrases": []}],
    }]
    outcome = build_outcome(parsed, draft)
    assert outcome.accepted is False
    assert outcome.content is None
    assert outcome.review.issues[0].reason == "원본에 없던 간판이 추가됨"


def test_copy_mismatch_forces_rejection_even_if_model_accepts():
    from app.service.review.votes import build_outcome

    draft = AdContent(title="야경 명소", body="밤에 빛나는 풍경", cta="지금 예약", hashtags=["#여행"])
    parsed = [{
        "title": "야경 명소", "body": "밤에 빛나는 풍경", "cta": "지금 예약", "hashtags": ["#여행"],
        "is_accepted": True,
        "reason": "문제 없음",
        "checks": [{"item": "7", "violated": True, "reason": "판정: 위반 | 코드: M1 | 근거: 문구의 장소와 이미지의 장소가 다름", "phrases": []}],
    }]
    outcome = build_outcome(parsed, draft)
    assert outcome.accepted is False
    assert outcome.review.issues[0].reason.startswith("판정: 위반 | 코드: M1")


def test_image_violation_has_no_phrase_to_highlight():
    draft = AdContent(title="제목", body="본문", cta="지금 예약", hashtags=["#여행"])
    issues = build_issues([Check(item="6", violated=True, reason="타사 로고가 보임", phrases=[])], draft)
    assert len(issues) == 1
    assert issues[0].field is None
    assert issues[0].phrase is None
    assert issues[0].reason == "타사 로고가 보임"
