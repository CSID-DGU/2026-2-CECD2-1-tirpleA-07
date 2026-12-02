import { request } from './api';
import { Ad } from '@/types/ad';
import { AdEventDetail, AdEventStatus, AdEventSummary, AttemptType } from '@/types/adEvent';

export type AdEventSort = 'CREATED_AT_DESC' | 'CREATED_AT_ASC';

export interface PageAdEventResponse {
  content: AdEventSummary[];
  totalElements: number;
  totalPages: number;
}

export const adService = {
  getAds: (productId?: number) => {
    const params = new URLSearchParams();
    if (productId !== undefined) params.set('productId', String(productId));
    const query = params.toString() ? `?${params}` : '';
    return request<Ad[]>(`/api/v1/advertisements${query}`);
  },

  // 광고 이벤트 목록. status가 없으면 대기·실패·반려까지 모두 포함
  getEvents: ({
    productId,
    status,
    sort = 'CREATED_AT_DESC',
    page = 0,
    size = 20,
  }: {
    productId?: number;
    status?: AdEventStatus;
    sort?: AdEventSort;
    page?: number;
    size?: number;
  }) => {
    const params = new URLSearchParams({ sort, page: String(page), size: String(size) });
    if (status) params.set('status', status);
    if (productId !== undefined) params.set('productId', String(productId));
    return request<PageAdEventResponse>(`/api/v1/advertisements/events?${params}`);
  },

  // 광고 이벤트 상세 (시도 이력, 생성 결과, 게시물)
  getEvent: (eventId: number) =>
    request<AdEventDetail>(`/api/v1/advertisements/events/${eventId}`),

  // FAILED 이벤트 수동 재시도. 시도를 시작하고 바로 응답하므로 결과는 상세 조회로 확인.
  // 거절 시 409 + code: NOT_FAILED | PUBLISH_WAIT(retryAvailableAt 포함) | CONFLICT
  retryEvent: (eventId: number) =>
    request<{ eventId: number; attemptId: number; attemptType: AttemptType }>(
      `/api/v1/advertisements/events/${eventId}/retry`,
      { method: 'POST' },
    ),
};
