import { KbReference } from '../../../engines/knowledge/types';
import { SEED_STAMP, VALUATION_DOMAIN_ID } from './constants';

export function createLawsPriceDecreesRefsSeed(): KbReference[] {
  return [
    {
      id: 'ref-luat-gia-2023-chuong-6',
      domainId: VALUATION_DOMAIN_ID,
      code: 'luat-gia-2023-chuong-6',
      refType: 'law',
      docNumber: 'Luật Giá 16/2023/QH15',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'Luật Giá 2023 — Chương VI: Hành nghề TĐV, DN TĐG, Chi nhánh & Hội đồng TĐG NN (Đ40–66)',
      summaryMd:
        'Hiệu lực **01/07/2024** (k2 Đ60 từ **01/01/2026**). DN TĐG cần **≥5 TĐV** (vốn tổ chức **≤35%**, vốn TĐV **>50%**); Chi nhánh **≥3 TĐV**; NĐDPL có **≥36 tháng** là TĐV; Hội đồng TĐG NN **≥3 TV** (≥50% + Chủ tịch có chứng nhận từ 01/01/2026).',
      contentMd: `### 1. Thẻ TĐV, Đăng ký hành nghề & Quyền/Nghĩa vụ (Điều 44–47)
- **Điều kiện ĐK hành nghề (Đ45):** Có năng lực HVDS; HĐLĐ còn hiệu lực (trừ NĐDPL); kinh nghiệm thực tế tại DN TĐG/CQ QLNN về giá với trình độ ĐH trở lên **$\\ge 36$ tháng** (hoặc **$\\ge 24$ tháng** nếu ĐH định hướng ứng dụng chuyên ngành giá/TĐG); đã cập nhật kiến thức *(miễn nếu thẻ < 1 năm)*; không thuộc 3 nhóm bị cấm (CBCC/lực lượng vũ trang; đang bị cấm/khởi tố/án tích tội KT–chức vụ; đang bị tước thẻ).
- **Quy tắc hành nghề:** Thẻ **TĐG Doanh nghiệp** được hành nghề cả 02 lĩnh vực. **Không** được ĐK hành nghề đồng thời tại $\\ge 2$ DN TĐG. BTC thông báo danh sách hằng năm **trước 01/01** và điều chỉnh hằng tháng **trước ngày làm việc cuối tháng** (hồ sơ nộp trước ngày 15).
- **Quyền nổi bật của TĐV (Đ47):** Không chịu trách nhiệm về tính chính xác của thông tin tài sản do khách hàng cung cấp; có nghĩa vụ **giải trình/bảo vệ báo cáo TĐG** khi có yêu cầu.

### 2. Doanh nghiệp TĐG, Chi nhánh, Duy trì ĐK & Đình chỉ/Thu hồi (Điều 48–55)
- **Cơ cấu DN TĐG (Đ49):** Ít nhất **05 người có thẻ TĐV** ĐK hành nghề; với TNHH 2TV+/CTCP có **$\\ge 02$ thành viên/cổ đông** là TĐV hành nghề tại DN; tổng vốn góp của **tổ chức $\\le 35\\%$**, tổng vốn góp của **TĐV hành nghề tại DN $> 50\\%$** *(Luật 140/2025 đã bãi bỏ ĐK NĐD theo ủy quyền của tổ chức phải là TĐV từ 01/01/2026)*.
- **Chi nhánh (Đ50):** Ít nhất **03 TĐV** ĐK tại chi nhánh; người đứng đầu chi nhánh phải là TĐV hành nghề tại chi nhánh *(không bắt buộc 36 tháng làm TĐV như NĐDPL công ty)*.
- **NĐDPL, GĐ/TGĐ (Đ51):** Là TĐV tại DN, có **$\\ge 36$ tháng** là TĐV; không giữ chức danh này tại DN bị thu hồi GCN trong **12 tháng** (thu hồi lần 1) hoặc **60 tháng** (từ lần 2).
- **Mất ĐK & Xử lý (Đ52, Đ54):** Báo cáo BTC trong **10 ngày**, khắc phục tối đa **03 tháng**. Thiếu số lượng TĐV chỉ được ký chứng thư cho **HĐ đã ký trước đó**, cấm ký HĐ mới; mất ĐK NĐDPL thì **cấm phát hành**. Đình chỉ nếu thiếu ĐK $\\ge 3$ tháng liên tục hoặc người không phải TĐV ký chứng thư. Thu hồi nếu không phát hành chứng thư **12 tháng liên tục** hoặc không khắc phục sau **60 ngày** đình chỉ (xem [[nd78-2024-tdg]]).
- **Ủy quyền ký & CSDL giá (Đ55):** NĐDPL chỉ được ủy quyền cho **người quản lý DN là TĐV tại DN**; bắt buộc cập nhật Chứng thư lên CSDL quốc gia về giá (trừ bí mật NN).

### 3. Thẩm định giá của Nhà nước — Hội đồng TĐG (Điều 59–66)
- **Số lượng & Điều kiện (Đ60):** Tối thiểu **03 thành viên**; từ **01/01/2026**, ít nhất **50% thành viên gồm cả Chủ tịch HĐ** có 1 trong 4 chứng nhận chuyên môn (CĐ giá/TĐG; Thẻ TĐV; CC đào tạo TĐG; CC bồi dưỡng TĐG NN). *(Giai đoạn 01/07/2024–31/12/2025 chỉ cần $\\ge 1$ TV)*.
- **Biểu quyết & Họp:** Hợp lệ khi có mặt **$\\ge 2/3$** thành viên (HĐ 3 người phải đủ **3/3**); ngang phiếu thì **theo phía có Chủ tịch HĐ**; thành viên được **bảo lưu ý kiến**.`,
      relatedRefCodes: ['luat-gia-2023-d55', 'luat-gia-2025-sua-doi', 'nd78-2024-tdg', 'nd87-2024-xu-phat-gia'],
      tags: ['luat-gia-2023', 'hanh-nghe', 'luat-hanh-nghe', 'quy-trinh', 'luat-quy-trinh'],
      sortOrder: 2,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-luat-gia-2023-quan-ly-gia',
      domainId: VALUATION_DOMAIN_ID,
      code: 'luat-gia-2023-quan-ly-gia',
      refType: 'law',
      docNumber: 'Luật Giá 16/2023/QH15',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'Luật Giá 2023 — Quản lý, điều tiết giá của Nhà nước & Luật chuyên ngành (Đ3, Đ17–33)',
      summaryMd:
        '6 nhóm định giá theo luật chuyên ngành (Đ3.4); **9 nhóm bình ổn giá** (Phụ lục 01); **4 hình thức & 4 cấp định giá NN** (42→44 mục); Hiệp thương giá; **Kê khai giá hậu kiểm**; Kiểm tra YTHTG (30+15 ngày).',
      contentMd: `### 1. Áp dụng luật chuyên ngành & Công cụ điều tiết (Điều 3, Chương IV)
- **6 nhóm định giá theo luật chuyên ngành (K4 Đ3):** (a) Giá đất (Luật Đất đai); (b) Giá nhà ở; (c) Giá điện & DV điện; (d) Giá DV KCB; (đ) Học phí & DV giáo dục; (e) Tiền bản quyền/đền bù sáng chế, giống cây trồng bắt buộc.
- **Bình ổn giá (Đ17–20):** **9 nhóm mặt hàng** Phụ lục 01; **5 biện pháp** (điều hòa cung cầu; tài chính–tiền tệ; định giá; hỗ trợ giá; Quỹ bình ổn giá). UBND tỉnh chỉ dùng 4 biện pháp (không có tiền tệ & Quỹ).
- **Định giá Nhà nước (Đ21–24):** **4 hình thức** (Giá cụ thể, Tối thiểu, Tối đa, Khung giá); **4 cấp** (Thủ tướng, BTC, Bộ ngành, UBND tỉnh). Văn bản định giá là **văn bản hành chính** (không phải VBQPPL).
- **Hiệp thương giá (Đ25–27):** Hàng ngoài Danh mục NN định giá, có tính độc quyền mua/bán khó thay thế; CQNN làm trung gian, văn bản xác định giá áp dụng **01 lần**.
- **Kê khai giá (Đ28) & Kiểm tra YTHTG (Đ31–33):** Kê khai **sau khi** quyết định giá (hậu kiểm); kiểm tra YTHTG tối đa **30 ngày** (+ gia hạn **$\\le 15$ ngày**), báo cáo kết quả trong **10 ngày**.`,
      relatedRefCodes: ['luat-gia-2023-chuong-6', 'luat-gia-2025-sua-doi', 'nd85-2024-luat-gia'],
      tags: ['luat-gia-2023', 'hanh-nghe', 'luat-hanh-nghe'],
      sortOrder: 3,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-luat-gia-2025-sua-doi',
      domainId: VALUATION_DOMAIN_ID,
      code: 'luat-gia-2025-sua-doi',
      refType: 'law',
      docNumber: 'Luật 140/2025/QH15',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'Luật Giá 2025 (140/2025/QH15) — Toàn bộ sửa đổi, bổ sung có hiệu lực từ 01/01/2026',
      summaryMd:
        'Thông qua 10/12/2025, hiệu lực **01/01/2026** (mục 44 từ 01/05/2026; mục 7 từ 01/07/2026). **Bãi bỏ yêu cầu NĐD theo ủy quyền của tổ chức góp vốn vào DN TĐG phải là TĐV** (Đ49.1.b), bỏ thanh tra chuyên ngành BTC, sửa 12 mục & thêm 2 mục Phụ lục 02.',
      contentMd: `### 4 Trụ cột sửa đổi tại Luật 140/2025/QH15
1. **Bãi bỏ điều kiện ĐK hành nghề của NĐD tổ chức góp vốn (K4b Đ1):** Bỏ cụm *"người đại diện theo ủy quyền của tổ chức góp vốn phải là người có thẻ thẩm định viên về giá đăng ký hành nghề thẩm định giá tại doanh nghiệp"* tại điểm b khoản 1 Điều 49 Luật Giá 2023 *(giữ nguyên trần tổ chức $\\le 35\\%$ và sàn TĐV $> 50\\%$ vốn điều lệ)*.
2. **Sắp xếp bộ máy thanh tra & chính quyền 2 cấp (K1, K2, K4a Đ1):** Bỏ thanh tra chuyên ngành về giá của BTC (chuyển về pháp luật thanh tra); thay **UBND cấp huyện → UBND cấp xã** tại Đ20.2.b; cập nhật tên Bộ mới (**Bộ Xây dựng**, **Bộ NN&MT**, **Bộ Nội vụ**, **Bộ KH&CN**).
3. **Sửa đổi 12 mục Phụ lục 02 (hàng NN định giá):** Hàng không (mục 7 — hiệu lực 01/07/2026); Kiểm định xe/ATLĐ/điện (mục 8); Chứng khoán VNX/VSDC (mục 14); Dự trữ QG (mục 16); SP/DV công dùng NSNN (mục 17); Y tế dự phòng/máu/kiểm nghiệm (mục 19–21); Nhà ở công vụ/NOXH (mục 26); Hàng QP-AN (mục 27); Rác thải sinh hoạt & chợ (mục 37, 42 — UBND tỉnh được phân cấp UBND cấp xã định giá cụ thể).
4. **Bổ sung 2 mục mới (43 & 44):** Hạ tầng KCN/KKT/khu CNC vốn NSNN (UBND tỉnh định giá cụ thể) và Dịch vụ giám định ngoài tố tụng tư pháp (mục 44 — hiệu lực **01/05/2026**, Bộ quản lý định giá tối đa).`,
      relatedRefCodes: ['luat-gia-2023-chuong-6', 'luat-gia-2023-quan-ly-gia', 'nd78-2024-tdg'],
      tags: ['luat-gia-2025', 'luat-gia-2023', 'hanh-nghe', 'luat-hanh-nghe'],
      sortOrder: 4,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-nd78-2024-tdg',
      domainId: VALUATION_DOMAIN_ID,
      code: 'nd78-2024-tdg',
      refType: 'decree',
      docNumber: '78/2024/NĐ-CP',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'NĐ 78/2024/NĐ-CP — Thủ tục ĐK hành nghề, Cấp GCN & Đình chỉ 60/180/270 ngày',
      summaryMd:
        'Hiệu lực **01/07/2024** (thay NĐ 89/2013 & 12/2021). LLTP số 1 **≤6 tháng (hoặc VNeID)**. Giải quyết ĐK hành nghề **5 NLV**, cấp GCN **15 ngày**, cấp lại mất/rách **5 NLV**. **3 mức đình chỉ: 60 / 180 / 270 ngày**.',
      contentMd: `### 1. Đăng ký hành nghề & Cấp/Cấp lại GCN (Điều 3–6)
- **Hồ sơ ĐK hành nghề (Đ3 — 6 mục):** Đơn Mẫu 01; Cập nhật kiến thức *(miễn nếu thẻ <1 năm)*; **LLTP số 1** cấp $\\le 06$ tháng (giấy/điện tử/**VNeID**); Bản sao GCN ĐKDN *(nếu là NĐDPL/GĐ/TGĐ)*; Giấy xác nhận kinh nghiệm Mẫu 02 hoặc sổ BHXH *(miễn nếu đã từng công bố TĐV)*; HĐLĐ *(miễn nếu là NĐDPL)*.
- **Mốc thời hạn (Đ4, Đ6):**
  - BTC hướng dẫn sửa hồ sơ hành nghề trong **05 ngày làm việc**; DN bổ sung trong **10 ngày**; công bố điều chỉnh tháng trước ngày làm việc cuối tháng cho hồ sơ nhận **trước ngày 15**. Báo biến động TĐV trong **05 NLV**.
  - Nộp hồ sơ cấp lại GCN trong **10 ngày** từ ngày mất/rách/đổi thông tin (nộp phí ngay, không hoàn). BTC giải quyết cấp mới/đổi thông tin trong **15 ngày** (bổ sung $\\le 10$ ngày); cấp lại chỉ vì mất/rách trong **05 ngày làm việc**.

### 2. Ba mức Đình chỉ kinh doanh & Thu hồi GCN (Điều 7–8)
| Tình huống vi phạm | Thời gian đình chỉ | Nghĩa vụ khắc phục / Hậu quả |
| :--- | :--- | :--- |
| Thiếu ĐK Đ49 trong **3 tháng liên tục (có báo cáo)** | **60 ngày** | Khắc phục & báo cáo trong 60 ngày → không đạt thì thu hồi GCN. |
| Thiếu ĐK 3 tháng liên tục nhưng **KHÔNG báo cáo** | **180 ngày** (từ ngày phát hiện) | Nếu lúc phát hiện vẫn thiếu ĐK → phải khắc phục trong **60 ngày**, không thì thu hồi. |
| **Người không phải TĐV ký chứng thư** với vai trò TĐV | **270 ngày** (từ ngày phát hiện) | — |
- **Thu hồi GCN (Đ8):** Khi 12 tháng không phát hành chứng thư / tự chấm dứt / bị thu hồi GCN ĐKDN → dừng ngay & nộp lại bản gốc GCN trong **03 NLV**; NĐDPL vẫn phải lưu trữ hồ sơ TĐG.`,
      relatedRefCodes: ['luat-gia-2023-chuong-6', 'nd87-2024-xu-phat-gia', 'tt38-danh-gia-dn-tdg'],
      tags: ['nd78', 'hanh-nghe', 'luat-hanh-nghe', 'quy-trinh', 'luat-quy-trinh'],
      sortOrder: 5,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-nd85-2024-luat-gia',
      domainId: VALUATION_DOMAIN_ID,
      code: 'nd85-2024-luat-gia',
      refType: 'decree',
      docNumber: '85/2024/NĐ-CP',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'NĐ 85/2024/NĐ-CP — Định giá NN, Kê khai giá (5 NLV) & Cập nhật CSDL giá (≤07 ngày)',
      summaryMd:
        'Hiệu lực **10/07/2024** (thay NĐ 177/2013 & 149/2016). Kê khai giá trong **5 NLV sau QĐ giá**; Giá tham chiếu (than NK) trước ngày **15 hằng tháng**. CSDL giá (Đ25): Chứng thư TĐG & Báo cáo DN cập nhật **≤07 ngày** kể từ khi có hiệu lực.',
      contentMd: `### 1. Định giá NN, Hiệp thương giá & Kê khai giá (Điều 4–19)
- **Định giá NN:** Lập phương án giá (tối thiểu 3 DN nếu có >3 DN) $\\le 30$ ngày (+15 ngày); Thẩm định $\\le 30$ ngày (+30 ngày); Ban hành $\\le 30$ ngày (cấp 1 ban hành **Thông báo**, cấp 2 ban hành **Quyết định**).
- **Hiệp thương giá (Đ13):** Rà soát $\\le 10$ NLV, tổ chức hội nghị $\\le 15$ NLV; nếu thuê tư vấn thì **bên mua và bên bán đồng chi trả**.
- **Kê khai giá (Đ16–17):** Bộ ban hành DS **trước 01/01**, UBND tỉnh **trước 15/02** (đăng tải $\\le 5$ ngày). DN kê khai trong **05 ngày làm việc** kể từ ngày quyết định giá.
- **Giá tham chiếu (Đ19):** Áp dụng cho **than nhập khẩu**, BTC công bố **trước ngày 15 hằng tháng**.

### 2. Cơ sở dữ liệu quốc gia về giá (Điều 25 — Bù phần TT 33 không quy định!)
- **Định kỳ hằng tháng (chậm nhất ngày 05):** Giá NN định giá, DS & giá kê khai, trị giá hải quan, Thông báo KQ TĐG của HĐ TĐG NN.
- **Định kỳ hằng quý:** Báo cáo giá thị trường tổng hợp địa phương.
- **Thường xuyên (tối đa sau 07 ngày kể từ khi văn bản/QĐ có hiệu lực):** Thông tin DN TĐG/TĐV, xử phạt/đình chỉ/thu hồi, **Báo cáo tình hình DN TĐG định kỳ**, **Chứng thư TĐG** (trừ bí mật NN), giá tính lệ phí trước bạ, giá UBND tỉnh định giá. *(DN TĐG trực tiếp cập nhật Báo cáo DN & Chứng thư TĐG)*.`,
      relatedRefCodes: ['luat-gia-2023-quan-ly-gia', 'tt33-csdl-gia', 'nd87-2024-xu-phat-gia'],
      tags: ['nd85', 'csdl-gia', 'hanh-nghe', 'luat-hanh-nghe'],
      sortOrder: 6,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
    {
      id: 'ref-nd87-2024-xu-phat-gia',
      domainId: VALUATION_DOMAIN_ID,
      code: 'nd87-2024-xu-phat-gia',
      refType: 'decree',
      docNumber: '87/2024/NĐ-CP',
      effectiveStatus: 'active',
      symbolNotation: '',
      title: 'NĐ 87/2024/NĐ-CP — Xử phạt vi phạm hành chính trong lĩnh vực Giá & TĐG (Chương III)',
      summaryMd:
        'Hiệu lực **12/07/2024**. Khung phạt ghi trong NĐ là mức **cá nhân** (tối đa **150 triệu**); mức phạt **tổ chức gấp 02 lần** (tối đa **300 triệu**). Hình thức phạt bổ sung: Tước thẻ TĐV **1–9 tháng**, Đình chỉ DN/đào tạo **1–9 tháng**.',
      contentMd: `### Bảng tổng hợp khung phạt tiền (mức CÁ NHÂN — Tổ chức × 2) tại Chương III (Điều 17–25)
| Điều | Nhóm hành vi vi phạm | Khung phạt (triệu đ) | Phạt bổ sung & Lưu ý |
| :--- | :--- | :--- | :--- |
| **Đ17** | Công khai thông tin TĐG không đủ / không công khai | **3–5** / **5–8** | Buộc công khai thông tin |
| **Đ18** | Báo cáo sai mẫu/thiếu ND; chậm báo cáo biến động TĐV, GCN (15–30đ / 31–45đ / >45đ hoặc quá hạn ĐK 15đ, đột xuất 5đ) | **5–8** → **8–10** → **12–15** → **15–20** | Buộc báo cáo |
| **Đ19** | Trích lập dự phòng RRNN sai mức / Không mua BH & không trích dự phòng | **10–15** / **15–20** | Buộc mua BH hoặc trích dự phòng |
| **Đ20** | Chứng thư sai mẫu, cập nhật thiếu CSDL; Không cập nhật CSDL; Thiếu ND/sai thẩm quyền CN; Ký tư cách cá nhân/thiếu BCTĐG; Ký sai lĩnh vực/thiếu ĐK; **Lập khống/ký khi đang đình chỉ** | **10–15** → **15–20** → **20–30** → **30–40** → **40–50** → **50–60** | Tước thẻ **1–2** / **2–3 tháng**; Đình chỉ DN **1–2** / **4–6 tháng** |
| **Đ21** | Lưu trữ hồ sơ TĐG thiếu/sai; Sửa chữa hồ sơ hoặc không lưu trữ | **10–20** / **20–30** | Buộc lưu trữ, bảo quản |
| **Đ22** | Không giải trình BCTĐG; Vi phạm thu thập TT/cách tiếp cận/thiếu số PP; **Giả mạo/cho thuê/cho mượn thẻ TĐV** | **10–15** / **30–40** / **80–100** | Tước thẻ **2–3 tháng** (K2) / **6–9 tháng** (K3 trừ giả mạo) |
| **Đ23** | Không HĐ TĐG; Chậm cấp lại GCN; Kê khai sai/không kiểm soát CL; TĐG cho người liên quan; **Mua chuộc/thông đồng làm sai lệch giá trị** | **5–8** → **8–10** → **10–20** → **20–30** → **100–150** | Đình chỉ DN **6–9 tháng** (K5) |
| **Đ24** | Khách hàng/bên thứ 3 dùng CT hết hạn/sai mục đích; Cố ý cung cấp TT sai | **5–10** / **20–30** | Áp dụng cho khách hàng & bên thứ 3 |
| **Đ25** | Đào tạo, bồi dưỡng, cập nhật (vượt sĩ số, sai GV, cấp CC sai ĐK/không học, mở lớp trái phép) | **5–10** → **10–25** → **15–30** → **20–35** | Đình chỉ đào tạo **1–2** / **2–3 tháng**, thu hồi CC |`,
      relatedRefCodes: ['luat-gia-2023-d55', 'luat-gia-2023-chuong-6', 'nd78-2024-tdg', 'tt38-danh-gia-dn-tdg', 'tt39-dao-tao-cap-nhat'],
      tags: ['nd87', 'hanh-nghe', 'luat-hanh-nghe'],
      sortOrder: 7,
      isSeed: true,
      createdAt: SEED_STAMP,
      updatedAt: SEED_STAMP,
    },
  ];
}
