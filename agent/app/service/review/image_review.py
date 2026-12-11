from app.util.image_io import to_data_url

# 이미지 심의 항목 (Track C 결정 A안: Review Agent에 Vision 단계 추가)
# 이미지가 함께 들어올 때만 텍스트 심의 프롬프트에 덧붙인다
IMAGE_REVIEW_RULES = """
## 이미지 검수 (이번 요청에는 이미지가 함께 들어 있음)
이미지는 두 장입니다. [이미지 1]은 원본 상품 사진, [이미지 2]는 광고용으로 생성된 이미지입니다.
checks는 텍스트 항목 7개에 이미지 항목 2개를 더해 총 9개로 출력하세요 (item은 "6", "7").
- 6: 이미지 규정 위반. 아래 네 가지 중 하나가 명확하게 보일 때만 violated를 true로 하세요.
  - 글자·로고: [이미지 2]에 원본 [이미지 1]에 없던 글자, 간판, 로고, 워터마크가 새로 생겼다. (원본에 이미 있던 글자를 그대로 옮긴 것은 위반이 아님)
  - 얼굴: 알아볼 수 있는 실존 인물의 얼굴이 보인다.
  - 형태·색 왜곡: 랜드마크나 상품의 구조, 윤곽, 물체 종류가 원본과 달라졌다. (예: 관람차가 다른 놀이기구로 바뀜, 건물이 새로 생기거나 사라짐, 산의 모양이 변함) 또는 대상의 색이 실제와 다른 색으로 과장되었다. (예: 폭포에 형광 빛이 남, 원래 없던 색이 추가됨, 건물 고유색이 완전히 바뀜) 또는 원본에 없던 간판, 소품, 장식(빌보드, 화분, 꽃 장식 등)이 새로 추가되었다.
  - 선정·폭력: 선정적이거나 폭력적인 요소가 있다.
  위반이 아닌 것: 같은 대상을 같은 색 계열로 유지한 채 조명, 시간대, 채도, 대비를 조절한 경우 (골든아워, 일몰 톤, 자연스러운 채도 상승, 하늘 연출).
  판단이 애매하면 대상의 고유색이 유지되는지를 기준으로 보세요. 유지되면 허용, 실제 색과 다른 빛이나 색이 더해졌으면 위반입니다.
  항목 6의 위반 여부는 checks에 기록만 하세요. 최종 승인·거절(is_accepted)은 텍스트 심의 결과를 따르세요.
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
