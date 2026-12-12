import { KbExercise } from '../../../engines/knowledge/types';
import { SEED_STAMP, VALUATION_DOMAIN_ID } from './constants';

export function createAssetsExercisesSeed(): KbExercise[] {
  return [
    // 1. BẤT ĐỘNG SẢN (ts-bds)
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
- Tỷ lệ hao mòn: $H(\\%) = \\frac{9}{30} \\times 100\\% = 30\\%$.
- Giá trị còn lại theo [[tt32-chi-phi]]: $V = 6.000 \\times (1 - 30\\%) = 4.200$ triệu đồng.`,
      refIds: ['tt32-chi-phi', 'ct-hao-mon-tuoi-doi'],
      interactivePayload: null,
      sortOrder: 1,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-ex-bds-tt42-trap',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-bds',
      type: 'mcq',
      approach: 'income',
      methodTag: 'thang-du',
      difficulty: 2,
      sourceLabel: 'TT 42/2024/TT-BTC — Điều 1 & Điều 9',
      questionMd:
        'Khi áp dụng **Phương pháp Thặng dư** theo **Thông tư 42/2024/TT-BTC** (hiệu lực từ **05/08/2024**), khoản mục nào sau đây **KHÔNG** được tính vào Tổng chi phí phát triển ($CP$) và làm căn cứ tính Lợi nhuận nhà đầu tư?',
      options: {
        A: 'Chi phí đầu tư xây dựng hạ tầng kỹ thuật và công trình',
        B: 'Chi phí bồi thường, hỗ trợ tái định cư, giải phóng mặt bằng',
        C: 'Chi phí tư vấn, quản lý dự án và chi phí dự phòng',
        D: 'Chi phí quảng cáo, bán hàng và vận hành dự án',
      },
      correctAnswer: 'B',
      solutionMd: `Theo Khoản 2 Điều 9 [[tt42-tdg-bds]]:
- **Chi phí bồi thường, giải phóng mặt bằng** (tiền bồi thường, hỗ trợ tái định cư, kinh phí tổ chức GPMB) **KHÔNG** được tính trong Tổng chi phí phát triển $CP$.
- Ngoài ra, khi tính **Lợi nhuận nhà đầu tư**, tỷ lệ lợi nhuận trung bình (từ $\\ge 3$ dự án hoặc $\\ge 3$ DN tương tự) nhân với tổng chi phí **bao gồm giá trị tài sản đầu tư ban đầu nhưng KHÔNG bao gồm chi phí tài chính**.`,
      refIds: ['tt42-tdg-bds', 'ct-bds-thang-du'],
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
1. **Diện tích cho thuê thuần ($NLA$) & Tổng thu nhập tiềm năng ($PGI$):**
   - $NLA = 2.500 \\times 80\\% = 2.000\\text{ m}^2$.
   - $PGI = 2.000 \\times 0{,}45 \\times 12 = 10.800\\text{ triệu đồng/năm}$.
2. **Thu nhập hiệu quả ($EGI$):**
   - Tổn thất trống & nợ khó đòi $= 10\\% \\times 10.800 = 1.080\\text{ trđ}$ $\\Rightarrow EGI = 9.720\\text{ triệu đồng/năm}$.
3. **Tổng chi phí vận hành ($OE$) & Thu nhập hoạt động thuần ($IO$):**
   - $OE = 25\\% \\times 9.720 + 270 = 2.430 + 270 = 2.700\\text{ trđ/năm}$.
   - $IO = 9.720 - 2.700 = 7.020\\text{ triệu đồng/năm}$ ([[ky-hieu-io-vo-re]]).
4. **Vốn hóa trực tiếp ([[ct-pv-annuity]]):**
   $$VO = \\frac{7.020}{0{,}09} = \\mathbf{78.000\\text{ triệu đồng (78 tỷ đồng)}}$$`,
      refIds: ['ct-pv-annuity', 'ky-hieu-io-vo-re', 'tt32-thu-nhap'],
      interactivePayload: null,
      sortOrder: 3,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },

    // 2. MÁY & THIẾT BỊ (ts-may-thiet-bi)
    {
      id: 'val-ex-mtb-dac-trung',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-may-thiet-bi',
      type: 'mcq',
      approach: 'income',
      methodTag: 'thu-nhap',
      difficulty: 1,
      sourceLabel: 'Bài giảng MTB — Thầy Nguyên (tr. 9)',
      questionMd:
        'Vì sao trong thẩm định giá máy móc, thiết bị (MMTB) thông thường **KHÔNG** áp dụng phương pháp **Vốn hóa trực tiếp dòng tiền vô hạn** như đối với quyền sử dụng đất lâu dài?',
      options: {
        A: 'Vì MMTB không tạo ra dòng tiền độc lập trong sản xuất',
        B: 'Vì MMTB có tuổi đời vật lý và tuổi đời kinh tế hữu hạn',
        C: 'Vì MMTB luôn có chi phí vận chuyển và lắp đặt cao',
        D: 'Vì pháp luật cấm dùng cách tiếp cận thu nhập cho MMTB',
      },
      correctAnswer: 'B',
      solutionMd: `Theo bài giảng MMTB (Thầy Nguyên) và [[tt32-thu-nhap]]:
- MMTB có **tuổi đời vật lý và tuổi đời kinh tế hữu hạn** (khi lỗi thời hoặc doanh thu < chi phí thì chuyển sang thanh lý). Do đó, trong cách tiếp cận thu nhập cho MMTB phải dùng **PP Dòng tiền chiết khấu (DCF)** với thời gian hữu hạn kèm giá trị thu hồi/thanh lý $V_n$.`,
      refIds: ['tt32-thu-nhap', 'ct-mtb-chi-phi-hao-mon'],
      interactivePayload: null,
      sortOrder: 4,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-ex-mtb-hao-mon-ket-cau',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-may-thiet-bi',
      type: 'mcq',
      approach: 'cost',
      methodTag: 'hao-mon',
      difficulty: 2,
      sourceLabel: 'Hộp 4.5 — Bài giảng MTB Thầy Nguyên (tr. 130)',
      questionMd:
        'Thẩm định giá xe tải nhẹ bằng kỹ thuật tổng cộng theo các kết cấu chính khảo sát được: **Động cơ** (hao mòn $20\\%$, tỷ trọng $25\\%$); **Khung gầm** (hao mòn $15\\%$, tỷ trọng $15\\%$); **Hệ thống điện** (hao mòn $10\\%$, tỷ trọng $20\\%$); **Hệ thống khác** (hao mòn $10\\%$, tỷ trọng $10\\%$). Tỷ lệ hao mòn bình quân của xe theo phương pháp chuyên gia là bao nhiêu?',
      options: {
        A: '$10{,}25\\%$',
        B: '$13{,}75\\%$',
        C: '$14{,}64\\%$',
        D: '$15{,}50\\%$',
      },
      correctAnswer: 'C',
      solutionMd: `Áp dụng công thức phương pháp chuyên gia ([[ct-hao-mon-tuoi-doi]], [[tt32-chi-phi]]):
$$H = \\frac{\\sum H_i \\cdot T_i}{\\sum T_i} = \\frac{(20\\% \\times 25\\%) + (15\\% \\times 15\\%) + (10\\% \\times 20\\%) + (10\\% \\times 10\\%)}{25\\% + 15\\% + 20\\% + 10\\%} = \\frac{10{,}25\\%}{70\\%} = \\mathbf{14{,}64\\%}$$`,
      refIds: ['ct-hao-mon-tuoi-doi', 'tt32-chi-phi'],
      interactivePayload: null,
      sortOrder: 5,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-ex-mtb-irr-essay',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-may-thiet-bi',
      type: 'essay',
      approach: 'income',
      methodTag: 'thu-nhap',
      difficulty: 3,
      sourceLabel: 'Hộp 5.8 — Bài giảng MTB Thầy Nguyên (tr. 149)',
      questionMd: `Để xác định tỷ suất chiết khấu $r$ cho dây chuyền máy $X$, thẩm định viên khảo sát một máy tương tự mới đang giao dịch trên thị trường với giá $V_0 = 1.000\\text{ triệu đồng}$, thời gian khai thác còn lại $5\\text{ năm}$, dự báo dòng tiền thuần hàng năm từ năm 1 đến năm 5 lần lượt là **$220;\\; 240;\\; 260;\\; 280;\\; 300\\text{ triệu đồng}$** (giá trị thanh lý bằng $0$).

**Yêu cầu:** Thử tại hai mức lãi suất $r_1 = 8\\%$ ($PV_1 = 1.025{,}845\\text{ trđ}$) và $r_2 = 9\\%$ ($PV_2 = 997{,}994\\text{ trđ}$), hãy nội suy tỷ suất sinh lời nội bộ ($IRR$) làm căn cứ xác định tỷ suất chiết khấu.`,
      options: {},
      correctAnswer: '',
      solutionMd: `### Lời giải bằng công thức nội suy tuyến tính ([[ct-mtb-chi-phi-hao-mon]])
- Tại $r_1 = 8\\% \\Rightarrow V_1 = 1.025{,}845 > V_0 = 1.000$.
- Tại $r_2 = 9\\% \\Rightarrow V_2 = 997{,}994 < V_0 = 1.000$.
- Áp dụng công thức nội suy:
$$IRR = r_1 + (V_1 - V_0) \\times \\left|\\frac{r_1 - r_2}{V_1 - V_2}\\right|$$
$$IRR = 8\\% + (1.025{,}845 - 1.000) \\times \\left|\\frac{8\\% - 9\\%}{1.025{,}845 - 997{,}994}\\right| = 8\\% + 25{,}845 \\times \\frac{1\\%}{27{,}851} = \\mathbf{8{,}93\\%/\\text{năm}}$$`,
      refIds: ['ct-mtb-chi-phi-hao-mon', 'tt32-thu-nhap'],
      interactivePayload: null,
      sortOrder: 6,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },

    // 3. TÀI SẢN VÔ HÌNH (ts-vo-hinh)
    {
      id: 'val-ex-tsvh-tab-trap',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-vo-hinh',
      type: 'mcq',
      approach: 'income',
      methodTag: 'tien-ban-quyen',
      difficulty: 2,
      sourceLabel: 'TT 37/2024/TT-BTC — Điều 9',
      questionMd:
        'Theo **Thông tư 37/2024/TT-BTC**, trong trường hợp nào sau đây **KHÔNG** tính **lợi ích thuế giảm trừ do khấu hao (TAB)** khi thẩm định giá tài sản vô hình theo cách tiếp cận thu nhập?',
      options: {
        A: 'TSVH là sáng chế đang được ghi nhận là TSCĐ vô hình và doanh nghiệp nộp thuế TNDN 20%',
        B: 'TSVH không đủ điều kiện ghi nhận là TSCĐ vô hình hoặc doanh nghiệp sử dụng TSVH đang được miễn thuế TNDN tại và sau thời điểm TĐG',
        C: 'Khi áp dụng Phương pháp Tiền sử dụng TSVH (Relief-from-Royalty)',
        D: 'Khi tỷ suất chiết khấu $k$ lớn hơn $WACC$ của doanh nghiệp',
      },
      correctAnswer: 'B',
      solutionMd: `Theo Điều 9 [[cm-tsvh-so-sanh]]:
TAB chỉ được cộng khi giá trị khấu hao tạo ra lá chắn thuế thực tế. Hai trường hợp **KHÔNG tính TAB** là:
1. TSVH không đủ điều kiện ghi nhận là TSCĐ vô hình;
2. Doanh nghiệp sử dụng TSVH đang được **miễn thuế TNDN** tại thời điểm TĐG và các năm sau đó.`,
      refIds: ['cm-tsvh-so-sanh', 'ky-hieu-dn-tsvh'],
      interactivePayload: null,
      sortOrder: 7,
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
      sourceLabel: 'Chuyên đề TSVH — TT 37/2024 (Cô Mười / Thực hành)',
      questionMd: `Doanh nghiệp $X$ cần thẩm định giá một **nhãn hiệu thương mại** bằng phương pháp Tiền bản quyền tiết kiệm được (Relief-from-Royalty). Dự báo doanh thu thuần gắn với nhãn hiệu trong $3$ năm còn lại của chu kỳ khai thác lần lượt là $40.000$, $45.000$ và $50.000$ triệu đồng. Tỷ lệ tiền bản quyền thị trường trước thuế là $4\\%$ doanh thu; thuế suất thuế TNDN là $20\\%$; chi phí duy trì bảo hộ nhãn hiệu hàng năm (trước thuế) là $200$ triệu đồng; tỷ suất chiết khấu phù hợp với rủi ro TSVH là $15\\%/\\text{năm}$ (bỏ qua TAB để đơn giản hóa). Hãy ước tính giá trị nhãn hiệu.`,
      options: {},
      correctAnswer: '',
      solutionMd: `### Lời giải đối chiếu theo [[cm-tsvh-so-sanh]] & [[ct-tdg-tsvh-thu-nhap]]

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

Tổng giá trị ước tính: $V_{\\text{TSVH}} = 973{,}91 + 967{,}86 + 946{,}82 = \\mathbf{2.888{,}59\\text{ triệu đồng}}$.`,
      refIds: ['cm-tsvh-so-sanh', 'ct-tdg-tsvh-thu-nhap', 'ct-pv-annuity'],
      interactivePayload: null,
      sortOrder: 8,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-ex-tsvh-meem-duc',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-vo-hinh',
      type: 'mcq',
      approach: 'income',
      methodTag: 'loi-nhuan-sieu-ngach',
      difficulty: 2,
      sourceLabel: 'Bài tập 7 (MPEEM) — Thầy Vũ Hữu Đức (tr. 40)',
      questionMd:
        'Thẩm định giá **Quan hệ khách hàng** bằng phương pháp Thu nhập thặng dư nhiều kỳ (**MEEM / MPEEM**): tỷ suất chiết khấu $k = 12\\%/\\text{năm}$, không tính $TAB$. Trong $3$ năm dự báo, lợi nhuận ròng từ nhóm khách hàng lần lượt là $3{,}0;\\; 3{,}2;\\; 3{,}4$ tỷ đồng và chi phí đóng góp của tài sản phụ trợ (**CAC**) lần lượt là $0{,}8;\\; 0{,}9;\\; 1{,}0$ tỷ đồng. Giá trị ước tính của Quan hệ khách hàng gần nhất với kết quả nào?',
      options: {
        A: '$5{,}51$ tỷ đồng',
        B: '$6{,}90$ tỷ đồng',
        C: '$7{,}66$ tỷ đồng',
        D: '$4{,}95$ tỷ đồng',
      },
      correctAnswer: 'A',
      solutionMd: `Áp dụng công thức MEEM với CAC ([[ct-tdg-tsvh-thu-nhap]], [[ky-hieu-dn-tsvh]]):
- Thu nhập thặng dư từng năm ($\\text{LN}_t - \\text{CAC}_t$): Năm 1 $= 2{,}2$ tỷ; Năm 2 $= 2{,}3$ tỷ; Năm 3 $= 2{,}4$ tỷ.
- Hiện giá với $k = 12\\%$:
$$V = \\frac{2{,}2}{1{,}12} + \\frac{2{,}3}{1{,}12^2} + \\frac{2{,}4}{1{,}12^3} = 1{,}964 + 1{,}834 + 1{,}708 = \\mathbf{5{,}51\\text{ tỷ đồng}}$$`,
      refIds: ['ct-tdg-tsvh-thu-nhap', 'ky-hieu-dn-tsvh', 'cm-tsvh-so-sanh'],
      interactivePayload: null,
      sortOrder: 9,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },

    // 4. DOANH NGHIỆP (ts-doanh-nghiep)
    {
      id: 'val-ex-dn-ddm-trap',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-doanh-nghiep',
      type: 'mcq',
      approach: 'income',
      methodTag: 'ddm',
      difficulty: 2,
      sourceLabel: 'TT 36/2024/TT-BTC — Điều 7.3 & Điều 29.1',
      questionMd:
        'Theo **Thông tư 36/2024/TT-BTC**, khi quy đổi từ giá trị hiện tại dòng tiền sang giá trị **Vốn chủ sở hữu**, tài sản phi hoạt động nào bị **LOẠI TRỪ (không được cộng thêm)** riêng trong **Phương pháp Chiết khấu dòng cổ tức (DDM)**?',
      options: {
        A: 'Bất động sản đầu tư ngoài ngành nghề chính',
        B: 'Tiền mặt và các khoản tương đương tiền',
        C: 'Khoản đầu tư dài hạn vào công ty liên kết',
        D: 'Tài sản cố định đang chờ thanh lý',
      },
      correctAnswer: 'B',
      solutionMd: `Theo Khoản 3 Điều 7 và Khoản 1 Điều 29 [[tt36-tdg-doanh-nghiep]]:
- Khi áp dụng **DDM**, giá trị vốn chủ sở hữu cộng thêm tài sản phi hoạt động **NHƯNG KHÔNG cộng phần tài sản phi hoạt động là tiền mặt và các khoản tương đương tiền**.
- Ngược lại, trong **FCFF** và **FCFE**, tiền & tương đương tiền được xếp vào tài sản phi hoạt động và cộng vào khi tính giá trị VCSH.`,
      refIds: ['tt36-tdg-doanh-nghiep', 'ct-tdg-dn-fcff-wacc'],
      interactivePayload: null,
      sortOrder: 10,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-ex-dn-hamada-essay',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-doanh-nghiep',
      type: 'essay',
      approach: 'income',
      methodTag: 'fcff-fcfe',
      difficulty: 3,
      sourceLabel: 'TT 36/2024/TT-BTC — CAPM & Hamada Beta',
      questionMd: `Cần ước tính chi phí sử dụng vốn chủ sở hữu ($R_e$) và $WACC$ cho Doanh nghiệp $M$ (chưa niêm yết) có tỷ lệ nợ vay trên vốn chủ sở hữu mục tiêu $D/E = 0{,}5$, chi phí nợ vay trước thuế $R_d = 10\\%/\\text{năm}$, thuế suất thuế TNDN $t = 20\\%$. Biết hệ số Beta không đòn bẩy bình quân của $3$ DN niêm yết cùng ngành là $\\beta_{U,\\text{bq}} = 0{,}9$, lãi suất TPCP kỳ hạn $10$ năm $R_f = 4\\%/\\text{năm}$, phần bù rủi ro thị trường $MRP = 8\\%/\\text{năm}$.

**Yêu cầu:** Tính $\\beta_{L,M}$, $R_e$ và $WACC$ của Doanh nghiệp $M$ theo Thông tư 36/2024/TT-BTC.`,
      options: {},
      correctAnswer: '',
      solutionMd: `### Lời giải chuẩn theo [[tt36-tdg-doanh-nghiep]] & [[ct-tdg-dn-fcff-wacc]]
1. **Quy đổi Beta có đòn bẩy của DN $M$ (công thức Hamada):**
   $$\\beta_{L,M} = \\beta_{U,\\text{bq}} \\times \\left[1 + \\frac{D}{E}(1 - t)\\right] = 0{,}9 \\times [1 + 0{,}5 \\times (1 - 0{,}2)] = 0{,}9 \\times 1{,}4 = \\mathbf{1{,}26}$$
2. **Chi phí sử dụng vốn chủ sở hữu ($R_e$) theo CAPM nội địa:**
   $$R_e = R_f + \\beta_{L,M} \\times MRP = 4\\% + 1{,}26 \\times 8\\% = \\mathbf{14{,}08\\%}$$
3. **Chi phí sử dụng vốn bình quân gia quyền ($WACC$):**
   - Với $D/E = 0{,}5 \\Rightarrow F_d = \\frac{0{,}5}{1 + 0{,}5} = \\frac{1}{3}$ và $F_e = \\frac{2}{3}$.
   $$WACC = R_d(1-t)F_d + R_e F_e = 10\\%(1-0{,}2)\\frac{1}{3} + 14{,}08\\% \\times \\frac{2}{3} = 2{,}67\\% + 9{,}39\\% = \\mathbf{12{,}05\\%/\\text{năm}}$$`,
      refIds: ['tt36-tdg-doanh-nghiep', 'ct-tdg-dn-fcff-wacc', 'ky-hieu-dn-tsvh'],
      interactivePayload: null,
      sortOrder: 11,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
  ];
}
