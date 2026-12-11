# HANDOFF — Personal Studio (Tiếng Anh & Thẩm Định Giá)

## 1. Mục tiêu dự án
Hệ thống học tập và lưu trữ cá nhân đa phân hệ (**Personal Learning & Knowledge Studio**) xây trên React 18 + Vite + TypeScript, tách thành **4 tầng mô-đun** (`Studio Core Platform` → `Shared Knowledge Engine` → `Domain Registry` → `Lazy-loaded Domain Workspaces`):
- **Phân hệ 1 — Tiếng Anh (`english`)**: Spaced Repetition (SM-2), Luyện tư duy, Luyện dịch, Luyện nghe video/podcast, Sắp xếp lịch học 3 Tab.
- **Phân hệ 2 — Thẩm định giá (`valuation`)**: Luật Giá & Chuẩn mực, Nền tảng & Toán tài chính ($PV, FV, PMT, IO, VO, R_e...$), Thẩm định tài sản theo khung Template 3 tab con (`Lý thuyết · Bài tập · Model`), Ngăn tra cứu nhanh (`Quick Drawer` theo `ref_ids`), Sổ tay lỗi sai tự động/thủ công và Phòng thi thử (`Mock Exam`).
- **Mở rộng tương lai**: Kiến trúc `DomainRegistry` + hệ 7 bảng `kb_*` có cột `domain_id` cho phép thêm Môn thứ 3, thứ 4 mà không cần sửa lại khung lõi hay tạo lại bảng SQL.

## 2. Việc đã hoàn thành trong đợt tái cấu trúc Base này
- **Tầng 1 — Studio Core Platform (`src/core/`)**:
  - `PlatformContext.tsx`: Gom Auth Supabase, Theme Sáng/Tối, Tên hiển thị, Gemini API Key dùng chung toàn Studio (tự động kế thừa cấu hình cũ từ `fluentforge_english_studio_v1`), chuyển nhanh phân hệ bằng `StudioSwitcher` hoặc phím tắt `Alt+1` / `Alt+2`.
  - `overlayStack.ts`: Chuẩn hóa thứ tự `z-index` (`FocusExpandBox` `1100` < `QuickRefDrawer` `1200` < `InlineCrudModal` `1300` < `GlobalSearchModal` `1400`) và ngăn xếp phím `Esc` (đóng lớp trên cùng trước, không làm thoát chế độ `Mở to` bên dưới).
  - `WorkspaceErrorBoundary.tsx`: Cô lập lỗi hiển thị từng phân hệ kèm nút tải bản sao lưu JSON khẩn cấp.
  - `masterBackup.ts` & `GlobalSettingsModal.tsx`: **Master Backup v2** xuất/nhập 1 file JSON tổng cho cả Tiếng Anh + Thẩm định giá (tương thích ngược file backup v1).
  - Tối ưu gói tải ban đầu: Tách `React.lazy` theo phân hệ, tách `React.lazy` cho 5 tab lớn của Tiếng Anh, tách `import('xlsx')` động trong `src/lib/vocabImport.ts`, và cấu hình `manualChunks` trong `vite.config.ts`.
- **Tầng 2 — Shared Knowledge & Media Engine (`src/engines/knowledge/`)**:
  - `db.ts` + `syncEngine.ts`: Lưu trữ Offline-first trên **IndexedDB** (`pls_knowledge_v1`) kèm hàng đợi `sync_outbox`, đồng bộ 2 chiều theo mốc `updated_at` (Watermark Delta Sync), xóa mềm `deleted_at` và cờ `isSeed` (tránh dữ liệu mẫu ghi đè Cloud).
  - `mediaService.ts`: Bắt sự kiện dán ảnh `Ctrl+V` / tải ảnh trong trình soạn thảo, tự nén sang `WebP` (`<= 1600px`), lưu Blob vào IndexedDB (`local-media://<id>`) khi học offline và tự động đẩy lên Supabase Storage (`valuation-media`) khi đồng bộ Cloud.
  - `latexMathView.tsx` + `MarkdownLatexView.tsx` + `MarkdownLatexEditor.tsx`: Bộ xử lý Markdown, bảng số liệu GFM (`tabular-nums`, cuộn ngang an toàn trên mobile), công thức toán học LaTeX (`\frac`, `\sum`, `\sqrt`, mũ/chỉ số dưới, `cases`), bảo vệ ký hiệu tiền tệ `\$`, chip trích dẫn `[[ref_id]]` và khung soạn thảo Live Preview + chọn nhanh `ref_ids`.
  - `QuickRefDrawer.tsx`: Ngăn trượt phải trên Desktop / Bottom Sheet (`76dvh`) trên Mobile, xem nhiều thẻ `ref_ids`, điều hướng liên kết chéo, thống kê **Backlinks** (*"Áp dụng trong X lý thuyết · Y bài tập"*) và nút `+ Tạo nhanh thẻ tra cứu` nếu mã chưa tồn tại.
  - `searchIndex.ts` + `GlobalSearchModal.tsx`: Tìm kiếm toàn cục `Ctrl+K` hỗ trợ tiếng Việt có dấu & không dấu xuyên suốt Luật, Công thức, Lý thuyết và Bài tập.
  - `importValidator.ts`: Kiểm tra trước (Dry-Run Preview) khi nạp JSON hàng loạt, tự ánh xạ các mã ngắn (`"bds-chi-phi"`, `"tsvh-thi-truong"`) về đúng chuyên đề & cách tiếp cận, kèm trợ lý AI bóc tách văn bản PDF thô sang JSON chuẩn.
- **Tầng 3 — Phân hệ Thẩm định giá (`src/domains/valuation/`)**:
  - Khung giao diện 4 vùng học thuật (`ValuationWorkspace.tsx` + `styles/valuation.css` cô lập hoàn toàn khỏi `app.css`), responsive từ Desktop xuống Mobile `390×844` (Bottom Nav 4 tab + Bottom Sheet Drawer).
  - Cây danh mục chuẩn & dữ liệu mẫu sát thực tế Việt Nam (`taxonomySeed.ts`: Luật Giá 2023, TT 30, 31, 32, 36, 37, 42/2024/TT-BTC, Nguyên lý HBU/Thay thế, Công thức $PV, FV, PMT, IO, VO, R_e$ và bài tập mẫu).
  - Đủ 4 Tab Cấp 2:
    1. `1. Luật & Chuẩn mực` (`LawStandardsTab.tsx`)
    2. `2. Nền tảng` (`FoundationTab.tsx`)
    3. `3. Thẩm định tài sản` (`AssetValuationTab.tsx` — 1 khung Template dùng chung cho **Bất động sản**, **Máy & thiết bị**, **Tài sản vô hình**, **Doanh nghiệp** với 3 tab con cố định `Lý thuyết · Bài tập · Model` + `ModelRegistrySlot.tsx`)
    4. `4. Ôn luyện` (`PracticeExamTab.tsx` + `MockExamRunner.tsx` — Sổ tay lỗi sai tự động thêm/gỡ khi làm MCQ, ghim thủ công cho Tự luận, ghi chú lỗi sai cá nhân; Phòng thi thử tùy chỉnh chuyên đề/số câu/thời gian và tự lưu nháp chống mất bài khi F5).
- **Cơ sở dữ liệu Supabase (`supabase/schema.sql`)**:
  - Giữ nguyên toàn bộ bảng Tiếng Anh cũ; bổ sung 7 bảng `kb_*` (`kb_topics`, `kb_references`, `kb_lessons`, `kb_exercises`, `kb_models`, `kb_user_progress`, `kb_exam_sessions`) với khóa chính tổ hợp `(user_id, id)`, RLS đầy đủ và Storage bucket `valuation-media`.

## 3. Việc cần thao tác khi đồng bộ Cloud & Hướng mở rộng Giai đoạn 2
1. **Cập nhật bảng trên Supabase (1 lần)**: Mở Supabase Dashboard → **SQL Editor** → copy & chạy lại toàn bộ file `supabase/schema.sql` để tạo thêm các bảng `kb_*` và bucket ảnh `valuation-media` (an toàn tuyệt đối cho dữ liệu Tiếng Anh đang có).
2. **Giai đoạn 2 của phân hệ Thẩm định giá**:
   - Lập trình chi tiết các bảng tính tương tác trong `src/domains/valuation/components/models/` (Lưới điều chỉnh So sánh BĐS, Thặng dư, DCF, Hao mòn Máy thiết bị, Tiền bản quyền TSVH, WACC & FCFF Doanh nghiệp) cắm vào `ModelRegistrySlot.tsx` và bảng `kb_models` đã dựng sẵn.
   - Bổ sung học liệu chuyên sâu cho chuyên đề **Thẩm định giá Doanh nghiệp** và dạng bài tập điền bảng tương tác (`interactive_payload` đã dự phòng sẵn trong `kb_exercises`).

## 4. Lưu ý kỹ thuật
- Quy ước từ người dùng: **chỉ `git push` khi người dùng yêu cầu**.
- Trên Windows PowerShell 5.1: ưu tiên gọi `npm.cmd` (ví dụ `npm.cmd run build`) để tránh vướng ExecutionPolicy của `npm.ps1`.
- Mọi file mới trong `src/core/`, `src/engines/` và `src/domains/` đều giữ quy mô mô-đun nhỏ gọn để dễ bảo trì lâu dài.

## 5. Các file chính
- Tài liệu & cấu hình: `GEMINI.md`, `HANDOFF.md`, `package.json`, `vite.config.ts`, `supabase/schema.sql`
- Core Platform: `src/App.tsx`, `src/core/PlatformContext.tsx`, `src/core/domainRegistry.ts`, `src/core/overlayStack.ts`, `src/core/masterBackup.ts`, `src/core/components/StudioShell.tsx`, `src/core/components/StudioSwitcher.tsx`, `src/core/components/GlobalSettingsModal.tsx`, `src/core/components/WorkspaceErrorBoundary.tsx`
- Shared Knowledge Engine: `src/engines/knowledge/types.ts`, `src/engines/knowledge/db.ts`, `src/engines/knowledge/syncEngine.ts`, `src/engines/knowledge/mediaService.ts`, `src/engines/knowledge/searchIndex.ts`, `src/engines/knowledge/importValidator.ts`, `src/engines/knowledge/latexMathView.tsx`, `src/engines/knowledge/components/MarkdownLatexView.tsx`, `src/engines/knowledge/components/MarkdownLatexEditor.tsx`, `src/engines/knowledge/components/QuickRefDrawer.tsx`, `src/engines/knowledge/components/GlobalSearchModal.tsx`
- Phân hệ Tiếng Anh: `src/domains/english/EnglishWorkspace.tsx`, `src/context/AppContext.tsx`, `src/components/modules/*`, `src/lib/*`
- Phân hệ Thẩm định giá: `src/domains/valuation/ValuationWorkspace.tsx`, `src/domains/valuation/ValuationContext.tsx`, `src/domains/valuation/taxonomySeed.ts`, `src/domains/valuation/styles/valuation.css`, `src/domains/valuation/components/*`
