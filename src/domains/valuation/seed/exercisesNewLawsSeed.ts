import { KbExercise } from '../../../engines/knowledge/types';
import { SEED_STAMP, VALUATION_DOMAIN_ID } from './constants';

export function createExercisesNewLawsSeed(): KbExercise[] {
  return [
    {
      id: 'val-ex-luat-gia-2025-von-gop',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'luat-hanh-nghe',
      type: 'mcq',
      approach: 'general',
      methodTag: '',
      difficulty: 2,
      sourceLabel: 'Luật Giá 2023 & Luật 140/2025/QH15',
      questionMd:
        'Theo **Luật Giá 16/2023/QH15** đã được sửa đổi bởi **Luật Giá 2025 (140/2025/QH15)** có hiệu lực từ **01/01/2026**, quy định nào sau đây là **CHÍNH XÁC** đối với Công ty cổ phần kinh doanh dịch vụ thẩm định giá?',
      options: {
        A: 'Vốn góp của tổ chức tối đa 35%; tổng vốn góp của TĐV hành nghề tại DN >50%; người đại diện theo ủy quyền của tổ chức góp vốn KHÔNG còn bắt buộc phải là TĐV hành nghề tại DN',
        B: 'Vốn góp của tổ chức tối đa 49%; người đại diện theo ủy quyền của tổ chức góp vốn bắt buộc phải có thẻ TĐV hành nghề tại DN',
        C: 'Chỉ cần tối thiểu 03 TĐV đăng ký hành nghề tại trụ sở chính và 02 TĐV tại mỗi chi nhánh',
        D: 'Người đứng đầu chi nhánh DN TĐG bắt buộc phải có ít nhất 36 tháng là thẩm định viên về giá',
      },
      correctAnswer: 'A',
      solutionMd: `Theo [[luat-gia-2023-chuong-6]] (Điều 49–50) và [[luat-gia-2025-sua-doi]] (Khoản 4b Điều 1):
- **A đúng:** Tổ chức góp vốn $\\le 35\\%$, TĐV hành nghề tại DN $> 50\\%$; và từ **01/01/2026**, Luật 140/2025/QH15 đã **bãi bỏ yêu cầu** người đại diện theo ủy quyền của tổ chức góp vốn phải là TĐV hành nghề tại DN.
- **C sai:** Trụ sở chính cần tối thiểu **05 TĐV**, mỗi chi nhánh cần **03 TĐV**.
- **D sai:** Chỉ **NĐDPL/GĐ/TGĐ DN TĐG** mới cần $\\ge 36$ tháng là TĐV (Đ51); người đứng đầu chi nhánh chỉ cần là TĐV đủ ĐK hành nghề tại chi nhánh (Đ50).`,
      refIds: ['luat-gia-2023-chuong-6', 'luat-gia-2025-sua-doi'],
      interactivePayload: null,
      sortOrder: 11,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-ex-nd78-dinh-chi',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'luat-hanh-nghe',
      type: 'mcq',
      approach: 'general',
      methodTag: '',
      difficulty: 2,
      sourceLabel: 'Nghị định 78/2024/NĐ-CP — Điều 7',
      questionMd:
        'Theo **Nghị định 78/2024/NĐ-CP**, thời hạn **đình chỉ kinh doanh dịch vụ thẩm định giá** tương ứng với 3 trường hợp: *(1) Không đủ ĐK Đ49 trong 3 tháng liên tục và có báo cáo; (2) Không đủ ĐK 3 tháng liên tục nhưng không báo cáo; (3) Phát hành chứng thư do người không phải TĐV ký với vai trò TĐV* lần lượt là bao nhiêu ngày?',
      options: {
        A: '30 ngày — 90 ngày — 180 ngày',
        B: '60 ngày — 180 ngày — 270 ngày',
        C: '60 ngày — 120 ngày — 360 ngày',
        D: '90 ngày — 180 ngày — Thu hồi ngay GCN',
      },
      correctAnswer: 'B',
      solutionMd: `Theo Khoản 3 & Khoản 4 Điều 7 [[nd78-2024-tdg]]:
- Thiếu ĐK Đ49 trong 3 tháng liên tục (**có báo cáo**): đình chỉ **60 ngày**.
- Thiếu ĐK 3 tháng liên tục nhưng **không báo cáo**: đình chỉ **180 ngày** kể từ ngày phát hiện *(và phải khắc phục trong 60 ngày nếu lúc phát hiện vẫn chưa đủ ĐK)*.
- Phát hành chứng thư/báo cáo do **người không phải TĐV ký với vai trò TĐV**: đình chỉ **270 ngày** kể từ ngày phát hiện.`,
      refIds: ['nd78-2024-tdg', 'luat-gia-2023-chuong-6'],
      interactivePayload: null,
      sortOrder: 12,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-ex-nd85-csdl-thoi-han',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'luat-hanh-nghe',
      type: 'mcq',
      approach: 'general',
      methodTag: '',
      difficulty: 2,
      sourceLabel: 'Nghị định 85/2024/NĐ-CP — Điều 17 & 25',
      questionMd:
        'Theo **Nghị định 85/2024/NĐ-CP**, thời hạn tối đa để doanh nghiệp thực hiện **kê khai giá sau khi quyết định giá** và thời hạn cập nhật **Chứng thư thẩm định giá lên Cơ sở dữ liệu quốc gia về giá** (trừ bí mật NN) lần lượt là bao nhiêu ngày?',
      options: {
        A: '05 ngày làm việc (kê khai giá) và tối đa 07 ngày kể từ khi có hiệu lực (cập nhật Chứng thư)',
        B: '03 ngày làm việc (kê khai giá) và chậm nhất ngày 05 hằng tháng (cập nhật Chứng thư)',
        C: '07 ngày làm việc (kê khai giá) và 15 ngày (cập nhật Chứng thư)',
        D: 'Trước khi quyết định giá (kê khai giá) và 30 ngày (cập nhật Chứng thư)',
      },
      correctAnswer: 'A',
      solutionMd: `Theo Điều 17 và Khoản 5 Điều 25 [[nd85-2024-luat-gia]]:
- Tổ chức kinh doanh gửi văn bản kê khai giá trong **tối đa 05 ngày làm việc** kể từ ngày quyết định giá (cơ chế hậu kiểm).
- Chứng thư TĐG và Báo cáo tình hình DN TĐG định kỳ thuộc nhóm cập nhật **thường xuyên: tối đa sau 07 ngày** kể từ khi văn bản/quyết định có hiệu lực.`,
      refIds: ['nd85-2024-luat-gia', 'tt33-csdl-gia'],
      interactivePayload: null,
      sortOrder: 13,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-ex-nd87-xu-phat',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'luat-hanh-nghe',
      type: 'mcq',
      approach: 'general',
      methodTag: '',
      difficulty: 3,
      sourceLabel: 'Nghị định 87/2024/NĐ-CP — Điều 3 & 22',
      questionMd:
        'Theo **Nghị định 87/2024/NĐ-CP**, mức phạt tiền đối với hành vi **cho thuê, cho mượn thẻ thẩm định viên về giá** (chưa đến mức truy cứu TNHS) áp dụng cho **cá nhân** là bao nhiêu, và thời hạn **tước quyền sử dụng thẻ TĐV** là bao lâu?',
      options: {
        A: 'Phạt tiền 30–40 triệu đồng; tước thẻ 2–3 tháng',
        B: 'Phạt tiền 50–60 triệu đồng; tước thẻ 1–2 tháng',
        C: 'Phạt tiền 80–100 triệu đồng; tước thẻ 6–9 tháng',
        D: 'Phạt tiền 100–150 triệu đồng; tước thẻ vĩnh viễn',
      },
      correctAnswer: 'C',
      solutionMd: `Theo Khoản 3 & Điểm b Khoản 4 Điều 22 [[nd87-2024-xu-phat-gia]]:
- Hành vi giả mạo, cho thuê, cho mượn, sử dụng thẻ TĐV trái quy định (chưa đến mức hình sự): phạt **80.000.000 – 100.000.000 đồng** (mức cá nhân; nếu tổ chức vi phạm thì gấp 2 lần) và **tước thẻ từ 06 đến 09 tháng** (trừ trường hợp giả mạo thẻ).`,
      refIds: ['nd87-2024-xu-phat-gia'],
      interactivePayload: null,
      sortOrder: 14,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-ex-luat-dn-2025-trai-phieu',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-doanh-nghiep',
      type: 'mcq',
      approach: 'general',
      methodTag: 'tong-hop',
      difficulty: 2,
      sourceLabel: 'Luật Doanh nghiệp 76/2025/QH15 — Đ4.14 & Đ128.3',
      questionMd:
        'Theo **Luật Doanh nghiệp 2025 (76/2025/QH15)** có hiệu lực từ **01/07/2025**, quy định nào sau đây là **ĐÚNG** về chào bán trái phiếu riêng lẻ của công ty cổ phần không phải công ty đại chúng và giá thị trường cổ phiếu niêm yết?',
      options: {
        A: 'Nợ phải trả (gồm trái phiếu dự kiến phát hành) không vượt quá 05 lần VCSH theo BCTC năm liền kề kiểm toán (trừ các trường hợp loại trừ); giá thị trường CP niêm yết lấy bình quân 30 ngày liền kề',
        B: 'Nợ phải trả không vượt quá 03 lần VCSH; giá thị trường CP niêm yết lấy giá đóng cửa phiên liền trước',
        C: 'Nợ phải trả không vượt quá 10 lần VCSH; áp dụng bắt buộc cho cả ngân hàng và dự án BĐS',
        D: 'Không giới hạn tỷ lệ nợ trên VCSH nếu có tổ chức thẩm định giá bảo lãnh',
      },
      correctAnswer: 'A',
      solutionMd: `Theo [[luat-dn-2025-sua-doi]] (sửa Điều 4 khoản 14 và bổ sung Điều 128 khoản 3 điểm c1):
- Cổ phiếu niêm yết/đăng ký giao dịch có giá thị trường là **giá giao dịch bình quân trong vòng 30 ngày liền kề trước ngày xác định giá** (hoặc giá thỏa thuận / giá do tổ chức TĐG xác định).
- CTCP không phải công ty đại chúng khi chào bán trái phiếu riêng lẻ phải có **nợ phải trả (gồm trái phiếu dự kiến phát hành) $\\le 05$ lần VCSH** theo BCTC năm liền kề đã kiểm toán (trừ DNNN, DN phát hành để làm dự án BĐS, TCTD, bảo hiểm, chứng khoán, quản lý quỹ).`,
      refIds: ['luat-dn-2025-sua-doi', 'tt36-tdg-doanh-nghiep'],
      interactivePayload: null,
      sortOrder: 12,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-ex-luat-dn-2020-gop-von',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-doanh-nghiep',
      type: 'mcq',
      approach: 'general',
      methodTag: 'tong-hop',
      difficulty: 2,
      sourceLabel: 'Luật Doanh nghiệp 59/2020/QH14 — Đ36 & Đ132',
      questionMd:
        'Theo **Điều 36 Luật Doanh nghiệp 2020**, khi thành lập doanh nghiệp mà tài sản góp vốn (không phải tiền/vàng) được **tổ chức thẩm định giá định giá**, tỷ lệ tán thành tối thiểu của các thành viên/cổ đông sáng lập là bao nhiêu, và điều gì xảy ra nếu tài sản bị định giá **cao hơn giá trị thực tế**?',
      options: {
        A: 'Phải được 100% thành viên/CĐSL đồng thuận; tổ chức TĐG phải góp bù phần chênh lệch',
        B: 'Phải được trên 50% số thành viên/CĐSL chấp thuận; các thành viên/CĐSL cùng liên đới góp thêm bằng số chênh lệch và liên đới chịu trách nhiệm thiệt hại nếu cố ý',
        C: 'Phải được ít nhất 65% vốn điều lệ chấp thuận; không phải góp thêm nếu có Chứng thư TĐG',
        D: 'Chỉ cần Giám đốc phê duyệt; cổ đông góp vốn tự chịu trách nhiệm riêng lẻ',
      },
      correctAnswer: 'B',
      solutionMd: `Theo Khoản 2 Điều 36 [[luat-dn-2020-gop-von-mua-lai]]:
- Khi thành lập DN, nếu nhờ tổ chức thẩm định giá định giá tài sản góp vốn thì giá trị phải được **trên 50% số thành viên, cổ đông sáng lập chấp thuận**.
- Nếu định giá cao hơn giá trị thực tế tại thời điểm góp vốn, các thành viên/cổ đông sáng lập **cùng liên đới góp thêm bằng số chênh lệch** giữa giá trị định giá và giá trị thực tế tại thời điểm kết thúc định giá, đồng thời liên đới chịu trách nhiệm đối với thiệt hại do cố ý định giá cao hơn giá trị thực tế.`,
      refIds: ['luat-dn-2020-gop-von-mua-lai'],
      interactivePayload: null,
      sortOrder: 13,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-ex-blds-quyen-khac-tsbd',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-bds',
      type: 'mcq',
      approach: 'general',
      methodTag: 'tong-hop',
      difficulty: 2,
      sourceLabel: 'Bộ luật Dân sự 91/2015/QH13 — Đ260, 270, 306',
      questionMd:
        'Theo **Bộ luật Dân sự 2015**, nhận định nào sau đây **ĐÚNG** về **Quyền hưởng dụng**, **Quyền bề mặt** và **Định giá tài sản bảo đảm**?',
      options: {
        A: 'Thời hạn quyền hưởng dụng đối với pháp nhân tối đa là 30 năm; khi xử lý tài sản bảo đảm mà các bên không thỏa thuận được giá thì bắt buộc định giá qua tổ chức định giá tài sản theo giá thị trường',
        B: 'Quyền hưởng dụng và quyền bề mặt tự động chấm dứt ngay khi chủ sở hữu tài sản bán tài sản cho người khác',
        C: 'Thời hạn quyền hưởng dụng đối với pháp nhân tối đa 50 năm; không thỏa thuận được giá TSBĐ thì chủ nợ tự ấn định giá',
        D: 'Thế chấp là việc bên bảo đảm bắt buộc phải giao tài sản cho bên nhận bảo đảm nắm giữ',
      },
      correctAnswer: 'A',
      solutionMd: `Theo [[blds-2015-tai-san-bao-dam]]:
- **A đúng:** Quyền hưởng dụng của pháp nhân tối đa **30 năm** (Đ260); xử lý TSBĐ mà không thỏa thuận được giá thì **bắt buộc định giá qua tổ chức định giá tài sản** bảo đảm khách quan, **phù hợp giá thị trường** (Đ306).
- **B sai:** Quyền khác đối với tài sản **vẫn có hiệu lực** khi quyền sở hữu được chuyển giao (Đ160).
- **D sai:** Giao tài sản là **Cầm cố** (Đ309); không giao tài sản là **Thế chấp** (Đ317).`,
      refIds: ['blds-2015-tai-san-bao-dam'],
      interactivePayload: null,
      sortOrder: 14,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-ex-pha-san-thu-tu-phan-chia',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-doanh-nghiep',
      type: 'essay',
      approach: 'general',
      methodTag: 'tong-hop',
      difficulty: 3,
      sourceLabel: 'So sánh Luật Phá sản 2014 (Đ54, 122) & Luật DN 2020 (Đ208)',
      questionMd: `Trong quá trình thẩm định giá phục vụ xử lý nợ và thanh lý doanh nghiệp, hãy phân biệt rõ **03 nội dung nghiệp vụ** giữa **Giải thể (Luật Doanh nghiệp 2020)** và **Phá sản (Luật Phá sản 2014)**:
1. Thời điểm xác định doanh nghiệp mất khả năng thanh toán và cơ sở định giá khi kiểm kê lại tài sản phá sản (Điều 4 & Điều 65 Luật Phá sản).
2. Thời hạn tổ chức định giá tài sản sau quyết định tuyên bố phá sản, điều kiện định giá lại và các ngưỡng giá trị bán đấu giá tài sản (Điều 122–124 Luật Phá sản).
3. So sánh **thứ tự ưu tiên phân chia/thanh toán nợ** giữa Giải thể (Điều 208 Luật DN) và Phá sản (Điều 54 Luật Phá sản).`,
      options: {},
      correctAnswer: '',
      solutionMd: `### Đáp án đối chiếu chuẩn theo [[luat-pha-san-2014-tdg]] & [[luat-dn-2020-to-chuc-lai-giai-the]]

1. **Mất khả năng thanh toán & Kiểm kê (Đ4, Đ65 Luật PS):**
   - Mất khả năng thanh toán = không thực hiện nghĩa vụ thanh toán khoản nợ trong thời hạn **03 tháng kể từ ngày đến hạn**.
   - Kiểm kê tài sản trong **30 ngày** (gia hạn tối đa 2 lần × 30 ngày); kiểm kê/xác định lại áp dụng **giá thị trường tại thời điểm kiểm kê**.

2. **Định giá, Định giá lại & Ngưỡng đấu giá (Đ122–124 Luật PS):**
   - Trong **10 ngày làm việc** từ ngày ra QĐ tuyên bố phá sản, Quản tài viên/DN thanh lý phải tổ chức định giá *(cấm ký HĐ TĐG với bên có quyền, lợi ích liên quan)*.
   - Định giá lại khi có vi phạm nghiêm trọng Đ122 gây sai lệch kết quả (Thẩm phán quyết định với tài sản tại K3 Đ23; Chấp hành viên quyết định khi thanh lý).
   - Bán tài sản: **Động sản $> 10$ triệu & BĐS** → tổ chức đấu giá ($30$ ngày ĐS / $45$ ngày BĐS); **Động sản $2\\text{–}10$ triệu** → Quản tài viên tự đấu giá; **$< 2$ triệu** hoặc dễ hỏng → bán không qua đấu giá trong $\\le 05$ NLV.

3. **So sánh Thứ tự thanh toán nợ:**
   - **Giải thể (Đ208 Luật DN):** (1) Lương, trợ cấp, BHXH, quyền lợi NLĐ → (2) Nợ thuế → (3) Nợ khác → (4) Trừ chi phí giải thể, chia phần dư cho chủ sở hữu/TV/CĐ.
   - **Phá sản (Đ54 Luật PS):** (1) **Chi phí phá sản** → (2) Lương, trợ cấp, BHXH, quyền lợi NLĐ → (3) **Nợ phát sinh sau mở thủ tục để phục hồi KD** → (4) **Nghĩa vụ tài chính NN + Nợ không bảo đảm + Nợ có bảo đảm còn thiếu** *(3 khoản ngang hàng, chia theo tỷ lệ % nếu không đủ)*.`,
      refIds: ['luat-pha-san-2014-tdg', 'luat-dn-2020-to-chuc-lai-giai-the'],
      interactivePayload: null,
      sortOrder: 15,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
  ];
}
