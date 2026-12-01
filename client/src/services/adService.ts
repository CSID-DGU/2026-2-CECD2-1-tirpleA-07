import { request } from './api';
import { Ad } from '@/types/ad';
import { AdEventDetail, AdEventSummary } from '@/types/adEvent';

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

  // 광고 이벤트 목록 (최신순). 상태와 상관없이 대기·실패·반려 포함
  getEvents: (productId?: number, page: number = 0, size: number = 20) => {
    const params = new URLSearchParams({ sort: 'CREATED_AT_DESC', page: String(page), size: String(size) });
    if (productId !== undefined) params.set('productId', String(productId));
    return request<PageAdEventResponse>(`/api/v1/advertisements/events?${params}`);
  },

  // 광고 이벤트 상세 (시도 이력, 생성 결과, 게시물)
  getEvent: (eventId: number) =>
    request<AdEventDetail>(`/api/v1/advertisements/events/${eventId}`),
};
