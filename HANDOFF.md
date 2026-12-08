# HANDOFF — FluentForge (Personal English Studio)

## 1. Mục tiêu dự án
Web học tiếng Anh cá nhân (React + Vite + TypeScript) áp dụng Spaced Repetition (SM-2) và Deliberate Practice, hỗ trợ đa khóa học (Course), đồng bộ Supabase Cloud, sao lưu JSON và deploy GitHub Pages.

## 2. Việc đã xong
- Môi trường Windows: Node.js v26.14.0 & npm 11.21.3 tại ổ D, cache tại D:\AI\npm-cache; đã pass `tsc --noEmit` & `tsc -b && vite build`.
- Điều hướng 5 mục (Tổng quan · Ôn thẻ · Luyện tập · Thư viện · Cài đặt), giao diện tiếng Việt, tối ưu mobile-first + desktop.
- Tổng quan 5 vùng theo dữ liệu thật & múi giờ Asia/Bangkok: lọc Course, Hôm nay (nút Bắt đầu phiên hôm nay), 4 chỉ số, Lịch học chung (Ngày / Tuần / Tháng), Bảng chủ đề khẩn cấp (đồng bộ theo lịch SRS từng topic), Luyện tập có chủ đích (tự lọc bỏ dữ liệu của topic/thẻ đã xóa).
- Ôn thẻ:
  - Giao diện Chọn chế độ tập trung (Focus Mode: bấm vào từng chức năng sẽ mở không gian học riêng không xao lãng), kèm nút **Sắp xếp & Lịch học** (điều phối topic hôm nay ↔ hôm sau, gợi ý SRS, lịch chung Ngày/Tuần/Tháng).
  - **Phiên hôm nay**: hiện chip các topic cần học/ôn hôm nay, đồng bộ chặt đúng số thẻ từng topic hôm đó; khi học xong tự động hỗ trợ **Ôn lại các topic đã học hôm nay**. **Theo chủ đề** hiện full thẻ.
  - **Flashcard (SRS SM-2)**: phím tắt (`Space`/`Enter`, `1`–`4`, `A`, `E`, `←`/`→`), chỉnh kích thước (`Nhỏ` / `Vừa` / `Lớn`).
  - **Kết hợp**: gộp tuần tự tất cả 7 kỹ năng, tự động bỏ qua mục thiếu dữ liệu/API key và luôn có nút **Bỏ qua**.
  - **Dịch câu** (đổi từ Ngữ pháp): lộ trình 3 bước `1. Dịch Anh → Việt` → `2. Dịch Việt → Anh` → `3. Điền câu`, kèm Combo, % Chính xác, Bộ đếm giờ, Toàn màn hình, thanh phím tắt (`Ctrl`, `Alt`, `Ctrl+Alt`, `Enter`) và **Cài đặt luyện tập** (tốc độ, tự phát âm, âm gõ phím, âm hiệu ứng, phiên âm/loại từ, cỡ chữ).
  - **Hội thoại**: tự thiết kế bài chuẩn IELTS (Part 1–3) bằng Gemini AI (báo rõ nếu chưa có API Key) + Roleplay AI đồng bộ theo topic phiên học.
  - **Đọc hiểu**: đồng bộ chặt theo topic, vừa có **Tự thiết kế bài mới** vừa có **AI tự động tạo** bài Cloze & Đọc hiểu trắc nghiệm (báo nếu chưa có API Key).
  - **Nghe Chép**: bổ sung các nút tắt & phím tắt (`Alt+P`, `Alt+S`, `Alt+G`, `Alt+H`, `Ctrl+Enter`, `Alt+→`, `Alt+1/2/3`).
  - **Test / Game**: cố định snapshot câu hỏi khi trả lời sai để không bị nhảy câu hỏi.
- Luyện tập gồm 2 tab: Luyện dịch (Đọc & dịch câu/đoạn văn/báo song ngữ/Bài học của tôi) và Luyện tư duy (chia tab riêng cho Bước 3A Speak Out Loud & Bước 3B Rewrite; gộp chung Bước 1 & 2 với Bước 1 rộng dễ đọc, điều khiển âm thanh Phát/Dừng/Tạm dừng/Lặp lại/Âm lượng/Tốc độ, và Highlight/Gạch chân từ trong bài).
- Thư viện: tách riêng **Quản lý Chủ đề & SRS** (sửa topic, chỉnh nhanh nhịp SRS & thẻ mới/ngày trực tiếp trên từng topic) và **Quản lý Thẻ từ vựng** (lọc trạng thái, chuyển topic, thao tác hàng loạt, đặt lại SRS).
- Đã bỏ track `tsconfig.tsbuildinfo` và thêm `*.tsbuildinfo` vào `.gitignore`.
- Supabase Auth + tự động đồng bộ sau 600ms (kèm thêm/xóa trên các bảng quan hệ), Xuất/Nhập JSON chỉ đặt ở Cài đặt, workflow GitHub Pages sẵn sàng.

## 3. Việc đang dở
- Chưa kiểm thử lại riêng tab Luyện dịch (Đọc & dịch) trên khung mobile 390px và chưa test thực tế các luồng Gemini AI bằng API key thật.
- Cấu hình GitHub Secrets (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) và bật GitHub Pages (GitHub Actions) trên repository sau khi push.

## 4. Quyết định đã chốt
- Giữ nguyên thuật toán SM-2 hiện có, ngày học tính theo Asia/Bangkok, giữ bộ màu/chế độ sáng-tối hiện tại.
- Không dựng backend riêng; tính năng AI dùng Gemini API Key cá nhân (BYOK) lưu cục bộ trình duyệt; khi không có key vẫn dùng được chấm đối chiếu cục bộ.
- Giữ nguyên cơ chế lưu Supabase qua user_workspaces.state_json; nút Xuất JSON chỉ đặt trong Cài đặt.

## 5. Lỗi còn tồn tại & lưu ý
- Đã bật `host: true`, `port: 5173` và `allowedHosts: true` trong `vite.config.ts` (`server` & `preview`) và khởi động lại dev server ngoài sandbox (`http://localhost:5173/` cho máy tính và `http://192.168.1.10:5173/` cho điện thoại cùng Wi-Fi). Lưu ý: link `localhost` không mở được trực tiếp trên điện thoại, và nếu tắt máy/restart phiên thì cần chạy lại `npm run dev`.
- Khi cài thêm package npm trên máy hiện tại cần truyền NODE_OPTIONS dùng system CA của Windows do chứng chỉ mạng/WARP.
- Bundle JS vượt 500 kB (cảnh báo Vite chưa code-split); file tsconfig.tsbuildinfo đang bị track trong commit 06836d4.
- Bảng quan hệ public.topics trên Supabase chưa chắc đã có cột course_id nếu chưa chạy bổ sung câu lệnh cập nhật bảng trong SQL Editor.

## 6. Bước tiếp theo
1. Khởi động lại dev server và kiểm tra giao diện tab Luyện dịch trên khung điện thoại (390x844).
2. Cấu hình Secrets (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) trên GitHub và bật GitHub Pages (GitHub Actions).
3. Tách chunk (lazy import) nếu muốn tối ưu dung lượng build (< 500 kB).

## 7. Các file liên quan
- Cấu hình & tài liệu: GEMINI.md, README.md, package.json, vite.config.ts, .github/workflows/deploy.yml, supabase/schema.sql, .agents/skills/add-vocab-topic/SKILL.md
- Dữ liệu & xử lý lõi: src/types/index.ts, src/data/seedData.ts, src/context/AppContext.tsx, src/lib/srs.ts, src/lib/time.ts, src/lib/analytics.ts, src/lib/storage.ts, src/lib/supabase.ts, src/lib/speech.ts, src/lib/gemini.ts
- Giao diện: src/App.tsx, src/styles/theme.css, src/styles/app.css, src/components/modules/DashboardTab.tsx, src/components/modules/TopicsFlashcardTab.tsx, src/components/modules/PracticeHubTab.tsx, src/components/modules/TranslationStudioTab.tsx, src/components/modules/ThinkingStudioTab.tsx, src/components/modules/LibraryTab.tsx, src/components/settings/SettingsBackupTab.tsx
