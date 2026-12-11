import React from 'react';
import { DomainId } from './PlatformContext';

export interface DomainDescriptor {
  id: DomainId;
  label: string;
  description: string;
  Component: React.LazyExoticComponent<React.ComponentType>;
}

export const DOMAIN_REGISTRY: Record<DomainId, DomainDescriptor> = {
  english: {
    id: 'english',
    label: 'Tiếng Anh',
    description: 'Spaced Repetition (SM-2), Luyện tư duy, Luyện dịch & Luyện nghe',
    Component: React.lazy(() => import('../domains/english/EnglishWorkspace')),
  },
  valuation: {
    id: 'valuation',
    label: 'Thẩm định giá',
    description: 'Luật Giá & Chuẩn mực, Toán tài chính, Thẩm định Tài sản & Phòng thi thử',
    Component: React.lazy(() => import('../domains/valuation/ValuationWorkspace')),
  },
};
