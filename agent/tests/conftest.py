import sys
import types
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

# app/util/__init__.py가 DB 커넥션 풀을 만들려 하므로, 패키지를 빈 껍데기로 등록한다.
# 하위 모듈(image_io 등)은 진짜 파일에서 불러온다.
util = types.ModuleType("app.util")
util.__path__ = [str(ROOT / "app" / "util")]
sys.modules["app.util"] = util


@pytest.fixture
def anyio_backend():
    return "asyncio"