import { KbReference } from '../../../engines/knowledge/types';
import { SEED_STAMP, VALUATION_DOMAIN_ID } from './constants';

export function createFoundationPrinciplesRefsSeed(): KbReference[] {
  return [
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
      relatedRefCodes: [
        'tt32-chi-phi',
        'tt30-co-so-gia-tri',
        'tt31-thu-thap-thong-tin',
        'nl-hinh-thanh-gia',
      ],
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
      symbolNotation: 'P, V, S, D, K',
      title: 'Bản chất hình thành giá: Giá cả – Giá trị, 3 Hướng tiếp cận & Quy luật Cung – Cầu',
      summaryMd:
        'Phân biệt **Giá cả – Giá trị – Chi phí**, 3 hướng tiếp cận (**Cung/Lao động** · **Cầu/Hữu dụng biên** · **Tổng hợp Cung–Cầu A. Marshall** & độ co giãn $K$) và **Quy luật Cung–Cầu** (trượt dọc vs dịch chuyển, cân bằng $P_{\\text{CB}}$).',
      contentMd: `### 1. Phân biệt Giá cả – Giá trị – Chi phí
- **Giá trị (Value):** Khái niệm lý luận được giải thích theo từng trường phái kinh tế (hoặc số tiền ước tính phản ánh lợi ích kinh tế trong [[tt30-co-so-gia-tri]]).
- **Giá cả (Price):** Biểu hiện bằng tiền trong trao đổi thực tế; có thể **cao hơn hoặc thấp hơn** giá trị lý luận tùy cung–cầu và sức mua đồng tiền.
- **Chi phí (Cost):** Tổng nguồn lực bỏ ra để sản xuất, tạo lập hoặc mua tài sản (không tự động đồng nhất với giá trị).

### 2. Ba hướng tiếp cận hình thành giá
- **Phía Cung (Giá trị – Lao động):** W. Petty (*giá cả tự nhiên* = giá trị ĐK bình thường; *giá cả nhân tạo* = giá thị trường theo cung–cầu; *giá cả chính trị* = ĐK chính trị bất lợi); A. Smith (phân biệt GT & GTSD, hao phí LĐ trung bình cần thiết); D. Ricardo ($c+v+m$, ĐK SX xấu nhất); Tiểu tư sản (Sismondi, P. Proudhon); K. Marx (LĐ cụ thể/trừu tượng, thời gian LĐXH cần thiết trung bình ngành).
- **Phía Cầu (Hữu dụng biên):** J.B. Say (đồng nhất GT–GTSD, tính hữu ích quyết định giá trị); Trường phái Tân cổ điển / Viên (C. Menger, Böhm-Bawerk, Von Wieser — 4 tính chất *sản phẩm kinh tế*, quy luật hữu dụng biên giảm dần & khan hiếm).
- **Tổng hợp 2 phía (A. Marshall):** Người mua dựa vào **hữu dụng biên** (giá sẵn lòng trả), người bán dựa vào **chi phí sản xuất** (giá sẵn lòng bán) $\\Rightarrow$ giá cân bằng tại giao điểm Cung–Cầu + độ co giãn cầu theo giá $K = \\frac{\\%\\Delta Q_d}{\\%\\Delta P}$.

### 3. Quy luật Cung – Cầu, Dịch chuyển & Giá trị cân bằng
- **Phân biệt:** *Cầu / Cung* (toàn bộ quan hệ giá–lượng) vs *Mức cầu / Mức cung* (1 lượng cụ thể tại 1 mức giá); *Sản lượng SX (tồn kho)* vs *Số cung (dự định bán)* vs *Số lượng bán được thực tế*.
- **Nội sinh vs Ngoại sinh:** Giá chính hàng hóa ($P$) đổi $\\Rightarrow$ **di chuyển dọc** trên cùng một đường; yếu tố ngoại sinh đổi $\\Rightarrow$ **dịch chuyển** cả đường sang phải (tăng) hoặc trái (giảm).
- **Cơ chế cân bằng:** $P_1 > P_{\\text{CB}}$ tạo dư cung (cạnh tranh người bán kéo giá giảm); $P_2 < P_{\\text{CB}}$ tạo dư cầu (cạnh tranh người mua đẩy giá tăng); khi $D, S$ dịch chuyển sẽ hình thành mặt bằng giá trị cân bằng mới $(P^*, Q^*)$.`,
      relatedRefCodes: [
        'nl-quy-luat-gia-thi-truong',
        'nl-doc-quyen-phan-biet-gia',
        'tt30-co-so-gia-tri',
        'nl-thay-the',
        'ct-gia-thanh-hoa-von',
      ],
      tags: ['nguyen-ly', 'hinh-thanh-gia', 'cung-cau', 'nen-tang-nguyen-ly'],
      sortOrder: 21,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-nl-quy-luat-gia-thi-truong',
      domainId: VALUATION_DOMAIN_ID,
      code: 'nl-quy-luat-gia-thi-truong',
      refType: 'principle',
      docNumber: 'Hình thành giá cả TT (Cô Hạnh)',
      effectiveStatus: 'active',
      symbolNotation: 'Mn = PQ/V',
      title: 'Các quy luật tác động đến giá cả thị trường (5 Quy luật & 4 Chức năng)',
      summaryMd:
        '5 quy luật chi phối giá thị trường: **Giá trị** · **Cạnh tranh** · **Cung – Cầu** ([[nl-hinh-thanh-gia]]) · **Lưu thông tiền tệ** ($M_n = \\frac{PQ}{V}$) · **Quy luật KT khách quan & Quản lý Nhà nước** cùng 4 chức năng giá cả.',
      contentMd: `### 1. Năm quy luật chi phối sự vận động của giá cả thị trường
1. **Quy luật Giá trị:** Sản xuất và trao đổi dựa trên **hao phí lao động xã hội cần thiết** (trao đổi ngang giá). Hao phí cá biệt thấp hơn mức trung bình ngành giúp thu lợi nhuận siêu ngạch; giá cả xoay quanh giá trị nhưng tổng giá cả bằng tổng giá trị.
2. **Quy luật Cạnh tranh:** Giữa người bán làm giá giảm; giữa người mua làm giá tăng; giữa người bán và người mua bên có lợi thế hơn sẽ chi phối giá.
3. **Quy luật Cung – Cầu (kết nối [[nl-hinh-thanh-gia]]):** Điều tiết giá thị trường xoay quanh và tiến về điểm cân bằng $P_{\\text{CB}}$ ($D>S \\Rightarrow P>\\text{GT}$; $D<S \\Rightarrow P<\\text{GT}$; $D=S \\Rightarrow P=\\text{GT}$). Xem đầy đủ cơ chế trượt dọc, dịch chuyển và cân bằng tại [[nl-hinh-thanh-gia]].
4. **Quy luật Lưu thông tiền tệ (Karl Marx):** $M_n = \\frac{P \\cdot Q}{V}$ ($M_n$: lượng tiền lưu thông, $PQ$: tổng giá cả hàng hóa, $V$: tốc độ lưu thông bình quân). Tăng tiền hoặc tốc độ $V$ khi $Q$ không đổi làm mặt bằng giá tăng $\\Rightarrow$ phải ổn định sức mua đồng tiền.
5. **Quy luật kinh tế khách quan & Quản lý Nhà nước:** Can thiệp trực tiếp (giá tối đa/tối thiểu) & gián tiếp (thuế, trợ cấp, chính sách tiền tệ), kiểm soát độc quyền và hỗ trợ ngành thiết yếu quốc kế dân sinh qua 5 công cụ tại [[luat-gia-2023-quan-ly-gia]] & [[nd85-2024-luat-gia]].

### 2. Bốn chức năng kinh tế cốt lõi của Giá cả thị trường
- **Thông tin** (tín hiệu khan hiếm, thị hiếu) · **Phân bổ nguồn lực** · **Thúc đẩy tiến bộ kỹ thuật** · **Phương tiện tính toán chi phí & hiệu quả kinh tế**.`,
      relatedRefCodes: [
        'nl-hinh-thanh-gia',
        'nl-doc-quyen-phan-biet-gia',
        'luat-gia-2023-quan-ly-gia',
        'nd85-2024-luat-gia',
      ],
      tags: ['nguyen-ly', 'quy-luat-gia', 'hinh-thanh-gia', 'nen-tang-nguyen-ly'],
      sortOrder: 22,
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
      symbolNotation: 'MR=MC, Cấp 1-2-3',
      title: 'Cấu trúc thị trường độc quyền & Chiến lược phân biệt giá 3 cấp',
      summaryMd:
        'Nhận diện độc quyền (không SP thay thế gần gũi, *Price Maker*), 3 hình thái (**Độc quyền hoàn toàn** bán/mua · **Cạnh tranh mang tính độc quyền** · **Độc quyền nhóm**), định giá $MR = MC, P > MC$, điều tiết NN và **Phân biệt giá Cấp 1–2–3**.',
      contentMd: `### 1. Phân loại 3 cấu trúc thị trường có tính độc quyền
- **Độc quyền hoàn toàn:** Chỉ có 1 người bán (ĐQ hoàn toàn bán) hoặc 1 người mua (ĐQ hoàn toàn mua), không có sản phẩm thay thế gần gũi. DN là **Price Maker**, thu lợi nhuận độc quyền (bán giá cao hơn hoặc mua giá thấp hơn cân bằng cạnh tranh hoàn toàn).
- **Cạnh tranh mang tính độc quyền (thuộc cạnh tranh không hoàn toàn):** Gần thị trường cạnh tranh hoàn toàn; nhiều DN tham gia, sản phẩm có sự khác biệt nhất định nên quyền chủ động định giá hạn chế, hình thành nhiều nhóm giá.
- **Độc quyền nhóm (thuộc cạnh tranh không hoàn toàn):** Gần độc quyền hoàn toàn; các DN phụ thuộc lẫn nhau (một DN đổi giá tác động trực tiếp đối thủ), thường định giá theo phương thức **hòa bình kinh tế**, **chèn ép** hoặc **thỏa hiệp**.

### 2. Nguyên tắc định giá & Điều tiết của Nhà nước
- Đường cầu dốc xuống khiến $MR$ luôn nằm dưới đường cầu $AR$; DN tối đa hóa lợi nhuận tại **$MR = MC$** và ấn định giá **$P^* > MC$**.
- Nhà nước kiểm soát bằng cách quy định **giá bán tối đa** (ĐQ bán) hoặc **giá mua tối thiểu** (ĐQ mua) tương đương giá cân bằng ước tính của thị trường cạnh tranh hoàn toàn ([[luat-gia-2023-quan-ly-gia]]).

### 3. Điều kiện & Cơ chế Phân biệt giá (Price Discrimination)
| Cấp | Tiêu chí phân biệt | Ví dụ thực tiễn (Slide Cô Hạnh) |
| :--- | :--- | :--- |
| **Cấp 1** | Mức sẵn lòng trả tối đa của **từng khách hàng** | Đấu giá, đàm phán dịch vụ riêng lẻ |
| **Cấp 2** | Theo **khối lượng/bậc sản lượng** tiêu thụ | Giá bán lẻ điện sinh hoạt 6 bậc (1.678–2.927 đ/kWh) |
| **Cấp 3** | Theo **nhóm khách hàng** tách biệt có độ co giãn $K$ khác nhau | Giá điện SX theo giờ cao/bình thường/thấp điểm; giá nước TP.HCM |

> [!NOTE] Điều kiện thực hiện Phân biệt giá cấp 3: (1) Thị trường phân khúc được theo độ co giãn cầu; (2) Các phân khúc tách biệt / tiêu dùng tại chỗ, không bán sang tay được. Nhóm cầu **ít co giãn** ($|K| < 1$) chịu **giá cao**; nhóm **co giãn nhiều** ($|K| > 1$) hưởng **giá thấp**.`,
      relatedRefCodes: [
        'nl-hinh-thanh-gia',
        'nl-quy-luat-gia-thi-truong',
        'ct-gia-thanh-hoa-von',
        'luat-gia-2023-quan-ly-gia',
      ],
      tags: ['nguyen-ly', 'doc-quyen', 'nen-tang-nguyen-ly'],
      sortOrder: 23,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
  ];
}
