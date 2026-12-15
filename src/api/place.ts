import { request } from '@/api/client';
import type { GetRegionResponse } from '@/types/place';

export function getRegions(signal?: AbortSignal) {
  return request<GetRegionResponse[]>('/regions', { signal });
}
