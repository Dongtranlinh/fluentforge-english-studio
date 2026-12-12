import { KbLesson } from '../../../engines/knowledge/types';
import { SEED_STAMP, VALUATION_DOMAIN_ID } from './constants';

export function createAssetLessonsSeed(): KbLesson[] {
  return [
    // 1. BẤT ĐỘNG SẢN (ts-bds)
    {
      id: 'val-les-bds-so-sanh',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-bds',
      approach: 'market',
      methodTag: 'so-sanh',
      title: 'Phương pháp So sánh trong Thẩm định giá Bất động sản (TT 32/2024)',
      summaryMd: 'Tối thiểu 03 TSSS không quá 24 tháng, thứ tự điều chỉnh chuẩn và nguyên tắc khống chế 15%.',
      contentMd: `### Quy trình & Quy tắc bắt buộc theo [[tt32-thi-truong]]
1. **Thu thập thông tin:** Ít nhất **03 BĐS so sánh** giao dịch thành công hoặc chào mua/bán công khai gần nhất, **không quá 24 tháng** tính đến thời điểm TĐG (ưu tiên cùng tỉnh; mở rộng ngoài tỉnh phải nêu lý do).
2. **Điều chỉnh thời gian trước:** Nếu có biến động giá giữa ngày giao dịch TSSS và thời điểm TĐG thì quy đổi về thời điểm TĐG trước.
3. **Thứ tự điều chỉnh:** Định lượng thành tiền trước, định tính sau; nhóm **pháp lý & tình trạng giao dịch trước**, nhóm **kinh tế–kỹ thuật sau**; trong mỗi nhóm điều chỉnh **số tiền tuyệt đối trước, % sau**. Lấy **BĐS thẩm định làm chuẩn**.
4. **Khống chế & Chốt giá:** Mức giá chỉ dẫn lệch trung bình **$\\le 15\\%$**; chọn giá cuối theo 4 tiêu chí (tổng ĐC gộp nhỏ nhất, số lần ĐC ít nhất, biên độ 1 yếu tố nhỏ nhất, tổng ĐC thuần nhỏ nhất).`,
      refIds: ['tt32-thi-truong', 'tt31-thu-thap-thong-tin', 'tt42-tdg-bds'],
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
      summaryMd: 'Tách riêng Giá trị quyền sử dụng đất (HBU) + Giá trị còn lại của công trình xây dựng trên đất.',
      contentMd: `### Công thức tổng quát cho Bất động sản có công trình trên đất
Theo [[tt32-chi-phi]], giá trị BĐS được xác định qua 3 bước:
$$V_{\\text{BĐS}} = V_{\\text{Đất}} + (C_{\\text{CTXD mới}} - D_{\\text{tổng}})$$

1. **Ước tính $V_{\\text{Đất}}$:** Coi thửa đất như đất trống đang ở trạng thái sử dụng tốt nhất và hiệu quả nhất ([[nl-thay-the]]), xác định bằng PP So sánh hoặc PP Thặng dư ([[tt42-tdg-bds]]).
2. **Ước tính $C_{\\text{CTXD mới}}$:** Gồm chi phí trực tiếp, chi phí gián tiếp và **lợi nhuận nhà đầu tư** (tính từ $\\ge 3$ DN trong $\\ge 3$ năm theo BCTC kiểm toán).
3. **Ước tính tổng hao mòn $D_{\\text{tổng}}$:** Dùng kỹ thuật So sánh ($\\ge 2$ TS $\\le 1$ năm), Tuổi đời ([[ct-hao-mon-tuoi-doi]]) hoặc Tổng cộng (lưu ý **hao mòn ngoại biên do vị trí chỉ có ở BĐS**).`,
      refIds: ['tt32-chi-phi', 'ct-hao-mon-tuoi-doi', 'nl-thay-the', 'tt42-tdg-bds'],
      sortOrder: 2,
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
      title: 'Phương pháp Vốn hóa trực tiếp & Kỹ thuật phần dư (Đất – Công trình)',
      summaryMd: 'Xác định thu nhập hoạt động thuần (NOI / IO) ổn định và tỷ suất vốn hóa R0.',
      contentMd: `### Trình tự tính Thu nhập hoạt động thuần ($IO / NOI$)
| Bước | Chỉ tiêu | Cách xác định |
| :--- | :--- | :--- |
| 1 | Tổng thu nhập tiềm năng ($PGI$) | $100\\%$ công suất cho thuê × Đơn giá thuê thị trường |
| 2 | $(-)$ Thất thu do trống & nợ khó đòi | Tỷ lệ trống thị trường × $PGI$ |
| 3 | $(+)$ Thu nhập phụ khác | Bãi giữ xe, biển quảng cáo... |
| 4 | **$= $ Thu nhập hiệu quả ($EGI$)** | $PGI - \\text{Thất thu} + \\text{Thu khác}$ |
| 5 | $(-)$ Chi phí vận hành ($OE$) | Quản lý, bảo trì, bảo hiểm, thuế đất *(Không gồm khấu hao & lãi vay)* |
| 6 | **$= $ Thu nhập hoạt động thuần ($IO$)** | $EGI - OE$ → Đưa vào [[ct-pv-annuity]] & [[ky-hieu-io-vo-re]] |`,
      refIds: ['ct-pv-annuity', 'ky-hieu-io-vo-re', 'tt32-thu-nhap'],
      sortOrder: 3,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-les-bds-thang-du',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-bds',
      approach: 'income',
      methodTag: 'thang-du',
      title: 'Phương pháp Thặng dư cho BĐS có tiềm năng phát triển (TT 42/2024/TT-BTC)',
      summaryMd: 'Áp dụng cho đất trống hoặc đất có công trình cần cải tạo/phá dỡ xây mới; kết hợp cả 3 cách tiếp cận và loại trừ chi phí GPMB.',
      contentMd: `### 5 Bước thực hiện theo [[tt42-tdg-bds]] (Hiệu lực 05/08/2024)
1. **Xác định HBU** theo [[tt31-thu-thap-thong-tin]] (loại trừ hoàn toàn trường hợp định giá đất theo Luật Đất đai).
2. **Xác định giai đoạn dự báo $n$** theo [[tt32-thu-nhap]].
3. **Ước tính Tổng doanh thu phát triển ($DT$):** Khảo sát **$\\ge 03$ BĐS tương tự** về giá bán/cho thuê, tiến độ tiêu thụ, tỷ lệ lấp đầy.
4. **Ước tính Tổng chi phí phát triển ($CP$):** CP xây dựng, tư vấn, dự phòng, bán hàng, thuế, **Lợi nhuận NĐT** (tính trên tổng chi phí gồm giá trị TS ban đầu **trừ chi phí tài chính**). **KHÔNG tính chi phí bồi thường, GPMB**.
5. **Xác định giá trị BĐS:** Dùng [[ct-bds-thang-du]] (1 năm: $V = DT - CP$; nhiều năm: chiết khấu $(DT_t - CP_t)$ theo $r$).`,
      refIds: ['tt42-tdg-bds', 'ct-bds-thang-du', 'tt31-thu-thap-thong-tin'],
      sortOrder: 4,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },

    // 2. MÁY & THIẾT BỊ (ts-may-thiet-bi)
    {
      id: 'val-les-mtb-tong-quan-so-sanh',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-may-thiet-bi',
      approach: 'market',
      methodTag: 'so-sanh',
      title: 'Đặc điểm MMTB (IVS 300), Khảo sát hiện trạng & Phương pháp So sánh (Thầy Nguyên)',
      summaryMd: 'Phân biệt Hệ thống – Máy – Thiết bị, 5 đặc trưng MMTB, miễn khảo sát máy mới (TT 31) và xử lý 3 tình huống PP So sánh.',
      contentMd: `### 1. Khái niệm & 5 đặc trưng quan trọng khi định giá MMTB
- **Phân biệt (IVS 300):** *Hệ thống MTB* (dây chuyền đồng bộ nhiều máy) · *Máy* (hoạt động độc lập) · *Thiết bị* (phụ trợ gắn kèm, định giá riêng dễ sai lệch).
- **5 đặc trưng:** (1) Di dời được (cần rõ giá tại xưởng hay đã gồm vận chuyển, lắp đặt); (2) Sản xuất hàng loạt (dùng Thị trường) vs đơn chiếc (dùng Chi phí); (3) **Tuổi đời hữu hạn → KHÔNG dùng PP Vốn hóa trực tiếp**; (4) Tuổi đời hiệu quả phụ thuộc bảo trì/sửa chữa lớn; (5) Xu hướng giảm giá do tiến bộ công nghệ.

### 2. PP So sánh trong 3 tình huống thực tế ([[tt32-thi-truong]], [[tt31-thu-thap-thong-tin]])
- **MTB mới dự kiến mua:** Miễn khảo sát hiện trạng nếu đủ thông số KT–KT trên tài liệu/nhãn mác và có máy giống hệt giao dịch (cần xác nhận bằng văn bản thông số với khách hàng).
- **MTB đã qua sử dụng:** Bắt buộc lập Biên bản khảo sát hiện trạng để đối chiếu pháp lý và ước tính hao mòn; thu thập $\\ge 03$ TSSS từ các đơn vị khác nhau ($\\le 24$ tháng, khống chế $15\\%$).
- **MTB mất/hủy hoại:** Nêu rõ hạn chế và lập giả thiết đặc biệt có văn bản đồng thuận.`,
      refIds: ['tt31-thu-thap-thong-tin', 'tt32-thi-truong'],
      sortOrder: 1,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-les-mtb-chi-phi-hao-mon',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-may-thiet-bi',
      approach: 'cost',
      methodTag: 'hao-mon',
      title: 'PP Chi phí tái tạo/thay thế, PP Tổng cộng & 3 Kỹ thuật Hao mòn MMTB',
      summaryMd: 'Phân biệt chi phí lịch sử – tái tạo – thay thế, tính hao mòn vật lý/chức năng/ngoại biên và định giá dây chuyền.',
      contentMd: `### 1. Thành phần Chi phí thay thế/tái tạo & PP Tổng cộng ([[tt32-chi-phi]], [[ct-mtb-chi-phi-hao-mon]])
- Chi phí mới 100% tại thời điểm TĐG bao gồm: nguyên vật liệu, chế tạo, thiết kế, vận chuyển, thuế không hoàn lại, lắp đặt, chạy thử và **lợi nhuận nhà SX/NĐT** (bình quân $\\ge 3$ năm của $\\ge 3$ DN).
- **PP Tổng cộng:** $V = \\sum_{i=1}^n V_i$, chuyên dùng cho dây chuyền nhà máy nhiều hạng mục hoặc lô thanh lý/mua sắm nhiều thiết bị.

### 2. Ba kỹ thuật xác định Hao mòn MMTB ([[ct-hao-mon-tuoi-doi]])
1. **Kỹ thuật So sánh:** $\\ge 02$ MTB tương tự giao dịch/chào $\\le 01$ năm → tính tỷ lệ hao mòn bình quân tham chiếu.
2. **Kỹ thuật Tuổi đời:** $H(\\%) = \\frac{T_{\\text{hq}}}{T_{\\text{kt}}} \\times 100\\%$ *(sửa chữa lớn giúp giảm tuổi đời hiệu quả nhỏ hơn tuổi đời thực tế)*.
3. **Kỹ thuật Tổng cộng ($H_{\\text{VL}} + H_{\\text{CN}} + H_{\\text{NB}}$):**
   - *HM Vật lý:* CP khắc phục (nếu khả phục) + PP Tỷ lệ sử dụng / Tuổi đời vật lý / Chuyên gia kết cấu chính ($H = \\frac{\\sum H_i T_i}{\\sum T_i}$).
   - *HM Chức năng:* Do CP vốn cao ($\\text{CP tái tạo} - \\text{CP thay thế}$) + do CP vận hành cao (hiện tại hóa chênh lệch CP vận hành **sau thuế TNDN** trong $T_{\\text{cl}}$).
   - *HM Ngoại biên:* Hiện tại hóa thu nhập mất đi hoặc chiết trừ $H_{\\text{tổng}} - (H_{\\text{VL}} + H_{\\text{CN}})$.`,
      refIds: ['tt32-chi-phi', 'ct-hao-mon-tuoi-doi', 'ct-mtb-chi-phi-hao-mon'],
      sortOrder: 2,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-les-mtb-thu-nhap',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-may-thiet-bi',
      approach: 'income',
      methodTag: 'thu-nhap',
      title: 'Phương pháp Dòng tiền chiết khấu (DCF) & Ước tính r cho Máy thiết bị',
      summaryMd: 'Xây dựng dòng tiền hữu hạn kèm giá trị thanh lý Vn và 3 cách xác định tỷ suất chiết khấu (nội suy IRR, WACC, CAPM).',
      contentMd: `### Ứng dụng Tiếp cận Thu nhập cho MMTB ([[tt32-thu-nhap]], [[ct-mtb-chi-phi-hao-mon]])
- **Lưu ý quan trọng:** Do tuổi đời kinh tế MMTB là hữu hạn, chỉ áp dụng **PP Dòng tiền chiết khấu (DCF)** với $V_n$ là **giá trị thu hồi/thanh lý** cuối kỳ dự báo; **không** dùng Vốn hóa trực tiếp vô hạn.
- **Tách bạch dòng tiền:** Phải tách phần thu nhập đóng góp của nhà xưởng, đất đai, nhân lực và vốn lưu động ra khỏi dòng tiền thuần $CF_t$ của dây chuyền/máy.
- **3 cách xác định tỷ suất chiết khấu $r$:** (1) Nội suy $IRR$ từ máy tương tự đang bán trên thị trường; (2) $WACC$; (3) Mô hình $CAPM$ ($R_i = R_f + \\beta_i(R_m - R_f)$).`,
      refIds: ['tt32-thu-nhap', 'ct-mtb-chi-phi-hao-mon', 'ct-pv-annuity'],
      sortOrder: 3,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },

    // 3. TÀI SẢN VÔ HÌNH (ts-vo-hinh)
    {
      id: 'val-les-tsvh-khai-niem-shtt',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-vo-hinh',
      approach: 'general',
      methodTag: 'tong-hop',
      title: 'Phân loại 4 nhóm TSVH (TT 37/2024) & Thời hạn bảo hộ theo Luật SHTT (Thầy Đức & Cô Mười)',
      summaryMd: '3 điều kiện nhận diện TSVH xác định được, 4 nhóm phân loại chuẩn, thời hạn bảo hộ SHTT và ước tính tuổi đời kinh tế còn lại.',
      contentMd: `### 1. Điều kiện nhận diện & 4 nhóm TSVH ([[cm-tsvh-so-sanh]])
- Thỏa **3 điều kiện**: (1) Bằng chứng hữu hình về tồn tại; (2) Có khả năng tạo thu nhập; (3) Định lượng được bằng tiền.
- **4 nhóm:** Tài sản trí tuệ & SHTT · Quyền lợi ích theo hợp đồng (License, Franchise, khai thác...) · Quan hệ phi hợp đồng (CSDL, danh sách KH...) · TSVH khác.

### 2. Thời hạn bảo hộ SHTT & Tuổi đời kinh tế còn lại
| Đối tượng SHTT | Thời hạn bảo hộ pháp lý | Lưu ý thẩm định tuổi đời kinh tế |
| :--- | :--- | :--- |
| **Sáng chế / GPHI** | **20 năm** / **10 năm** | Nếu công nghệ mới thay thế sớm hơn → lấy mốc ngắn hơn (VD: bảo hộ 5 năm nhưng 3 năm nữa lỗi thời → $T_{\\text{cl}} = 3$ năm). |
| **Kiểu dáng công nghiệp** | Tối đa **15 năm** (5 năm + gia hạn 2 lần) | Phụ thuộc vòng đời thiết kế thị trường. |
| **Nhãn hiệu** | **10 năm** (gia hạn nhiều lần) | Có thể coi tuổi đời rất dài / vô hạn nếu duy trì bảo hộ & đầu tư. |`,
      refIds: ['cm-tsvh-so-sanh'],
      sortOrder: 1,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-les-tsvh-thu-nhap-tt37',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-vo-hinh',
      approach: 'income',
      methodTag: 'loi-nhuan-sieu-ngach',
      title: 'Cách tiếp cận Thu nhập (TT 37/2024): Royalty, Lợi nhuận vượt trội, MEEM (CAC) & TAB',
      summaryMd: 'Quy trình 3 phương pháp thu nhập chuẩn TT 37, phân tích độ nhạy và 2 trường hợp không được cộng TAB.',
      contentMd: `### 1. Ba phương pháp thu nhập trọng tâm theo [[cm-tsvh-so-sanh]] & [[ct-tdg-tsvh-thu-nhap]]
1. **PP Tiền sử dụng TSVH (Relief-from-Royalty):** Hiện tại hóa dòng tiền bản quyền tiết kiệm sau thuế ($\\text{DT hoặc EBIT} \\times r_{\\text{royalty}} - \\text{CP duy trì}$) và phân tích độ nhạy 1 chiều / 2 chiều theo $(k, g)$.
2. **PP Lợi nhuận vượt trội (With-and-Without):** Chênh lệch $PV$ dòng tiền khi **có** và **không có** TSVH.
3. **PP Thu nhập tăng thêm (MEEM / MPEEM — 5 bước):** Dự báo DT → Tính LN ròng → Trừ đóng góp tài sản phụ trợ **CAC** ([[ky-hieu-dn-tsvh]]) → Điều chỉnh CapEx/Khấu hao TSCĐ đóng góp → Chiết khấu về hiện tại.

### 2. Ràng buộc $k$ và Quy tắc cộng TAB
- Tỷ suất chiết khấu $k$ của TSVH thường thỏa **$WACC < k < IRR$**.
- **Lợi ích thuế khấu hao (TAB):** **KHÔNG tính** khi (a) TSVH không đủ ĐK ghi nhận TSCĐVH hoặc (b) DN đang được **miễn thuế TNDN**.`,
      refIds: ['cm-tsvh-so-sanh', 'ct-tdg-tsvh-thu-nhap', 'ky-hieu-dn-tsvh'],
      sortOrder: 2,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-les-tsvh-ivs210-chi-phi',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-vo-hinh',
      approach: 'cost',
      methodTag: 'chi-phi-thay-the',
      title: 'PP Chi phí, PP Thị trường & 10 Phương pháp chuẩn quốc tế IVS 210 / WIPO (Thầy Đức)',
      summaryMd: 'Bổ sung Greenfield, Incremental Cash Flow, Giao dịch hướng dẫn (Multiple) và 7 nguồn CSDL TSVH quốc tế.',
      contentMd: `### 1. Mở rộng khung IVS 210 / WIPO (10 phương pháp)
- **Chi phí:** Tái tạo · Thay thế · Thay thế đã khấu hao ($V = C_{\\text{thay thế}} \\times (1 - d_{\\text{lỗi thời CN/công nghệ/TM hóa}})$). Lưu ý TSVH hầu như **không có hao mòn vật lý**.
- **Thị trường:** Giao dịch so sánh (1 giao dịch tương đồng) & Giao dịch hướng dẫn (Multiple trung bình điều chỉnh theo % khác biệt). Theo TT 37: cần $\\ge 03$ TSSS trong $\\le 24$ tháng.
- **Thu nhập mở rộng:** Ngoài 3 PP của TT 37 còn có **Greenfield Method** (dòng tiền của DN giả định lập từ số 0 chỉ có TSVH đó, hay dùng cho giấy phép viễn thông/phát sóng) và **Incremental Cash Flow** ($\\Delta \\text{DT} + \\text{CP tiết kiệm} - \\text{CP phát sinh}$).

### 2. 7 Nguồn CSDL quốc tế phục vụ TĐG TSVH (WIPO)
- **Tỷ lệ bản quyền:** *ktMine, RoyaltyRange, RoyaltySource, RoyaltyStat, IPSCIO*.
- **Chi phí vốn & Kỳ vọng:** *Kroll Cost of Capital Navigator, Damodaran, Bloomberg*.
- **SHTT & Giao dịch:** *WIPO PATENTSCOPE / Global Brand, ASEAN IP Register, Deal Stats, Markables*.`,
      refIds: ['cm-tsvh-so-sanh', 'ct-tdg-tsvh-thu-nhap', 'tt32-chi-phi'],
      sortOrder: 3,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },

    // 4. DOANH NGHIỆP (ts-doanh-nghiep)
    {
      id: 'val-les-dn-thi-truong-tai-san',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-doanh-nghiep',
      approach: 'market',
      methodTag: 'ty-so-thi-truong',
      title: 'TĐG Doanh nghiệp: TS hoạt động/phi hoạt động, Thị trường & PP Tài sản (TT 36/2024)',
      summaryMd: 'Phân tách tài sản phi hoạt động, 6 tỷ số thị trường (30 ngày niêm yết) và quy tắc định giá khoản đầu tư tài chính.',
      contentMd: `### 1. Phân tách Tài sản hoạt động vs Tài sản phi hoạt động ([[tt36-tdg-doanh-nghiep]])
- **TS phi hoạt động:** Đầu tư vào công ty khác (trừ công ty đầu tư tài chính), đầu tư TC ngắn hạn, **tiền & tương đương tiền**, TS chưa khai thác/dự kiến bán, TS ngoài ngành nghề chính.
- Kết quả cuối khi dùng $\\ge 02$ PP được **bình quân gia quyền** theo độ tin cậy dữ liệu và mục đích TĐG.

### 2. Cách tiếp cận Thị trường & PP Tài sản
- **PP Tỷ số bình quân:** $\\ge 03$ DN so sánh ($\\le 1$ năm; niêm yết/UPCoM có giao dịch trong **30 ngày**), chọn **$\\ge 03$ trong 6 tỷ số** ($P/E, P/S, P/B, EV/EBITDA, EV/S, EV/EBIT$). Khi dùng $P/B$ cần lưu ý trừ GTSS TSCĐVH không gồm QSDĐ.
- **PP Giá giao dịch:** $\\ge 03$ giao dịch của chính DN ($\\le 1$ năm, bình quân gia quyền theo khối lượng) hoặc giá **30 ngày** trên sàn.
- **PP Tài sản:** $\\text{VCSH} = (\\text{TSHH\\&TC} + \\text{TSVH}) - \\text{Nợ phải trả}$. Đầu tư TC chưa có giao dịch chia 3 ngưỡng: **100%** (TĐG toàn bộ) · **50–$<100\%$** (TĐG VCSH hoặc FCFE/tỷ số/GTSS) · **$<50\%$** (Thị trường hoặc FCFE/tỷ số/GTSS).`,
      refIds: ['tt36-tdg-doanh-nghiep', 'ct-tdg-dn-fcff-wacc', 'ky-hieu-dn-tsvh'],
      sortOrder: 1,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-les-dn-fcff-fcfe-ddm',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-doanh-nghiep',
      approach: 'income',
      methodTag: 'fcff-fcfe',
      title: 'Chiết khấu FCFF, FCFE, DDM, WACC & 3 cách tính Re (TT 36/2024)',
      summaryMd: 'Dự báo tối thiểu 03 năm, công thức Hamada chuyển β, chuyển đổi EV ↔ VCSH và bẫy DDM không cộng tiền mặt.',
      contentMd: `### 1. Điểm giống và khác giữa FCFF, FCFE và DDM ([[ct-tdg-dn-fcff-wacc]])
| Mô hình | Dòng tiền chiết khấu | Tỷ suất chiết khấu | Quy đổi ra Giá trị VCSH |
| :--- | :--- | :--- | :--- |
| **FCFF** | Dòng tiền tự do toàn DN (trước trả nợ) | **$WACC$** | $V_0 + \\text{TS phi HĐ} - \\text{Nợ có CPSDV}$ |
| **FCFE** | Dòng tiền tự do thuộc VCSH (sau trả nợ/vay mới) | **$R_e$** | $V_0 + \\text{TS phi HĐ}$ |
| **DDM** | Cổ tức dự kiến chia ($D_t$) | **$R_e$** | $V_0 + \\text{TS phi HĐ}$ *(**KHÔNG** cộng tiền & TĐT)* |

### 2. Ba phương pháp ước tính $R_e$ theo Điều 20 TT 36/2024
1. **CAPM nội địa ($R_f + \\beta_L \\cdot MRP$):** Điều kiện $\\ge 03$ DN cùng ngành niêm yết/UPCoM tại VN (hoặc chính DN $\\ge 3$ năm). $R_f$ dùng TPCP **10 năm**; $\\beta_L, MRP$ tính theo tháng trên **VN-INDEX $\\ge 05$ năm**.
2. **CAPM Hoa Kỳ:** $R_{f\\text{HK}} + \\beta_L \\cdot MRP_{\\text{HK}} + \\text{Rủi ro quốc gia} + \\text{Rủi ro tỷ giá (nếu có)}$.
3. **Build-up:** $R_e = R_f + R_p$ ($R_p$ lấy từ CSDL tài chính quốc tế tin cậy).`,
      refIds: ['tt36-tdg-doanh-nghiep', 'ct-tdg-dn-fcff-wacc', 'ky-hieu-dn-tsvh'],
      sortOrder: 2,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
  ];
}
