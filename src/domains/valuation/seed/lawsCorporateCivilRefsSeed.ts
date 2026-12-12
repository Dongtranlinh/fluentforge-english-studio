import { KbReference } from '../../../engines/knowledge/types';
import { SEED_STAMP, VALUATION_DOMAIN_ID } from './constants';

export function createLawsCorporateCivilRefsSeed(): KbReference[] {
  return [
    {
      id: 'ref-luat-dn-2020-gop-von-mua-lai',
      domainId: VALUATION_DOMAIN_ID,
      code: 'luat-dn-2020-gop-von-mua-lai',
      refType: 'law',
      docNumber: 'Luật Doanh nghiệp 59/2020/QH14',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'Luật DN 2020 — Góp vốn, Định giá TS góp vốn (Đ34–36), Mua lại vốn/CP (Đ51, 132–133) & Loại hình DN',
      summaryMd:
        'Đ34–36: TS góp vốn ngoài VND/ngoại tệ/vàng phải định giá (đồng thuận hoặc tổ chức TĐG **>50% chấp thuận**; **liên đới góp bù chênh lệch** nếu định giá cao hơn thực tế). Đ132: Không thỏa thuận giá mua lại CP → công ty giới thiệu **≥3 tổ chức TĐG** để cổ đông chọn.',
      contentMd: `### 1. Tài sản góp vốn, Chuyển quyền sở hữu & Định giá (Điều 34–36)
- **Điều 34:** Gồm VND, ngoại tệ tự do chuyển đổi, vàng, **QSDĐ, quyền SHTT, công nghệ, bí quyết kỹ thuật, TS khác định giá được bằng VND**.
- **Điều 35:** TS đăng ký quyền sở hữu/QSDĐ phải chuyển quyền sang công ty và **không phải chịu lệ phí trước bạ**. Chủ DNTN không phải chuyển quyền sở hữu. Góp vốn xong khi quyền sở hữu đã chuyển.
- **Điều 36 (Định giá TS góp vốn):**
  - *Khi thành lập:* Đồng thuận của CĐSL/TVSL HOẶC tổ chức TĐG (phải được **$>50\\%$ số TV/CĐ sáng lập chấp thuận**). Nếu định giá **cao hơn giá trị thực tế tại thời điểm góp vốn**, các TV/CĐ sáng lập **liên đới góp thêm số chênh lệch** và liên đới bồi thường thiệt hại nếu cố ý.
  - *Trong quá trình hoạt động:* Thỏa thuận với người góp vốn HOẶC tổ chức TĐG (phải được người góp vốn VÀ chủ sở hữu/HĐTV/HĐQT chấp thuận; cùng trách nhiệm liên đới tương tự).

### 2. Mua lại phần vốn góp/cổ phần & Các loại hình DN (Điều 46–188)
- **TNHH 2TV+ (Đ51):** Thành viên phản đối nghị quyết ĐL/tổ chức lại gửi yêu cầu trong **15 ngày**; công ty mua lại theo **giá thị trường** trong **15 ngày**.
- **CTCP (Đ132–133):** Cổ đông phản đối tổ chức lại/đổi quyền nghĩa vụ gửi yêu cầu trong **10 ngày**; công ty mua lại theo giá thị trường trong **90 ngày** (không thỏa thuận được giá → công ty giới thiệu **$\\ge 03$ tổ chức TĐG** để cổ đông lựa chọn làm quyết định cuối). Mua lại theo QĐ công ty (Đ133): $\\le 30\\%$ CPPT đã bán; CPPT mua **không cao hơn** giá thị trường, CP loại khác **không thấp hơn** giá thị trường.
- **Thời hạn góp vốn:** **90 ngày** từ ngày cấp GCNĐKDN (điều chỉnh vốn trong **30 ngày**).
- **Cổ phần (Đ114–120):** CPPT không đổi thành CP ưu đãi; CP ưu đãi biểu quyết của CĐSL hiệu lực **03 năm**, không chuyển nhượng; CĐSL nắm tối thiểu **20%** CPPT chào bán và hạn chế chuyển nhượng ra ngoài **03 năm**.`,
      relatedRefCodes: ['luat-dn-2020-to-chuc-lai-giai-the', 'luat-dn-2025-sua-doi', 'tt36-tdg-doanh-nghiep'],
      tags: ['luat-dn-2020', 'doanh-nghiep', 'ts-doanh-nghiep', 'hanh-nghe', 'luat-hanh-nghe'],
      sortOrder: 8,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-luat-dn-2020-to-chuc-lai-giai-the',
      domainId: VALUATION_DOMAIN_ID,
      code: 'luat-dn-2020-to-chuc-lai-giai-the',
      refType: 'law',
      docNumber: 'Luật Doanh nghiệp 59/2020/QH14',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'Luật DN 2020 — Tổ chức lại DN (Đ198–205) & Giải thể, Thứ tự thanh toán nợ (Đ207–210)',
      summaryMd:
        'Chia/Hợp nhất/Sáp nhập chấm dứt công ty cũ; Tách công ty vẫn tồn tại. Chuyển đổi CTCP → TNHH 1TV (Đ203.2) định giá chuyển nhượng theo **giá thị trường, PP tài sản hoặc DCF**. Giải thể: **Lương/BHXH → Thuế → Nợ khác**.',
      contentMd: `### 1. Tổ chức lại & Chuyển đổi Doanh nghiệp (Điều 198–205)
- **Chia (Đ198):** Công ty bị chia chấm dứt tồn tại; các công ty mới **liên đới chịu trách nhiệm** về nợ chưa thanh toán. Gửi nghị quyết cho chủ nợ/NLĐ trong **15 ngày**.
- **Tách (Đ199):** Công ty bị tách **KHÔNG chấm dứt tồn tại**; công ty bị tách và công ty được tách **liên đới** chịu trách nhiệm về nợ.
- **Hợp nhất (Đ200) & Sáp nhập (Đ201):** Chấm dứt tồn tại công ty bị hợp nhất/sáp nhập; công ty mới/nhận sáp nhập kế thừa toàn bộ quyền & nghĩa vụ; tuân thủ Luật Cạnh tranh.
- **Chuyển đổi (Đ202–205):** TNHH ↔ CTCP (**10 ngày**); riêng **CTCP → TNHH 1TV (Đ203.2)** ghi nhận việc chuyển nhượng/góp vốn thực hiện theo **giá thị trường, PP tài sản, PP dòng tiền chiết khấu** hoặc phương pháp khác (**15 ngày**); DNTN → TNHH/CTCP/Hợp danh phải cam kết chịu trách nhiệm vô hạn bằng toàn bộ tài sản đối với nợ cũ.

### 2. Giải thể Doanh nghiệp & Thứ tự thanh toán nợ (Điều 207–210)
- **Điều kiện giải thể:** Không đủ số TV/CĐ tối thiểu trong **06 tháng liên tục**; phải bảo đảm thanh toán hết nợ và không đang tranh chấp tại Tòa án/Trọng tài.
- **Thứ tự thanh toán nợ khi giải thể (Khoản 5 Điều 208):**
  1. Nợ lương, trợ cấp thôi việc, BHXH, BHYT, BHTN và quyền lợi NLĐ;
  2. Nợ thuế;
  3. Các khoản nợ khác;
  4. Sau khi thanh toán **chi phí giải thể** và các khoản nợ → phần còn lại chia cho chủ sở hữu/TV/CĐ *(đối chiếu khác biệt với thứ tự Phá sản tại [[luat-pha-san-2014-tdg]])*.`,
      relatedRefCodes: ['luat-dn-2020-gop-von-mua-lai', 'luat-pha-san-2014-tdg', 'luat-dn-2025-sua-doi'],
      tags: ['luat-dn-2020', 'doanh-nghiep', 'ts-doanh-nghiep', 'luat-hanh-nghe'],
      sortOrder: 9,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-luat-dn-2025-sua-doi',
      domainId: VALUATION_DOMAIN_ID,
      code: 'luat-dn-2025-sua-doi',
      refType: 'law',
      docNumber: 'Luật 76/2025/QH15',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'Luật Doanh nghiệp 2025 (76/2025/QH15) — Giá thị trường 30 ngày, CSH hưởng lợi & Trần trái phiếu 5× VCSH',
      summaryMd:
        'Thông qua 17/06/2025, hiệu lực **01/07/2025**. Chuẩn hóa **Giá thị trường CP niêm yết = bình quân 30 ngày liền kề** (Đ4.14); bổ sung **Chủ sở hữu hưởng lợi** (lưu ≥5 năm); **Nợ phải trả gồm trái phiếu riêng lẻ ≤ 5 lần VCSH** (Đ128.3.c1).',
      contentMd: `### Các sửa đổi trọng yếu phục vụ Thẩm định giá (Luật 76/2025/QH15)
1. **Định nghĩa lại "Giá thị trường của phần vốn góp hoặc cổ phần" (Đ4.14):**
   - *Cổ phiếu niêm yết/đăng ký GDCK:* **Giá giao dịch bình quân trong vòng 30 ngày liền kề trước ngày xác định giá** HOẶC giá thỏa thuận HOẶC **giá do tổ chức TĐG xác định** *(khớp đồng bộ với cửa sổ 30 ngày của [[tt36-tdg-doanh-nghiep]])*.
   - *Phần vốn góp/cổ phần khác:* Giá giao dịch thị trường tại thời điểm liền kề trước đó HOẶC thỏa thuận HOẶC **giá do tổ chức TĐG xác định**.
2. **Trần phát hành Trái phiếu riêng lẻ của CTCP chưa đại chúng (Đ128.3.c1):** Nợ phải trả (gồm giá trị trái phiếu dự kiến phát hành) **không vượt quá 05 lần VCSH** theo BCTC năm liền kề đã kiểm toán *(trừ DNNN, dự án BĐS, TCTD, bảo hiểm, chứng khoán, quản lý quỹ)*.
3. **Chế định Chủ sở hữu hưởng lợi (Đ4.35, Đ11, Đ31, Đ216):** Cá nhân thực sự sở hữu hoặc chi phối DN; phải kê khai, thông báo thay đổi (trừ công ty niêm yết/ĐK GDCK) và lưu giữ **ít nhất 05 năm** sau giải thể/phá sản.
4. **Siết định giá góp vốn & Giảm vốn điều lệ:** Cấm kê khai khống vốn điều lệ (không góp đủ mà không điều chỉnh) và **cố ý định giá tài sản góp vốn không đúng giá trị** (Đ16.5); bỏ chữ "liên tục" trong ĐK hoạt động $\\ge 2$ năm khi hoàn trả vốn & cho phép giảm vốn khi hoàn lại cổ phần ưu đãi hoàn lại (Đ112.5); mở ngoại lệ cho CBCCVC góp vốn/quản lý DN KHCN & đổi mới sáng tạo (Đ17).`,
      relatedRefCodes: ['luat-dn-2020-gop-von-mua-lai', 'tt36-tdg-doanh-nghiep'],
      tags: ['luat-dn-2025', 'doanh-nghiep', 'ts-doanh-nghiep', 'luat-hanh-nghe'],
      sortOrder: 10,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-blds-2015-tai-san-bao-dam',
      domainId: VALUATION_DOMAIN_ID,
      code: 'blds-2015-tai-san-bao-dam',
      refType: 'law',
      docNumber: 'Bộ luật Dân sự 91/2015/QH13',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'Bộ luật Dân sự 2015 — Tài sản (Đ105–115), Quyền khác (Đ245–273) & Định giá TSBĐ (Đ306)',
      summaryMd:
        '4 nhóm tài sản (vật, tiền, GTCG, quyền TS); BĐS vs ĐS; Quyền hưởng dụng (**≤30 năm** với pháp nhân) & Quyền bề mặt; Giao dịch vi phạm hình thức công nhận khi thực hiện **≥2/3 nghĩa vụ**; **Điều 306: không thỏa thuận được giá xử lý TSBĐ → bắt buộc qua tổ chức định giá**.',
      contentMd: `### 1. Phân loại Tài sản & Vật (Điều 105–115)
- **Tài sản (Đ105):** Vật, tiền, giấy tờ có giá và quyền tài sản; gồm BĐS & ĐS; tài sản hiện có & tài sản hình thành trong tương lai (Đ108).
- **Hoa lợi (Đ109):** Sản vật tự nhiên từ TS | **Lợi tức:** Khoản lợi từ khai thác TS (tiền thuê, lãi, cổ tức).
- **Phân loại vật (Đ110–114):** Chính–phụ; Chia được–Không chia được (chia bằng tiền); **Tiêu hao** (không thể cho thuê/mượn); Cùng loại–Đặc định; **Vật đồng bộ** (dây chuyền MMTB — thiếu 1 phần sẽ giảm/mất giá trị sử dụng).

### 2. Quyền sở hữu & 3 Quyền khác đối với tài sản (Điều 158–160, 245–273)
*Quyền khác vẫn có hiệu lực khi quyền sở hữu chuyển giao — ảnh hưởng trực tiếp tới giá trị BĐS thẩm định:*
- **Quyền đối với BĐS liền kề (Đ245, 254):** Quyền mở lối đi qua BĐS vây bọc (có đền bù, trừ chia tách từ 1 thửa).
- **Quyền hưởng dụng (Đ257–261):** Hưởng hoa lợi, lợi tức và **được cho thuê**; tối đa hết đời người hưởng dụng đầu tiên hoặc **30 năm** (pháp nhân).
- **Quyền bề mặt (Đ267–273):** Quyền đối với mặt đất/nước, không gian trên và lòng đất thuộc QSDĐ người khác (không quá thời hạn QSDĐ; báo trước **06 tháng** nếu không xác định thời hạn; được sở hữu & chuyển giao tài sản tạo lập).

### 3. Biện pháp bảo đảm, Định giá TSBĐ (Đ306) & Thừa kế (Đ644)
- **Cầm cố (Đ309)** = giao tài sản vs **Thế chấp (Đ317)** = không giao tài sản.
- **Định giá xử lý TSBĐ (Đ306):** Hai bên thỏa thuận hoặc qua tổ chức định giá; **không thỏa thuận được → bắt buộc định giá qua tổ chức định giá tài sản** (bảo đảm khách quan, **phù hợp giá thị trường**; tổ chức định giá phải bồi thường nếu vi phạm gây thiệt hại).
- **Giao dịch vô hiệu & Thừa kế:** Vi phạm hình thức được Tòa án công nhận nếu thực hiện **$\\ge 2/3$ nghĩa vụ** (Đ129); người thừa kế không phụ thuộc di chúc hưởng **$\\ge 2/3$ suất** theo pháp luật (Đ644).`,
      relatedRefCodes: ['luat-pha-san-2014-tdg', 'tt42-tdg-bds', 'tt32-thi-truong'],
      tags: ['blds-2015', 'bds', 'ts-bds', 'may-thiet-bi', 'hanh-nghe', 'luat-hanh-nghe'],
      sortOrder: 11,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-luat-pha-san-2014-tdg',
      domainId: VALUATION_DOMAIN_ID,
      code: 'luat-pha-san-2014-tdg',
      refType: 'law',
      docNumber: 'Luật Phá sản 51/2014/QH13',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'Luật Phá sản 2014 — Kiểm kê (Đ65), Thứ tự phân chia (Đ54) & Định giá thanh lý (Đ122–124)',
      summaryMd:
        'Mất khả năng thanh toán sau **03 tháng** quá hạn (Đ4). Kiểm kê **≤30 ngày** theo giá thị trường (Đ65). Định giá tài sản phá sản trong **10 NLV** (Đ122); thứ tự ưu tiên Đ54 khác Giải thể Đ208 Luật DN.',
      contentMd: `### 1. Mất khả năng thanh toán, Kiểm kê & Thứ tự phân chia (Điều 4, 53, 54, 65)
- **Mất khả năng thanh toán (Đ4):** Không thanh toán khoản nợ trong **03 tháng** kể từ ngày đến hạn.
- **Kiểm kê (Đ65):** Trong **30 ngày** từ ngày nhận QĐ mở thủ tục (gia hạn tối đa 2 lần × 30 ngày); kiểm kê/xác định lại áp dụng **giá thị trường tại thời điểm kiểm kê**.
- **Xử lý nợ có bảo đảm (Đ53):** Nếu TSBĐ thiếu → phần thiếu xếp chung nhóm d K1 Đ54; nếu dư → nhập vào khối tài sản DN.
- **Thứ tự phân chia tài sản phá sản (Đ54) vs Giải thể (Đ208 Luật DN):**
  1. **Chi phí phá sản**;
  2. Nợ lương, trợ cấp thôi việc, BHXH, BHYT, quyền lợi NLĐ;
  3. Khoản nợ phát sinh **sau khi mở thủ tục phá sản nhằm phục hồi KD**;
  4. **Nghĩa vụ tài chính Nhà nước + Nợ không bảo đảm + Nợ có bảo đảm còn thiếu** *(3 khoản ngang hàng, chia theo tỷ lệ % nếu không đủ)*.

### 2. Định giá, Định giá lại & Ngưỡng bán đấu giá (Điều 122–124)
- **Thời hạn định giá (Đ122):** Trong **10 ngày làm việc** kể từ ngày ra QĐ tuyên bố phá sản, Quản tài viên/DN thanh lý tổ chức định giá *(cấm ký HĐ TĐG với cá nhân/tổ chức có quyền, lợi ích liên quan)*.
- **Định giá lại (Đ123):** Khi có vi phạm nghiêm trọng Đ122 làm sai lệch kết quả (Thẩm phán quyết định với tài sản bảo đảm chi phí phá sản Đ23.3; Chấp hành viên quyết định khi thanh lý).
- **Ngưỡng bán tài sản (Đ124):** **Động sản > 10 triệu & BĐS** → tổ chức đấu giá (30 ngày ĐS / 45 ngày BĐS); **Động sản 2–10 triệu** → Quản tài viên tự đấu giá; **Tài sản < 2 triệu** hoặc dễ hỏng → bán không qua đấu giá trong **$\\le 05$ NLV**.`,
      relatedRefCodes: ['luat-dn-2020-to-chuc-lai-giai-the', 'blds-2015-tai-san-bao-dam'],
      tags: ['luat-pha-san-2014', 'doanh-nghiep', 'ts-doanh-nghiep', 'hanh-nghe', 'luat-hanh-nghe'],
      sortOrder: 12,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
  ];
}
