import { KbReference } from '../../../engines/knowledge/types';
import { SEED_STAMP, VALUATION_DOMAIN_ID } from './constants';

export function createFoundationReferencesSeed(): KbReference[] {
  return [
    // NGUYÊN LÝ (principle)
    {
      id: 'ref-nl-thay-the',
      domainId: VALUATION_DOMAIN_ID,
      code: 'nl-thay-the',
      refType: 'principle',
      docNumber: 'Nguyên lý TĐG (Thầy Vinh)',
      effectiveStatus: 'active',
      symbolNotation: 'HABU',
      title: '12 Nguyên tắc Thẩm định giá & Sử dụng tốt nhất – hiệu quả nhất (HABU)',
      summaryMd:
        '12 nguyên tắc chia 3 nhóm (**Tiềm năng** · **Sử dụng** · **Thị trường**) hội tụ vào **HABU** (4 tiêu chí: kỹ thuật/vật lý, pháp lý, tài chính, giá trị tối đa). Nền tảng trực tiếp của 3 cách tiếp cận.',
      contentMd: `### Hệ thống 12 Nguyên tắc theo 3 nhóm
1. **Nhóm POTENTIAL (Tiềm năng):** *Hữu dụng* · *Thay thế* (không trả cao hơn chi phí tạo tài sản tương đương) · *Dự kiến lợi ích tương lai*.
2. **Nhóm USING (Sử dụng):** *Đóng góp* (giá trị bộ phận đo bằng phần đóng góp/mất đi) · *Cân bằng* · *Tuân thủ* · *Năng suất còn lại*.
3. **Nhóm MARKET (Thị trường):** *Cung–cầu* · *Cạnh tranh* · *Phù hợp* · *Thay đổi*.
4. **Nguyên tắc tổng hợp — HABU (Sử dụng tốt nhất và có hiệu quả nhất):** Thỏa đồng thời 4 điều kiện (hợp pháp, khả thi vật lý–kỹ thuật, khả thi tài chính, tạo giá trị cao nhất). Theo [[tt31-thu-thap-thong-tin]], phân tích HBU **chỉ bắt buộc với Bất động sản**.`,
      relatedRefCodes: ['tt32-chi-phi', 'tt30-co-so-gia-tri', 'tt31-thu-thap-thong-tin', 'nl-hinh-thanh-gia'],
      tags: ['nguyen-ly', 'hbu', 'nen-tang-nguyen-ly'],
      sortOrder: 20,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-nl-hinh-thanh-gia',
      domainId: VALUATION_DOMAIN_ID,
      code: 'nl-hinh-thanh-gia',
      refType: 'principle',
      docNumber: 'Hình thành giá cả TT (Cô Hạnh)',
      effectiveStatus: 'active',
      symbolNotation: 'S, D, K',
      title: 'Lý thuyết Giá trị, Quy luật Cung–Cầu & Di chuyển vs Dịch chuyển',
      summaryMd:
        '3 trường phái giá trị (Cung/Lao động · Cầu/Hữu dụng biên · Tổng hợp Cung–Cầu của A. Marshall). **Giá chính hàng hóa đổi** → *di chuyển dọc đường cầu/cung*; **yếu tố ngoại sinh đổi** → *dịch chuyển cả đường*.',
      contentMd: `### 1. Tổng hợp 3 trường phái giá trị & 5 quy luật
- **Phía Cung (Lao động):** W. Petty, A. Smith (LĐ trung bình xã hội), D. Ricardo (điều kiện SX xấu nhất), K. Marx (thống nhất GTSD & GT, $M_n = \\frac{P\\cdot Q}{V}$).
- **Phía Cầu (Hữu dụng biên):** J.B. Say, Trường phái Viên (C. Menger — 4 tính chất sản phẩm kinh tế).
- **Tổng hợp (A. Marshall):** Giá cân bằng tại giao điểm Cung–Cầu + Độ co giãn $K$.
- **5 quy luật chi phối giá cả:** Giá trị; Cạnh tranh; Cung–cầu; Lưu thông tiền tệ; Quy luật kinh tế & quản lý Nhà nước.

### 2. Di chuyển dọc vs Dịch chuyển đường Cung – Cầu
- **Di chuyển dọc (thay đổi lượng cầu/lượng cung):** Chỉ do **giá của chính hàng hóa đó** thay đổi.
- **Dịch chuyển đường cầu (nhân tố ngoại sinh):** Thu nhập, giá hàng hóa thay thế/bổ sung, kỳ vọng, thị hiếu, quy mô thị trường.
- **Dịch chuyển đường cung (nhân tố ngoại sinh):** Công nghệ, giá đầu vào, kỳ vọng NSX, thuế & quy định Chính phủ.`,
      relatedRefCodes: ['nl-doc-quyen-phan-biet-gia', 'ct-gia-thanh-hoa-von', 'nl-thay-the'],
      tags: ['nguyen-ly', 'hinh-thanh-gia', 'nen-tang-nguyen-ly'],
      sortOrder: 21,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-nl-doc-quyen-phan-biet-gia',
      domainId: VALUATION_DOMAIN_ID,
      code: 'nl-doc-quyen-phan-biet-gia',
      refType: 'principle',
      docNumber: 'Hình thành giá cả TT (Cô Hạnh)',
      effectiveStatus: 'active',
      symbolNotation: 'Cấp 1-2-3',
      title: 'Cấu trúc thị trường độc quyền & Chiến lược phân biệt giá 3 cấp',
      summaryMd:
        'Phân biệt giá **Cấp 1** (theo giá sẵn lòng trả từng KH), **Cấp 2** (theo bậc sản lượng — VD điện sinh hoạt 6 bậc), **Cấp 3** (theo nhóm KH có độ co giãn cầu khác nhau: co giãn thấp → giá cao).',
      contentMd: `### Điều kiện & Cơ chế Phân biệt giá (Price Discrimination)
| Cấp | Tiêu chí phân biệt | Ví dụ thực tiễn (Slide Cô Hạnh) |
| :--- | :--- | :--- |
| **Cấp 1** | Mức sẵn lòng trả tối đa của **từng khách hàng** | Đấu giá, đàm phán dịch vụ riêng lẻ |
| **Cấp 2** | Theo **khối lượng/bậc sản lượng** tiêu thụ | Giá bán lẻ điện sinh hoạt 6 bậc (1.678–2.927 đ/kWh) |
| **Cấp 3** | Theo **nhóm khách hàng** tách biệt có độ co giãn $K$ khác nhau | Giá điện SX theo giờ cao/bình thường/thấp điểm; giá nước TP.HCM |

> [!NOTE] Điều kiện thực hiện Phân biệt giá cấp 3: (1) Thị trường phân khúc được theo độ co giãn cầu; (2) Các phân khúc tách biệt / tiêu dùng tại chỗ, không bán sang tay được. Nhóm cầu **ít co giãn** ($K < 1$) chịu **giá cao**; nhóm **co giãn nhiều** ($K > 1$) hưởng **giá thấp**.`,
      relatedRefCodes: ['nl-hinh-thanh-gia', 'ct-gia-thanh-hoa-von'],
      tags: ['nguyen-ly', 'doc-quyen', 'nen-tang-nguyen-ly'],
      sortOrder: 22,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },

    // CÔNG THỨC (formula)
    {
      id: 'ref-ct-hao-mon-tuoi-doi',
      domainId: VALUATION_DOMAIN_ID,
      code: 'ct-hao-mon-tuoi-doi',
      refType: 'formula',
      docNumber: 'TT 32/2024 & Bài giảng MTB',
      effectiveStatus: 'active',
      symbolNotation: 'H%',
      title: 'Công thức Hao mòn: Tuổi đời, Tỷ lệ sử dụng & Kết cấu chính',
      summaryMd:
        '$$H(\\%) = \\frac{T_{\\text{hq}}}{T_{\\text{kt}}} \\times 100\\% = \\frac{T_{\\text{hq}}}{T_{\\text{hq}} + T_{\\text{cl}}} \\times 100\\% \\qquad ; \\qquad H = \\frac{\\sum H_i T_i}{\\sum T_i}$$',
      contentMd: `### Bộ 3 kỹ thuật tính hao mòn vật lý & tổng hợp ([[tt32-chi-phi]])
1. **Kỹ thuật Tuổi đời:** Tử số bắt buộc là **Tuổi đời hiệu quả ($T_{\\text{hq}}$)** (phụ thuộc bảo dưỡng/sửa chữa lớn, có thể khác tuổi đời thực tế), mẫu số là **Tuổi đời kinh tế ($T_{\\text{kt}} = T_{\\text{hq}} + T_{\\text{cl}}$)**.
2. **PP Tỷ lệ sử dụng (Máy thiết bị):** $H_{\\text{VL}} = \\frac{\\text{Mức độ đã sử dụng}}{\\text{Mức độ sử dụng thiết kế}} \\times 100\\%$.
3. **PP Chuyên gia / Kết cấu chính:** $H = \\frac{\\sum_{i=1}^n H_i \\cdot T_i}{\\sum_{i=1}^n T_i}$ (tỷ lệ hao mòn bình quân gia quyền theo tỷ trọng giá trị từng kết cấu).
4. **Chiết trừ Hao mòn ngoại biên:** $H_{\\text{ngoại biên}} = H_{\\text{tổng}} - (H_{\\text{vật lý}} + H_{\\text{chức năng}})$.

> [!WARNING] Bẫy đề thi hay gặp: Đề cho cả *Tuổi đời thực tế* và *Tuổi đời hiệu quả* — luôn dùng **Tuổi đời hiệu quả ($T_{\\text{hq}}$)** trên tử số!`,
      relatedRefCodes: ['tt32-chi-phi', 'ct-mtb-chi-phi-hao-mon'],
      tags: ['cong-thuc', 'hao-mon', 'chi-phi', 'nen-tang-toan-tai-chinh', 'bds', 'may-thiet-bi'],
      sortOrder: 23,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-ct-pv-annuity',
      domainId: VALUATION_DOMAIN_ID,
      code: 'ct-pv-annuity',
      refType: 'formula',
      docNumber: 'Toán tài chính (Thầy Vinh)',
      effectiveStatus: 'active',
      symbolNotation: 'PV, FV, PMT',
      title: '5 Công thức Toán tài chính nền tảng, Vốn hóa trực tiếp & Gordon',
      summaryMd:
        '$$PV = PMT \\times \\frac{1 - (1+r)^{-n}}{r} \\qquad ; \\qquad V_0 = \\frac{NOI_1}{R} \\qquad ; \\qquad V_0 = \\frac{CF_1}{r - g}$$',
      contentMd: `### Hệ thống công thức Toán ứng dụng trong TĐG
1. **Lãi đơn ($n \\le 12$ tháng, điều chỉnh thời gian ngắn hạn):** $V_n = V_0(1 + n \\cdot i)$.
2. **Lãi kép:** $V_n = V_0(1 + i)^n$ và **Hiện giá khoản đơn:** $PV = FV_n(1 + i)^{-n}$.
3. **Giá trị tương lai chuỗi đều cuối kỳ:** $FV = PMT \\times \\frac{(1+r)^n - 1}{r}$ *(đầu kỳ nhân thêm $(1+r)$)*.
4. **Hiện giá chuỗi đều cuối kỳ:** $PV = PMT \\times \\frac{1 - (1+r)^{-n}}{r}$ *(đầu kỳ nhân thêm $(1+r)$)*.
5. **Lãi suất hiệu dụng năm (EAR):** $r_{\\text{hiệu dụng}} = \\left(1 + \\frac{r_{\\text{năm}}}{m}\\right)^m - 1$.
6. **Mô hình Vốn hóa & Tăng trưởng vĩnh viễn (Gordon, $r>g$):** $V_0 = \\frac{NOI_1}{R}$ và $V_0 = \\frac{CF_1}{r - g}$.`,
      relatedRefCodes: ['ky-hieu-io-vo-re', 'tt32-thu-nhap'],
      tags: ['toan-tai-chinh', 'pv', 'annuity', 'thu-nhap', 'nen-tang-toan-tai-chinh'],
      sortOrder: 24,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-ct-gia-thanh-hoa-von',
      domainId: VALUATION_DOMAIN_ID,
      code: 'ct-gia-thanh-hoa-von',
      refType: 'formula',
      docNumber: 'Hình thành giá & TT 45/2013',
      effectiveStatus: 'active',
      symbolNotation: 'Q_BEP, P, MC',
      title: 'Công thức Định giá cộng lãi, Sản lượng hòa vốn (BEP) & Khấu hao nhanh',
      summaryMd:
        '$$P = GT(1+t_{\\text{GT}}) = \\frac{GT}{1 - t_{\\text{bán}}} \\qquad ; \\qquad Q_{\\text{hòa vốn}} = \\frac{FC}{P - AVC} \\qquad ; \\qquad Q_{\\text{mục tiêu}} = \\frac{FC + ROI}{P - AVC}$$',
      contentMd: `### 1. Chi phí, Giá thành & Độ co giãn
- **Độ co giãn cầu theo giá:** $K = \\frac{\\%\\Delta Q_d}{\\%\\Delta P}$ ($K>1$: co giãn nhiều; $K<1$: co giãn ít).
- **Chi phí biên:** $MC_1 = TC_1 - TC_0 = TVC_1 - TVC_0$.
- **Tổng giá thành SP:** $\\text{SPDD đầu kỳ} + \\text{Tổng CP SX phát sinh} - \\text{SPDD cuối kỳ}$.

### 2. Định giá cộng lãi & Điểm hòa vốn
- **Cộng lãi trên giá thành:** $P = GT(1 + t_{\\text{GT}})$ | **Trên giá bán:** $P = \\frac{GT}{1 - t_{\\text{bán}}}$.
- **Hòa vốn & Lợi nhuận mục tiêu:** $Q_{\\text{hòa vốn}} = \\frac{FC}{P - AVC}$, với lợi nhuận mục tiêu $ROI = t \\times V \\Rightarrow Q_{\\text{mục tiêu}} = \\frac{FC + ROI}{P - AVC}$.
- **Khấu hao số dư giảm dần có điều chỉnh (TT 45/2013/TT-BTC):** Hệ số điều chỉnh $1{,}5$ ($t \\le 4$ năm) và $2{,}0$ ($t > 4$ năm); những năm cuối khi mức khấu hao theo số dư giảm dần nhỏ hơn mức chia đều giá trị còn lại thì chuyển sang khấu hao đường thẳng.`,
      relatedRefCodes: ['nl-hinh-thanh-gia', 'nl-doc-quyen-phan-biet-gia'],
      tags: ['toan-tai-chinh', 'hoa-von', 'gia-thanh', 'nen-tang-toan-tai-chinh'],
      sortOrder: 25,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-ct-tdg-dn-fcff-wacc',
      domainId: VALUATION_DOMAIN_ID,
      code: 'ct-tdg-dn-fcff-wacc',
      refType: 'formula',
      docNumber: '36/2024/TT-BTC',
      effectiveStatus: 'active',
      symbolNotation: 'FCFF, WACC, β',
      title: 'Bộ công thức TĐG Doanh nghiệp: EV, FCFF, FCFE, WACC & Hamada Beta',
      summaryMd:
        '$$FCFF = EBIT(1-t) + KH - CapEx - \\Delta NWC \\qquad ; \\qquad WACC = R_d(1-t)F_d + R_e F_e$$',
      contentMd: `### 1. Chuyển đổi Giá trị Doanh nghiệp (EV) ↔ Vốn chủ sở hữu (VCSH)
$$EV = \\text{Vốn hóa CP thường} + \\text{Nợ có CPSDV} + \\text{CP ưu đãi} + \\text{Lợi ích CĐKKS} - \\text{TS phi HĐ}$$
$$\\text{VCSH}_{\\text{FCFF}} = V_0(\\text{FCFF}) + \\text{TS phi HĐ} - \\text{Nợ có CPSDV} - \\text{Nợ liên quan TS phi HĐ (nếu có)}$$

### 2. Dòng tiền FCFE & 3 phương pháp tính $R_e$
- **FCFE:** $FCFE = \\text{LNST} + KH - CapEx - \\Delta NWC - \\text{Trả nợ gốc} + \\text{Vay mới}$.
- **CAPM nội địa VN (TPCP 10 năm, VN-INDEX $\\ge 5$ năm):** $R_e = R_f + \\beta_L \\times MRP$, với công thức Hamada điều chỉnh đòn bẩy:
  $$\\beta_U = \\frac{\\beta_L}{1 + \\frac{D}{E}(1-t)} \\qquad ; \\qquad \\beta_{L,\\text{TĐG}} = \\beta_{U,\\text{bq}} \\times \\left(1 + \\frac{D}{E}(1-t)\\right)$$
- **CAPM Hoa Kỳ:** $R_e = R_{f\\text{HK}} + \\beta_L \\times MRP_{\\text{HK}} + \\text{Country Risk} + \\text{FX Risk}$.
- **Build-up:** $R_e = R_f + R_p$.`,
      relatedRefCodes: ['tt36-tdg-doanh-nghiep', 'ky-hieu-dn-tsvh', 'ct-pv-annuity'],
      tags: ['cong-thuc', 'doanh-nghiep', 'wacc', 'fcff', 'nen-tang-toan-tai-chinh', 'ts-doanh-nghiep'],
      sortOrder: 26,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-ct-tdg-tsvh-thu-nhap',
      domainId: VALUATION_DOMAIN_ID,
      code: 'ct-tdg-tsvh-thu-nhap',
      refType: 'formula',
      docNumber: 'TT 37/2024 & IVS 210',
      effectiveStatus: 'active',
      symbolNotation: 'MEEM, CAC, TAB',
      title: 'Bộ công thức TĐG Tài sản vô hình: Royalty, Lợi nhuận vượt trội, MEEM & Greenfield',
      summaryMd:
        '$$V_{\\text{Royalty}} = \\sum_{t=1}^n \\frac{(\\text{DT}_t \\cdot r - \\text{CP duy trì}_t)(1-T)}{(1+k)^t} + TAB \\qquad ; \\qquad V_{\\text{MEEM}} = \\sum_{t=1}^n \\frac{\\text{LN}_t - \\text{CAC}_t}{(1+k)^t} + TAB$$',
      contentMd: `### 5 Mô hình định lượng TSVH theo TT 37/2024 & IVS 210
1. **Tiền sử dụng TSVH (Relief-from-Royalty):** Cơ sở tính là Doanh thu (hoặc EBIT) $\\times$ tỷ lệ bản quyền $r_{\\text{royalty}}$, trừ chi phí duy trì và thuế TNDN.
2. **Lợi nhuận vượt trội (With-and-Without):** $V = \\sum \\frac{CF_{\\text{có TSVH}, t} - CF_{\\text{không TSVH}, t}}{(1+k)^t} + TAB$.
3. **Thu nhập tăng thêm (MEEM / MPEEM):** Trừ đóng góp của tài sản phụ trợ **CAC** ($\\text{GTTT TS đóng góp} \\times \\text{Tỷ suất sinh lời hợp lý}$) và CapEx mới + cộng lại khấu hao TSCĐ đóng góp.
4. **Dòng tiền tăng thêm (Incremental Cash Flow):** $\\Delta CF_t = \\Delta \\text{DT}_t + \\text{CP tiết kiệm}_t - \\text{CP khai thác phát sinh}_t$.
5. **Greenfield:** Hiện tại hóa $FCF$ của doanh nghiệp giả định khởi tạo từ số 0 chỉ sở hữu TSVH đó.
- **Ràng buộc tỷ suất (TT 37):** Thường thỏa $WACC < k < IRR$.`,
      relatedRefCodes: ['cm-tsvh-so-sanh', 'ky-hieu-dn-tsvh', 'ct-pv-annuity'],
      tags: ['cong-thuc', 'tsvh', 'ban-quyen', 'nen-tang-toan-tai-chinh', 'ts-vo-hinh'],
      sortOrder: 27,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-ct-bds-thang-du',
      domainId: VALUATION_DOMAIN_ID,
      code: 'ct-bds-thang-du',
      refType: 'formula',
      docNumber: '42/2024/TT-BTC',
      effectiveStatus: 'active',
      symbolNotation: 'DT, CP, V',
      title: 'Công thức Phương pháp Thặng dư Bất động sản (TT 42/2024)',
      summaryMd:
        'Trong **01 năm**: $V = DT - CP$. Nhiều năm: $$V = \\sum_{t=1}^{n} \\frac{DT_t - CP_t}{(1+r)^t}$$',
      contentMd: `### Quy tắc tính Doanh thu phát triển (DT) & Chi phí phát triển (CP)
- **Trong cùng 01 năm:** $V = DT - CP$ (tính theo mặt bằng giá tại thời điểm TĐG).
- **Nhiều năm:** Chiết khấu chênh lệch $(DT_t - CP_t)$ từng năm về hiện tại bằng tỷ suất $r$ (theo TT 32 hoặc lãi suất cho vay trung hạn bình quân VNĐ tại NHTM Nhà nước nắm $>50\\%$ vốn điều lệ trên địa bàn cấp tỉnh).
- **Quy tắc tính Lợi nhuận NĐT:** Nhân tỷ lệ LN trung bình (từ $\\ge 3$ dự án hoặc $\\ge 3$ DN BĐS tương tự) với Tổng chi phí gồm giá trị TS đầu tư ban đầu **nhưng KHÔNG gồm chi phí tài chính**.
- **Lưu ý loại trừ:** **KHÔNG** tính chi phí bồi thường, giải phóng mặt bằng vào $CP$.`,
      relatedRefCodes: ['tt42-tdg-bds', 'ct-pv-annuity'],
      tags: ['cong-thuc', 'bds', 'thang-du', 'nen-tang-toan-tai-chinh', 'ts-bds'],
      sortOrder: 28,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-ct-mtb-chi-phi-hao-mon',
      domainId: VALUATION_DOMAIN_ID,
      code: 'ct-mtb-chi-phi-hao-mon',
      refType: 'formula',
      docNumber: 'Bài giảng MTB (Thầy Nguyên)',
      effectiveStatus: 'active',
      symbolNotation: 'IRR, V_n',
      title: 'Công thức TĐG Máy thiết bị: Tổng cộng, Chiết trừ hao mòn & Nội suy IRR',
      summaryMd:
        '$$V_{\\text{Tổng cộng}} = \\sum_{i=1}^n V_i \\qquad ; \\qquad IRR = r_1 + (V_1 - V_0) \\times \\left|\\frac{r_1 - r_2}{V_1 - V_2}\\right|$$',
      contentMd: `### Công thức chuyên biệt từ bài giảng Máy & Thiết bị
1. **PP Chi phí tái tạo / thay thế:** $V = C_{\\text{mới}} - D_{\\text{tổng}}$ (với $C_{\\text{mới}}$ gồm giá thiết bị, vận chuyển, lắp đặt, chạy thử, thuế không hoàn lại, lợi nhuận NSX/NĐT).
2. **PP Tổng cộng (Dây chuyền / nhà máy):** $V = \\sum_{i=1}^n V_i$ (cộng từng hạng mục/bộ phận cấu thành).
3. **Ước tính $r$ bằng nội suy IRR từ máy tương tự (Hộp 5.8):** Chọn $r_1, r_2$ sao cho $V_1 > V_0 > V_2$ rồi nội suy tuyến tính $IRR = r_1 + (V_1 - V_0) \\times \\left|\\frac{r_1 - r_2}{V_1 - V_2}\\right|$.
4. **Hao mòn ngoại biên bằng chiết trừ:** $H_{\\text{ngoại biên}} = H_{\\text{tổng}} - (H_{\\text{vật lý}} + H_{\\text{chức năng}})$.`,
      relatedRefCodes: ['ct-hao-mon-tuoi-doi', 'tt32-chi-phi', 'tt32-thu-nhap'],
      tags: ['cong-thuc', 'may-thiet-bi', 'hao-mon', 'nen-tang-toan-tai-chinh', 'ts-may-thiet-bi'],
      sortOrder: 29,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },

    // KÝ HIỆU (symbol)
    {
      id: 'ref-ky-hieu-io-vo-re',
      domainId: VALUATION_DOMAIN_ID,
      code: 'ky-hieu-io-vo-re',
      refType: 'symbol',
      docNumber: 'Ký hiệu TĐG BĐS',
      effectiveStatus: 'active',
      symbolNotation: 'IO, VO, R_e, R_L, R_B',
      title: 'Bộ ký hiệu Thu nhập & Tỷ suất vốn hóa Bất động sản (PGI, EGI, IO, VO, Re, RL, RB)',
      summaryMd:
        '$PGI$: Tổng TN tiềm năng · $EGI$: TN hiệu quả · $IO/NOI$: TN hoạt động thuần · $VO$: Giá trị TS · $R_e$: Tỷ suất sinh lời VCSH · $R_L, R_B$: Tỷ suất vốn hóa Đất & Công trình.',
      contentMd: `| Ký hiệu | Ý nghĩa chuẩn trong Thẩm định giá | Quan hệ công thức |
| :--- | :--- | :--- |
| **$PGI, EGI$** | Tổng thu nhập tiềm năng ($100\\%$ công suất) & Thu nhập hiệu quả (sau trừ thất thu trống/nợ xấu) | $EGI = PGI - \\text{Thất thu} + \\text{Thu khác}$ |
| **$IO$ ($NOI$)** | Thu nhập hoạt động thuần hàng năm (không gồm khấu hao & lãi vay) | $IO = EGI - OE$ |
| **$VO$ ($V_0$)** | Giá trị ước tính của tài sản thẩm định tại thời điểm hiện tại | $VO = \\frac{IO}{R_0}$ |
| **$R_e$ ($Y_E$)** | Tỷ suất sinh lời yêu cầu trên vốn chủ sở hữu | Dùng trong nhóm đầu tư vốn–nợ & CAPM |
| **$R_L, R_B$** | Tỷ suất vốn hóa riêng của Đất ($Land$) và Công trình ($Building$) | $R_0 = w_L R_L + w_B R_B$ |`,
      relatedRefCodes: ['ct-pv-annuity', 'tt32-thu-nhap'],
      tags: ['ky-hieu', 'von-hoa', 'bds', 'nen-tang-toan-tai-chinh'],
      sortOrder: 30,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-ky-hieu-dn-tsvh',
      domainId: VALUATION_DOMAIN_ID,
      code: 'ky-hieu-dn-tsvh',
      refType: 'symbol',
      docNumber: 'Ký hiệu TĐG DN & TSVH',
      effectiveStatus: 'active',
      symbolNotation: 'EV, FCFF, TAB, CAC',
      title: 'Bộ ký hiệu Doanh nghiệp & Tài sản vô hình (EV, FCFF, FCFE, β, TAB, CAC)',
      summaryMd:
        '$EV$: Giá trị doanh nghiệp · $FCFF/FCFE$: Dòng tiền tự do DN/VCSH · $\\beta_U, \\beta_L$: Beta không/có đòn bẩy · $TAB$: Lợi ích thuế khấu hao · $CAC$: Phí đóng góp tài sản phụ trợ.',
      contentMd: `| Ký hiệu | Thuật ngữ chuẩn | Ghi chú sử dụng |
| :--- | :--- | :--- |
| **$EV$** | Enterprise Value (Giá trị doanh nghiệp) | Chiết khấu $FCFF$ bằng $WACC$ hoặc bội số $EV/EBITDA$ |
| **$FCFF / FCFE$** | Free Cash Flow to Firm / to Equity | Dự báo tối thiểu **03 năm** (TT 36) |
| **$\\beta_U, \\beta_L$** | Beta không đòn bẩy / Có đòn bẩy | Chuyển đổi qua công thức Hamada ([[ct-tdg-dn-fcff-wacc]]) |
| **$MRP$** | Market Risk Premium (Phần bù rủi ro thị trường) | Thống kê theo tháng trên VN-INDEX $\\ge 5$ năm |
| **$TAB$** | Tax Amortization Benefit | Miễn tính nếu không ghi nhận TSCĐVH hoặc được miễn thuế TNDN |
| **$CAC$** | Contributory Asset Charges | Khoản đóng góp của TS phụ trợ trong PP MEEM (TT 37) |`,
      relatedRefCodes: ['ct-tdg-dn-fcff-wacc', 'ct-tdg-tsvh-thu-nhap'],
      tags: ['ky-hieu', 'doanh-nghiep', 'tsvh', 'nen-tang-toan-tai-chinh'],
      sortOrder: 31,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
  ];
}
