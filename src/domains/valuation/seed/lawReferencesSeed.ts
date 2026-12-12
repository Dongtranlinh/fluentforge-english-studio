import { KbReference } from '../../../engines/knowledge/types';
import { SEED_STAMP, VALUATION_DOMAIN_ID } from './constants';

export function createLawPracticeReferencesSeed(): KbReference[] {
  return [
    {
      id: 'ref-luat-gia-2023-d55',
      domainId: VALUATION_DOMAIN_ID,
      code: 'luat-gia-2023-d55',
      refType: 'law',
      docNumber: 'Luật Giá 16/2023/QH15',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'Luật Giá 2023 — Khái niệm TĐG (Đ4) & Các hành vi bị nghiêm cấm (Đ7, Đ55)',
      summaryMd:
        'TĐG là hoạt động tư vấn xác định giá trị tài sản tại một địa điểm, thời điểm, phục vụ mục đích nhất định theo Chuẩn mực TĐGVN. Nghiêm cấm thông đồng, phát hành chứng thư khống, hành nghề không đủ ĐK hoặc xung đột lợi ích.',
      contentMd: `### Nội dung cốt lõi từ Luật Giá số 16/2023/QH15
- **Khái niệm (Khoản 16 Điều 4):** Hoạt động tư vấn xác định giá trị của tài sản TĐG tại một địa điểm, thời điểm, phục vụ cho mục đích nhất định do DN TĐG hoặc Hội đồng TĐG thực hiện theo Chuẩn mực TĐGVN.
- **Thẩm định viên về giá:** Không được ký Chứng thư TĐG khi không trực tiếp thực hiện hoặc không đăng ký hành nghề tại DN TĐG đó; phải tuân thủ 5 quy tắc đạo đức tại [[tt30-dao-duc-pham-vi]].
- **Độc lập khách quan:** DN TĐG không được thẩm định cho khách hàng mà DN hoặc TĐV có phần vốn góp/lợi ích xung đột theo quy định pháp luật.
- **Liên kết văn bản dưới luật:** [[tt34-the-tdv]] (Thẻ TĐV), [[tt38-danh-gia-dn-tdg]] (Đánh giá DN TĐG & Dự phòng RRNN), [[tt39-dao-tao-cap-nhat]] (Đào tạo & Cập nhật kiến thức).`,
      relatedRefCodes: ['tt30-dao-duc-pham-vi', 'tt30-hieu-luc-chung-thu', 'tt34-the-tdv', 'tt38-danh-gia-dn-tdg'],
      tags: ['luat-gia-2023', 'hanh-nghe', 'luat-hanh-nghe'],
      sortOrder: 1,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-tt30-dao-duc-pham-vi',
      domainId: VALUATION_DOMAIN_ID,
      code: 'tt30-dao-duc-pham-vi',
      refType: 'standard',
      docNumber: '30/2024/TT-BTC',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'TT 30/2024 — Quy tắc đạo đức nghề nghiệp & Phạm vi công việc TĐG',
      summaryMd:
        'Ban hành 16/05/2024, hiệu lực **01/07/2024**. Gồm **5 yêu cầu đạo đức** (Chính trực; Độc lập, khách quan; Năng lực chuyên môn & thận trọng; Bảo mật; Hành vi chuyên nghiệp) và quy định áp dụng **ít nhất 02 phương pháp TĐG** (cùng 3 trường hợp ngoại lệ).',
      contentMd: `### 1. Quy tắc đạo đức nghề nghiệp (Điều 3–8)
- **5 trụ cột:** (1) Chính trực; (2) Độc lập, khách quan; (3) Năng lực chuyên môn và tính thận trọng; (4) Bảo mật thông tin; (5) Hành vi chuyên nghiệp.
- Nếu phát hiện sai lệch sau khi phát hành: DN cung cấp dịch vụ thông báo bằng văn bản cho khách hàng; TĐG Nhà nước báo cho cơ quan/người thành lập Hội đồng.

### 2. Yêu cầu về số lượng phương pháp (Điều 4 CM Phạm vi công việc)
Phải áp dụng **ít nhất 02 phương pháp TĐG**, **TRỪ 03 trường hợp**:
1. Đủ điều kiện áp dụng **Phương pháp so sánh** theo [[tt32-thi-truong]].
2. Thẩm định giá **Tài sản vô hình** theo [[cm-tsvh-so-sanh]].
3. Không có đầy đủ thông tin để áp dụng từ 02 phương pháp trở lên *(bắt buộc phân tích, biện luận lý do)*.`,
      relatedRefCodes: ['luat-gia-2023-d55', 'tt30-co-so-gia-tri', 'tt30-hieu-luc-chung-thu'],
      tags: ['tt30', 'hanh-nghe', 'luat-hanh-nghe', 'quy-trinh', 'luat-quy-trinh'],
      sortOrder: 2,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-tt30-co-so-gia-tri',
      domainId: VALUATION_DOMAIN_ID,
      code: 'tt30-co-so-gia-tri',
      refType: 'standard',
      docNumber: '30/2024/TT-BTC',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'TT 30/2024 — Chuẩn mực Cơ sở giá trị, Giả thiết & Giả thiết đặc biệt',
      summaryMd:
        'Quy định 5 cơ sở giá trị chuẩn: **Giá trị thị trường**, **Giá trị thuê thị trường**, **Giá trị đầu tư**, **Giá trị bắt buộc phải bán**, **Giá trị ngang bằng** (cùng Giá trị hợp lý theo chuẩn mực BCTC). Giả thiết đặc biệt phải được khách hàng đồng thuận bằng văn bản.',
      contentMd: `### 5 Cơ sở giá trị trong Thẩm định giá
| Cơ sở giá trị | Bản chất cốt lõi |
| :--- | :--- |
| **Giá trị thị trường** | Khoản tiền ước tính tại thời điểm TĐG giữa người sẵn sàng mua và sẵn sàng bán trong giao dịch khách quan, độc lập, tiếp thị đầy đủ, hiểu biết, thận trọng, không bị ép buộc. |
| **Giá trị thuê thị trường** | Khoản tiền ước tính để được thuê quyền lợi từ BĐS tại địa điểm, thời điểm TĐG theo các điều khoản thuê thích hợp. |
| **Giá trị đầu tư** | Giá trị đối với một chủ sở hữu cụ thể/tiềm năng cho mục tiêu đầu tư cụ thể (phản ánh lợi ích riêng, đo lường hiệu quả đầu tư). |
| **Giá trị bắt buộc phải bán** | Tình huống người bán bị ép buộc bán trong thời gian hạn chế, không kịp tiếp thị đầy đủ/kiểm tra kỹ. |
| **Giá trị ngang bằng** | Mức giá chuyển nhượng ước tính giữa 2 bên xác định cụ thể, có tính đến lợi thế & bất lợi tương ứng của mỗi bên. |

> [!IMPORTANT] **Giả thiết đặc biệt** là giả thiết về tình trạng tài sản khác với thực tế tại thời điểm TĐG: bắt buộc thông báo và có **sự đồng thuận bằng văn bản** của bên yêu cầu TĐG.`,
      relatedRefCodes: ['tt30-dao-duc-pham-vi', 'nl-thay-the'],
      tags: ['tt30', 'co-so-gia-tri', 'luat-quy-trinh', 'nen-tang-nguyen-ly'],
      sortOrder: 3,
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
      title: 'TT 30/2024 — Quy trình 6 bước, Báo cáo, Chứng thư & Hồ sơ (6 tháng / 10 năm)',
      summaryMd:
        'Hiệu lực Chứng thư TĐG / Thông báo kết quả TĐG tối đa không quá **06 tháng** kể từ ngày phát hành. Hồ sơ TĐG lưu trữ tối thiểu **10 năm**. Đánh số Chứng thư: `Mã số DN / Năm phát hành / STT`.',
      contentMd: `### 1. Quy trình 6 bước chuẩn theo TT 30/2024/TT-BTC
1. Xác định tổng quát tài sản & cơ sở giá trị, trao đổi các nội dung phạm vi công việc.
2. Lập kế hoạch thẩm định giá (chủ động quyết định lập hoặc không và tự chịu trách nhiệm).
3. Khảo sát thực tế, thu thập thông tin theo [[tt31-thu-thap-thong-tin]].
4. Phân tích thông tin (bao gồm HBU đối với BĐS).
5. Xác định giá trị tài sản theo các cách tiếp cận ([[tt32-thi-truong]], [[tt32-chi-phi]], [[tt32-thu-nhap]]).
6. Lập **Báo cáo TĐG** (11 nội dung) kèm **Chứng thư TĐG** (14 nội dung, mẫu Phụ lục I) hoặc **Thông báo kết quả TĐG** (11 nội dung, mẫu Phụ lục II) & lưu trữ hồ sơ.

### 2. Mốc thời hạn & Quy tắc bắt buộc
- **Số chứng thư:** \`[Phần số Mã DN]/[Năm]/[STT]\` (VD: \`001/2023/6\`).
- **Hiệu lực tối đa:** Không quá **06 tháng** kể từ ngày phát hành (gắn với điều kiện pháp lý, kinh tế–kỹ thuật và thị trường).
- **Thời hạn lưu trữ hồ sơ:** Tối thiểu **10 năm** (bản giấy và/hoặc dữ liệu điện tử).`,
      relatedRefCodes: ['luat-gia-2023-d55', 'tt30-dao-duc-pham-vi', 'tt31-thu-thap-thong-tin'],
      tags: ['tt30', 'quy-trinh', 'chung-thu', 'luat-quy-trinh'],
      sortOrder: 4,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-tt31-thu-thap-thong-tin',
      domainId: VALUATION_DOMAIN_ID,
      code: 'tt31-thu-thap-thong-tin',
      refType: 'standard',
      docNumber: '31/2024/TT-BTC',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'TT 31/2024 — Thu thập, Phân tích thông tin, 3 TH miễn khảo sát & HBU',
      summaryMd:
        'Ban hành 16/05/2024, hiệu lực **01/07/2024**. Thông tin thu thập **tại thời điểm TĐG** (sau thời điểm TĐG chỉ dùng tham khảo biến động giá). Phân tích **HBU chỉ áp dụng cho BĐS**.',
      contentMd: `### 1. Phân định trách nhiệm & 6 nguồn thông tin (Điều 4–5)
- *Người thu thập thông tin* chịu trách nhiệm tính khách quan, trung thực; *Người thực hiện hoạt động TĐG* chịu trách nhiệm hướng dẫn, xem xét, phân tích và sử dụng thông tin.
- 6 nguồn: Bên yêu cầu TĐG cung cấp; Khảo sát hiện trạng; Chuyên gia; Khảo sát thị trường; CSDL quốc gia về giá & cơ quan NN; Nguồn khác.

### 2. 3 trường hợp KHÔNG phải khảo sát hiện trạng (Điều 6.1.b — cần nêu rõ lý do)
1. **MMTB, dụng cụ mới hoặc dịch vụ** có đủ thông số kinh tế–kỹ thuật trên danh mục/nhãn mác/tài liệu **và** có tài sản giống hệt đang giao dịch trên thị trường.
2. Tài sản bị **mất, thất lạc hoặc hủy hoại hoàn toàn**.
3. **Không thể tiếp cận trực tiếp** do nguyên nhân khách quan/bất khả kháng *(phải nêu rõ ảnh hưởng trong Báo cáo & Chứng thư)*.

### 3. Bằng chứng & Phân tích HBU (Điều 6.2 & Điều 8)
- Thông tin từ **Internet** phải lưu link cụ thể + ảnh chụp minh chứng + phiếu thu thập có chữ ký.
- **Sử dụng tốt nhất và có hiệu quả nhất (HBU):** Chỉ áp dụng đối với **Bất động sản** (Điều 8.1.d).`,
      relatedRefCodes: ['tt30-hieu-luc-chung-thu', 'tt33-csdl-gia', 'tt42-tdg-bds', 'nl-thay-the'],
      tags: ['tt31', 'quy-trinh', 'luat-quy-trinh', 'bds', 'may-thiet-bi'],
      sortOrder: 5,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-tt33-csdl-gia',
      domainId: VALUATION_DOMAIN_ID,
      code: 'tt33-csdl-gia',
      refType: 'circular',
      docNumber: '33/2024/TT-BTC',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'TT 33/2024 — Kinh phí xây dựng, duy trì, vận hành Cơ sở dữ liệu về giá',
      summaryMd:
        'Ban hành 16/05/2024, hiệu lực **01/07/2024**. Quy định **nguồn kinh phí, dự toán, nội dung chi và mức chi** cho CSDL quốc gia/địa phương về giá (**không** quy định thời hạn cập nhật dữ liệu).',
      contentMd: `### Điểm trọng tâm cần nhớ (và bẫy thi)
- **Đầu tư xây dựng, nâng cấp:** Vốn đầu tư công NSNN + nguồn hợp pháp khác (CSDL quốc gia → NSNN Bộ Tài chính; CSDL địa phương → NSNN địa phương theo phân cấp).
- **Duy trì, quản lý, vận hành:** Chi thường xuyên NSNN; thu hoạt động sự nghiệp/quỹ phát triển HĐSN; tài trợ hợp pháp.
- **Dẫn chiếu mức chi (Điều 5):** Nhập liệu theo **TT 194/2012/TT-BTC**; thuê chuyên gia phân tích/dự báo theo **TT 02/2015/TT-BLĐTBXH**; bảo mật/an toàn thông tin theo **TT 121/2018/TT-BTC**.
- **Bẫy đề thi:** TT 33 **CHỈ** quy định về kinh phí & chi tiêu; thời hạn cập nhật dữ liệu lên CSDL về giá thuộc Nghị định hướng dẫn Luật Giá.`,
      relatedRefCodes: ['tt31-thu-thap-thong-tin', 'luat-gia-2023-d55'],
      tags: ['tt33', 'hanh-nghe', 'luat-hanh-nghe'],
      sortOrder: 9,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-tt34-the-tdv',
      domainId: VALUATION_DOMAIN_ID,
      code: 'tt34-the-tdv',
      refType: 'circular',
      docNumber: '34/2024/TT-BTC',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'TT 34/2024 — Thi, cấp, quản lý, thu hồi Thẻ Thẩm định viên về giá',
      summaryMd:
        'Ban hành 16/05/2024, hiệu lực **01/07/2024** (thay TT 46/2014). Chia **02 loại thẻ**: TĐG Tài sản (**3 môn**) và TĐG Doanh nghiệp (**5 môn**; đã có thẻ TS thi **2 môn**). Điểm đạt **≥ 5/10**; thẻ **không thời hạn**, không cấp lại.',
      contentMd: `### 1. Hai loại thẻ & Môn thi (Điều 1, 7, 8, Phụ lục II)
- **Thẻ TĐG Tài sản (03 môn):** (a) Pháp luật TĐG, nguyên lý hình thành giá cả & nguyên lý căn bản; (b) TĐG BĐS; (c) TĐG Động sản *(MMTB, TSVH, ĐS khác)*. Được hành nghề tất cả tài sản **trừ** doanh nghiệp & VCSH.
- **Thẻ TĐG Doanh nghiệp (05 môn):** 3 môn trên + (d) Phân tích TCDN + (đ) TĐG Doanh nghiệp. *(Đã có thẻ TS chỉ thi 2 môn d, đ)*. Được hành nghề **mọi loại tài sản**.
- **Chuyển tiếp:** Thẻ cấp **trước 01/07/2024** có giá trị tương đương **Thẻ TĐG Doanh nghiệp**.

### 2. Thời gian thi, Mốc công bố & Kỷ luật phòng thi
- **Thời gian làm bài:** Tự luận **150 phút** | Trắc nghiệm **90 phút** | Kết hợp **120 phút**; điểm đạt **$\\ge 5/10$** mỗi môn.
- **Mốc thời hạn:** Thông báo thi **trước 01/07** hằng năm; công bố DS đủ ĐK sau **20 ngày**; công bố điểm $\\le$ **60 ngày**; phúc khảo $\\le$ **45 ngày**; cấp thẻ $\\le$ **30 ngày**.
- **Kỷ luật:** Khiển trách (**-25%**); Cảnh cáo (**-50%**); Đình chỉ (**0 điểm**); Gian lận/thi hộ (**0đ + tước quyền thi 2 kỳ**).
- **Quy cách & Thu hồi:** Thẻ **13 × 19 cm**, không thời hạn, **không cấp lại** (mất do bất khả kháng cấp Giấy xác nhận). Thu hồi nếu giả mạo hồ sơ hoặc nhờ người thi hộ.`,
      relatedRefCodes: ['luat-gia-2023-d55', 'tt39-dao-tao-cap-nhat', 'tt38-danh-gia-dn-tdg'],
      tags: ['tt34', 'hanh-nghe', 'luat-hanh-nghe'],
      sortOrder: 10,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-tt38-danh-gia-dn-tdg',
      domainId: VALUATION_DOMAIN_ID,
      code: 'tt38-danh-gia-dn-tdg',
      refType: 'circular',
      docNumber: '38/2024/TT-BTC',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'TT 38/2024 — Đánh giá DN TĐG (100đ), Dự phòng RRNN (1%/10%) & Báo cáo định kỳ',
      summaryMd:
        'Hiệu lực **01/07/2024** (thay TT 38/2014, 323/2016, 25/2019, 60/2021...). Đánh giá DN theo thang **100 điểm** (15/04–31/05, công khai **trước 30/06**). Dự phòng RRNN **1% DT không VAT**, hoàn nhập phần vượt **10% DT bình quân 3 năm**.',
      contentMd: `### 1. Đánh giá hoạt động DN TĐG (Điều 3 & Phụ lục I)
- **Điều kiện:** Có GCN trước kỳ đánh giá (**01/01–31/12**), đủ ĐK hoạt động $\\ge 6$ tháng trong kỳ và đủ ĐK trong giai đoạn đánh giá (**15/04–31/05**). *(Kết quả đánh giá KHÔNG phản ánh chất lượng từng Chứng thư cụ thể)*.
- **Thang 100 điểm (6 nhóm):** (I) Duy trì ĐK hoạt động **25đ**; (II) Chấp hành PL & nghĩa vụ **50đ** *(VPHC trừ 10đ/lần; đình chỉ KD hoặc có TĐV bị tước thẻ trừ hết 30đ)*; (III) Xây dựng & phổ biến VBQPPL **10đ**; (IV) Hợp tác quốc tế **5đ** *(AVA 1,5đ/TĐV max 3đ; IVSC 2đ)*; (V) Phối hợp QLNN **5đ**; (VI) NCKH **5đ**.

### 2. Dự phòng RRNN, Chế độ báo cáo & Chi phí HĐ TĐG
- **Dự phòng RRNN (Điều 4):** DN không mua BH trách nhiệm nghề nghiệp trích **1% doanh thu dịch vụ TĐG (không VAT)** cuối năm. Số dư vượt **10% DT dịch vụ bình quân 3 năm gần nhất** → hoàn nhập thu nhập khác.
- **Báo cáo định kỳ (Điều 5):** Báo cáo năm (Phụ lục II) hạn **31/03**; Rà soát DS TĐV chốt 15/12 (Phụ lục III) hạn **20/12**.
- **Chi phí Hội đồng TĐG (Điều 6):** Chi báo cáo thuyết minh, giải trình chuyên môn **1.200.000 đ/báo cáo**.`,
      relatedRefCodes: ['luat-gia-2023-d55', 'tt34-the-tdv', 'tt39-dao-tao-cap-nhat'],
      tags: ['tt38', 'hanh-nghe', 'luat-hanh-nghe'],
      sortOrder: 13,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-tt39-dao-tao-cap-nhat',
      domainId: VALUATION_DOMAIN_ID,
      code: 'tt39-dao-tao-cap-nhat',
      refType: 'circular',
      docNumber: '39/2024/TT-BTC',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'TT 39/2024 — Đào tạo nghiệp vụ (116h/160h), Bồi dưỡng NN (40h) & Cập nhật (20h/24h)',
      summaryMd:
        'Hiệu lực **01/07/2024** (thay TT 204/2014 & TT 11/2019). Đào tạo TĐG Tài sản **116 giờ** / DN **160 giờ** (≤150 HV/lớp, điểm danh **≥80%**, đạt **≥5/10**). Cập nhật kiến thức **20h/năm (TS)** hoặc **24h/năm (DN)**.',
      contentMd: `### 3 Chương trình tại Thông tư 39/2024/TT-BTC
| Chương trình | Thời lượng (chưa gồm ôn/thi) | Kiểm tra & Điều kiện | Lưu trữ & Ghi chú |
| :--- | :--- | :--- | :--- |
| **Đào tạo nghiệp vụ TĐG** | **TS: 116h** (5 CĐ: PL 24h, NL 24h, BĐS 24h, MTB 24h, TSVH & ĐS 20h).<br>**DN: 160h** (5 CĐ trên + PTTC 20h + TĐGDN 24h). | 2 bài viết (**120'** chung, **150'** nghiệp vụ); đạt **$\\ge 5/10$** mỗi bài; điểm danh **$\\ge 80\\%$**; thi lại 1 lần trong $\\le 6$ tháng. | Kéo dài $\\le 3$ tháng; lưu hồ sơ **10 năm**. |
| **Bồi dưỡng TĐG Nhà nước** | **40 giờ** (7 CĐ: 8–4–4–8–8–4–4h). | 1 bài viết $\\le 150'$; đạt $\\ge 5/10$; điểm danh $\\ge 80\\%$. | Lưu hồ sơ **05 năm**. |
| **Cập nhật kiến thức TĐV** | **TS: $\\ge 20\\text{h/năm}$**.<br>**DN: $\\ge 24\\text{h/năm}$**. | Đủ giờ cấp xác nhận (hiệu lực hết **31/12 năm sau**). | **Miễn** nếu thẻ cấp **$<1$ năm**; GCN hội nghị **AVA** thay thế; lưu **05 năm**. |`,
      relatedRefCodes: ['tt34-the-tdv', 'tt38-danh-gia-dn-tdg'],
      tags: ['tt39', 'hanh-nghe', 'luat-hanh-nghe'],
      sortOrder: 14,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
  ];
}
