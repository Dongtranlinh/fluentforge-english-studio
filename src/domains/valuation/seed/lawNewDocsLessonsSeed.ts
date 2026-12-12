import { KbLesson } from '../../../engines/knowledge/types';
import { SEED_STAMP, VALUATION_DOMAIN_ID } from './constants';

export function createLawNewDocsLessonsSeed(): KbLesson[] {
  return [
    {
      id: 'val-les-luat-gia-2023-2025-nd78-85',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'luat-hanh-nghe',
      approach: 'general',
      methodTag: '',
      title: 'Khung pháp lý Giá & TĐG: Luật Giá 2023, Sửa đổi 2025 (140/2025), NĐ 78 & NĐ 85/2024',
      summaryMd:
        'Hệ thống đầy đủ điều kiện DN TĐG (≥5 TĐV, vốn >50% / ≤35%), điểm mới Luật 140/2025/QH15 từ 01/01/2026, thủ tục NĐ 78 và kê khai/CSDL giá tại NĐ 85.',
      contentMd: `### 1. Điều kiện thành lập DN TĐG & Điểm mới Luật Giá 2025 ([[luat-gia-2023-chuong-6]], [[luat-gia-2025-sua-doi]])
- **Cơ cấu nhân sự & vốn:** DN TĐG có tối thiểu **05 TĐV** (chi nhánh **03 TĐV**); NĐDPL/GĐ có **$\\ge 36$ tháng** là TĐV; tổ chức góp vốn **$\\le 35\\%$** và TĐV hành nghề tại DN **$> 50\\%$** vốn điều lệ.
- **Điểm mới Luật 140/2025/QH15 (từ 01/01/2026):** **Bãi bỏ yêu cầu** người đại diện theo ủy quyền của tổ chức góp vốn phải là TĐV hành nghề tại DN; bỏ thanh tra chuyên ngành BTC; thay UBND cấp huyện → UBND cấp xã; cập nhật tên 4 Bộ sau hợp nhất; sửa 12 mục & thêm mục 43–44 Phụ lục 02.
- **Hội đồng TĐG Nhà nước (Đ60):** Từ 01/01/2026, **$\\ge 50\\%$ thành viên gồm cả Chủ tịch HĐ** phải có 1 trong 4 chứng nhận chuyên môn; họp $\\ge 2/3$ (HĐ 3 người đủ 3/3); ngang phiếu theo Chủ tịch.

### 2. Thủ tục NĐ 78/2024 & Kê khai/CSDL giá NĐ 85/2024 ([[nd78-2024-tdg]], [[nd85-2024-luat-gia]])
- **ĐK hành nghề & Cấp GCN (NĐ 78):** LLTP số 1 **$\\le 6$ tháng** (hoặc VNeID); BTC hướng dẫn ĐK hành nghề trong **05 NLV**; cấp mới GCN **15 ngày**; cấp lại mất/rách **05 NLV**. Ba mức đình chỉ kinh doanh: **60 ngày** (thiếu ĐK 3 tháng có báo cáo), **180 ngày** (không báo cáo), **270 ngày** (người không phải TĐV ký chứng thư).
- **Kê khai & CSDL giá (NĐ 85):** Kê khai giá trong **05 NLV** sau quyết định giá; Chứng thư TĐG và Báo cáo DN TĐG cập nhật lên CSDL quốc gia trong **$\\le 07$ ngày** kể từ khi có hiệu lực *(bổ sung phần [[tt33-csdl-gia]] không quy định)*.`,
      refIds: ['luat-gia-2023-chuong-6', 'luat-gia-2025-sua-doi', 'nd78-2024-tdg', 'nd85-2024-luat-gia', 'tt33-csdl-gia'],
      sortOrder: 4,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-les-nd87-xu-phat-tdg',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'luat-hanh-nghe',
      approach: 'general',
      methodTag: '',
      title: 'Xử phạt vi phạm hành chính trong Thẩm định giá theo Nghị định 87/2024/NĐ-CP',
      summaryMd:
        'Nguyên tắc mức phạt tổ chức gấp đôi cá nhân (tối đa 150tr/300tr), các khung phạt trọng yếu về chứng thư, hồ sơ, thẻ TĐV và thời hạn tước thẻ/đình chỉ.',
      contentMd: `### 1. Nguyên tắc áp dụng tại [[nd87-2024-xu-phat-gia]]
- Mức phạt tiền quy định tại Chương III là mức áp dụng cho **cá nhân** (trần **150 triệu đồng**); mức phạt của **tổ chức gấp 02 lần** (trần **300 triệu đồng**).
- Vi phạm nhiều lần áp dụng tình tiết tăng nặng, **trừ** các hành vi nghiêm trọng tại Đ20.4–6, Đ22.3, Đ23.5, Đ25.4 bị **xử phạt về từng hành vi**.

### 2. Các mốc phạt cao & Hình thức phạt bổ sung hay thi
- **Chứng thư & Báo cáo (Đ20):** Ký tư cách cá nhân / thiếu báo cáo TĐG (**30–40tr**); ký sai lĩnh vực / thiếu ĐK hành nghề (**40–50tr**, tước thẻ 1–2 tháng); lập/phát hành khống hoặc ký khi đang đình chỉ (**50–60tr**, tước thẻ 2–3 tháng, đình chỉ DN 4–6 tháng).
- **Hành nghề & Thẻ TĐV (Đ22):** Vi phạm thu thập TT / sai cách tiếp cận / thiếu số phương pháp (**30–40tr**, tước thẻ **2–3 tháng**); giả mạo, cho thuê, cho mượn thẻ (**80–100tr**, tước thẻ **6–9 tháng**).
- **Thông đồng & Người liên quan (Đ23):** TĐG cho người có liên quan (**20–30tr**); mua chuộc, câu kết, thông đồng làm sai lệch giá trị (**100–150tr**, đình chỉ DN **6–9 tháng**).`,
      refIds: ['nd87-2024-xu-phat-gia', 'luat-gia-2023-d55', 'nd78-2024-tdg'],
      sortOrder: 5,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'val-les-dan-su-dn-pha-san-tdg',
      domainId: VALUATION_DOMAIN_ID,
      topicSlug: 'ts-doanh-nghiep',
      approach: 'general',
      methodTag: 'tong-hop',
      title: 'Pháp lý liên quan hành nghề TĐG: Luật DN 2020 & 2025, BLDS 2015 & Luật Phá sản 2014',
      summaryMd:
        'Đối chiếu toàn diện định giá góp vốn, mua lại cổ phần 30 ngày, trần trái phiếu 5× VCSH, định giá xử lý TSBĐ (Đ306 BLDS) và thứ tự Giải thể vs Phá sản.',
      contentMd: `### 1. Luật Doanh nghiệp 2020 & Sửa đổi 2025 ([[luat-dn-2020-gop-von-mua-lai]], [[luat-dn-2025-sua-doi]])
- **Định giá tài sản góp vốn (Đ36):** Ngoài VND, ngoại tệ, vàng phải định giá đồng thuận hoặc qua tổ chức TĐG (**$>50\\%$** TV/CĐSL chấp thuận khi thành lập; người góp vốn & HĐTV/HĐQT chấp thuận khi đang hoạt động). Định giá cao hơn thực tế → **liên đới góp bù chênh lệch**.
- **Mua lại phần vốn góp/cổ phần (Đ51, 132) & Luật 76/2025:** Không thỏa thuận được giá mua lại cổ phần trong CTCP → công ty giới thiệu **$\\ge 03$ tổ chức TĐG** để cổ đông chọn. Luật 76/2025 (hiệu lực **01/07/2025**) chuẩn hóa giá thị trường cổ phiếu niêm yết là **bình quân 30 ngày liền kề** và đặt **trần nợ phải trả gồm trái phiếu riêng lẻ $\\le 5$ lần VCSH** đối với CTCP chưa đại chúng.

### 2. Bộ luật Dân sự 2015 & Luật Phá sản 2014 ([[blds-2015-tai-san-bao-dam]], [[luat-pha-san-2014-tdg]])
- **Quyền khác đối với tài sản (BLDS 2015):** Quyền đối với BĐS liền kề, Quyền hưởng dụng ($\\le 30$ năm với pháp nhân), Quyền bề mặt vẫn tồn tại khi chuyển quyền sở hữu → ảnh hưởng trực tiếp tới thẩm định giá BĐS.
- **Định giá TSBĐ (Đ306 BLDS):** Không thỏa thuận được giá → **bắt buộc định giá qua tổ chức định giá tài sản** theo giá thị trường.
- **So sánh Thứ tự thanh toán nợ Giải thể (Đ208 Luật DN) vs Phá sản (Đ54 Luật PS):**

| Thứ tự | Giải thể (Đ208 Luật DN 2020) | Phá sản (Đ54 Luật Phá sản 2014) |
| :--- | :--- | :--- |
| **1** | Nợ lương, trợ cấp, BHXH, quyền lợi NLĐ | **Chi phí phá sản** |
| **2** | **Nợ thuế** | Nợ lương, trợ cấp, BHXH, quyền lợi NLĐ |
| **3** | Các khoản nợ khác | Khoản nợ phát sinh **sau mở thủ tục để phục hồi KD** |
| **4** | Chia chủ sở hữu/TV/CĐ sau khi trừ CP giải thể | **Thuế + Nợ không bảo đảm + Nợ có bảo đảm còn thiếu** *(ngang hàng)* |`,
      refIds: [
        'luat-dn-2020-gop-von-mua-lai',
        'luat-dn-2020-to-chuc-lai-giai-the',
        'luat-dn-2025-sua-doi',
        'blds-2015-tai-san-bao-dam',
        'luat-pha-san-2014-tdg',
      ],
      sortOrder: 3,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
  ];
}
