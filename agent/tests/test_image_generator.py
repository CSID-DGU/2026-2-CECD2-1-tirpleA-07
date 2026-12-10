import asyncio

import pytest

from app.service.image import cache, generator


def test_parse_models_splits_and_trims():
    assert generator._parse_models("gpt-image-2.5-sunburst, bytedance/seedream-5-flash ,") == [
        "gpt-image-2.5-sunburst",
        "bytedance/seedream-5-flash",
    ]
    assert generator._parse_models("") == []


def test_model_params():
    assert generator._model_params("gpt-image-2.5-sunburst")["size"] == "1024x1024"
    assert generator._model_params("gemini-nano-banana-2.1")["image_size"] == "1K"
    assert generator._model_params("bytedance/seedream-5-flash") == {"num_outputs": 1, "image_size": "square_hd"}
    assert generator._model_params("unknown-model") == {"num_outputs": 1}


@pytest.mark.anyio
async def test_candidates_keep_priority_order_not_completion_order(monkeypatch):
    monkeypatch.setattr(generator, "IMAGE_MODELS", ["slow", "fast"])

    async def fake(image, model):
        await asyncio.sleep(0.05 if model == "slow" else 0)
        return model.encode()

    monkeypatch.setattr(generator, "generate_ad_image", fake)
    result = await generator.generate_ad_image_candidates(b"x")
    assert [m for m, _ in result] == ["slow", "fast"]


@pytest.mark.anyio
async def test_candidates_survive_partial_failure(monkeypatch):
    monkeypatch.setattr(generator, "IMAGE_MODELS", ["bad", "good"])

    async def fake(image, model):
        if model == "bad":
            raise RuntimeError("502")
        return b"ok"

    monkeypatch.setattr(generator, "generate_ad_image", fake)
    assert await generator.generate_ad_image_candidates(b"x") == [("good", b"ok")]


@pytest.mark.anyio
async def test_candidates_drop_timed_out_model(monkeypatch):
    monkeypatch.setattr(generator, "IMAGE_MODELS", ["stuck", "ok"])
    monkeypatch.setattr(generator, "IMAGE_MODEL_TIMEOUT_SECONDS", 0.05)

    async def fake(image, model):
        if model == "stuck":
            await asyncio.sleep(5)
        return b"ok"

    monkeypatch.setattr(generator, "generate_ad_image", fake)
    assert await generator.generate_ad_image_candidates(b"x") == [("ok", b"ok")]


@pytest.mark.anyio
async def test_candidates_empty_when_all_fail(monkeypatch):
    monkeypatch.setattr(generator, "IMAGE_MODELS", ["a", "b"])

    async def fake(image, model):
        raise RuntimeError("down")

    monkeypatch.setattr(generator, "generate_ad_image", fake)
    assert await generator.generate_ad_image_candidates(b"x") == []


@pytest.mark.anyio
async def test_cache_hit_skips_gateway(tmp_path, monkeypatch):
    monkeypatch.setattr(cache, "IMAGE_CACHE_DIR", str(tmp_path))
    monkeypatch.setattr(generator, "GATEWAY_API_KEY", None)    # 게이트웨이를 쓰면 RuntimeError가 남
    key = cache.cache_key(b"img", generator.AD_PROMPT, "m1", generator._model_params("m1"))
    cache.save_cached(key, b"cached")
    assert await generator.generate_ad_image(b"img", "m1") == b"cached"