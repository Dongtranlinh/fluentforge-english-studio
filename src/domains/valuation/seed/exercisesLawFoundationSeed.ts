import { KbExercise } from '../../../engines/knowledge/types';
import { SEED_STAMP, VALUATION_DOMAIN_ID } from './constants';

export function createLawFoundationExercisesSeed(): KbExercise[] {
  return [
    // LUẬT HÀNH NGHỀ (luat-hanh-nghe)
    {
      id: 'val-ex-luat-tt34-the',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'luat-hanh-nghe',
      type: 'mcq',
      approach: 'general',
      methodTag: '',
      difficulty: 2,
      sourceLabel: 'TT 34/2024/TT-BTC — Điều 7 & 24',
      questionMd:
        'Theo **Thông tư 34/2024/TT-BTC**, một thí sinh **chưa có thẻ** muốn dự thi để cấp **Thẻ Thẩm định viên về giá lĩnh vực thẩm định giá doanh nghiệp** phải thi bao nhiêu môn và thẻ TĐV được cấp **trước ngày 01/07/2024** có giá trị pháp lý như thế nào?',
      options: {
        A: 'Thi 3 môn; thẻ cũ tương đương Thẻ TĐG tài sản',
        B: 'Thi 5 môn; thẻ cũ tương đương Thẻ TĐG doanh nghiệp',
        C: 'Thi 2 môn; thẻ cũ hết hiệu lực phải thi lại',
        D: 'Thi 5 môn; thẻ cũ chỉ được hành nghề 5 năm',
      },
      correctAnswer: 'B',
      solutionMd: `Theo [[tt34-the-tdv]] (Điều 7, Điều 24):
- Người chưa có thẻ dự thi cấp **Thẻ TĐG doanh nghiệp** phải thi đủ **05 môn** (Pháp luật & Nguyên lý; BĐS; Động sản; Phân tích TCDN; TĐG Doanh nghiệp). *(Người đã có thẻ TĐG tài sản chỉ thi thêm 2 môn sau).*
- Thẻ TĐV về giá cấp **trước 01/07/2024** tiếp tục có giá trị pháp lý **không thời hạn** và tương đương **Thẻ TĐG lĩnh vực thẩm định giá doanh nghiệp**.`,
      refIds: ['tt34-the-tdv'],
      interactivePayload: null,
      sortOrder: 1,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-ex-luat-tt38-rrnn',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'luat-hanh-nghe',
      type: 'mcq',
      approach: 'general',
      methodTag: '',
      difficulty: 2,
      sourceLabel: 'TT 38/2024/TT-BTC — Điều 4',
      questionMd:
        'Doanh nghiệp thẩm định giá **không mua bảo hiểm trách nhiệm nghề nghiệp** phải trích lập dự phòng rủi ro nghề nghiệp hằng năm bằng bao nhiêu % doanh thu dịch vụ TĐG (không có VAT), và mức trần hoàn nhập số dư quỹ là bao nhiêu?',
      options: {
        A: 'Trích 1%/năm; hoàn nhập phần vượt quá 10% doanh thu dịch vụ TĐG bình quân 3 năm gần nhất',
        B: 'Trích 2%/năm; hoàn nhập phần vượt quá 10% doanh thu năm hiện tại',
        C: 'Trích 1%/năm; hoàn nhập phần vượt quá 5% doanh thu bình quân 3 năm gần nhất',
        D: 'Trích 5%/năm; không giới hạn mức số dư quỹ',
      },
      correctAnswer: 'A',
      solutionMd: `Theo Điều 4 [[tt38-danh-gia-dn-tdg]]:
- DN TĐG không mua bảo hiểm trách nhiệm nghề nghiệp phải trích lập dự phòng RRNN hằng năm bằng **1% doanh thu dịch vụ TĐG (không gồm VAT)** vào cuối năm tài chính.
- Nếu số dư cuối năm vượt **10% doanh thu dịch vụ TĐG (không VAT) bình quân 03 năm gần nhất**, phần vượt quá phải **hoàn nhập vào thu nhập khác**.`,
      refIds: ['tt38-danh-gia-dn-tdg'],
      interactivePayload: null,
      sortOrder: 2,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-ex-luat-tt39-cap-nhat',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'luat-hanh-nghe',
      type: 'mcq',
      approach: 'general',
      methodTag: '',
      difficulty: 2,
      sourceLabel: 'TT 39/2024/TT-BTC & TT 33/2024',
      questionMd:
        'Phát biểu nào sau đây **ĐÚNG** theo quy định hiện hành năm 2024 về cập nhật kiến thức thẩm định viên và Cơ sở dữ liệu về giá?',
      options: {
        A: 'TT 33/2024/TT-BTC quy định thời hạn DN phải cập nhật giá lên CSDL quốc gia là 15 ngày',
        B: 'TĐV có thẻ lĩnh vực TĐG tài sản cần cập nhật tối thiểu 24 giờ/năm và không bao giờ được miễn',
        C: 'TĐV được miễn cập nhật kiến thức nếu thẻ TĐV được cấp chưa đủ 01 năm tính đến ngày đăng ký hành nghề',
        D: 'Giấy chứng nhận tham dự Hội nghị Hiệp hội Thẩm định giá ASEAN (AVA) không thay thế được xác nhận cập nhật kiến thức',
      },
      correctAnswer: 'C',
      solutionMd: `Theo [[tt39-dao-tao-cap-nhat]] và [[tt33-csdl-gia]]:
- **C đúng:** TĐV được miễn cập nhật kiến thức nếu thẻ cấp **chưa đủ 01 năm** tính đến ngày đăng ký hành nghề.
- **A sai (bẫy thi):** TT 33/2024 chỉ quy định về **nguồn kinh phí, dự toán và mức chi** cho CSDL về giá, không quy định thời hạn cập nhật dữ liệu.
- **B sai:** Thẻ TĐG Tài sản cần **20 giờ/năm** (Thẻ DN cần **24 giờ/năm**).
- **D sai:** Giấy chứng nhận dự Hội nghị **AVA** được dùng thay thế xác nhận cập nhật kiến thức.`,
      refIds: ['tt39-dao-tao-cap-nhat', 'tt33-csdl-gia'],
      interactivePayload: null,
      sortOrder: 3,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },

    // LUẬT QUY TRÌNH & THÔNG TIN (luat-quy-trinh)
    {
      id: 'val-ex-luat-tt31-khao-sat',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'luat-quy-trinh',
      type: 'mcq',
      approach: 'general',
      methodTag: '',
      difficulty: 2,
      sourceLabel: 'TT 31/2024/TT-BTC — Điều 6 & 8',
      questionMd:
        'Theo **Thông tư 31/2024/TT-BTC**, nhận định nào sau đây **KHÔNG ĐÚNG** về thu thập, khảo sát hiện trạng và phân tích thông tin?',
      options: {
        A: 'Phân tích Sử dụng tốt nhất và hiệu quả nhất (HBU) chỉ áp dụng đối với Bất động sản',
        B: 'Máy móc thiết bị mới có đủ thông số trên nhãn mác/tài liệu và có tài sản giống hệt đang giao dịch không bắt buộc khảo sát hiện trạng',
        C: 'Thông tin phát sinh sau thời điểm TĐG được sử dụng trực tiếp để thay thế dữ liệu so sánh tại thời điểm TĐG',
        D: 'Thông tin thu thập từ Internet phải lưu đường dẫn cụ thể, ảnh chụp minh chứng và phiếu thu thập có chữ ký',
      },
      correctAnswer: 'C',
      solutionMd: `Theo [[tt31-thu-thap-thong-tin]]:
- **C sai:** Thông tin phải được thu thập **tại thời điểm thẩm định giá**; thông tin phát sinh sau thời điểm TĐG chỉ mang tính **tham khảo** để phân tích biến động giá (nếu cần), không thay thế dữ liệu tại thời điểm TĐG.
- A, B, D đều là quy định chính xác của TT 31/2024/TT-BTC.`,
      refIds: ['tt31-thu-thap-thong-tin'],
      interactivePayload: null,
      sortOrder: 4,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-ex-luat-tt32-dieu-chinh',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'luat-quy-trinh',
      type: 'mcq',
      approach: 'market',
      methodTag: '',
      difficulty: 2,
      sourceLabel: 'TT 32/2024/TT-BTC — Tiếp cận thị trường',
      questionMd:
        'Trong **Phương pháp so sánh** theo **Thông tư 32/2024/TT-BTC**, quy tắc thứ tự điều chỉnh và nguyên tắc khống chế nào sau đây là **CHÍNH XÁC**?',
      options: {
        A: 'Điều chỉnh tỷ lệ % trước, số tiền tuyệt đối sau; mức giá chỉ dẫn lệch trung bình tối đa 15%',
        B: 'Điều chỉnh yếu tố pháp lý & tình trạng giao dịch trước, kinh tế–kỹ thuật sau; số tiền tuyệt đối trước, tỷ lệ % sau; lệch trung bình không quá 15%',
        C: 'Điều chỉnh yếu tố kinh tế–kỹ thuật trước, pháp lý sau; cần tối thiểu 02 tài sản so sánh trong vòng 12 tháng',
        D: 'Lấy tài sản so sánh làm chuẩn; mức giá chỉ dẫn lệch nhau không quá 20%',
      },
      correctAnswer: 'B',
      solutionMd: `Theo Điều 5, 6, 8 [[tt32-thi-truong]]:
- Tối thiểu **03 TSSS** giao dịch/chào trong **$\\le 24$ tháng**.
- Lấy **Tài sản thẩm định giá làm chuẩn**.
- **Thứ tự chuẩn:** Định lượng trước, định tính sau; nhóm **pháp lý & tình trạng giao dịch trước**, nhóm **kinh tế–kỹ thuật sau**; trong mỗi nhóm điều chỉnh **số tiền tuyệt đối trước, tỷ lệ % sau**.
- Chênh lệch giữa mỗi mức giá chỉ dẫn và mức giá trung bình các mức giá chỉ dẫn **không quá 15%**.`,
      refIds: ['tt32-thi-truong'],
      interactivePayload: null,
      sortOrder: 5,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },

    // NỀN TẢNG NGUYÊN LÝ (nen-tang-nguyen-ly)
    {
      id: 'val-ex-nl-habu',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'nen-tang-nguyen-ly',
      type: 'mcq',
      approach: 'general',
      methodTag: '',
      difficulty: 1,
      sourceLabel: 'Bài giảng Nguyên lý (Thầy Vinh)',
      questionMd:
        'Trong hệ thống **12 nguyên tắc thẩm định giá**, nhóm nguyên tắc **Potential (Tiềm năng)** bao gồm 3 nguyên tắc nào sau đây?',
      options: {
        A: 'Hữu dụng · Thay thế · Dự kiến lợi ích tương lai',
        B: 'Đóng góp · Cân bằng · Tuân thủ',
        C: 'Cung–cầu · Cạnh tranh · Phù hợp',
        D: 'Thay thế · Đóng góp · Thay đổi',
      },
      correctAnswer: 'A',
      solutionMd: `Theo phân nhóm 12 nguyên tắc tại [[nl-thay-the]]:
- **Potential (Tiềm năng):** Hữu dụng, Thay thế, Dự kiến lợi ích tương lai.
- **Using (Sử dụng):** Đóng góp, Cân bằng, Tuân thủ, Năng suất còn lại.
- **Market (Thị trường):** Cung–cầu, Cạnh tranh, Phù hợp, Thay đổi.
Cả 3 nhóm hội tụ vào nguyên tắc tổng hợp **HABU**.`,
      refIds: ['nl-thay-the'],
      interactivePayload: null,
      sortOrder: 6,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-ex-nl-phan-biet-gia',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'nen-tang-nguyen-ly',
      type: 'mcq',
      approach: 'market',
      methodTag: '',
      difficulty: 2,
      sourceLabel: 'Bài giảng Hình thành giá (Cô Hạnh)',
      questionMd:
        'Việc quy định giá điện sản xuất khác nhau theo **giờ cao điểm – bình thường – thấp điểm** (hoặc chia theo nhóm đối tượng khách hàng tách biệt có độ co giãn cầu khác nhau) thuộc chiến lược **phân biệt giá** cấp mấy?',
      options: {
        A: 'Phân biệt giá cấp 1',
        B: 'Phân biệt giá cấp 2',
        C: 'Phân biệt giá cấp 3',
        D: 'Định giá cộng lãi vào giá thành',
      },
      correctAnswer: 'C',
      solutionMd: `Theo [[nl-doc-quyen-phan-biet-gia]]:
- **Cấp 1:** Theo giá sẵn lòng trả tối đa của từng khách hàng đơn lẻ.
- **Cấp 2:** Theo **khối lượng/bậc sản lượng** tiêu thụ (VD: giá bán lẻ điện sinh hoạt 6 bậc).
- **Cấp 3:** Theo **nhóm khách hàng / khung thời điểm tách biệt** có độ co giãn cầu khác nhau (giờ cao điểm cầu ít co giãn → giá cao; thấp điểm cầu co giãn nhiều → giá thấp).`,
      refIds: ['nl-doc-quyen-phan-biet-gia'],
      interactivePayload: null,
      sortOrder: 7,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },

    // NỀN TẢNG TOÁN TÀI CHÍNH (nen-tang-toan-tai-chinh)
    {
      id: 'val-ex-toan-annuity-1',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'nen-tang-toan-tai-chinh',
      type: 'mcq',
      approach: 'income',
      methodTag: 'dcf',
      difficulty: 2,
      sourceLabel: 'Toán ứng dụng tài chính (Thầy Vinh)',
      questionMd:
        'Một hợp đồng cho thuê kho bãi mang lại dòng tiền thuần cuối mỗi năm là $PMT = 500$ triệu đồng ổn định trong $5$ năm. Với tỷ suất chiết khấu $r = 10\\%/\\text{năm}$, hiện giá ($PV$) của chuỗi tiền thuê này gần nhất với kết quả nào?',
      options: {
        A: '$1.895{,}39$ triệu đồng',
        B: '$2.084{,}93$ triệu đồng',
        C: '$2.500{,}00$ triệu đồng',
        D: '$1.552{,}30$ triệu đồng',
      },
      correctAnswer: 'A',
      solutionMd: `Áp dụng công thức hiện giá dòng tiền đều cuối kỳ ([[ct-pv-annuity]]):
$$PV = 500 \\times \\frac{1 - (1 + 0{,}10)^{-5}}{0{,}10} = 500 \\times 3{,}790787 = 1.895{,}39 \\text{ triệu đồng}$$
*(Lưu ý: Đáp án B là trường hợp thanh toán đầu kỳ nhân thêm $1{,}1$).*`,
      refIds: ['ct-pv-annuity'],
      interactivePayload: null,
      sortOrder: 8,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-ex-toan-tra-gop-vinh',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'nen-tang-toan-tai-chinh',
      type: 'mcq',
      approach: 'income',
      methodTag: 'dcf',
      difficulty: 1,
      sourceLabel: 'Ví dụ tr. 22 — Thầy Vinh',
      questionMd:
        'Một tài sản thỏa thuận bán giá danh nghĩa $2.000$ triệu đồng: người mua trả ngay $500$ triệu đồng khi ký hợp đồng, phần còn lại $1.500$ triệu đồng trả sau đúng $1$ năm. Biết lãi suất huy động bình quân là $9\\%/\\text{năm}$. Nếu người mua trả **1 lần ngay khi ký hợp đồng**, giá trị hiện tại tương đương là bao nhiêu?',
      options: {
        A: '$1.865{,}00$ triệu đồng',
        B: '$1.876{,}15$ triệu đồng',
        C: '$1.910{,}00$ triệu đồng',
        D: '$2.000{,}00$ triệu đồng',
      },
      correctAnswer: 'B',
      solutionMd: `Áp dụng công thức hiện giá khoản đơn ([[ct-pv-annuity]]):
$$PV = 500 + \\frac{1.500}{(1 + 0{,}09)^1} = 500 + 1.376{,}15 = 1.876{,}15 \\text{ triệu đồng}$$`,
      refIds: ['ct-pv-annuity'],
      interactivePayload: null,
      sortOrder: 9,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-ex-toan-hoa-von-co-hanh',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'nen-tang-toan-tai-chinh',
      type: 'essay',
      approach: 'cost',
      methodTag: 'chi-phi-hao-mon',
      difficulty: 2,
      sourceLabel: 'Bài tập 2 & 3 — Giáo trình Cô Hạnh (Ver-2024)',
      questionMd: `Doanh nghiệp $B$ sản xuất sản phẩm $X$ có chi phí biến đổi bình quân $AVC = 9.000\\text{ đ/SP}$, tổng chi phí cố định $FC = 437{,}5\\text{ triệu đồng}$, tổng vốn đầu tư $V = 700\\text{ triệu đồng}$, tỷ suất lợi nhuận mục tiêu trên vốn đầu tư $t = 20\\%$, giá bán dự kiến $P = 16.000\\text{ đ/SP}$.

**Yêu cầu:**
1. Xác định **sản lượng hòa vốn ($Q_{\\text{hòa vốn}}$)** và doanh thu hòa vốn.
2. Xác định **sản lượng cần tiêu thụ để đạt lợi nhuận mục tiêu ($Q_{\\text{mục tiêu}}$)**.`,
      options: {},
      correctAnswer: '',
      solutionMd: `### Lời giải chuẩn theo [[ct-gia-thanh-hoa-von]]
1. **Sản lượng hòa vốn:**
   $$Q_{\\text{hòa vốn}} = \\frac{FC}{P - AVC} = \\frac{437.500.000}{16.000 - 9.000} = \\frac{437.500.000}{7.000} = 62.500\\text{ sản phẩm}$$
   Doanh thu hòa vốn: $TR_{\\text{BEP}} = 62.500 \\times 16.000 = 1.000\\text{ triệu đồng}$.
2. **Sản lượng đạt lợi nhuận mục tiêu:**
   - Lợi nhuận mục tiêu: $ROI = t \\times V = 20\\% \\times 700 = 140\\text{ triệu đồng}$.
   - Sản lượng mục tiêu:
     $$Q_{\\text{mục tiêu}} = \\frac{FC + ROI}{P - AVC} = \\frac{437{,}5 + 140}{0{,}007} = \\mathbf{82.500\\text{ sản phẩm}}$$`,
      refIds: ['ct-gia-thanh-hoa-von'],
      interactivePayload: null,
      sortOrder: 10,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-ex-nl-co-gian-k',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'nen-tang-nguyen-ly',
      type: 'mcq',
      approach: 'market',
      methodTag: '',
      difficulty: 1,
      sourceLabel: 'Bài kiểm tra nhanh — Độ co giãn cầu (Notion)',
      questionMd:
        'Một cửa hàng tăng giá sản phẩm lên $20\\%$, kết quả lượng cầu giảm $5\\%$. Độ co giãn $|K|$ và tính chất cầu của sản phẩm này là gì?',
      options: {
        A: '$|K| = 4{,}0$ — Cầu co giãn nhiều',
        B: '$|K| = 1{,}0$ — Cầu co giãn đơn vị',
        C: '$|K| = 0{,}25$ — Cầu ít co giãn',
        D: '$|K| = 0$ — Cầu hoàn toàn không co giãn',
      },
      correctAnswer: 'C',
      solutionMd: `Áp dụng công thức độ co giãn cầu theo giá ([[nl-hinh-thanh-gia]]):
$$|K| = \\left|\\frac{-5\\%}{20\\%}\\right| = 0{,}25 < 1$$
Vì $|K| < 1$ nên đây là **cầu ít co giãn** (lượng cầu phản ứng yếu hơn mức biến động giá).`,
      refIds: ['nl-hinh-thanh-gia'],
      interactivePayload: null,
      sortOrder: 8,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-ex-nl-gia-dat-phap-ly',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'nen-tang-nguyen-ly',
      type: 'mcq',
      approach: 'general',
      methodTag: '',
      difficulty: 2,
      sourceLabel: 'Chuẩn hóa Chỉ tiêu giá & Luật Đất đai 2024 / Luật Giá 2023',
      questionMd:
        'Khi đối chiếu các chỉ tiêu giá trong quản lý Nhà nước tại Việt Nam theo **Luật Giá 2023**, **Thông tư 42/2024/TT-BTC** và **Luật Đất đai 2024**, nhận định nào sau đây là **CHÍNH XÁC**?',
      options: {
        A: 'Định giá đất của Nhà nước thực hiện theo TT 42/2024/TT-BTC và dựa trên Khung giá đất của Chính phủ ban hành 5 năm/lần',
        B: 'Định giá đất thực hiện theo pháp luật về đất đai (ưu tiên luật chuyên ngành theo K4 Đ3 Luật Giá 2023, không thuộc phạm vi TT 42/2024); Luật Đất đai 2024 đã bãi bỏ Khung giá đất để chuyển sang Bảng giá đất hằng năm từ 01/01/2026',
        C: 'Thông tư 42/2024/TT-BTC quy định bắt buộc áp dụng hệ số K để lập bảng giá đất cấp tỉnh',
        D: 'Giá đất cụ thể chỉ do Bộ Tài chính ban hành thống nhất trên toàn quốc',
      },
      correctAnswer: 'B',
      solutionMd: `Theo Khoản 4 Điều 3 [[luat-gia-2023-quan-ly-gia]], Điều 1 [[tt42-tdg-bds]] và Luật Đất đai 2024:
- Định giá đất theo pháp luật về đất đai được ưu tiên áp dụng theo luật chuyên ngành và bị **loại trừ khỏi phạm vi điều chỉnh của TT 42/2024/TT-BTC**.
- Luật Đất đai 2024 đã **bãi bỏ Khung giá đất** của Chính phủ, thay bằng **Bảng giá đất do UBND cấp tỉnh ban hành định kỳ hằng năm** (áp dụng từ 01/01/2026) sát mặt bằng thị trường.`,
      refIds: ['luat-gia-2023-quan-ly-gia', 'tt42-tdg-bds'],
      interactivePayload: null,
      sortOrder: 9,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
  ];
}
