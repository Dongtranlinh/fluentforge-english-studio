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
      title: 'Bản chất hình thành giá: Phân biệt Giá cả – Giá trị, 3 Hướng tiếp cận & Quy luật Cung – Cầu',
      summaryMd:
        'Phân biệt Giá cả – Giá trị – Chi phí, Nghịch lý Kim cương – Nước lã, 3 hướng tiếp cận hình thành giá (Cung, Cầu, Tổng hợp 2 phía & độ co giãn |K|), cùng toàn bộ Quy luật Cung – Cầu và mô hình dịch chuyển cân bằng.',
      contentMd: `### 1. Phân biệt Giá cả – Giá trị – Chi phí & Nghịch lý Kim cương – Nước lã
> [!NOTE] **Nguyên tắc phân biệt cốt lõi:** **Giá trị** là khái niệm lý luận được giải thích theo từng trường phái kinh tế (hoặc số tiền ước tính phản ánh công năng, lợi ích kinh tế trong [[tt30-co-so-gia-tri]]); **Giá cả** là biểu hiện bằng tiền trong trao đổi và có thể **cao hơn hoặc thấp hơn** giá trị tùy quan hệ cung – cầu và sức mua đồng tiền.

| Phạm trù | Bản chất kinh tế | Tính chất & Thời điểm | Quan hệ với 2 phạm trù còn lại |
| :--- | :--- | :--- | :--- |
| **Giá cả (Price)** | Số tiền thực tế thỏa thuận, giao dịch giữa người mua và người bán. | Hiện tượng thị trường, mang tính lịch sử/cá biệt tại giao dịch cụ thể. | Biểu hiện bằng tiền của giá trị; dao động xoay quanh giá trị theo cung – cầu. |
| **Giá trị (Value)** | Lợi ích kinh tế (dòng tiền, công năng) hoặc hao phí LĐXH kết tinh (tùy trường phái). | Ý kiến ước tính chuyên môn hoặc bản chất nội tại tại thời điểm TĐG. | Là **cơ sở hình thành** giá cả thị trường; không đồng nhất với giá giao dịch cá biệt. |
| **Chi phí (Cost)** | Tổng nguồn lực, tiền tệ bỏ ra để sản xuất, tạo lập hoặc mua tài sản. | Thực chi đã phát sinh (lịch sử) hoặc dự toán tái tạo/thay thế. | Chi phí không tự động bằng giá trị (tạo ra TS kém hữu ích thì giá trị vẫn thấp). |

- **Nghịch lý Kim cương vs Nước lã:** (1) *Xét giá trị sử dụng sinh tồn:* Nước cao hơn kim cương vì thiết yếu cho sự sống (A. Smith phân biệt rõ giá trị sử dụng & giá trị trao đổi); (2) *Xét hữu dụng biên & khan hiếm:* Nước dồi dào nên hữu dụng biên gần bằng $0$, còn kim cương cực khan hiếm nên hữu dụng biên rất cao; (3) *Xét lý thuyết Giá trị – Lao động:* Khai thác, chế tác kim cương tốn hao phí LĐXH khổng lồ nên giá trị trao đổi vượt trội.

### 2. Ba hướng tiếp cận hình thành giá
#### 2.1. Hướng tiếp cận từ phía Cung (Lý thuyết Giá trị – Lao động)
- **William Petty (1623–1687):** Cha đẻ KTCT học; trong *"Bàn về thuế khóa và lệ phí"* đưa ra 3 khái niệm: **Giá cả tự nhiên** (hao phí LĐ trong ĐK bình thường = giá trị hàng hóa, tỷ lệ nghịch năng suất LĐ), **Giá cả nhân tạo** (giá thị trường do giá trị + cung–cầu quyết định) và **Giá cả chính trị** (trường hợp đặc biệt của giá cả tự nhiên trong ĐK chính trị bất lợi). *Hạn chế:* chưa phân biệt giá trị với giá trị sử dụng và tính xã hội của giá trị.
- **Adam Smith (1723–1790):** Người đầu tiên phân biệt rõ **giá trị** và **giá trị sử dụng**; lượng giá trị đo bằng **hao phí lao động trung bình cần thiết** (gồm lao động sống + lao động quá khứ).
- **David Ricardo (1772–1823):** Cấu thành giá trị $c + v + m$ ($c$: tư bản bất biến — TLSX chuyển dần giá trị, không tự tăng; $v$: tư bản khả biến — mua sức LĐ tạo giá trị mới lớn hơn; $m$: giá trị thặng dư). *Điểm khác:* ông cho rằng LĐXH cần thiết tính trong **điều kiện sản xuất xấu nhất**.
- **Kinh tế tiểu tư sản:** **Sismondi** (thước đo là thời gian LĐXH cần thiết; chỉ ra mâu thuẫn giá trị–giá trị sử dụng và giá trị–giá cả) và **P. Proudhon** (GTSD gắn sự dồi dào, GT trao đổi gắn sự khan hiếm).
- **Karl Marx (1818–1883):** Khẳng định tính hai mặt của lao động (cụ thể & trừu tượng); lượng giá trị là **thời gian lao động xã hội cần thiết trong điều kiện sản xuất trung bình của ngành**. *Tình huống điển hình:* Vụ kiện bán phá giá cá ba sa VN tại Mỹ — thẩm phán chọn nước có ĐK sản xuất trung bình (Bangladesh, sau đó Indonesia) để đối chiếu giá thành.

#### 2.2. Hướng tiếp cận từ phía Cầu (Lý thuyết Hữu dụng & Ích lợi biên)
- **J.B. Say (Hậu cổ điển):** Đồng nhất giá trị với giá trị sử dụng; tính hữu ích quyết định giá trị; không chỉ lao động mà cả tư bản và tự nhiên đều tham gia tạo giá trị.
- **Trường phái Tân cổ điển / Thành Viên (C. Menger, Böhm-Bawerk, Von Wieser):** Thay "hàng hóa" bằng **"sản phẩm kinh tế"** với **4 tính chất**: (1) thỏa mãn nhu cầu hiện tại; (2) công dụng được biết rõ; (3) có khả năng sử dụng; (4) **số lượng có hạn (khan hiếm)**. Theo **quy luật hữu dụng biên giảm dần**, tiêu dùng càng tăng thì hữu dụng biên càng giảm; vật vô hạn (không khí) có giá bằng $0$, vật càng khan hiếm dễ bị đầu cơ và có giá rất cao.

#### 2.3. Hướng tiếp cận từ cả hai phía (Cung – Cầu & Giá cả cân bằng — Alfred Marshall)
- **Cơ chế tổng hợp:** Về phía **người mua**, giá cả dựa vào **hữu dụng biên** (giá sẵn lòng trả); về phía **người bán**, giá cả dựa vào **chi phí sản xuất** (giá sẵn lòng bán). Sự va chạm cung–cầu xác lập **giá cả cân bằng**.
- **Độ co giãn của cầu theo giá ($K$):** $$K = \\frac{\\%\\text{ biến đổi lượng cầu hàng hóa } X}{\\%\\text{ biến đổi giá hàng hóa } X}$$
- **Ví dụ Trà sữa:** Giá tăng $20.000 \\to 24.000$ đ ($+20\\%$), lượng mua giảm $100 \\to 80$ ly/ngày ($-20\\%$) $\\Rightarrow K = \\frac{-20\\%}{20\\%} = -1 \\Rightarrow |K| = 1$ (**co giãn đơn vị**).

| Độ co giãn | Ý nghĩa & Phản ứng lượng cầu | Ví dụ điển hình |
| :--- | :--- | :--- |
| **$|K| > 1$** | **Co giãn nhiều** (nhạy cảm mạnh với giá) | Giá trà sữa $+10\\%$, lượng mua $-25\\%$ |
| **$|K| = 1$** | **Co giãn đơn vị** (tỷ lệ biến đổi ngang nhau) | Giá $+20\\%$, lượng cầu $-20\\%$ |
| **$|K| < 1$** | **Ít co giãn** (ít nhạy cảm với giá) | Giá gạo $+10\\%$, lượng mua $-2\\%$ |
| **$K = 0$** | Hoàn toàn không co giãn | Thuốc điều trị thiết yếu đặc trị |
| **$|K| \\to \\infty$** | Co giãn hoàn toàn | Hàng hóa thị trường cạnh tranh hoàn hảo |

### 3. Quy luật Cung – Cầu, Mô hình dịch chuyển & Giá trị cân bằng
#### 3.1. Cầu hàng hóa, Quy luật Cầu & Phân biệt Cầu vs Mức cầu
- **Quy luật cầu:** Khi giá tăng thì lượng cầu giảm và ngược lại (nghịch biến, *ceteris paribus*).
- **Ví dụ phân biệt nhanh (Xăng / Trà sữa):** Giá xe hoặc giá trà sữa giảm $\\Rightarrow$ thay đổi **Mức cầu** (trượt dọc); Nhà nước cấm xe xăng hoặc KOL quảng bá trà sữa $\\Rightarrow$ thay đổi **Cầu** (dịch chuyển cả đường).

| Tiêu chí | Cầu (*Demand*) | Mức cầu / Lượng cầu (*Quantity Demanded*) |
| :--- | :--- | :--- |
| **Bản chất** | Toàn bộ quan hệ giá – số lượng sẵn lòng và có khả năng mua ở mọi mức giá. | Một số lượng cụ thể tại một mức giá xác định. |
| **Nhân tố tác động** | **Yếu tố ngoại sinh:** Thu nhập, giá hàng thay thế/bổ sung, thị hiếu, kỳ vọng giá tương lai, quy mô thị trường. | **Yếu tố nội sinh:** Chỉ do giá của chính hàng hóa đó ($P$) thay đổi. |
| **Đồ thị** | **Dịch chuyển cả đường** sang phải (tăng) hoặc sang trái (giảm). | **Trượt dọc** từ điểm này sang điểm khác trên cùng một đường cầu. |

![Di chuyển dọc theo đường cầu và dịch chuyển đường cầu](./study-media/htg/di-chuyen-vs-dich-chuyen-cau.png)

#### 3.2. Cung hàng hóa, Quy luật Cung & Phân biệt Cung vs Mức cung
- **Quy luật cung:** Khi giá tăng thì lượng cung tăng và ngược lại (đồng biến, *ceteris paribus*).
- **Phân biệt 3 khái niệm hay nhầm:** **Sản lượng SX / tồn kho** (toàn bộ SP tạo ra/trong kho) $\\neq$ **Số cung** (lượng dự định & sẵn sàng bán ở các mức giá) $\\neq$ **Số lượng bán được thực tế** (giao dịch thành công; có thể nhỏ hơn số cung khi thị trường dư thừa).

| Tiêu chí | Cung (*Supply*) | Mức cung / Lượng cung (*Quantity Supplied*) |
| :--- | :--- | :--- |
| **Bản chất** | Toàn bộ kế hoạch cung ứng ứng với các mức giá khác nhau. | Sản lượng cung ứng cụ thể tại một mức giá xác định. |
| **Nhân tố tác động** | **Yếu tố ngoại sinh:** Công nghệ, giá đầu vào, kỳ vọng NSX, thuế & quy định Chính phủ, thời tiết & số DN trong ngành. | **Yếu tố nội sinh:** Chỉ do giá của chính hàng hóa đó ($P$) thay đổi. |
| **Đồ thị** | **Dịch chuyển cả đường** sang phải (tăng) hoặc trái (giảm); VD công nghệ tưới tự động giúp cung cà phê tăng. | **Trượt dọc** trên cùng một đường cung (mở rộng hoặc thu hẹp lượng cung). |

![Các yếu tố ngoại sinh làm đường cung dịch chuyển](./study-media/htg/dich-chuyen-cung.png)

#### 3.3. Mô hình Cân bằng thị trường & Thay đổi Giá trị cân bằng $(P^*, Q^*)$
- **Giá cân bằng thị trường ($P_{\\text{CB}}$):** Xác lập tại $Q_S = Q_D$ (thực tế không quan sát trực tiếp được mà chỉ ước lượng qua hàm cung–cầu). Khi $P_1 > P_{\\text{CB}}$ tạo **dư cung** (cạnh tranh người bán hạ giá); khi $P_2 < P_{\\text{CB}}$ tạo **dư cầu** (cạnh tranh người mua đẩy giá lên).

![Cân bằng cung cầu và trạng thái dư cung, thiếu hụt](./study-media/htg/can-bang-cung-cau-thua-thieu.png)

- **Mô hình dịch chuyển làm thay đổi Giá trị cân bằng:** Khi yếu tố ngoại sinh làm cầu tăng ($D \\to D_1$), điểm cân bằng dịch từ $(P_0, Q_0)$ lên $(P_1, Q_1)$ khiến giá tăng mạnh. Khi cung kịp mở rộng ($S \\to S_1$), cân bằng mới $(P_2, Q_2)$ giúp giá hạ về gần mức cũ nhưng sản lượng giao dịch tăng lên $Q_2$.

![Giá cân bằng thay đổi khi đường cung và đường cầu dịch chuyển](./study-media/htg/thay-doi-gia-can-bang.png)

#### 3.4. Mở rộng sang Tài sản tài chính & Khung phân tích giá 5 tầng
- **Cơ chế định giá tài sản tài chính:** Giá gắn với **dòng tiền kỳ vọng tương lai + rủi ro + thanh khoản**: *Cổ phiếu* (cung lưu hành vs cầu kỳ vọng EPS, cổ tức, [[tt36-tdg-doanh-nghiep]]); *Trái phiếu* (nghịch biến lãi suất & rủi ro tín dụng); *Ngoại tệ* (cán cân thương mại, FDI/FII, chênh lệch lãi suất).
- **Khung 5 tầng:** (1) Bản chất & dòng tiền → (2) Cung & khan hiếm → (3) Cầu, hữu dụng biên & kỳ vọng → (4) Vĩ mô & pháp lý → (5) Đối chiếu **Giá thị trường** vs **Giá trị hợp lý** ([[tt30-co-so-gia-tri]]).`,
      refIds: ['nl-hinh-thanh-gia', 'nl-quy-luat-gia-thi-truong', 'tt30-co-so-gia-tri', 'tt36-tdg-doanh-nghiep'],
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
      title: 'Các quy luật tác động đến giá cả thị trường & Chức năng của giá cả',
      summaryMd:
        '4 chức năng kinh tế của giá cả và 5 quy luật vận động giá thị trường (Giá trị, Cạnh tranh, Cung – Cầu kết nối với phần Bản chất hình thành giá, Lưu thông tiền tệ Mn = PQ/V và Quản lý Nhà nước).',
      contentMd: `### 1. Đặc điểm & Bốn chức năng kinh tế cốt lõi của Giá cả thị trường
- **Đặc điểm liên thông:** Giá thị trường trong nước chịu sự chi phối của các quy luật kinh tế nội địa và ảnh hưởng lớn từ giá thế giới (trừ các mặt hàng thiết yếu do Nhà nước kiểm soát giá).
- **Chức năng thông tin:** Truyền tải nhanh tín hiệu khan hiếm, cung–cầu và thị hiếu để người SX và người tiêu dùng điều chỉnh quyết định.
- **Chức năng phân bổ nguồn lực kinh tế:** Điều hướng dòng vốn, đất đai, lao động rời ngành dư cung sang ngành có nhu cầu và tỷ suất sinh lời cao.
- **Chức năng thúc đẩy tiến bộ kỹ thuật:** Áp lực hạ hao phí cá biệt thấp hơn hao phí XH cần thiết buộc DN cải tiến công nghệ.
- **Chức năng tính toán chi phí & hiệu quả:** Thước đo bằng tiền thống nhất để hạch toán giá thành, doanh thu, lợi nhuận và điểm hòa vốn.

### 2. Năm quy luật kinh tế tác động đến sự vận động của giá cả thị trường
1. **Quy luật Giá trị:** Sản xuất và trao đổi dựa trên **hao phí lao động xã hội cần thiết** (trao đổi ngang giá khi lợi ích hai bên tương xứng). Doanh nghiệp hạ được hao phí cá biệt thấp hơn mức trung bình ngành (tối thiểu hóa chi phí *Least Cost Combination*, nâng năng lực cạnh tranh) sẽ thu được **lợi nhuận siêu ngạch**. Trong lưu thông, giá cả xoay quanh giá trị nhưng **tổng giá cả bằng tổng giá trị**.
2. **Quy luật Cạnh tranh:** Diễn ra theo 3 hướng: (a) *Giữa những người bán* $\\Rightarrow$ giá bán có xu hướng **giảm**; (b) *Giữa những người mua* $\\Rightarrow$ giá bán có xu hướng **tăng**; (c) *Giữa người bán và người mua* $\\Rightarrow$ **bên có lợi thế hơn chi phối giá** (VD lợi thế người bán: điện, nước; lợi thế người mua: nông sản thời vụ).
3. **Quy luật Cung – Cầu:** Thông qua vận động cung – cầu, thị trường hình thành và điều tiết giá cả tiến về điểm cân bằng $P_{\\text{CB}}$ ($D>S \\Rightarrow P>\\text{GT}$; $D<S \\Rightarrow P<\\text{GT}$; $D=S \\Rightarrow P=\\text{GT}$), là cơ sở ổn định giá từng loại hàng hóa.
4. **Quy luật Lưu thông tiền tệ (Karl Marx):** $$M_n = \\frac{P \\cdot Q}{V}$$ Trong đó $M_n$ là lượng tiền lưu thông, $PQ$ là tổng giá cả hàng hóa ($\\text{giá} \\times \\text{lượng}$), $V$ là tốc độ lưu thông bình quân của tiền. Nếu lượng hàng hóa $Q$ không đổi mà tăng $M_n$ hoặc tăng tốc độ $V$ thì mặt bằng giá tăng (lạm phát) $\\Rightarrow$ **ổn định sức mua đồng tiền** là điều kiện ổn định giá cả hàng hóa.
5. **Các quy luật kinh tế khách quan khác & Sự quản lý của Nhà nước:** Nhà nước can thiệp trực tiếp (giá tối đa, giá tối thiểu) và gián tiếp (thuế, trợ cấp, chính sách tiền tệ), hạn chế tác động tiêu cực của độc quyền và hỗ trợ các ngành rủi ro lớn, vòng quay vốn chậm, thiết yếu quốc kế dân sinh qua 5 công cụ tại [[luat-gia-2023-quan-ly-gia]] & [[nd85-2024-luat-gia]] (Bình ổn giá, Định giá NN, Hiệp thương giá, Kê khai/Niêm yết giá, Kiểm tra YTHTG).

> [!TIP] **Kết nối với phần Bản chất hình thành giá:** Toàn bộ phân tích chi tiết Cầu vs Mức cầu, Cung vs Mức cung, trượt dọc vs dịch chuyển đường cung–cầu và mô hình thay đổi giá trị cân bằng được trình bày tại thẻ [[nl-hinh-thanh-gia]] và bài phía trên: [↗ Mở bài Bản chất hình thành giá & Quy luật Cung – Cầu](#lesson-card-val-les-nl-ban-chat-gia-ca).`,
      refIds: ['nl-quy-luat-gia-thi-truong', 'nl-hinh-thanh-gia', 'luat-gia-2023-quan-ly-gia', 'nd85-2024-luat-gia'],
      sortOrder: 3,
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
      title: 'Cấu trúc thị trường độc quyền, Phân biệt giá 3 cấp & 5 Nhóm Chỉ tiêu giá',
      summaryMd:
        'Phân biệt Độc quyền hoàn toàn (bán/mua) vs Cạnh tranh không hoàn toàn (Cạnh tranh mang tính độc quyền & Độc quyền nhóm), cơ chế MR = MC, P > MC, điều tiết NN, phân biệt giá 3 cấp và 5 nhóm chỉ tiêu giá.',
      contentMd: `### 1. Khái niệm, Tiêu chí nhận diện & Phân loại Cấu trúc thị trường Độc quyền
- **Tiêu chí nhận diện cốt lõi:** Muốn biết có độc quyền hay không phải kiểm tra xem sản phẩm của doanh nghiệp có tìm được **sản phẩm thay thế gần gũi** hay không. Nhà độc quyền là **"Người quyết định giá" (Price Maker)**, chủ động khống chế sản lượng hoặc áp đặt giá.
- **Độc quyền hoàn toàn bán vs Độc quyền hoàn toàn mua:** *Độc quyền hoàn toàn bán* là thị trường chỉ có **duy nhất 1 người bán**, giá cao hơn cân bằng cạnh tranh hoàn toàn; *Độc quyền hoàn toàn mua* chỉ có **1 người mua**, có quyền ép mua **thấp hơn** giá cân bằng cạnh tranh hoàn toàn.
- **Cạnh tranh không hoàn toàn (2 hình thái trung gian):** (1) **Cạnh tranh mang tính độc quyền** (gần CTHH hơn, nhiều DN nhưng SP có sự khác biệt nên có quyền định giá hạn chế, hình thành nhiều nhóm giá); (2) **Độc quyền nhóm** (gần ĐQHT hơn, ít DN lớn và **phụ thuộc lẫn nhau** — một DN đổi giá ảnh hưởng trực tiếp đối thủ, nên lựa chọn định giá **hòa bình kinh tế**, **chèn ép** hoặc **thỏa hiệp**).

| Cấu trúc thị trường | Số DN & Sản phẩm | Quyền định giá | Mặt bằng giá so sánh | Hành vi cạnh tranh đặc thù |
| :--- | :--- | :--- | :--- | :--- |
| **Cạnh tranh hoàn toàn** | Vô số DN; SP đồng nhất | *Price Taker* (chấp nhận giá) | $P = MC$ (thấp nhất) | Không ai chi phối được giá thị trường |
| **Cạnh tranh mang tính độc quyền** | Nhiều DN; SP có sự khác biệt | Chủ động nhẹ (nhiều nhóm giá) | Cao hơn CTHH, thấp hơn ĐQHT | Nhóm SP ít khác biệt giữ cùng mặt bằng giá |
| **Độc quyền nhóm** | Ít DN lớn; SP đồng nhất/khác biệt | Phụ thuộc lẫn nhau rất mạnh | Cao gần ĐQHT | Định giá **hòa bình kinh tế**, **chèn ép** hoặc **thỏa hiệp** |
| **Độc quyền hoàn toàn** | Duy nhất 1 người bán (hoặc mua) | *Price Maker* toàn quyền | $P > MC$ (bán) / thấp hơn CB (mua) | Hưởng lợi nhuận độc quyền; bị NN kiểm soát giá |

### 2. Cơ chế định giá tối đa hóa lợi nhuận & Điều tiết của Nhà nước
- **Đường cầu & Doanh thu biên:** Đường cầu của nhà độc quyền chính là đường cầu thị trường (dốc xuống), nên doanh thu biên $MR$ luôn nằm dưới đường cầu $AR$.
- **Tối đa hóa lợi nhuận:** Nhà độc quyền chọn sản lượng tối ưu tại **$MR = MC$** và định giá trên đường cầu ở mức **$P^* > MC$**, thu khoản **lợi nhuận độc quyền** (vượt trên lợi nhuận đầu tư thông thường).
- **Điều tiết của Nhà nước ([[luat-gia-2023-quan-ly-gia]]):** Để bảo vệ bên yếu thế, Chính phủ quy định **giá bán tối đa** (đối với độc quyền bán) hoặc **giá mua tối thiểu** (đối với độc quyền mua) tương đương giá cân bằng ước tính nếu thị trường đó là cạnh tranh hoàn toàn.

### 3. Chiến lược Phân biệt giá 3 cấp ([[nl-doc-quyen-phan-biet-gia]])
- **Phân biệt giá cấp 1:** Định giá theo đúng mức sẵn lòng trả tối đa của từng khách hàng (đấu giá, đàm phán cá biệt) nhằm chiếm đoạt toàn bộ thặng dư tiêu dùng.
- **Phân biệt giá cấp 2:** Định giá thay đổi theo từng khối lượng / bậc sản lượng tiêu thụ (VD: Biểu giá bán lẻ điện sinh hoạt 6 bậc).

![Biểu giá bán lẻ điện sinh hoạt 6 bậc minh họa phân biệt giá cấp 2](./study-media/htg/phan-biet-gia-cap-2-dien.png)

- **Phân biệt giá cấp 3:** Chia khách hàng theo nhóm tách biệt dựa vào độ co giãn cầu theo giá ($|K| < 1 \\Rightarrow$ giá cao; $|K| > 1 \\Rightarrow$ giá thấp). **Hai điều kiện bắt buộc:** (1) phân khúc được thị trường theo độ co giãn; (2) các phân khúc tách biệt hoàn toàn, **không mua đi bán lại** giữa các nhóm (VD giá điện SX theo khung giờ, giá nước TP.HCM).

![Phân biệt giá cấp 3 theo độ co giãn của cầu](./study-media/htg/phan-biet-gia-cap-3.png)

### 4. Năm nhóm Chỉ tiêu giá chuẩn hóa theo Pháp luật Việt Nam hiện hành
| Nhóm chỉ tiêu | Nội dung chuẩn trong Thẩm định giá | Căn cứ pháp lý liên đới |
| :--- | :--- | :--- |
| **1. Cơ sở giá trị** | 5 cơ sở: Giá trị thị trường, Giá trị thuê thị trường, Giá trị đầu tư, Giá trị bắt buộc phải bán, Giá trị ngang bằng (và Giá trị hợp lý BCTC). | [[tt30-co-so-gia-tri]] |
| **2. Mức giá & Đơn giá so sánh** | Đơn giá (đồng/$\\text{m}^2$, triệu/ha); **Mức giá chỉ dẫn** (sau điều chỉnh lệch TB **$\\le 15\\%$**); **Mức giá kết luận** (theo 4 tiêu chí chốt giá). | [[tt32-thi-truong]] |
| **3. Tỷ số & Bội số thị trường** | $R_0 = I_0 / V_0$; $GIM$; 6 tỷ số DN ($P/E, P/S, P/B, EV/EBITDA, EV/S, EV/EBIT$, cửa sổ niêm yết **30 ngày**). | [[tt32-thu-nhap]], [[tt36-tdg-doanh-nghiep]], [[luat-dn-2025-sua-doi]] |
| **4. Chỉ số giá (Cost Index)** | Quy đổi chi phí lịch sử sang mặt bằng chi phí thay thế/tái tạo hiện hành tại thời điểm thẩm định. | [[tt32-chi-phi]] |
| **5. Chỉ tiêu Giá đất NN** | **Lưu ý pháp lý:** Định giá đất thực hiện theo **Luật Đất đai 2024** *(ngoài phạm vi điều chỉnh của TT 42/2024 và ưu tiên luật chuyên ngành theo K4 Đ3 Luật Giá 2023)*. Luật Đất đai 2024 **bãi bỏ Khung giá đất**, chuyển sang **Bảng giá đất hằng năm** từ 01/01/2026 sát thị trường và giá đất cụ thể. | [[luat-gia-2023-quan-ly-gia]], [[tt42-tdg-bds]] |`,
      refIds: [
        'nl-doc-quyen-phan-biet-gia',
        'nl-hinh-thanh-gia',
        'nl-quy-luat-gia-thi-truong',
        'tt30-co-so-gia-tri',
        'tt32-thi-truong',
        'tt36-tdg-doanh-nghiep',
        'tt42-tdg-bds',
        'luat-gia-2023-quan-ly-gia',
      ],
      sortOrder: 4,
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
      refIds: [
        'nl-hinh-thanh-gia',
        'nl-quy-luat-gia-thi-truong',
        'luat-gia-2023-quan-ly-gia',
        'luat-gia-2023-d55',
        'nd85-2024-luat-gia',
      ],
      sortOrder: 5,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
  ];
}
