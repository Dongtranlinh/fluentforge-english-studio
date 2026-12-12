import { KbReference } from '../../engines/knowledge/types';

export interface LegalFullTextEntry {
  id: string;
  docNumber: string;
  officialTitle: string;
  fileName: string;
  format: 'text' | 'pdf';
  effectiveDate: string;
  category: 'law' | 'decree' | 'circular';
}

export const LEGAL_FULL_TEXT_REGISTRY: LegalFullTextEntry[] = [
  // 6 LUẬT
  {
    id: 'luat-gia-2023',
    docNumber: 'Luật Giá 16/2023/QH15',
    officialTitle: 'Luật Giá số 16/2023/QH15 (ngày 19/6/2023)',
    fileName: 'luat-gia-2023.txt',
    format: 'text',
    effectiveDate: '01/07/2024 (k2 Đ60: 01/01/2026)',
    category: 'law',
  },
  {
    id: 'luat-gia-2025',
    docNumber: 'Luật 140/2025/QH15',
    officialTitle: 'Luật sửa đổi, bổ sung một số điều của Luật Giá số 140/2025/QH15',
    fileName: 'luat-gia-2025.txt',
    format: 'text',
    effectiveDate: '01/01/2026',
    category: 'law',
  },
  {
    id: 'luat-dn-2020',
    docNumber: 'Luật Doanh nghiệp 59/2020/QH14',
    officialTitle: 'Luật Doanh nghiệp số 59/2020/QH14 (ngày 17/6/2020)',
    fileName: 'luat-doanh-nghiep-2020.txt',
    format: 'text',
    effectiveDate: '01/01/2021',
    category: 'law',
  },
  {
    id: 'luat-dn-2025',
    docNumber: 'Luật 76/2025/QH15',
    officialTitle: 'Luật sửa đổi, bổ sung một số điều của Luật Doanh nghiệp số 76/2025/QH15',
    fileName: 'luat-doanh-nghiep-2025.txt',
    format: 'text',
    effectiveDate: '01/07/2025',
    category: 'law',
  },
  {
    id: 'blds-2015',
    docNumber: 'Bộ luật Dân sự 91/2015/QH13',
    officialTitle: 'Bộ luật Dân sự số 91/2015/QH13 (ngày 24/11/2015)',
    fileName: 'bo-luat-dan-su-2015.txt',
    format: 'text',
    effectiveDate: '01/01/2017',
    category: 'law',
  },
  {
    id: 'luat-pha-san-2014',
    docNumber: 'Luật Phá sản 51/2014/QH13',
    officialTitle: 'Luật Phá sản số 51/2014/QH13 (ngày 19/6/2014)',
    fileName: 'luat-pha-san-2014.txt',
    format: 'text',
    effectiveDate: '01/01/2015',
    category: 'law',
  },

  // 3 NGHỊ ĐỊNH
  {
    id: 'nd-78-2024',
    docNumber: '78/2024/NĐ-CP',
    officialTitle: 'Nghị định 78/2024/NĐ-CP quy định chi tiết Luật Giá về thẩm định giá',
    fileName: 'nghi-dinh-78-2024.txt',
    format: 'text',
    effectiveDate: '01/07/2024',
    category: 'decree',
  },
  {
    id: 'nd-85-2024',
    docNumber: '85/2024/NĐ-CP',
    officialTitle: 'Nghị định 85/2024/NĐ-CP quy định chi tiết một số điều của Luật Giá',
    fileName: 'nghi-dinh-85-2024.txt',
    format: 'text',
    effectiveDate: '10/07/2024',
    category: 'decree',
  },
  {
    id: 'nd-87-2024',
    docNumber: '87/2024/NĐ-CP',
    officialTitle: 'Nghị định 87/2024/NĐ-CP quy định xử phạt VPHC trong quản lý giá',
    fileName: 'nghi-dinh-87-2024.txt',
    format: 'text',
    effectiveDate: '12/07/2024',
    category: 'decree',
  },

  // 10 THÔNG TƯ 2024 (PDF)
  {
    id: 'tt-30-2024',
    docNumber: '30/2024/TT-BTC',
    officialTitle: 'Thông tư 30/2024/TT-BTC — Quy tắc đạo đức, Phạm vi, Cơ sở giá trị, Hồ sơ TĐG',
    fileName: 'tt-30-2024.pdf',
    format: 'pdf',
    effectiveDate: '01/07/2024',
    category: 'circular',
  },
  {
    id: 'tt-31-2024',
    docNumber: '31/2024/TT-BTC',
    officialTitle: 'Thông tư 31/2024/TT-BTC — Thu thập và phân tích thông tin về tài sản TĐG',
    fileName: 'tt-31-2024.pdf',
    format: 'pdf',
    effectiveDate: '01/07/2024',
    category: 'circular',
  },
  {
    id: 'tt-32-2024',
    docNumber: '32/2024/TT-BTC',
    officialTitle: 'Thông tư 32/2024/TT-BTC — Các cách tiếp cận (Thị trường, Chi phí, Thu nhập)',
    fileName: 'tt-32-2024.pdf',
    format: 'pdf',
    effectiveDate: '01/07/2024',
    category: 'circular',
  },
  {
    id: 'tt-33-2024',
    docNumber: '33/2024/TT-BTC',
    officialTitle: 'Thông tư 33/2024/TT-BTC — Kinh phí xây dựng, duy trì, vận hành CSDL về giá',
    fileName: 'tt-33-2024.pdf',
    format: 'pdf',
    effectiveDate: '01/07/2024',
    category: 'circular',
  },
  {
    id: 'tt-34-2024',
    docNumber: '34/2024/TT-BTC',
    officialTitle: 'Thông tư 34/2024/TT-BTC — Thi, cấp, quản lý, thu hồi Thẻ thẩm định viên về giá',
    fileName: 'tt-34-2024.pdf',
    format: 'pdf',
    effectiveDate: '01/07/2024',
    category: 'circular',
  },
  {
    id: 'tt-36-2024',
    docNumber: '36/2024/TT-BTC',
    officialTitle: 'Thông tư 36/2024/TT-BTC — Chuẩn mực Thẩm định giá doanh nghiệp',
    fileName: 'tt-36-2024.pdf',
    format: 'pdf',
    effectiveDate: '01/07/2024',
    category: 'circular',
  },
  {
    id: 'tt-37-2024',
    docNumber: '37/2024/TT-BTC',
    officialTitle: 'Thông tư 37/2024/TT-BTC — Chuẩn mực Thẩm định giá tài sản vô hình',
    fileName: 'tt-37-2024.pdf',
    format: 'pdf',
    effectiveDate: '01/07/2024',
    category: 'circular',
  },
  {
    id: 'tt-38-2024',
    docNumber: '38/2024/TT-BTC',
    officialTitle: 'Thông tư 38/2024/TT-BTC — Đánh giá DN TĐG, Dự phòng RRNN, Báo cáo định kỳ',
    fileName: 'tt-38-2024.pdf',
    format: 'pdf',
    effectiveDate: '01/07/2024',
    category: 'circular',
  },
  {
    id: 'tt-39-2024',
    docNumber: '39/2024/TT-BTC',
    officialTitle: 'Thông tư 39/2024/TT-BTC — Đào tạo, bồi dưỡng, cập nhật kiến thức TĐG',
    fileName: 'tt-39-2024.pdf',
    format: 'pdf',
    effectiveDate: '01/07/2024',
    category: 'circular',
  },
  {
    id: 'tt-42-2024',
    docNumber: '42/2024/TT-BTC',
    officialTitle: 'Thông tư 42/2024/TT-BTC — Chuẩn mực Thẩm định giá bất động sản',
    fileName: 'tt-42-2024.pdf',
    format: 'pdf',
    effectiveDate: '05/08/2024',
    category: 'circular',
  },
];

const ENTRY_BY_ID = new Map(LEGAL_FULL_TEXT_REGISTRY.map((item) => [item.id, item]));

const CODE_PREFIX_RULES: Array<[string, string]> = [
  ['luat-gia-2023', 'luat-gia-2023'],
  ['luat-gia-2025', 'luat-gia-2025'],
  ['luat-dn-2020', 'luat-dn-2020'],
  ['luat-dn-2025', 'luat-dn-2025'],
  ['blds-2015', 'blds-2015'],
  ['luat-pha-san-2014', 'luat-pha-san-2014'],
  ['nd78-', 'nd-78-2024'],
  ['nd85-', 'nd-85-2024'],
  ['nd87-', 'nd-87-2024'],
  ['tt30-', 'tt-30-2024'],
  ['tt31-', 'tt-31-2024'],
  ['tt32-', 'tt-32-2024'],
  ['tt33-', 'tt-33-2024'],
  ['tt34-', 'tt-34-2024'],
  ['tt36-', 'tt-36-2024'],
  ['tt37-', 'tt-37-2024'],
  ['cm-tsvh', 'tt-37-2024'],
  ['tt38-', 'tt-38-2024'],
  ['tt39-', 'tt-39-2024'],
  ['tt42-', 'tt-42-2024'],
];

function normDoc(s: string): string {
  return s.toLowerCase().replace(/\s+/g, '');
}

export function resolveLegalFullText(
  ref: Pick<KbReference, 'refType' | 'docNumber' | 'code'>
): LegalFullTextEntry | null {
  if (!['law', 'decree', 'circular', 'standard'].includes(ref.refType)) {
    return null;
  }

  const docNorm = normDoc(ref.docNumber || '');
  if (docNorm) {
    for (const entry of LEGAL_FULL_TEXT_REGISTRY) {
      if (docNorm.includes(normDoc(entry.docNumber))) {
        return entry;
      }
    }
    const docNumDigits = docNorm.match(/(\d+\/\d+\/[a-zđ0-9-]+)/i);
    if (docNumDigits) {
      for (const entry of LEGAL_FULL_TEXT_REGISTRY) {
        if (normDoc(entry.docNumber).includes(docNumDigits[1])) {
          return entry;
        }
      }
    }
  }

  const codeLow = (ref.code || '').toLowerCase();
  for (const [prefix, id] of CODE_PREFIX_RULES) {
    if (codeLow.startsWith(prefix)) {
      return ENTRY_BY_ID.get(id) ?? null;
    }
  }

  return null;
}

export function getLegalFullTextUrl(entry: LegalFullTextEntry): string {
  const base = import.meta.env.BASE_URL || './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}legal-docs/${entry.fileName}`;
}
