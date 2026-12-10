import sys
import types

import pytest

# selector는 import 시 AI 클라이언트를 만들어 API 키가 필요하므로, 테스트에서는 가짜 모듈로 대체한다
if "app.util.ai_client" not in sys.modules:
    fake_client = types.ModuleType("app.util.ai_client")
    fake_client.get_ai_client = lambda: None
    sys.modules["app.util.ai_client"] = fake_client

from app.service.image import selector  # noqa: E402

CANDIDATES = [("m1", b"one"), ("m2", b"two")]


def score(lf=5, ad=5, nat=5, new_text=False, has_face=False):
    return {
        "landmark_fidelity": lf, "ad_appeal": ad, "naturalness": nat,
        "new_text": new_text, "has_face": has_face, "reason": "",
    }


def test_total_weights_landmark_fidelity_and_penalizes_flags():
    assert selector._total(score()) == 20
    assert selector._total(score(lf=4, ad=4, nat=4)) == 16
    assert selector._total(score(new_text=True)) == 16
    assert selector._total(score(has_face=True, new_text=True)) == 12


@pytest.mark.anyio
async def test_single_candidate_skips_judge(monkeypatch):
    async def must_not_call(*args):
        raise AssertionError("후보가 1개면 판정을 부르지 않아야 함")

    monkeypatch.setattr(selector, "judge_candidates", must_not_call)
    model, data, info = await selector.pick_best(b"orig", [("only", b"x")])
    assert (model, data, info) == ("only", b"x", {})


@pytest.mark.anyio
async def test_switches_to_clearly_better_candidate(monkeypatch):
    async def judge(original, candidates):
        return [score(lf=3, ad=3, nat=3), score()]  # 12 vs 20

    monkeypatch.setattr(selector, "judge_candidates", judge)
    model, data, info = await selector.pick_best(b"orig", CANDIDATES)
    assert model == "m2" and data == b"two"
    assert info["selected"] == "m2"
    assert info["scores"]["m1"]["total"] == 12 and info["scores"]["m2"]["total"] == 20


@pytest.mark.anyio
async def test_keeps_priority_when_difference_below_margin(monkeypatch):
    async def judge(original, candidates):
        return [score(lf=4, ad=5, nat=5), score(lf=5, ad=4, nat=5)]  # 18 vs 19

    monkeypatch.setattr(selector, "judge_candidates", judge)
    model, _, _ = await selector.pick_best(b"orig", CANDIDATES)
    assert model == "m1"


@pytest.mark.anyio
async def test_switches_when_difference_equals_margin(monkeypatch):
    async def judge(original, candidates):
        return [score(lf=5, ad=5, nat=5, has_face=True), score(lf=5, ad=4, nat=4)]  # 16 vs 18

    monkeypatch.setattr(selector, "judge_candidates", judge)
    model, _, _ = await selector.pick_best(b"orig", CANDIDATES)
    assert model == "m2"


@pytest.mark.anyio
async def test_failed_judge_for_one_candidate_uses_the_other(monkeypatch):
    async def judge(original, candidates):
        return [None, score(lf=2, ad=2, nat=2)]

    monkeypatch.setattr(selector, "judge_candidates", judge)
    model, _, info = await selector.pick_best(b"orig", CANDIDATES)
    assert model == "m2"
    assert list(info["scores"]) == ["m2"]


@pytest.mark.anyio
async def test_all_judge_results_missing_falls_back_to_priority(monkeypatch):
    async def judge(original, candidates):
        return [None, None]

    monkeypatch.setattr(selector, "judge_candidates", judge)
    assert await selector.pick_best(b"orig", CANDIDATES) == ("m1", b"one", {})


@pytest.mark.anyio
async def test_judge_timeout_falls_back_to_priority(monkeypatch):
    async def judge(original, candidates):
        raise TimeoutError()

    monkeypatch.setattr(selector, "judge_candidates", judge)
    assert await selector.pick_best(b"orig", CANDIDATES) == ("m1", b"one", {})
