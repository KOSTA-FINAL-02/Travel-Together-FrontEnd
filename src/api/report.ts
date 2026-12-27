import { request } from '@/api/client';
import type { CreateReportRequest, CreateReportResponse } from '@/types/report';

export function createReport(body: CreateReportRequest) {
  return request<CreateReportResponse>('/reports', { method: 'POST', body });
}
