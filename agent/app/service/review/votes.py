from dataclasses import dataclass

from app.common.dto.agent_result import AdContent, Check, Issue, Review, Vote


# 위반이면 거절을 강제하는 이미지 항목 (6: 이미지 규정, 7: 이미지-문구 연관성)
IMAGE_BLOCKING_ITEMS = frozenset({"6", "7"})


@dataclass(frozen=True)
class ReviewOutcome:
    accepted: bool
    content: AdContent | None   # 채택된 투표의 수정본 (거절이면 None)
    review: Review


# 채택할 투표: 가장 먼저 나온 거절, 거절이 없으면 첫 번째 투표 (1개라도 거절이면 거절)
def select_vote(votes: list[Vote]) -> int:
    for idx, vote in enumerate(votes):
        if not vote.is_accepted:
            return idx
    return 0


# 파싱된 심의 응답 목록으로 결과를 만든다
# votes에는 판정·사유·항목별 판정을 담고, 채택되지 않은 투표의 수정본은 버린다
# issues는 채택된 투표에서 위반으로 판정된 항목을 초안 원문과 대조해 만든다
def build_outcome(parsed: list[dict], draft: AdContent) -> ReviewOutcome:
    if not parsed:
        raise ValueError("심의 응답이 없음")

    votes = [_to_vote(item) for item in parsed]
    selected = select_vote(votes)
    accepted = votes[selected].is_accepted
    content = AdContent.model_validate(parsed[selected]) if accepted else None

    review = Review(
        reason=votes[selected].reason,
        selected_vote=selected,
        votes=votes,
        issues=build_issues(votes[selected].checks, draft),
    )
    return ReviewOutcome(accepted=accepted, content=content, review=review)


# 위반 항목의 문제 문구마다 Issue 1개, 문구가 없으면 항목당 Issue 1개
# 초안에서 찾지 못한 문구는 하이라이트하지 않도록 field·phrase를 비우고 사유만 남긴다
def build_issues(checks: list[Check], draft: AdContent) -> list[Issue]:
    issues: list[Issue] = []
    for check in checks:
        if not check.violated:
            continue
        if not check.phrases:
            issues.append(Issue(reason=check.reason))
            continue
        for phrase in check.phrases:
            located = _locate(phrase, draft)
            if located is None:
                issues.append(Issue(reason=check.reason))
            else:
                field, matched = located
                issues.append(Issue(field=field, phrase=matched, reason=check.reason))
    return issues


# 문구가 들어 있는 초안 필드와 실제 일치한 문자열을 찾는다 (title → body → cta → hashtags 순)
# 모델이 JSON 이스케이프된 줄바꿈(\n)을 그대로 복사한 경우도 실제 줄바꿈으로 바꿔 한 번 더 찾는다
def _locate(phrase: str, draft: AdContent) -> tuple[str, str] | None:
    candidates = [phrase]
    unescaped = phrase.replace("\\n", "\n").replace('\\"', '"')
    if unescaped != phrase:
        candidates.append(unescaped)

    fields = [("title", draft.title), ("body", draft.body), ("cta", draft.cta)]
    fields += [("hashtags", tag) for tag in draft.hashtags]
    for candidate in candidates:
        if not candidate.strip():
            continue
        for field, text in fields:
            if candidate in text:
                return field, candidate
    return None


def _to_vote(item: dict) -> Vote:
    is_accepted = item.get("is_accepted")
    if not isinstance(is_accepted, bool):
        raise ValueError(f"is_accepted가 bool이 아님: {is_accepted!r}")
    checks = _to_checks(item.get("checks"))
    # 이미지 항목(6 규정 위반, 7 문구 불일치)은 모델 판정과 무관하게 거절한다 (프롬프트만으로는 승인하는 경우가 있어 코드에서 강제)
    if any(c.item in IMAGE_BLOCKING_ITEMS and c.violated for c in checks):
        is_accepted = False
    return Vote(
        is_accepted=is_accepted,
        reason=str(item.get("reason") or ""),
        checks=checks,
    )


# checks는 설명용이라 형식이 어긋나도 심의 판정은 살린다
# 배열이 아니면 빈 목록, item·violated가 없는 원소는 건너뛰고 문자열이 아닌 문구는 버린다
def _to_checks(raw: object) -> list[Check]:
    if not isinstance(raw, list):
        return []
    checks: list[Check] = []
    for entry in raw:
        if not isinstance(entry, dict):
            continue
        item = entry.get("item")
        violated = entry.get("violated")
        if item is None or not isinstance(violated, bool):
            continue
        phrases = entry.get("phrases")
        checks.append(Check(
            item=str(item),
            violated=violated,
            reason=str(entry.get("reason") or ""),
            phrases=[p for p in phrases if isinstance(p, str)] if isinstance(phrases, list) else [],
        ))
    return checks
