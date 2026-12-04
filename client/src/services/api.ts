// 없으면 빈 문자열이라 /api/... 상대 경로로 요청해 next.config.ts의 프록시를 탐
const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';

/** 서버가 준 상대 경로(예: 생성 이미지 /api/v1/ad-images/…)에 API 서버 주소를 붙임. 절대 URL은 그대로 */
export function resolveApiUrl(url: string | null | undefined) {
  if (!url) return null;
  return url.startsWith('/') ? `${BASE_URL}${url}` : url;
}

/** API 오류. 응답 본문의 code(예: 광고 재시도 거절 사유)를 함께 담음 */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string | null,
    readonly body: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const url = `${BASE_URL}${path}`;

  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new ApiError(
      errorBody.message || `API Error: ${response.status} ${response.statusText}`,
      response.status,
      typeof errorBody.code === 'string' ? errorBody.code : null,
      errorBody,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}
