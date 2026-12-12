import { KbReference } from '../../../engines/knowledge/types';
import { SEED_STAMP, VALUATION_DOMAIN_ID } from './constants';

export function createLawStandardsRefsSeed(): KbReference[] {
  return [
    {
      id: 'ref-tt32-thi-truong',
      domainId: VALUATION_DOMAIN_ID,
      code: 'tt32-thi-truong',
      refType: 'standard',
      docNumber: '32/2024/TT-BTC',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'TT 32/2024 — Cách tiếp cận từ Thị trường (≥3 TSSS, ≤24 tháng, khống chế ≤15%)',
      summaryMd:
        'Hiệu lực **01/07/2024** (bãi bỏ TT 126/2015). PP So sánh cần **≥ 03 TSSS** giao dịch/chào $\\le$ **24 tháng**. Điều chỉnh: **định lượng trước, định tính sau; pháp lý trước, KT–KT sau; số tiền trước, % sau**. Mức giá chỉ dẫn lệch giá trung bình **$\\le 15\\%$**.',
      contentMd: `### Quy tắc cốt lõi của Cách tiếp cận Thị trường
- **3 phương pháp:** PP So sánh; PP Tỷ số bình quân & PP Giá giao dịch *(2 PP sau chỉ dùng cho Doanh nghiệp theo [[tt36-tdg-doanh-nghiep]])*.
- **Ngưỡng dữ liệu:** Tối thiểu **03 TSSS** gần nhất không quá **24 tháng** tính đến thời điểm TĐG (cần điều chỉnh về thời điểm TĐG trước nếu có biến động giá).
- **Nguyên tắc điều chỉnh:** Lấy **Tài sản TĐG làm chuẩn** (TSTĐG kém hơn → điều chỉnh **giảm (-)** giá TSSS; vượt trội hơn → điều chỉnh **tăng (+)**).
- **Khống chế & Chốt giá (Điều 8 & 10):** Mỗi mức giá chỉ dẫn chênh lệch so với trung bình các mức giá chỉ dẫn **không quá 15%**. Chọn giá trị cuối cùng ưu tiên: (1) Tổng ĐC gộp nhỏ nhất, (2) Số lần ĐC ít nhất, (3) Biên độ ĐC 1 yếu tố nhỏ nhất, (4) Tổng ĐC thuần nhỏ nhất.`,
      relatedRefCodes: ['tt32-chi-phi', 'tt32-thu-nhap', 'tt42-tdg-bds', 'tt36-tdg-doanh-nghiep'],
      tags: ['tt32', 'thi-truong', 'so-sanh', 'luat-quy-trinh', 'bds', 'may-thiet-bi'],
      sortOrder: 6,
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
      title: 'TT 32/2024 — Cách tiếp cận từ Chi phí (Tái tạo, Thay thế, Tổng cộng & Hao mòn)',
      summaryMd:
        '$$V = C_{\\text{mới}} - D_{\\text{tổng}}$$\nGồm PP Chi phí thay thế, Chi phí tái tạo và PP Tổng cộng ($V=\\sum V_i$). Xác định hao mòn theo 3 kỹ thuật: So sánh (**≥2 TS, ≤1 năm**), Tuổi đời ([[ct-hao-mon-tuoi-doi]]) và Tổng cộng.',
      contentMd: `### 1. Phân biệt Chi phí tái tạo vs Chi phí thay thế
| Tiêu chí | Chi phí tái tạo (Reproduction) | Chi phí thay thế (Replacement) |
| :--- | :--- | :--- |
| **Bản chất** | Tạo bản sao **y hệt** tài sản TĐG khi mới 100%. | Tạo tài sản mới **công năng tương đương** bằng công nghệ, vật liệu hiện đại. |
| **Hao mòn chức năng** | Trừ toàn bộ hao mòn (gồm cả HM chức năng do thiết kế cũ). | Không trừ phần HM chức năng đã loại bỏ sẵn trong chi phí thay thế. |

### 2. Lợi nhuận NSX/NĐT & 3 kỹ thuật hao mòn (Điều 9–12)
- **LN NSX/NĐT:** Bình quân $\\frac{\\text{LNTT}}{\\text{GVHB} + \\text{CPBH} + \\text{CPQLDN} + \\text{CPTC}}$ trong **$\\ge 3$ năm** của **$\\ge 3$ DN** theo BCTC kiểm toán.
- **3 kỹ thuật hao mòn:**
  1. *So sánh (Đ10):* $\\ge 2$ TS tương tự giao dịch/chào $\\le 1$ năm (BĐS phải trừ giá trị QSDĐ/quyền thuê đất).
  2. *Tuổi đời (Đ11):* $H(\\%) = \\frac{T_{\\text{hq}}}{T_{\\text{kt}}} \\times 100\\%$.
  3. *Tổng cộng (Đ12):*
     - **HM Vật lý (4 cách):** (a) Khả phục = CP sửa chữa − thu thanh lý; (b) Tỷ lệ sử dụng; (c) Tuổi đời vật lý ($T_{\\text{hq}}/T_{\\text{vật lý}}$); (d) Kết cấu chính ($H = \\frac{\\sum H_i T_i}{\\sum T_i}$).
     - **HM Chức năng:** Do CP vốn cao ($\\text{CP tái tạo} - \\text{CP thay thế}$) + do CP vận hành cao (hiện tại hóa chênh lệch CP vận hành **sau thuế TNDN** trong $T_{\\text{cl}}$).
     - **HM Ngoại biên:** Xác định sau HM vật lý & chức năng *(chỉ có yếu tố vị trí ở BĐS hoặc TSVH gắn BĐS)*.`,
      relatedRefCodes: ['ct-hao-mon-tuoi-doi', 'nl-thay-the', 'tt32-thi-truong', 'tt32-thu-nhap'],
      tags: ['tt32', 'chi-phi', 'hao-mon', 'luat-quy-trinh', 'bds', 'may-thiet-bi'],
      sortOrder: 7,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-tt32-thu-nhap',
      domainId: VALUATION_DOMAIN_ID,
      code: 'tt32-thu-nhap',
      refType: 'standard',
      docNumber: '32/2024/TT-BTC',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'TT 32/2024 — Cách tiếp cận từ Thu nhập (Vốn hóa trực tiếp & DCF)',
      summaryMd:
        '$$V = \\frac{I}{R} \\qquad ; \\qquad V = \\sum_{t=1}^{n} \\frac{CF_t}{(1+r)^t} + \\frac{V_n}{(1+r)^n}$$\nKhảo sát **≥ 03 TSSS** để dự báo thu nhập thuần $I$ và tỷ suất vốn hóa $R$. Đảm bảo nhất quán trước/sau thuế giữa dòng tiền và tỷ suất.',
      contentMd: `### 1. Hai phương pháp chung (ngoại trừ DN theo TT 36 & TSVH theo TT 37)
- **Vốn hóa trực tiếp:** $V = \\frac{I}{R}$ (áp dụng cho TS tạo thu nhập ổn định, lâu dài; **không dùng cho MMTB có tuổi đời hữu hạn**). Xác định $R$ bằng PP so sánh ($\\ge 3$ TSSS) hoặc phân tích vốn vay – vốn sở hữu.
- **Dòng tiền chiết khấu (DCF):** Dùng cho dòng tiền biến đổi; mô hình 1 giai đoạn đều hoặc 2 giai đoạn với giá trị cuối kỳ $V_n = \\frac{CF_{n+1}}{r}$ (ổn định) hoặc $V_n = \\frac{CF_{n+1}}{r-g}$ (tăng trưởng $g<r$).
- **Xác định $r$:** Thống kê tỷ suất sinh lời TS tương tự, **WACC** hoặc **CAPM** (chi tiết công thức tại [[ct-pv-annuity]]).`,
      relatedRefCodes: ['ct-pv-annuity', 'ky-hieu-io-vo-re', 'tt32-thi-truong', 'tt32-chi-phi'],
      tags: ['tt32', 'thu-nhap', 'von-hoa', 'dcf', 'luat-quy-trinh', 'bds', 'may-thiet-bi'],
      sortOrder: 8,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-tt36-tdg-doanh-nghiep',
      domainId: VALUATION_DOMAIN_ID,
      code: 'tt36-tdg-doanh-nghiep',
      refType: 'standard',
      docNumber: '36/2024/TT-BTC',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'TT 36/2024 — Chuẩn mực Thẩm định giá Doanh nghiệp (thay TT 28/2021)',
      summaryMd:
        'Hiệu lực **01/07/2024**. Phân tách TS hoạt động vs phi hoạt động. Gồm **PP Tỷ số bình quân** (≥3 DN, ≥3/6 tỷ số, 30 ngày niêm yết), **PP Giá giao dịch**, **PP Tài sản**, và **FCFF / FCFE / DDM** (dự báo **≥3 năm**; riêng **DDM không cộng tiền & TĐT**).',
      contentMd: `### Khung phương pháp theo Thông tư 36/2024/TT-BTC
1. **Tiếp cận Thị trường:**
   - **PP Tỷ số bình quân:** $\\ge 3$ DN so sánh ($\\le 1$ năm; niêm yết/UPCoM có giao dịch trong **30 ngày**), chọn **$\\ge 3$ trong 6 tỷ số** ($P/E, P/S, P/B, EV/EBITDA, EV/S, EV/EBIT$). Tăng trưởng tính theo LNST bình quân **3 năm**, EPS lấy **1 năm**.
   - **PP Giá giao dịch:** $\\ge 3$ giao dịch của chính DN ($\\le 1$ năm) hoặc giá 30 ngày trên sàn.
2. **Tiếp cận Chi phí — PP Tài sản (Đ14–17):** $\\text{VCSH} = (\\text{TSHH\\&TC} + \\text{TSVH}) - \\text{Nợ phải trả}$ (nợ lấy theo GTT nếu có chứng cứ, không thì theo GTSS).
   - *Đầu tư TC chưa có giao dịch (Đ15.2):* Nắm **100%** → TĐG toàn bộ DN; **50%–$<100\%$** → TĐG VCSH (hoặc dùng FCFE với $R_e=\\text{ROE}_{5\\text{ năm}}$, $P/B, P/E$ của $\\ge 3$ DN, hay tỷ lệ vốn $\\times$ VCSH kiểm toán); **$<50\%$** → Chương II hoặc 3 cách trên. *(Có giao dịch: chưa niêm yết cần $>50\\%$ VCSH $\\le 1$ năm; niêm yết cần 30 ngày)*.
   - *TSVH (Đ16):* PP1 (TSVH xác định theo TT 37 + TSVH không xác định: $r_{\\text{TSHH}} \\le WACC \\le r_{\\text{TSVH xác định}}$, $r_{\\text{TSVH không xác định}} \\ge R_e$); PP2 (vốn hóa toàn bộ lợi nhuận TSVH với $r \\ge R_e$).
3. **Tiếp cận Thu nhập (dự báo $\\ge 3$ năm):** **FCFF** (chiết khấu bằng WACC), **FCFE** & **DDM** (chiết khấu bằng $R_e$ theo CAPM VN / CAPM HK / Build-up). *Bẫy thi:* **DDM không cộng TS phi hoạt động là tiền mặt & tương đương tiền**. Tổng hợp $\\ge 2$ PP dùng **bình quân có trọng số**.`,
      relatedRefCodes: ['ct-tdg-dn-fcff-wacc', 'ky-hieu-dn-tsvh', 'cm-tsvh-so-sanh'],
      tags: ['tt36', 'doanh-nghiep', 'ts-doanh-nghiep', 'luat-quy-trinh'],
      sortOrder: 11,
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
      title: 'TT 37/2024 — Chuẩn mực TĐG Tài sản vô hình (thay TT 06/2014)',
      summaryMd:
        'Hiệu lực **01/07/2024**. Áp dụng cho **TSVH xác định được** (3 điều kiện) thuộc **4 nhóm**. Thu nhập gồm: **PP Tiền sử dụng TSVH**, **PP Lợi nhuận vượt trội**, **PP Thu nhập tăng thêm (MEEM)** + **TAB** (trừ 2 TH miễn/không ghi nhận TSCĐVH).',
      contentMd: `### 1. Điều kiện nhận diện & 4 nhóm TSVH (Điều 1–4)
- **3 điều kiện TSVH xác định được:** (1) Có bằng chứng hữu hình về sự tồn tại; (2) Có khả năng tạo thu nhập; (3) Định lượng được bằng tiền. *(TSVH không xác định được → thẩm định theo [[tt36-tdg-doanh-nghiep]])*.
- **4 nhóm:** Tài sản trí tuệ & quyền SHTT; Quyền lợi ích kinh tế theo hợp đồng dân sự; Quan hệ phi hợp đồng (danh sách KH, CSDL...); TSVH khác.

### 2. Lưu ý trọng tâm khi thi TT 37
- **Tỷ suất chiết khấu $k$:** Thường $WACC < k < IRR$ (hoặc dùng $WACC$ nếu TSVH chiếm đa số giá trị DN).
- **Lợi ích thuế khấu hao (TAB):** **KHÔNG tính TAB** khi (a) TSVH không đủ ĐK ghi nhận là TSCĐVH hoặc (b) DN đang được **miễn thuế TNDN** tại & sau thời điểm TĐG.
- **PP So sánh:** Cần tối thiểu **03 TSSS** giao dịch trong không quá **24 tháng**.`,
      relatedRefCodes: ['ct-tdg-tsvh-thu-nhap', 'ct-pv-annuity', 'tt36-tdg-doanh-nghiep'],
      tags: ['tt37', 'tsvh', 'ts-vo-hinh', 'ban-quyen', 'luat-quy-trinh'],
      sortOrder: 12,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-tt42-tdg-bds',
      domainId: VALUATION_DOMAIN_ID,
      code: 'tt42-tdg-bds',
      refType: 'standard',
      docNumber: '42/2024/TT-BTC',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'TT 42/2024 — Chuẩn mực TĐG Bất động sản & PP Thặng dư (Hiệu lực 05/08/2024)',
      summaryMd:
        'Ban hành 20/06/2024, **hiệu lực 05/08/2024** *(bẫy thi: khác các TT 30–39 hiệu lực 01/07/2024)*, thay TT 145/2016. **Không** áp dụng định giá đất theo Luật Đất đai. Tập trung quy định **PP Thặng dư** (kết hợp cả 3 cách tiếp cận).',
      contentMd: `### Nội dung trọng tâm Thông tư 42/2024/TT-BTC
- **Phạm vi & Tiếp cận:** Các PP thuần túy (So sánh, Chi phí, Vốn hóa, DCF) thực hiện theo [[tt32-thi-truong]], [[tt32-chi-phi]], [[tt32-thu-nhap]]. TT 42 quy định chi tiết **Phương pháp Thặng dư** cho BĐS có tiềm năng phát triển.
- **5 bước PP Thặng dư:** Xác định HBU ([[tt31-thu-thap-thong-tin]]) → Giai đoạn dự báo $n$ ([[tt32-thu-nhap]]) → Tổng doanh thu phát triển $DT$ (**≥ 03 BĐS tương tự**) → Tổng chi phí phát triển $CP$ → Giá trị BĐS $V$.
- **Bẫy đề thi hay gặp:**
  1. **Chi phí bồi thường, giải phóng mặt bằng** **KHÔNG** được tính trong Tổng chi phí phát triển $CP$.
  2. **Lợi nhuận nhà đầu tư** tính trên tổng chi phí gồm giá trị tài sản ban đầu **nhưng KHÔNG gồm chi phí tài chính**.
  3. **Tỷ suất chiết khấu $r$:** Theo TT 32 hoặc **lãi suất cho vay trung hạn bình quân** VNĐ tại các NHTM Nhà nước nắm **$>50\\%$ vốn điều lệ** trên địa bàn cấp tỉnh.`,
      relatedRefCodes: ['ct-bds-thang-du', 'tt31-thu-thap-thong-tin', 'tt32-thi-truong', 'tt32-thu-nhap'],
      tags: ['tt42', 'bds', 'ts-bds', 'thu-nhap', 'chi-phi', 'luat-quy-trinh'],
      sortOrder: 15,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
  ];
}
