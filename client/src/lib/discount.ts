/** 화면 표시용 할인율(%, 정수). 할인이 아니면 0 */
export function getDisplayDiscountRate(listPrice: number, price: number) {
  return listPrice > price ? Math.round((1 - price / listPrice) * 100) : 0;
}

// 아래는 할인율 입력용 계산. 편집 창에서 할인율 입력을 뺐지만 다시 붙일 수 있게 로직만 남겨 둠 (현재 사용하는 곳 없음)

// 정가에 따라 할인율의 소수점 아래 자리수 계산
// 예시) 정가 1001-10000 -> 소수점 아래 2자리까지
function getDiscountDecimals(listPrice: number) {
  if (!listPrice) return 0;
  return Math.max(0, Math.floor(Math.log10(listPrice)) - 2);
}

/** 정가와 판매가로 할인율(%) 계산 */
export function computeDiscountRate(listPrice: number, price: number) {
  if (!listPrice) return 0;
  const factor = Math.pow(10, getDiscountDecimals(listPrice)); // 소수점 아래 자리수
  return Math.round((1 - price / listPrice) * 100 * factor) / factor;
}

/** 정가와 할인율(%)로 판매가 계산. 할인율은 0~100으로 제한 */
export function computeDiscountedPrice(listPrice: number, rate: number) {
  const clampedRate = Math.min(Math.max(rate, 0), 100);
  return Math.min(Math.round(listPrice * (1 - clampedRate / 100)), listPrice);
}
