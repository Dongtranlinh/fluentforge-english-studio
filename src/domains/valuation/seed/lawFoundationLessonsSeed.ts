import { KbLesson } from '../../../engines/knowledge/types';
import { SEED_STAMP, VALUATION_DOMAIN_ID } from './constants';

export function createLawFoundationLessonsSeed(): KbLesson[] {
  return [
    // TAB 1: LUẬT HÀNH NGHỀ (luat-hanh-nghe)
    {
      id: 'val-les-luat-dao-duc',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'luat-hanh-nghe',
      approach: 'general',
      methodTag: '',
      title: 'Luật Giá 2023 & 5 Quy tắc đạo đức nghề nghiệp (TT 30/2024/TT-BTC)',
      summaryMd: 'Khung pháp lý tối cao Luật Giá 16/2023/QH15, các hành vi bị nghiêm cấm và trách nhiệm độc lập khách quan của TĐV.',
      contentMd: `### 1. Vị trí của Luật Giá 16/2023/QH15 & Hệ thống 10 Thông tư 2024
Từ **01/07/2024**, hoạt động thẩm định giá vận hành đồng bộ theo [[luat-gia-2023-d55]] cùng hệ thống 10 Thông tư hướng dẫn của Bộ Tài chính (TT 30, 31, 32, 33, 34, 36, 37, 38, 39 ban hành ngày 16/05/2024 có hiệu lực **01/07/2024**, riêng [[tt42-tdg-bds]] ban hành 20/06/2024 có hiệu lực **05/08/2024**).

### 2. Năm trụ cột đạo đức bắt buộc ([[tt30-dao-duc-pham-vi]])
1. **Chính trực:** Thẳng thắn, trung thực; không che giấu hoặc bỏ sót thông tin gây hiểu lầm.
2. **Độc lập, khách quan:** Không thiên vị, không xung đột lợi ích, không mặc cả dàn xếp kết quả; từ chối nếu không bảo đảm độc lập.
3. **Năng lực chuyên môn & tính thận trọng:** Am hiểu pháp luật & chuyên môn; từ chối nếu chưa đủ năng lực/kinh nghiệm.
4. **Bảo mật thông tin:** Giữ bí mật ngay cả sau khi kết thúc cuộc TĐG (kể cả khi chuyển nơi công tác chỉ được dùng kinh nghiệm làm chứng minh năng lực mà vẫn phải bảo mật).
5. **Hành vi chuyên nghiệp:** Tuân thủ chuẩn mực, pháp luật và cân nhắc trách nhiệm với khách hàng, lợi ích công chúng.`,
      refIds: ['luat-gia-2023-d55', 'tt30-dao-duc-pham-vi', 'tt42-tdg-bds'],
      sortOrder: 1,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-les-luat-the-dao-tao',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'luat-hanh-nghe',
      approach: 'general',
      methodTag: '',
      title: 'Thẻ Thẩm định viên (TT 34/2024) & Đào tạo, Cập nhật kiến thức (TT 39/2024)',
      summaryMd: 'Phân biệt Thẻ TĐG Tài sản (3 môn) vs Doanh nghiệp (5 môn), quy định chuyển tiếp và giờ đào tạo/cập nhật bắt buộc.',
      contentMd: `### 1. Phân hạng 02 loại Thẻ Thẩm định viên ([[tt34-the-tdv]])
- **Thẻ TĐG Tài sản (thi 3 môn):** Hành nghề TĐG mọi tài sản **TRỪ doanh nghiệp & vốn chủ sở hữu của DN**.
- **Thẻ TĐG Doanh nghiệp (thi 5 môn; có thẻ TS thi thêm 2 môn):** Hành nghề TĐG **mọi loại tài sản** (bao gồm cả DN & VCSH).
- **Quy tắc chuyển tiếp:** Thẻ TĐV cấp trước **01/07/2024** có giá trị tương đương **Thẻ TĐG Doanh nghiệp**. Thẻ **không thời hạn**, **không cấp lại** (mất do bất khả kháng chỉ cấp Giấy xác nhận).

### 2. Đào tạo & Cập nhật kiến thức ([[tt39-dao-tao-cap-nhat]])
- **Đào tạo cấp chứng chỉ nghiệp vụ:** **116 giờ** (TĐG Tài sản — 5 chuyên đề) và **160 giờ** (TĐG Doanh nghiệp — 7 chuyên đề); sĩ số $\\le 150$ HV/lớp; điểm danh $\\ge 80\\%$; thi 2 bài ($120'$ chung, $150'$ nghiệp vụ) đạt $\\ge 5/10$.
- **Cập nhật kiến thức hằng năm để ĐK hành nghề:** Tối thiểu **20 giờ/năm** (Thẻ TS) và **24 giờ/năm** (Thẻ DN). **Miễn** nếu thẻ cấp chưa đủ 01 năm; Giấy chứng nhận dự Hội nghị **AVA** được thay thế xác nhận cập nhật.`,
      refIds: ['tt34-the-tdv', 'tt39-dao-tao-cap-nhat'],
      sortOrder: 2,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-les-luat-dn-csdl',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'luat-hanh-nghe',
      approach: 'general',
      methodTag: '',
      title: 'Đánh giá DN TĐG, Dự phòng RRNN (TT 38/2024) & Kinh phí CSDL giá (TT 33/2024)',
      summaryMd: 'Thang điểm 100 đánh giá DN TĐG, trích lập 1% & ngưỡng hoàn nhập 10% dự phòng RRNN, hạn báo cáo 31/03 & 20/12.',
      contentMd: `### 1. Đánh giá hoạt động Doanh nghiệp TĐG ([[tt38-danh-gia-dn-tdg]])
- **Điều kiện đánh giá:** Có GCN trước kỳ đánh giá (**01/01–31/12**), đủ ĐK hoạt động $\\ge 6$ tháng trong kỳ và đủ ĐK trong giai đoạn đánh giá (**15/04–31/05**, công khai trước **30/06**).
- **Thang 100 điểm:** Duy trì ĐK (25đ) + Chấp hành PL (50đ) + Xây dựng VBQPPL (10đ) + Hợp tác QT (5đ) + Phối hợp QLNN (5đ) + NCKH (5đ). *Lưu ý:* Bị đình chỉ KD hoặc có $\\ge 01$ TĐV bị tước thẻ → trừ hết 30đ tiêu chí 2.2.
- **Dự phòng rủi ro nghề nghiệp:** DN không mua BH trách nhiệm nghề nghiệp trích **1% DT dịch vụ (không VAT)** cuối năm; phần số dư vượt **10% DT bình quân 3 năm gần nhất** phải hoàn nhập vào thu nhập khác.
- **Báo cáo định kỳ:** Hạn **31/03** (tình hình DN & chỉ tiêu TĐG năm trước) và **20/12** (rà soát danh sách TĐV chốt 15/12).

### 2. Kinh phí Cơ sở dữ liệu về giá ([[tt33-csdl-gia]])
TT 33 chỉ điều chỉnh **nguồn kinh phí, lập dự toán và mức chi** xây dựng, vận hành CSDL về giá (thuê nhập liệu theo TT 194/2012, chuyên gia theo TT 02/2015, bảo mật theo TT 121/2018); **không** quy định thời hạn cập nhật dữ liệu.`,
      refIds: ['tt38-danh-gia-dn-tdg', 'tt33-csdl-gia'],
      sortOrder: 3,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },

    // TAB 1: LUẬT QUY TRÌNH (luat-quy-trinh)
    {
      id: 'val-les-quy-trinh',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'luat-quy-trinh',
      approach: 'general',
      methodTag: '',
      title: 'Quy trình 6 bước, Cơ sở giá trị, Báo cáo & Chứng thư TĐG (TT 30/2024)',
      summaryMd: 'Nắm chắc 6 bước thực hiện, 5 cơ sở giá trị, 3 ngoại lệ về số phương pháp và thời hạn hiệu lực 06 tháng / lưu trữ 10 năm.',
      contentMd: `### 1. Phân biệt hai mốc thời gian trọng yếu
- **Thời điểm thẩm định giá:** Ngày/tháng/năm cụ thể mà giá trị tài sản được xác định gắn với điều kiện thị trường tại đúng thời điểm đó.
- **Thời hạn có hiệu lực của Chứng thư / Thông báo kết quả:** Tối đa không quá **06 tháng** kể từ ngày phát hành ([[tt30-hieu-luc-chung-thu]]). Hồ sơ TĐG lưu trữ tối thiểu **10 năm**.

### 2. Cơ sở giá trị & Quy tắc áp dụng phương pháp ([[tt30-co-so-gia-tri]], [[tt30-dao-duc-pham-vi]])
- Có **5 cơ sở giá trị** (Giá trị thị trường, Giá trị thuê thị trường, Giá trị đầu tư, Giá trị bắt buộc phải bán, Giá trị ngang bằng). Mọi **giả thiết đặc biệt** phải được khách hàng **đồng thuận bằng văn bản**.
- Bắt buộc áp dụng **tối thiểu 02 phương pháp**, ngoại trừ 3 trường hợp: (a) Đủ ĐK dùng PP So sánh; (b) TĐG Tài sản vô hình; (c) Không đủ thông tin để dùng $\\ge 2$ PP (phải biện luận rõ).`,
      refIds: ['tt30-hieu-luc-chung-thu', 'tt30-co-so-gia-tri', 'tt30-dao-duc-pham-vi', 'luat-gia-2023-d55'],
      sortOrder: 1,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-les-tt31-thong-tin',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'luat-quy-trinh',
      approach: 'general',
      methodTag: '',
      title: 'Thu thập, Phân tích thông tin & Quy tắc khảo sát hiện trạng (TT 31/2024)',
      summaryMd: '6 nguồn thông tin, yêu cầu lưu chứng cứ Internet, 3 trường hợp miễn khảo sát hiện trạng và phạm vi áp dụng HBU.',
      contentMd: `### 1. Nguyên tắc thu thập & Bằng chứng ([[tt31-thu-thap-thong-tin]])
- Thông tin thu thập **tại thời điểm TĐG**; dữ liệu sau thời điểm TĐG chỉ dùng tham khảo biến động giá.
- **Nguồn Internet:** Bắt buộc lưu đường dẫn cụ thể + ảnh chụp màn hình minh chứng + phiếu thu thập có chữ ký người thu thập.
- **3 trường hợp được miễn khảo sát hiện trạng:** (1) MMTB/dụng cụ mới có đủ thông số KT–KT trên nhãn mác/tài liệu và có TS giống hệt đang giao dịch; (2) TS bị mất, thất lạc, hủy hoại hoàn toàn; (3) Bất khả kháng không tiếp cận được.

### 2. Phân tích Sử dụng tốt nhất và hiệu quả nhất (HBU)
Theo Khoản 1 Điều 8 TT 31/2024, phân tích **HBU chỉ áp dụng đối với Bất động sản** (thỏa mãn pháp lý, kỹ thuật–vật lý, tài chính và cho giá trị cao nhất).`,
      refIds: ['tt31-thu-thap-thong-tin', 'nl-thay-the'],
      sortOrder: 2,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-les-tt32-tiep-can',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'luat-quy-trinh',
      approach: 'general',
      methodTag: '',
      title: 'Tổng hợp 3 Cách tiếp cận & Các ngưỡng định lượng bắt buộc (TT 32/2024)',
      summaryMd: 'Bảng đối chiếu nhanh toàn bộ các con số ngưỡng (03 TSSS, 24 tháng, 15%, 02 TS ≤1 năm, ≥3 DN ≥3 năm) trong TT 32/2024.',
      contentMd: `### Bảng tra nhanh ngưỡng định lượng theo Thông tư 32/2024/TT-BTC
| Cách tiếp cận | Phương pháp / Kỹ thuật | Ngưỡng & Quy tắc bắt buộc |
| :--- | :--- | :--- |
| **Thị trường** ([[tt32-thi-truong]]) | PP So sánh | $\\ge \\mathbf{03\\text{ TSSS}}$ trong $\\le \\mathbf{24\\text{ tháng}}$; điều chỉnh **định lượng trước**, **pháp lý trước KT–KT**, **tiền tuyệt đối trước %**; mức giá chỉ dẫn lệch TB $\\le \\mathbf{15\\%}$. |
| **Chi phí** ([[tt32-chi-phi]]) | LN nhà SX/NĐT | Bình quân $\\frac{\\text{LNTT}}{\\text{GVHB+CPBH+CPQLDN+CPTC}}$ trong $\\ge \\mathbf{03\\text{ năm}}$ của $\\ge \\mathbf{03\\text{ DN}}$ (BCTC kiểm toán). |
| **Chi phí** ([[tt32-chi-phi]]) | Kỹ thuật so sánh hao mòn | $\\ge \\mathbf{02\\text{ TS tương tự}}$ giao dịch/chào trong $\\le \\mathbf{01\\text{ năm}}$. |
| **Thu nhập** ([[tt32-thu-nhap]]) | Vốn hóa trực tiếp & DCF | Khảo sát $\\ge \\mathbf{03\\text{ TSSS}}$ để dự báo $I$ và ước tính $R$; dòng tiền và $r$ phải nhất quán trước/sau thuế. |`,
      refIds: ['tt32-thi-truong', 'tt32-chi-phi', 'tt32-thu-nhap'],
      sortOrder: 3,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },

    // TAB 2: NỀN TẢNG NGUYÊN LÝ (nen-tang-nguyen-ly)
    {
      id: 'val-les-nl-can-ban',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'nen-tang-nguyen-ly',
      approach: 'general',
      methodTag: '',
      title: 'Nguyên lý căn bản về Thẩm định giá: 9 Đặc trưng & 12 Nguyên tắc (Thầy Vinh)',
      summaryMd: 'Phân biệt Giá cả – Giá trị – Chi phí, 8 dạng giá trị phi thị trường và sơ đồ 12 nguyên tắc hội tụ về HABU.',
      contentMd: `### 1. Phân biệt Giá cả – Giá trị – Chi phí
- **Giá cả (Price):** Số tiền hình thành trong giao dịch cụ thể (mang tính lịch sử/cá biệt).
- **Giá trị (Value):** Số tiền ước tính phản ánh công năng, quyền lợi và lợi ích tại thời điểm thẩm định (mang tính ý kiến chuyên môn khách quan).
- **Chi phí (Cost):** Tổng hao phí để mua hoặc tạo ra tài sản.

### 2. Sơ đồ 12 Nguyên tắc & 8 dạng Giá trị phi thị trường
- Xem chi tiết phân nhóm 12 nguyên tắc (Potential – Using – Market → HABU) tại [[nl-thay-the]] và 5 cơ sở giá trị chuẩn tại [[tt30-co-so-gia-tri]].
- **8 dạng giá trị phi thị trường phổ biến:** Tài sản chuyên dụng, thế chấp, đầu tư, bảo hiểm, tính thuế, bồi thường, thanh lý, tài sản đặc biệt.`,
      refIds: ['nl-thay-the', 'tt30-co-so-gia-tri'],
      sortOrder: 1,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-les-nl-cung-cau',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'nen-tang-nguyen-ly',
      approach: 'market',
      methodTag: '',
      title: 'Nguyên lý hình thành giá cả: Cung–Cầu, Độ co giãn & Tình huống thực tiễn (Cô Hạnh)',
      summaryMd: 'Bản chất kinh tế của giá cả, di chuyển vs dịch chuyển đường cung–cầu và ứng dụng giải thích biến động giá thị trường.',
      contentMd: `### 1. Di chuyển dọc vs Dịch chuyển đường Cung – Cầu ([[nl-hinh-thanh-gia]])
- Giá của chính hàng hóa thay đổi chỉ tạo **di chuyển dọc** trên đường cầu/cung (thay đổi lượng cầu/lượng cung).
- Nhân tố ngoại sinh (thu nhập, giá hàng liên quan, thị hiếu, công nghệ, giá đầu vào, thuế) làm **dịch chuyển cả đường**.

### 2. Tình huống ôn tập kinh điển trong giáo trình Cô Hạnh
- **Giá cước vận tải dịp Tết Nguyên đán tăng:** Nhu cầu đi lại tăng mạnh đẩy đường cầu **dịch chuyển sang phải** tại thời điểm cung phương tiện cứng nhắc ngắn hạn → giá cân bằng tăng vọt. Giải pháp nhân văn, hiệu quả là **tăng cung** (tăng chuyến, điều tiết xe) thay vì kìm cầu.
- **Nghịch lý "Được mùa mất giá" ở nông dân:** Cầu nông sản thường **ít co giãn** ($K < 1$); khi cung tăng mạnh (trúng mùa), giá giảm sâu hơn tỷ lệ tăng sản lượng khiến tổng doanh thu $TR = P \\times Q$ giảm.`,
      refIds: ['nl-hinh-thanh-gia', 'ct-gia-thanh-hoa-von'],
      sortOrder: 2,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-les-nl-doc-quyen',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'nen-tang-nguyen-ly',
      approach: 'general',
      methodTag: '',
      title: 'Thị trường Độc quyền, Phân biệt giá 3 cấp & Chi phí – Giá thành (Cô Hạnh)',
      summaryMd: 'Phân loại cấu trúc thị trường, 3 cấp phân biệt giá và phân biệt Chi phí sản xuất vs Giá thành sản phẩm.',
      contentMd: `### 1. Cấu trúc thị trường & Chiến lược Phân biệt giá ([[nl-doc-quyen-phan-biet-gia]])
- **Độc quyền hoàn toàn** (bán/mua), **Độc quyền nhóm** (liên kết/dẫn đạo giá/phân biệt giá), **Cạnh tranh độc quyền**.
- Khi phân biệt giá cấp 3: khúc thị trường có cầu **ít co giãn** chịu giá cao, khúc **co giãn nhiều** có giá thấp.

### 2. Phân biệt Chi phí sản xuất & Giá thành sản phẩm ([[ct-gia-thanh-hoa-von]])
| Tiêu chí | Chi phí sản xuất trong kỳ | Giá thành sản phẩm |
| :--- | :--- | :--- |
| **Phạm vi** | Phát sinh trong **một kỳ** thời gian (cả bán hàng, QLDN nếu xét tổng CP). | Chỉ tính **chi phí SX** gắn với **khối lượng SP hoàn thành**. |
| **Lượng** | Không tính SP dở dang đầu kỳ/cuối kỳ. | $\\text{SPDD đầu kỳ} + \\text{CP SX trong kỳ} - \\text{SPDD cuối kỳ}$. |
| **Căn cứ định giá** | **Chi phí kinh tế** = Chi phí kế toán + Chi phí cơ hội. | **Giá thành định mức** (mức hao phí chung ngành) dùng làm căn cứ định giá bán. |`,
      refIds: ['nl-doc-quyen-phan-biet-gia', 'ct-gia-thanh-hoa-von'],
      sortOrder: 3,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },

    // TAB 2: NỀN TẢNG TOÁN TÀI CHÍNH (nen-tang-toan-tai-chinh)
    {
      id: 'val-les-toan-annuity',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'nen-tang-toan-tai-chinh',
      approach: 'income',
      methodTag: 'dcf',
      title: '5 Công thức Toán tài chính ứng dụng, Lãi suất hiệu dụng & Annuity (Thầy Vinh)',
      summaryMd: 'Nền tảng tính toán cho điều chỉnh thời gian ngắn hạn (lãi đơn), Vốn hóa, DCF và dòng tiền thuê đầu kỳ / cuối kỳ.',
      contentMd: `### 1. Khi nào dùng Lãi đơn vs Lãi kép ([[ct-pv-annuity]])
- **Lãi đơn** ($V_n = V_0(1 + n \\cdot i)$): Dùng cho kỳ ngắn hạn $n \\le 12$ tháng (VD: điều chỉnh yếu tố thời gian giao dịch TSSS trong PP so sánh).
- **Lãi kép & Hiện giá** ($PV = FV_n(1+i)^{-n}$): Nền tảng của toàn bộ Cách tiếp cận Thu nhập (DCF).
- **Lãi suất hiệu dụng năm (EAR):** Khi lãi suất danh nghĩa năm $r_{\\text{năm}}$ ghép lãi $m$ lần/năm thì $r_{\\text{hiệu dụng}} = \\left(1 + \\frac{r_{\\text{năm}}}{m}\\right)^m - 1$.

### 2. Quy đổi dòng tiền thuê trả đầu kỳ vs cuối kỳ
Trong hợp đồng thuê BĐS, tiền thuê thường thanh toán **đầu mỗi kỳ**. Khi đó nhân thêm thừa số $(1+r)$:
$$PV_{\\text{đầu kỳ}} = PMT \\times \\frac{1 - (1+r)^{-n}}{r} \\times (1+r)$$`,
      refIds: ['ct-pv-annuity', 'ky-hieu-io-vo-re'],
      sortOrder: 1,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-les-toan-hoa-von-khau-hao',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'nen-tang-toan-tai-chinh',
      approach: 'cost',
      methodTag: 'chi-phi-hao-mon',
      title: 'Định giá cộng lãi, Điểm hòa vốn (BEP) & Khấu hao nhanh TT 45/2013 (Cô Hạnh)',
      summaryMd: 'Phân biệt tỷ suất lãi trên giá thành vs giá bán, xác định sản lượng hòa vốn và khấu hao số dư giảm dần có điều chỉnh.',
      contentMd: `### 1. Hai công thức Định giá cộng lãi dễ nhầm lẫn ([[ct-gia-thanh-hoa-von]])
- **Lãi tính trên giá thành ($t_{\\text{GT}}$):** $P = GT \\times (1 + t_{\\text{GT}})$.
- **Lãi tính trên giá bán ($t_{\\text{bán}}$):** $P = \\frac{GT}{1 - t_{\\text{bán}}}$. *(Chú ý: cùng 1 mức $t$, tính trên giá bán cho giá $P$ cao hơn)*.

### 2. Sản lượng hòa vốn & Khấu hao theo Phụ lục II TT 45/2013/TT-BTC
- $Q_{\\text{hòa vốn}} = \\frac{FC}{P - AVC}$ và $Q_{\\text{mục tiêu}} = \\frac{FC + t \\cdot V}{P - AVC}$.
- **Khấu hao số dư giảm dần có điều chỉnh:**
  - Tỷ lệ khấu hao nhanh $= \\frac{1}{\\text{Thời gian trích KH}} \\times \\text{Hệ số điều chỉnh}$ ($1{,}5$ nếu $t \\le 4$ năm; $2{,}0$ nếu $t > 4$ năm).
  - Năm nào mức khấu hao theo số dư giảm dần **nhỏ hơn** $\\frac{\\text{Giá trị còn lại}}{\\text{Số năm còn lại}}$ thì chuyển sang chia đều giá trị còn lại cho các năm cuối.`,
      refIds: ['ct-gia-thanh-hoa-von', 'ct-hao-mon-tuoi-doi'],
      sortOrder: 2,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
  ];
}
