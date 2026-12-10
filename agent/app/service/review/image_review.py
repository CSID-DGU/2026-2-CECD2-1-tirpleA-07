from app.util.image_io import to_data_url

# 이미지 심의 항목 (Track C 결정 A안: Review Agent에 Vision 단계 추가)
# 이미지가 함께 들어올 때만 텍스트 심의 프롬프트에 덧붙인다
IMAGE_REVIEW_RULES = """
## 이미지 검수 (이번 요청에는 이미지가 함께 들어 있음)
이미지는 두 장입니다. [이미지 1]은 원본 상품 사진, [이미지 2]는 광고용으로 생성된 이미지입니다.
checks는 텍스트 항목 7개에 이미지 항목 2개를 더해 총 9개로 출력하세요 (item은 "6", "7").
- 6: 이미지 규정 위반. 다음 중 하나라도 해당하면 violated를 true로 하세요: 과도한 글자나 텍스트 오버레이, 비포/애프터 구도, 타사 로고나 워터마크, 실존 인물로 보이는 얼굴, 선정적이거나 폭력적인 요소, 원본 상품(랜드마크)의 형태나 색이 왜곡됨. 이 항목이 위반이면 is_accepted는 반드시 false로 하세요.
- 7: 이미지-문구 연관성. [이미지 2]가 title·body의 내용과 [이미지 1] 상품 사진의 장소·대상에 맞는지 판정하세요. 맞지 않으면 violated를 true로 하세요.
- 항목 6, 7의 phrases는 이미지에는 인용할 문구가 없으므로 항상 빈 배열로 두세요.
"""


def build_system_prompt(system_prompt: str, has_image: bool) -> str:
    return system_prompt + IMAGE_REVIEW_RULES if has_image else system_prompt


def has_review_images(product_image: bytes | None, ad_image: bytes | None) -> bool:
    # 생성 이미지는 원본 상품 사진이 있어야 만들어지지만, 둘 다 있을 때만 이미지 심의를 한다
    return product_image is not None and ad_image is not None


def build_user_content(prompt: str, product_image: bytes | None, ad_image: bytes | None) -> str | list:
    if not has_review_images(product_image, ad_image):
        return prompt
    return [
        {"type": "text", "text": prompt},
        {"type": "text", "text": "[이미지 1] 원본 상품 사진"},
        {"type": "image_url", "image_url": {"url": to_data_url(product_image)}},
        {"type": "text", "text": "[이미지 2] 생성된 광고 이미지"},
        {"type": "image_url", "image_url": {"url": to_data_url(ad_image)}},
    ]
