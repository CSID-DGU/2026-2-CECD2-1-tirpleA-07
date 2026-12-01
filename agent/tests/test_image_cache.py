from app.service.image import cache


def test_key_is_deterministic_and_input_sensitive():
    base = cache.cache_key(b"img", "prompt", "m", {"n": 1})
    assert base == cache.cache_key(b"img", "prompt", "m", {"n": 1})
    assert base != cache.cache_key(b"img2", "prompt", "m", {"n": 1})
    assert base != cache.cache_key(b"img", "prompt2", "m", {"n": 1})
    assert base != cache.cache_key(b"img", "prompt", "m2", {"n": 1})
    assert base != cache.cache_key(b"img", "prompt", "m", {"n": 2})


def test_key_ignores_param_order():
    assert cache.cache_key(b"i", "p", "m", {"a": 1, "b": 2}) == cache.cache_key(b"i", "p", "m", {"b": 2, "a": 1})


def test_roundtrip(tmp_path, monkeypatch):
    monkeypatch.setattr(cache, "IMAGE_CACHE_DIR", str(tmp_path / "cache"))
    assert cache.load_cached("k") is None
    cache.save_cached("k", b"data")
    assert cache.load_cached("k") == b"data"


def test_disabled_without_dir(monkeypatch):
    monkeypatch.setattr(cache, "IMAGE_CACHE_DIR", None)
    cache.save_cached("k", b"x")          # 예외 없이 무시
    assert cache.load_cached("k") is None


def test_write_failure_does_not_raise(tmp_path, monkeypatch):
    blocker = tmp_path / "file"
    blocker.write_text("x")               # 폴더 대신 파일이 있어 mkdir이 실패
    monkeypatch.setattr(cache, "IMAGE_CACHE_DIR", str(blocker))
    cache.save_cached("k", b"x")          # 캐시 오류가 생성을 막지 않아야 함