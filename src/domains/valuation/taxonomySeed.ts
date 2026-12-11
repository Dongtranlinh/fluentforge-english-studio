import { KbExercise, KbLesson, KbReference, KbTopic } from '../../engines/knowledge/types';

export const VALUATION_DOMAIN_ID = 'valuation';

export type ValuationTabGroup = 'law' | 'foundation' | 'assets' | 'practice';

const SEED_STAMP = '2026-01-01T00:00:00.000Z';

export function createValuationSeedData(): {
  topics: KbTopic[];
  references: KbReference[];
  lessons: KbLesson[];
  exercises: KbExercise[];
} {
  const topics: KbTopic[] = [
    // TAB 1: LUẬT & CHUẨN MỰC
    {
      id: 'val-top-luat-tra-cuu',
      domainId: VALUATION_DOMAIN_ID,
      slug: 'luat-tra-cuu',
      parentSlug: null,
      tabGroup: 'law',
      templateKind: 'reference-only',
      title: 'Tổng quan & Tra cứu văn bản',
      description: 'Hệ thống hóa Luật Giá 2023, Nghị định, các Thông tư (30, 31, 32, 36, 37, 42/2024/TT-BTC) và Chuẩn mực TĐG Việt Nam.',
      sortOrder: 1,
      isActive: true,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-top-luat-hanh-nghe',
      domainId: VALUATION_DOMAIN_ID,
      slug: 'luat-hanh-nghe',
      parentSlug: null,
      tabGroup: 'law',
      templateKind: 'theory-practice',
      title: 'Quy định hành nghề & Pháp lý chung',
      description: 'Điều kiện cấp thẻ Thẩm định viên về giá, doanh nghiệp TĐG, quyền & nghĩa vụ và các hành vi bị nghiêm cấm.',
      sortOrder: 2,
      isActive: true,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-top-luat-quy-trinh',
      domainId: VALUATION_DOMAIN_ID,
      slug: 'luat-quy-trinh',
      parentSlug: null,
      tabGroup: 'law',
      templateKind: 'theory-practice',
      title: 'Quy trình, Báo cáo & Chứng thư',
      description: 'Quy trình 6 bước thẩm định giá, thời hạn có hiệu lực của Chứng thư và lưu trữ hồ sơ theo TT 30/2024/TT-BTC.',
      sortOrder: 3,
      isActive: true,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-top-luat-chuan-muc-tiep-can',
      domainId: VALUATION_DOMAIN_ID,
      slug: 'luat-chuan-muc-tiep-can',
      parentSlug: null,
      tabGroup: 'law',
      templateKind: 'theory-practice',
      title: 'Chuẩn mực theo Cách tiếp cận',
      description: 'Chuẩn mực chung về Cách tiếp cận từ Thị trường (TT 31), Chi phí (TT 32) và Thu nhập.',
      sortOrder: 4,
      isActive: true,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },

    // TAB 2: NỀN TẢNG
    {
      id: 'val-top-nen-tang-tra-cuu',
      domainId: VALUATION_DOMAIN_ID,
      slug: 'nen-tang-tra-cuu',
      parentSlug: null,
      tabGroup: 'foundation',
      templateKind: 'reference-only',
      title: 'Tra cứu Nguyên lý, Công thức & Ký hiệu',
      description: 'Bảng tra cứu nhanh các nguyên tắc kinh tế, công thức chiết khấu dòng tiền và ký hiệu chuẩn (PV, FV, PMT, IO, VO, Re...).',
      sortOrder: 1,
      isActive: true,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-top-nen-tang-nguyen-ly',
      domainId: VALUATION_DOMAIN_ID,
      slug: 'nen-tang-nguyen-ly',
      parentSlug: null,
      tabGroup: 'foundation',
      templateKind: 'theory-practice',
      title: 'Nguyên lý & Khái niệm cơ bản',
      description: 'Cơ sở giá trị thị trường, phi thị trường và các nguyên tắc nền tảng trong thẩm định giá.',
      sortOrder: 2,
      isActive: true,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-top-nen-tang-toan-tai-chinh',
      domainId: VALUATION_DOMAIN_ID,
      slug: 'nen-tang-toan-tai-chinh',
      parentSlug: null,
      tabGroup: 'foundation',
      templateKind: 'theory-practice',
      title: 'Toán ứng dụng tài chính',
      description: 'Giá trị thời gian của tiền, lãi đơn/lãi kép, dòng tiền đều (Annuity), dòng tiền tăng trưởng đều (Gordon) và IRR/NPV.',
      sortOrder: 3,
      isActive: true,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },

    // TAB 3: THẨM ĐỊNH TÀI SẢN (Khung Template chuẩn 3 tab con: Lý thuyết · Bài tập · Model)
    {
      id: 'val-top-ts-bds',
      domainId: VALUATION_DOMAIN_ID,
      slug: 'ts-bds',
      parentSlug: null,
      tabGroup: 'assets',
      templateKind: 'asset-3tab',
      assetType: 'bds',
      title: 'Bất động sản',
      description: 'Thẩm định giá đất, công trình xây dựng và BĐS thương mại theo TT 42/2024/TT-BTC.',
      sortOrder: 1,
      isActive: true,
      isSeed: true,
      meta: {
        methods: [
          { slug: 'so-sanh', label: 'PP So sánh', approach: 'market' },
          { slug: 'chiet-tru', label: 'PP Chiết trừ', approach: 'cost' },
          { slug: 'chi-phi-hao-mon', label: 'PP Chi phí & Hao mòn', approach: 'cost' },
          { slug: 'von-hoa-truc-tiep', label: 'PP Vốn hóa trực tiếp', approach: 'income' },
          { slug: 'dcf', label: 'PP Dòng tiền chiết khấu (DCF)', approach: 'income' },
          { slug: 'thang-du', label: 'PP Thặng dư', approach: 'income' },
          { slug: 'tong-hop', label: 'Bài tập tổng hợp', approach: 'general' },
        ],
      },
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-top-ts-may-thiet-bi',
      domainId: VALUATION_DOMAIN_ID,
      slug: 'ts-may-thiet-bi',
      parentSlug: null,
      tabGroup: 'assets',
      templateKind: 'asset-3tab',
      assetType: 'may-thiet-bi',
      title: 'Máy & thiết bị',
      description: 'Thẩm định giá máy móc, dây chuyền thiết bị đồng bộ, hao mòn hữu hình và lỗi thời chức năng/kinh tế.',
      sortOrder: 2,
      isActive: true,
      isSeed: true,
      meta: {
        methods: [
          { slug: 'so-sanh', label: 'PP So sánh', approach: 'market' },
          { slug: 'chi-phi-tai-tao', label: 'PP Chi phí tái tạo / thay thế', approach: 'cost' },
          { slug: 'hao-mon', label: 'Xác định Hao mòn tổng hợp', approach: 'cost' },
          { slug: 'thu-nhap', label: 'PP Thu nhập', approach: 'income' },
          { slug: 'tong-hop', label: 'Bài tập tổng hợp', approach: 'general' },
        ],
      },
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-top-ts-vo-hinh',
      domainId: VALUATION_DOMAIN_ID,
      slug: 'ts-vo-hinh',
      parentSlug: null,
      tabGroup: 'assets',
      templateKind: 'asset-3tab',
      assetType: 'tsvh',
      title: 'Tài sản vô hình',
      description: 'Thẩm định quyền sở hữu trí tuệ, nhãn hiệu, công nghệ theo TT 37/2024/TT-BTC.',
      sortOrder: 3,
      isActive: true,
      isSeed: true,
      meta: {
        methods: [
          { slug: 'so-sanh', label: 'PP So sánh', approach: 'market' },
          { slug: 'tien-ban-quyen', label: 'PP Tiền bản quyền (Royalty)', approach: 'income' },
          { slug: 'loi-nhuan-sieu-ngach', label: 'PP Lợi nhuận siêu ngạch (MEEM)', approach: 'income' },
          { slug: 'chi-phi-thay-the', label: 'PP Chi phí thay thế / tái tạo', approach: 'cost' },
          { slug: 'tong-hop', label: 'Bài tập tổng hợp', approach: 'general' },
        ],
      },
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-top-ts-doanh-nghiep',
      domainId: VALUATION_DOMAIN_ID,
      slug: 'ts-doanh-nghiep',
      parentSlug: null,
      tabGroup: 'assets',
      templateKind: 'asset-3tab',
      assetType: 'doanh-nghiep',
      title: 'Doanh nghiệp',
      description: 'Thẩm định giá doanh nghiệp & vốn chủ sở hữu (FCFF, FCFE, WACC, P/E, EV/EBITDA, Tài sản thuần) theo TT 36/2024/TT-BTC.',
      sortOrder: 4,
      isActive: true,
      isSeed: true,
      meta: {
        badge: 'Mở rộng',
        methods: [
          { slug: 'tai-san', label: 'PP Tài sản thuần', approach: 'cost' },
          { slug: 'fcff-fcfe', label: 'PP Chiết khấu FCFF / FCFE', approach: 'income' },
          { slug: 'ty-so-thi-truong', label: 'PP Tỷ số bình quân (P/E, EV/EBITDA)', approach: 'market' },
          { slug: 'tong-hop', label: 'Bài tập tổng hợp', approach: 'general' },
        ],
      },
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },

    // TAB 4: ÔN LUYỆN
    {
      id: 'val-top-on-luyen-so-tay',
      domainId: VALUATION_DOMAIN_ID,
      slug: 'on-luyen-so-tay',
      parentSlug: null,
      tabGroup: 'practice',
      templateKind: 'exam-hub',
      title: 'Dashboard & Sổ tay lỗi sai',
      description: 'Theo dõi độ phủ kiến thức, tự động thu thập câu trắc nghiệm làm sai và các bài tự luận đánh dấu cần ôn.',
      sortOrder: 1,
      isActive: true,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-top-on-luyen-phong-thi',
      domainId: VALUATION_DOMAIN_ID,
      slug: 'on-luyen-phong-thi',
      parentSlug: null,
      tabGroup: 'practice',
      templateKind: 'exam-hub',
      title: 'Phòng thi thử tổng hợp (Mock Exam)',
      description: 'Tùy chỉnh chuyên đề, số câu Trắc nghiệm / Tự luận, bấm giờ làm bài và lưu lịch sử đề thi.',
      sortOrder: 2,
      isActive: true,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
  ];

  const references: KbReference[] = [
    {
      id: 'ref-luat-gia-2023-d55',
      domainId: VALUATION_DOMAIN_ID,
      code: 'luat-gia-2023-d55',
      refType: 'law',
      docNumber: 'Luật Giá 16/2023/QH15',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'Điều 55 — Các hành vi bị nghiêm cấm trong hoạt động thẩm định giá',
      summaryMd:
        'Cấm thông đồng làm sai lệch kết quả TĐG, phát hành chứng thư khống, hành nghề khi không đủ điều kiện hoặc vừa tư vấn TĐG vừa là bên có lợi ích liên quan.',
      contentMd: `### Nội dung cốt lõi cần nhớ khi thi
- **Đối với Thẩm định viên về giá:** Không được ký Chứng thư thẩm định giá khi không trực tiếp thực hiện hoặc không đủ điều kiện đăng ký hành nghề tại doanh nghiệp đó.
- **Độc lập khách quan:** Doanh nghiệp thẩm định giá không được thực hiện thẩm định giá cho khách hàng mà doanh nghiệp hoặc thẩm định viên có phần vốn góp/lợi ích xung đột theo quy định của Luật Giá 2023.`,
      relatedRefCodes: ['tt30-hieu-luc-chung-thu'],
      tags: ['luat-gia-2023', 'hanh-nghe'],
      sortOrder: 1,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-tt30-hieu-luc-chung-thu',
      domainId: VALUATION_DOMAIN_ID,
      code: 'tt30-hieu-luc-chung-thu',
      refType: 'circular',
      docNumber: '30/2024/TT-BTC',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'Quy trình thẩm định giá & Thời hạn hiệu lực của Chứng thư TĐG',
      summaryMd:
        'Thời điểm thẩm định giá là thời điểm xác định giá trị tài sản. Hiệu lực của Chứng thư TĐG tối đa không quá **06 tháng** (hoặc theo tính chất pháp lý/thị trường cụ thể gắn với thời điểm TĐG).',
      contentMd: `### Quy trình 6 bước chuẩn theo Chuẩn mực TĐGVN (TT 30/2024/TT-BTC)
1. Xác định tổng quát về tài sản cần thẩm định giá và xác định cơ sở giá trị.
2. Lập kế hoạch thẩm định giá.
3. Khảo sát thực tế, thu thập thông tin.
4. Phân tích thông tin.
5. Xác định giá trị tài sản cần thẩm định giá.
6. Lập báo cáo thẩm định giá và chứng thư thẩm định giá, gửi khách hàng & lưu trữ hồ sơ (tối thiểu **10 năm**).`,
      relatedRefCodes: ['luat-gia-2023-d55'],
      tags: ['tt30', 'quy-trinh', 'chung-thu'],
      sortOrder: 2,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-tt32-chi-phi',
      domainId: VALUATION_DOMAIN_ID,
      code: 'tt32-chi-phi',
      refType: 'circular',
      docNumber: '32/2024/TT-BTC',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'Cách tiếp cận từ Chi phí (Phương pháp chi phí tái tạo & chi phí thay thế)',
      summaryMd:
        '$$V = C_{\\text{mới}} - D_{\\text{tổng}}$$\nTrong đó $C_{\\text{mới}}$ là chi phí tái tạo hoặc chi phí thay thế mới và $D_{\\text{tổng}}$ là tổng giá trị hao mòn (hữu hình, lỗi thời chức năng, lỗi thời kinh tế).',
      contentMd: `### Phân biệt 2 phương pháp thuộc Cách tiếp cận từ Chi phí
| Tiêu chí | Chi phí tái tạo (Reproduction Cost) | Chi phí thay thế (Replacement Cost) |
| :--- | :--- | :--- |
| **Bản chất** | Tạo ra bản sao **y hệt** tài sản thẩm định (cùng vật liệu, thiết kế cũ). | Tạo ra tài sản mới có **cùng công năng/hữu ích tương đương** bằng công nghệ & vật liệu hiện đại. |
| **Lỗi thời chức năng** | Thường phải trừ thêm hao mòn lỗi thời chức năng do thiết kế cũ. | Đã loại bỏ phần lớn chi phí dư thừa của thiết kế lạc hậu ngay từ đầu. |`,
      relatedRefCodes: ['ct-hao-mon-tuoi-doi', 'nl-thay-the'],
      tags: ['tt32', 'chi-phi', 'bds', 'may-thiet-bi'],
      sortOrder: 3,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-cm-tsvh-so-sanh',
      domainId: VALUATION_DOMAIN_ID,
      code: 'cm-tsvh-so-sanh',
      refType: 'standard',
      docNumber: '37/2024/TT-BTC',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'Chuẩn mực Thẩm định giá Tài sản vô hình (TT 37/2024/TT-BTC)',
      summaryMd:
        'Áp dụng 3 cách tiếp cận (Thị trường, Chi phí, Thu nhập). Trong cách tiếp cận Thu nhập đối với TSVH thường dùng: PP Tiền bản quyền (Relief-from-Royalty), PP Lợi nhuận siêu ngạch đa kỳ (MEEM) và PP Thu nhập tăng thêm.',
      contentMd: `### Lưu ý đặc thù khi áp dụng cho Tài sản vô hình
- **Cách tiếp cận Thị trường:** Chỉ áp dụng được khi có giao dịch chuyển nhượng/cấp phép TSVH tương tự đủ thông tin tin cậy để điều chỉnh.
- **Tiền bản quyền tiết kiệm được:** Giá trị TSVH bằng tổng hiện giá dòng tiền bản quyền sau thuế tiết kiệm được cộng phần lá chắn thuế khấu hao (TAB - Tax Amortization Benefit) nếu áp dụng.`,
      relatedRefCodes: ['ct-pv-annuity'],
      tags: ['tt37', 'tsvh', 'ban-quyen'],
      sortOrder: 4,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-nl-thay-the',
      domainId: VALUATION_DOMAIN_ID,
      code: 'nl-thay-the',
      refType: 'principle',
      docNumber: 'Nguyên tắc kinh tế',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'Nguyên tắc Thay thế (Principle of Substitution) & Sử dụng tốt nhất (HBU)',
      summaryMd:
        'Một nhà đầu tư thận trọng sẽ không trả giá cho một tài sản cao hơn chi phí mua hoặc tạo lập một tài sản thay thế có cùng độ hữu ích tương đương.',
      contentMd: `- **Nguyên tắc Thay thế** là nền tảng lý luận trực tiếp của cả **3 cách tiếp cận** (So sánh thị trường, Chi phí thay thế và Chiết khấu dòng tiền cơ hội tương đương).
- **Sử dụng tốt nhất và có hiệu quả nhất (HBU):** Phải thỏa mãn đồng thời **4 tiêu chí**: (1) Khả thi về kỹ thuật/vật lý, (2) Pháp lý cho phép, (3) Khả thi về tài chính, và (4) Mang lại giá trị tối đa.`,
      relatedRefCodes: ['tt32-chi-phi'],
      tags: ['nguyen-ly', 'hbu'],
      sortOrder: 5,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-ct-hao-mon-tuoi-doi',
      domainId: VALUATION_DOMAIN_ID,
      code: 'ct-hao-mon-tuoi-doi',
      refType: 'formula',
      docNumber: '32/2024/TT-BTC',
      effectiveStatus: 'active',
      symbolNotation: 'H%',
      title: 'Công thức xác định tỷ lệ hao mòn theo phương pháp Tuổi đời',
      summaryMd:
        '$$H(\\%) = \\frac{T_{\\text{hq}}}{T_{\\text{kt}}} \\times 100\\% = \\frac{T_{\\text{hq}}}{T_{\\text{hq}} + T_{\\text{cl}}} \\times 100\\%$$',
      contentMd: `### Giải thích biến số
- $T_{\\text{hq}}$ (**Tuổi đời hiệu quả**): Phản ánh tình trạng thực tế và mức độ bảo dưỡng của tài sản (có thể lớn hơn, bằng hoặc nhỏ hơn tuổi đời thực tế).
- $T_{\\text{kt}}$ (**Tuổi đời kinh tế**): Tổng thời gian tài sản đóng góp mang lại lợi ích kinh tế ($T_{\\text{kt}} = T_{\\text{hq}} + T_{\\text{cl}}$).
- $T_{\\text{cl}}$ (**Tuổi đời kinh tế còn lại**).

> [!WARNING] Bẫy đề thi rất hay gặp: Đề cho cả *Tuổi đời thực tế* và *Tuổi đời hiệu quả* — bắt buộc dùng **Tuổi đời hiệu quả ($T_{\\text{hq}}$)** trên tử số!`,
      relatedRefCodes: ['tt32-chi-phi'],
      tags: ['cong-thuc', 'hao-mon', 'chi-phi'],
      sortOrder: 6,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-ct-pv-annuity',
      domainId: VALUATION_DOMAIN_ID,
      code: 'ct-pv-annuity',
      refType: 'formula',
      docNumber: 'Toán tài chính',
      effectiveStatus: 'active',
      symbolNotation: 'PV, FV, PMT',
      title: 'Hiện giá dòng tiền đều cuối kỳ (Ordinary Annuity) & Vốn hóa trực tiếp',
      summaryMd:
        '$$PV = PMT \\times \\frac{1 - (1+r)^{-n}}{r} \\qquad ; \\qquad V_0 = \\frac{NOI_1}{R}$$',
      contentMd: `### Hệ thống công thức Toán tài chính cốt lõi
1. **Giá trị tương lai dòng tiền đều cuối kỳ:**
   $$FV = PMT \\times \\frac{(1+r)^n - 1}{r}$$
2. **Dòng tiền đều đầu kỳ (Annuity Due):** Nhân thêm thừa số $(1 + r)$ vào kết quả cuối kỳ.
3. **Mô hình tăng trưởng đều vĩnh viễn (Gordon):**
   $$V_0 = \\frac{CF_1}{r - g} \\quad (\\text{điều kiện } r > g)$$`,
      relatedRefCodes: ['ky-hieu-io-vo-re'],
      tags: ['toan-tai-chinh', 'pv', 'annuity', 'thu-nhap'],
      sortOrder: 7,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-ky-hieu-io-vo-re',
      domainId: VALUATION_DOMAIN_ID,
      code: 'ky-hieu-io-vo-re',
      refType: 'symbol',
      docNumber: 'Ký hiệu TĐG BĐS',
      effectiveStatus: 'active',
      symbolNotation: 'IO, VO, R_e, R_L, R_B',
      title: 'Bộ ký hiệu Thu nhập & Tỷ suất vốn hóa trong Thẩm định giá (IO, VO, Re, RL, RB)',
      summaryMd:
        '$IO$: Thu nhập hoạt động thuần ($NOI$) · $VO$: Giá trị tài sản ($V_0$) · $R_e$: Tỷ suất chiết khấu vốn chủ / thu hồi vốn · $R_L, R_B$: Tỷ suất vốn hóa đất & công trình.',
      contentMd: `| Ký hiệu | Ý nghĩa chuẩn trong Thẩm định giá | Quan hệ công thức |
| :--- | :--- | :--- |
| **$IO$ (hay $NOI$)** | Thu nhập hoạt động thuần hàng năm (trước lãi vay và khấu hao, theo cấu trúc chuẩn của đề). | $IO = EGI - OE$ |
| **$VO$ (hay $V_0$)** | Giá trị ước tính của tài sản thẩm định tại thời điểm hiện tại. | $VO = \\frac{IO}{R_0}$ |
| **$R_e$ (hay $Y_E$)** | Tỷ suất sinh lời yêu cầu trên vốn chủ sở hữu. | Dùng trong WACC & Kỹ thuật nhóm đầu tư vốn - nợ |
| **$R_L, R_B$** | Tỷ suất vốn hóa riêng của Đất ($Land$) và Công trình xây dựng ($Building$). | $R_0 = w_L R_L + w_B R_B$ (Kỹ thuật phần dư) |`,
      relatedRefCodes: ['ct-pv-annuity'],
      tags: ['ky-hieu', 'von-hoa', 'bds'],
      sortOrder: 8,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
  ];

  const lessons: KbLesson[] = [
    {
      id: 'val-les-quy-trinh',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'luat-quy-trinh',
      approach: 'general',
      methodTag: '',
      title: 'Tóm tắt Quy trình 6 bước & Hồ sơ thẩm định giá (TT 30/2024/TT-BTC)',
      summaryMd: 'Nắm chắc trình tự 6 bước, phân biệt Thời điểm TĐG với Thời điểm ký Chứng thư.',
      contentMd: `### 1. Phân biệt hai mốc thời gian trọng yếu
- **Thời điểm thẩm định giá:** Là ngày/tháng/năm cụ thể mà giá trị tài sản được xác định gắn với điều kiện cung - cầu thị trường tại đúng thời điểm đó.
- **Thời hạn có hiệu lực của kết quả thẩm định giá:** Là khoảng thời gian (tối đa theo quy định tại [[tt30-hieu-luc-chung-thu]]) tính từ ngày phát hành Chứng thư để khách hàng sử dụng kết quả vào mục đích ghi trong hợp đồng.

> [!IMPORTANT] Mọi thông tin thị trường dùng để so sánh, tỷ suất chiết khấu hay tuổi đời hiệu quả đều phải quy chiếu về **thời điểm thẩm định giá**, không lấy dữ liệu phát sinh sau thời điểm TĐG (trừ trường hợp thẩm định hồi tố có điều kiện riêng).`,
      refIds: ['tt30-hieu-luc-chung-thu', 'luat-gia-2023-d55'],
      sortOrder: 1,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-les-toan-annuity',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'nen-tang-toan-tai-chinh',
      approach: 'income',
      methodTag: 'dcf',
      title: 'Hiện giá dòng tiền đều & Chuyển đổi lãi suất danh nghĩa sang hiệu dụng',
      summaryMd: 'Nền tảng tính toán cho Vốn hóa, DCF và cho thuê tài sản nhiều kỳ.',
      contentMd: `### 1. Lãi suất hiệu dụng năm (EAR)
Khi đề bài cho lãi suất danh nghĩa năm $r_{\\text{năm}}$ ghép lãi $m$ lần/năm:
$$r_{\\text{hiệu dụng}} = \\left(1 + \\frac{r_{\\text{năm}}}{m}\\right)^m - 1$$

### 2. Quy đổi dòng tiền thuê trả đầu kỳ vs cuối kỳ
Trong hợp đồng thuê mặt bằng BĐS, tiền thuê thường thanh toán **đầu mỗi năm (hoặc đầu quý)**. Khi đó công thức hiện giá dòng tiền đều từ [[ct-pv-annuity]] nhân thêm $(1+r)$:
$$PV_{\\text{đầu kỳ}} = PMT \\times \\frac{1 - (1+r)^{-n}}{r} \\times (1+r)$$`,
      refIds: ['ct-pv-annuity', 'ky-hieu-io-vo-re'],
      sortOrder: 1,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-les-bds-chi-phi',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-bds',
      approach: 'cost',
      methodTag: 'chi-phi-hao-mon',
      title: 'Áp dụng Phương pháp Chi phí trong Thẩm định giá Bất động sản',
      summaryMd: 'Tách riêng Giá trị quyền sử dụng đất + Giá trị còn lại của công trình xây dựng trên đất.',
      contentMd: `### Công thức tổng quát cho Bất động sản có công trình trên đất
Theo [[tt32-chi-phi]], giá trị bất động sản thẩm định được xác định qua 3 bước:
$$V_{\\text{BĐS}} = V_{\\text{Đất}} + (C_{\\text{CTXD mới}} - D_{\\text{tổng}})$$

1. **Ước tính $V_{\\text{Đất}}$:** Coi thửa đất như đất trống đang sử dụng ở trạng thái tốt nhất và hiệu quả nhất ([[nl-thay-the]]), thường xác định bằng PP So sánh hoặc Thặng dư.
2. **Ước tính $C_{\\text{CTXD mới}}$:** Bao gồm chi phí trực tiếp, chi phí gián tiếp và **lợi nhuận nhà đầu tư/nhà phát triển hợp lý**.
3. **Ước tính tổng hao mòn $D_{\\text{tổng}}$:** Tính theo PP Tuổi đời ([[ct-hao-mon-tuoi-doi]]) hoặc phân tách hao mòn khả phục hồi / bất khả phục hồi.`,
      refIds: ['tt32-chi-phi', 'ct-hao-mon-tuoi-doi', 'nl-thay-the'],
      sortOrder: 1,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-les-bds-thu-nhap',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-bds',
      approach: 'income',
      methodTag: 'von-hoa-truc-tiep',
      title: 'Phương pháp Vốn hóa trực tiếp & Kỹ thuật phần dư (Đất - Công trình)',
      summaryMd: 'Xác định thu nhập hoạt động thuần (NOI / IO) ổn định và tỷ suất vốn hóa R0.',
      contentMd: `### Trình tự tính Thu nhập hoạt động thuần ($IO / NOI$)
| Bước | Chỉ tiêu | Cách xác định |
| :--- | :--- | :--- |
| 1 | Tổng thu nhập tiềm năng ($PGI$) | $100\\%$ công suất cho thuê × Đơn giá thuê thị trường |
| 2 | $(-)$ Thất thu do trống & nợ khó đòi | Tỷ lệ trống thị trường × $PGI$ |
| 3 | $(+)$ Thu nhập phụ khác | Bãi giữ xe, biển quảng cáo... |
| 4 | **$= $ Thu nhập hiệu quả ($EGI$)** | $PGI - \\text{Thất thu} + \\text{Thu khác}$ |
| 5 | $(-)$ Chi phí vận hành ($OE$) | Quản lý, bảo trì, bảo hiểm, thuế đất hàng năm *(Không gồm khấu hao & lãi vay)* |
| 6 | **$= $ Thu nhập hoạt động thuần ($IO$)** | $EGI - OE$ → Đưa vào công thức [[ct-pv-annuity]] & [[ky-hieu-io-vo-re]] |`,
      refIds: ['ct-pv-annuity', 'ky-hieu-io-vo-re'],
      sortOrder: 2,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
  ];

  const exercises: KbExercise[] = [
    {
      id: 'val-ex-bds-chi-phi-1',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-bds',
      type: 'mcq',
      approach: 'cost',
      methodTag: 'chi-phi-hao-mon',
      difficulty: 2,
      sourceLabel: 'Câu hỏi ôn tập TT 32/2024',
      questionMd:
        'Một nhà xưởng có **tuổi đời thực tế** là $12$ năm, do được bảo dưỡng tốt nên **tuổi đời hiệu quả** được đánh giá là $9$ năm và **tuổi đời kinh tế còn lại** là $21$ năm. Chi phí thay thế mới của nhà xưởng là $6.000$ triệu đồng (giá trị thu hồi thanh lý bằng $0$). Giá trị còn lại của nhà xưởng theo phương pháp tuổi đời là bao nhiêu?',
      options: {
        A: '$3.600$ triệu đồng',
        B: '$4.200$ triệu đồng',
        C: '$4.500$ triệu đồng',
        D: '$4.000$ triệu đồng',
      },
      correctAnswer: 'B',
      solutionMd: `Áp dụng công thức tỷ lệ hao mòn theo tuổi đời ([[ct-hao-mon-tuoi-doi]]):
- Tuổi đời kinh tế tổng cộng: $T_{\\text{kt}} = T_{\\text{hq}} + T_{\\text{cl}} = 9 + 21 = 30$ năm *(không dùng tuổi đời thực tế 12 năm)*.
- Tỷ lệ hao mòn:
$$H(\\%) = \\frac{9}{30} \\times 100\\% = 30\\%$$
- Giá trị còn lại của nhà xưởng theo [[tt32-chi-phi]]:
$$V = 6.000 \\times (1 - 30\\%) = 4.200 \\text{ triệu đồng}$$`,
      refIds: ['tt32-chi-phi', 'ct-hao-mon-tuoi-doi'],
      interactivePayload: null,
      sortOrder: 1,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-ex-toan-annuity-1',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'nen-tang-toan-tai-chinh',
      type: 'mcq',
      approach: 'income',
      methodTag: 'dcf',
      difficulty: 2,
      sourceLabel: 'Toán ứng dụng tài chính',
      questionMd:
        'Một hợp đồng cho thuê kho bãi mang lại dòng tiền thuần cuối mỗi năm là $PMT = 500$ triệu đồng ổn định trong $5$ năm. Với tỷ suất chiết khấu $r = 10\\%/\\text{năm}$, hiện giá ($PV$) của chuỗi tiền thuê này gần nhất với kết quả nào?',
      options: {
        A: '$1.895{,}39$ triệu đồng',
        B: '$2.084{,}93$ triệu đồng',
        C: '$2.500{,}00$ triệu đồng',
        D: '$1.552{,}30$ triệu đồng',
      },
      correctAnswer: 'A',
      solutionMd: `Áp dụng công thức hiện giá dòng tiền đều cuối kỳ ([[ct-pv-annuity]]):
$$PV = 500 \\times \\frac{1 - (1 + 0{,}10)^{-5}}{0{,}10} = 500 \\times 3{,}790787 = 1.895{,}39 \\text{ triệu đồng}$$
*(Lưu ý: Đáp án B là trường hợp thanh toán đầu kỳ nhân thêm $1{,}1$).*`,
      refIds: ['ct-pv-annuity'],
      interactivePayload: null,
      sortOrder: 2,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-ex-bds-essay-1',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-bds',
      type: 'essay',
      approach: 'income',
      methodTag: 'von-hoa-truc-tiep',
      difficulty: 3,
      sourceLabel: 'Bài tập tự luận Thẩm định BĐS thương mại',
      questionMd: `Cần thẩm định giá một tòa nhà văn phòng cho thuê có các thông số thị trường tại thời điểm thẩm định như sau:

| Chỉ tiêu khảo sát | Thông số |
| :--- | ---: |
| Tổng diện tích sàn xây dựng ($GFA$) | $2.500\\text{ m}^2$ |
| Tỷ lệ diện tích cho thuê thuần ($NLA / GFA$) | $80\\%$ |
| Giá thuê thị trường chưa VAT (thanh toán theo năm) | $0{,}45\\text{ triệu đồng/m}^2/\\text{tháng}$ |
| Tỷ lệ trống và tổn thất thu tiền thuê bình quân | $10\\%$ |
| Chi phí vận hành ($OE$, chưa gồm khấu hao) | $25\\% \\text{ trên } EGI$ |
| Thuế sử dụng đất phi nông nghiệp & bảo hiểm cố định | $270\\text{ triệu đồng/năm}$ |
| Tỷ suất vốn hóa thị trường phù hợp ($R_0$) | $9\\%/\\text{năm}$ |

**Yêu cầu:** Xác định giá trị thị trường của tòa nhà văn phòng bằng phương pháp vốn hóa trực tiếp.`,
      options: {},
      correctAnswer: '',
      solutionMd: `### Lời giải chi tiết từng bước

**Bước 1: Xác định diện tích cho thuê thuần ($NLA$) và Tổng thu nhập tiềm năng ($PGI$)**
- $NLA = 2.500 \\times 80\\% = 2.000\\text{ m}^2$.
- $PGI = 2.000 \\times 0{,}45 \\times 12 = 10.800\\text{ triệu đồng/năm}$.

**Bước 2: Xác định Thu nhập hiệu quả ($EGI$)**
- Tổn thất do trống diện tích & nợ khó đòi $= 10\\% \\times 10.800 = 1.080\\text{ triệu đồng/năm}$.
- $EGI = 10.800 - 1.080 = 9.720\\text{ triệu đồng/năm}$.

**Bước 3: Xác định Tổng chi phí vận hành ($OE$) và Thu nhập hoạt động thuần ($IO / NOI$)**
- Chi phí vận hành biến đổi $= 25\\% \\times 9.720 = 2.430\\text{ triệu đồng/năm}$.
- Tổng $OE = 2.430 + 270 = 2.700\\text{ triệu đồng/năm}$.
- Thu nhập hoạt động thuần ([[ky-hieu-io-vo-re]]):
$$IO = EGI - OE = 9.720 - 2.700 = 7.020\\text{ triệu đồng/năm}$$

**Bước 4: Vốn hóa trực tiếp ước tính giá trị tòa nhà ($VO$)**
Theo [[ct-pv-annuity]]:
$$VO = \\frac{IO}{R_0} = \\frac{7.020}{0{,}09} = 78.000\\text{ triệu đồng (78 tỷ đồng)}$$`,
      refIds: ['ct-pv-annuity', 'ky-hieu-io-vo-re'],
      interactivePayload: null,
      sortOrder: 3,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-ex-tsvh-essay-1',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-vo-hinh',
      type: 'essay',
      approach: 'income',
      methodTag: 'tien-ban-quyen',
      difficulty: 3,
      sourceLabel: 'Chuyên đề Tài sản vô hình — TT 37/2024',
      questionMd: `Doanh nghiệp $X$ cần thẩm định giá một **nhãn hiệu thương mại** bằng phương pháp Tiền bản quyền tiết kiệm được (Relief-from-Royalty). Dự báo doanh thu thuần gắn với nhãn hiệu trong $3$ năm còn lại của chu kỳ khai thác lần lượt là $40.000$, $45.000$ và $50.000$ triệu đồng. Tỷ lệ tiền bản quyền thị trường trước thuế là $4\\%$ doanh thu; thuế suất thuế TNDN là $20\\%$; chi phí duy trì bảo hộ nhãn hiệu hàng năm (trước thuế) là $200$ triệu đồng; tỷ suất chiết khấu phù hợp với rủi ro TSVH là $15\\%/\\text{năm}$ (bỏ qua phần lá chắn thuế khấu hao TAB để đơn giản hóa). Hãy ước tính giá trị nhãn hiệu.`,
      options: {},
      correctAnswer: '',
      solutionMd: `### Lời giải đối chiếu theo [[cm-tsvh-so-sanh]]

| Chỉ tiêu (triệu đồng) | Năm 1 | Năm 2 | Năm 3 |
| :--- | ---: | ---: | ---: |
| 1. Doanh thu thuần dự báo | $40.000$ | $45.000$ | $50.000$ |
| 2. Tiền bản quyền tiết kiệm trước thuế ($4\\%$) | $1.600$ | $1.800$ | $2.000$ |
| 3. $(-)$ Chi phí duy trì bảo hộ | $200$ | $200$ | $200$ |
| 4. Thu nhập bản quyền thuần trước thuế | $1.400$ | $1.600$ | $1.800$ |
| 5. $(-)$ Thuế TNDN ($20\\%$) | $280$ | $320$ | $360$ |
| 6. **Dòng tiền bản quyền sau thuế ($CF_t$)** | **$1.120$** | **$1.280$** | **$1.440$** |
| 7. Hệ số chiết khấu $(1 + 0{,}15)^{-t}$ | $0{,}869565$ | $0{,}756144$ | $0{,}657516$ |
| 8. **Hiện giá từng năm ($PV_t$)** | **$973{,}91$** | **$967{,}86$** | **$946{,}82$** |

Tổng giá trị ước tính của nhãn hiệu:
$$V_{\\text{TSVH}} = 973{,}91 + 967{,}86 + 946{,}82 = 2.888{,}59\\text{ triệu đồng}$$`,
      refIds: ['cm-tsvh-so-sanh', 'ct-pv-annuity'],
      interactivePayload: null,
      sortOrder: 4,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
  ];

  return { topics, references, lessons, exercises };
}
