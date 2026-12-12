import { KbLesson } from '../../../engines/knowledge/types';
import { SEED_STAMP, VALUATION_DOMAIN_ID } from './constants';

export function createFoundationNotionLessonsSeed(): KbLesson[] {
  return [
    {
      id: 'val-les-nl-ban-chat-gia-ca',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'nen-tang-nguyen-ly',
      approach: 'general',
      methodTag: '',
      title: 'Bản chất kinh tế của Giá cả, Độ co giãn cầu (|K|) & Hệ thống phân tích giá tài sản',
      summaryMd:
        'Nghịch lý Kim cương – Nước lã, 3 trường phái giá trị, tính độ co giãn |K| qua ví dụ thực tế và khung 5 bước phân tích giá tài sản tài chính (Cổ phiếu, Trái phiếu, Ngoại tệ).',
      contentMd: `### 1. Phân biệt Giá cả – Giá trị – Chi phí & Nghịch lý Kim cương – Nước lã
- **Giá cả (Price):** Số tiền thực tế thỏa thuận hoặc giao dịch trên thị trường; **Giá trị (Value):** Số tiền ước tính phản ánh công năng, lợi ích kinh tế tại một thời điểm ([[tt30-co-so-gia-tri]]); **Chi phí (Cost):** Tổng nguồn lực bỏ ra để tạo lập/mua tài sản.
- **Nghịch lý Kim cương vs Nước lã:** Xét về *giá trị sử dụng sinh tồn*, nước cao hơn kim cương; nhưng xét trên *giá trị trao đổi thị trường*, nước dồi dào nên **hữu dụng biên (ích lợi giới hạn)** gần như bằng $0$, còn kim cương khan hiếm và hao phí lao động xã hội kết tinh rất lớn nên có giá trị trao đổi vượt trội.
- **3 trường phái lý luận ([[nl-hinh-thanh-gia]]):** (1) *Phía Cung (Lao động)*: W. Petty, A. Smith, D. Ricardo ($c, v, m$), K. Marx (thời gian LĐ xã hội cần thiết; vụ kiện cá ba sa VN tại Mỹ chứng minh chọn quốc gia có ĐK sản xuất trung bình làm chuẩn); (2) *Phía Cầu (Hữu dụng biên)*: J.B. Say, C. Menger; (3) *Tổng hợp Cung–Cầu*: A. Marshall.

### 2. Độ co giãn của cầu theo giá ($K$) & Ví dụ Trà sữa
$$K = \\frac{\\%\\text{ biến đổi lượng cầu hàng hóa } X}{\\%\\text{ biến đổi giá hàng hóa } X}$$
- **Ví dụ minh họa:** Giá trà sữa tăng từ $20.000$ đ lên $24.000$ đ ($+20\\%$), lượng mua giảm từ $100$ ly xuống $80$ ly/ngày ($-20\\%$) $\\Rightarrow K = \\frac{-20\\%}{20\\%} = -1$, tức $|K| = 1$ (**co giãn đơn vị**).

| Độ co giãn | Ý nghĩa & Phản ứng lượng cầu | Ví dụ điển hình |
| :--- | :--- | :--- |
| **$|K| > 1$** | **Co giãn nhiều** (nhạy cảm mạnh với giá) | Giá trà sữa $+10\\%$, lượng mua $-25\\%$ |
| **$|K| = 1$** | **Co giãn đơn vị** (tỷ lệ biến đổi ngang nhau) | Giá $+20\\%$, lượng cầu $-20\\%$ |
| **$|K| < 1$** | **Ít co giãn** (ít nhạy cảm với giá) | Giá gạo $+10\\%$, lượng mua $-2\\%$ |
| **$K = 0$** | Hoàn toàn không co giãn | Thuốc điều trị thiết yếu đặc trị |
| **$|K| \\to \\infty$** | Co giãn hoàn toàn | Hàng hóa thị trường cạnh tranh hoàn hảo |

### 3. Ứng dụng cho Tài sản tài chính & Khung phân tích giá 5 bước
- **Cơ chế khác biệt của tài sản tài chính:** Giá hình thành từ **dòng tiền kỳ vọng tương lai + mức độ rủi ro + tâm lý & thanh khoản** (càng đắt đôi khi cầu đầu cơ càng tăng do kỳ vọng tăng tiếp):
  - *Cổ phiếu:* Cung là lượng lưu hành/phát hành thêm; Cầu là kỳ vọng tăng trưởng EPS, cổ tức, dòng tiền và so sánh thị trường ([[tt36-tdg-doanh-nghiep]], [[luat-dn-2025-sua-doi]]).
  - *Trái phiếu:* Nghịch biến trực tiếp với lãi suất thị trường và rủi ro tín dụng của tổ chức phát hành.
  - *Ngoại tệ:* Phản ánh cán cân thương mại, dòng vốn FDI/FII, chênh lệch lãi suất và chính sách điều hành tỷ giá của NHTW.
- **Khung phân tích giá tài sản 5 tầng:** (1) Bản chất & dòng tiền tài sản → (2) Phía cung & độ khan hiếm → (3) Phía cầu, hữu dụng biên & kỳ vọng → (4) Môi trường vĩ mô, lãi suất & pháp lý → (5) Đối chiếu **Giá thị trường** vs **Giá trị nội tại / Giá trị hợp lý** ([[tt30-co-so-gia-tri]]).`,
      refIds: ['nl-hinh-thanh-gia', 'tt30-co-so-gia-tri', 'tt36-tdg-doanh-nghiep', 'luat-dn-2025-sua-doi'],
      sortOrder: 2,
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
      title: 'Sự hình thành giá cả thị trường, 5 Quy luật & Di chuyển vs Dịch chuyển Cung–Cầu',
      summaryMd:
        'Cơ chế 5 quy luật kinh tế gắn với quản lý giá của Nhà nước (Luật Giá 2023), cân bằng thừa/thiếu và phân biệt di chuyển dọc vs dịch chuyển đường cung–cầu.',
      contentMd: `### 1. Năm quy luật vận động của giá cả & Vai trò quản lý Nhà nước
1. **Quy luật Giá trị:** Hao phí cá biệt thấp hơn hao phí xã hội cần thiết ([[nl-hinh-thanh-gia]]) sẽ thu được lợi nhuận siêu ngạch; tối thiểu hóa chi phí đầu vào (*Least Cost Combination*) giúp tăng năng lực cạnh tranh.
2. **Quy luật Cạnh tranh:** Giữa người bán làm giá giảm; giữa người mua làm giá tăng; giữa người bán & người mua bên nào nắm lợi thế sẽ chi phối giá.
3. **Quy luật Cung – Cầu:** Khi giá $P_1 > P_{\\text{CB}}$ tạo **dư cung** (số lượng thừa) kéo giá giảm; khi $P_2 < P_{\\text{CB}}$ tạo **dư cầu** (số lượng thiếu) kéo giá tăng về điểm cân bằng.
4. **Quy luật Lưu thông tiền tệ ($M_n = \\frac{P \\cdot Q}{V}$):** Lượng tiền lưu thông tác động tới mặt bằng giá chung (lạm phát).
5. **Quy luật kinh tế khách quan & Sự quản lý của Nhà nước:** Nhà nước điều tiết giá qua 5 công cụ tại [[luat-gia-2023-quan-ly-gia]] & [[nd85-2024-luat-gia]] (Bình ổn giá, Định giá NN, Hiệp thương giá, Kê khai/Niêm yết giá, Kiểm tra YTHTG).

![Cân bằng cung cầu và trạng thái dư cung, thiếu hụt](./study-media/htg/can-bang-cung-cau-thua-thieu.png)

### 2. Phân biệt Di chuyển dọc vs Dịch chuyển đường Cung – Cầu
![Di chuyển dọc theo đường cầu và dịch chuyển đường cầu](./study-media/htg/di-chuyen-vs-dich-chuyen-cau.png)

| Tiêu chí | Di chuyển dọc (Thay đổi *Lượng cầu / Lượng cung*) | Dịch chuyển (Thay đổi *Cầu / Cung*) |
| :--- | :--- | :--- |
| **Nguyên nhân** | **Chỉ do giá của chính hàng hóa đó ($P$)** thay đổi *(biến nội sinh)*. | Do các **yếu tố ngoại sinh** ngoài giá chính hàng hóa đó thay đổi. |
| **Biểu diễn** | Trượt từ điểm $A \\to B \\to C$ trên **cùng một đường**. | Toàn bộ đường dịch sang **phải** (tăng) hoặc sang **trái** (giảm). |
| **Nhân tố ngoại sinh** | Không đổi (giả định *ceteris paribus*). | **Cầu:** Thu nhập, giá hàng thay thế/bổ sung, thị hiếu, kỳ vọng, quy mô dân số.<br>**Cung:** Công nghệ, giá đầu vào, kỳ vọng NSX, thuế & chính sách NN. |

> [!NOTE] **Tư duy phân tích:** Trong thực tế, chiến dịch marketing hay kỳ vọng giá tăng tiếp trong tương lai không làm thay đổi phản ứng ở mức giá hiện tại trực tiếp mà làm **dịch chuyển đường cầu** thông qua yếu tố ngoại sinh (thị hiếu, kỳ vọng).`,
      refIds: ['nl-hinh-thanh-gia', 'luat-gia-2023-quan-ly-gia', 'nd85-2024-luat-gia'],
      sortOrder: 3,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-les-nl-tinh-huong-du-bao',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'nen-tang-nguyen-ly',
      approach: 'market',
      methodTag: '',
      title: 'Tình huống thực tiễn (Giá vé Tết, Được mùa mất giá) & Khung dự báo giá hàng hóa',
      summaryMd:
        'Phân tích chuẩn cấu trúc bài thi tự luận về giá cước dịp Tết, nghịch lý nông dân trúng mùa theo |K| & lợi nhuận, và mô hình dự báo giá hàng hóa USDA/FAO/World Bank.',
      contentMd: `### 1. Tình huống 1: Tại sao dịp giáp Tết giá cước vận tải hành khách tăng cao?
![Đường cầu dịch chuyển sang phải dịp giáp Tết làm giá cân bằng tăng](./study-media/htg/dich-chuyen-cau-tet.png)
- **Nguyên nhân cung – cầu:** Cầu đi lại về quê tăng đột biến đẩy đường cầu **dịch chuyển mạnh sang phải** ($D_1 \\to D_2$), trong khi cung phương tiện, hạ tầng sân bay/bến xe gần như cứng nhắc trong ngắn hạn (thậm chí doanh nghiệp vận tải phải chạy xe **lệch chiều** rỗng khách một đầu khiến chi phí thực tế bình quân/chuyến tăng).
- **Giải pháp quản lý Nhà nước chuẩn [[luat-gia-2023-quan-ly-gia]] & [[nd85-2024-luat-gia]]:**
  1. Ưu tiên **tăng cung** (tăng chuyến, điều tiết xe dự phòng, kéo giãn thời gian cao điểm) để hạ áp lực giá cân bằng một cách nhân văn.
  2. Thực hiện **niêm yết giá**, **kê khai giá** minh bạch và **kiểm tra yếu tố hình thành giá** nếu có dấu hiệu găm vé, tăng giá bất hợp lý vi phạm Điều 7 Luật Giá 2023 ([[luat-gia-2023-d55]]).

### 2. Tình huống 2: Nhà nông thích trúng mùa hay thất mùa?
- **Bẫy độ co giãn thấp ($|K| < 1$):** Nông sản thiết yếu có cầu ít co giãn. Khi **cả vùng cùng trúng mùa**, cung tăng mạnh đẩy giá giảm sâu hơn tỷ lệ tăng sản lượng khiến **tổng doanh thu giảm** ("được mùa mất giá"), còn chi phí thu hoạch, bảo quản tăng thêm làm giảm lợi nhuận.
- **Kết luận kinh tế:** Nhà nông không thích mất mùa; điều nhà nông thực sự cần là **trúng mùa cá biệt** (hoặc trúng mùa đi kèm **giữ ổn định giá / chế biến sâu / đa dạng hóa đầu ra** để nâng độ co giãn và biên lợi nhuận).

### 3. Khung dự báo giá hàng hóa 5 bước (Chuẩn USDA / FAO / World Bank)
1. **Bảng cân đối Cung – Cầu:** $\\text{Tồn kho đầu kỳ} + \\text{Sản lượng} + \\text{Nhập khẩu} = \\text{Tiêu dùng nội địa} + \\text{Xuất khẩu} + \\text{Tồn kho cuối kỳ}$ (chỉ báo cốt lõi là tỷ lệ **Stock-to-Use**).
2. **Định giá biên chi phí & tỷ giá:** Chi phí đầu vào (năng lượng, phân bón, cước tàu), tỷ giá USD và lãi suất toàn cầu.
3. **Chu kỳ mùa vụ & yếu tố thời tiết/địa chính trị:** El Niño/La Niña, chính sách thuế xuất khẩu/hạn ngạch.
4. **Nguồn dữ liệu quốc tế tham khảo:** *USDA WASDE Reports*, *FAO AMIS*, *World Bank Commodity Markets Outlook & Pink Sheet*.`,
      refIds: ['nl-hinh-thanh-gia', 'luat-gia-2023-quan-ly-gia', 'luat-gia-2023-d55', 'nd85-2024-luat-gia'],
      sortOrder: 4,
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
      title: 'Thị trường Độc quyền, Phân biệt giá 3 cấp & 5 Nhóm Chỉ tiêu giá trong Thẩm định giá',
      summaryMd:
        'Nguyên tắc tối đa hóa lợi nhuận độc quyền (MR = MC, P > MC), phân biệt giá cấp 1–2–3 và hệ thống 5 nhóm chỉ tiêu giá chuẩn hóa theo Luật Giá 2023, TT 30/32/36/42 & Luật Đất đai 2024.',
      contentMd: `### 1. Giá cả trên thị trường Độc quyền & Phân biệt giá 3 cấp ([[nl-doc-quyen-phan-biet-gia]])
- **Đặc trưng độc quyền:** Sản phẩm không có hàng thay thế gần gũi; DN là **Price Maker** (chủ động sản lượng hoặc giá). Đường cầu dốc xuống khiến doanh thu biên $MR$ luôn nằm dưới đường cầu $AR$.
- **Tối đa hóa lợi nhuận:** Xác định sản lượng tại **$MR = MC$**, ấn định mức giá bán **$P > MC$** thu lợi nhuận độc quyền *(trong cạnh tranh không hoàn toàn gồm: Cạnh tranh mang tính độc quyền và Độc quyền nhóm)*.
- **Phân biệt giá 3 cấp:** Cấp 1 (giá sẵn lòng trả từng KH) · Cấp 2 (theo bậc sản lượng — VD bảng giá điện 6 bậc) · Cấp 3 (theo nhóm KH tách biệt: cầu ít co giãn chịu giá cao, cầu co giãn nhiều chịu giá thấp).

![Phân biệt giá cấp 3 theo độ co giãn của cầu](./study-media/htg/phan-biet-gia-cap-3.png)

### 2. Năm nhóm Chỉ tiêu giá chuẩn hóa theo Pháp luật Việt Nam hiện hành
| Nhóm chỉ tiêu | Nội dung chuẩn trong Thẩm định giá | Căn cứ pháp lý liên đới |
| :--- | :--- | :--- |
| **1. Cơ sở giá trị** | 5 cơ sở: Giá trị thị trường, Giá trị thuê thị trường, Giá trị đầu tư, Giá trị bắt buộc phải bán, Giá trị ngang bằng (và Giá trị hợp lý BCTC). | [[tt30-co-so-gia-tri]] |
| **2. Mức giá & Đơn giá so sánh** | Đơn giá (đồng/$\\text{m}^2$, triệu/ha); **Mức giá chỉ dẫn** (sau điều chỉnh lệch TB **$\\le 15\\%$**); **Mức giá kết luận** (theo 4 tiêu chí chốt giá). | [[tt32-thi-truong]] |
| **3. Tỷ số & Bội số thị trường** | $R_0 = I_0 / V_0$; $GIM$; 6 tỷ số DN ($P/E, P/S, P/B, EV/EBITDA, EV/S, EV/EBIT$, cửa sổ niêm yết **30 ngày**). | [[tt32-thu-nhap]], [[tt36-tdg-doanh-nghiep]], [[luat-dn-2025-sua-doi]] |
| **4. Chỉ số giá (Cost Index)** | Quy đổi chi phí lịch sử sang mặt bằng chi phí thay thế/tái tạo hiện hành tại thời điểm thẩm định. | [[tt32-chi-phi]] |
| **5. Chỉ tiêu Giá đất NN** | **Lưu ý pháp lý:** Định giá đất thực hiện theo **Luật Đất đai 2024** *(ngoài phạm vi điều chỉnh của TT 42/2024 và ưu tiên luật chuyên ngành theo K4 Đ3 Luật Giá 2023)*. Luật Đất đai 2024 **bãi bỏ Khung giá đất**, chuyển sang **Bảng giá đất hằng năm** từ 01/01/2026 sát thị trường và giá đất cụ thể. | [[luat-gia-2023-quan-ly-gia]], [[tt42-tdg-bds]] |`,
      refIds: [
        'nl-doc-quyen-phan-biet-gia',
        'tt30-co-so-gia-tri',
        'tt32-thi-truong',
        'tt36-tdg-doanh-nghiep',
        'tt42-tdg-bds',
        'luat-gia-2023-quan-ly-gia',
      ],
      sortOrder: 5,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
  ];
}
