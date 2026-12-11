# Personal Studio — Project Guide (`GEMINI.md`)

Tài liệu này giúp Antigravity (và bạn) luôn nắm đúng kiến trúc dự án đa phân hệ (**Personal Learning & Knowledge Studio**) mỗi khi quay lại chỉnh sửa, thêm tính năng, thêm học liệu hoặc mở thêm môn học mới.

## 1. Tổng quan công nghệ & Kiến trúc 4 Tầng
- **Frontend**: React 18 + TypeScript + Vite (Code-splitting `React.lazy` theo phân hệ & module nặng)
- **Icons**: `lucide-react`
- **Styling**:
  - Core Design Tokens & Z-Index Stack: `src/styles/theme.css` (`[data-theme]` + `[data-domain="valuation"]`)
  - Phân hệ Tiếng Anh & Primitives dùng chung: `src/styles/app.css`
  - Phân hệ Thẩm định giá (cô lập & tải lười): `src/domains/valuation/styles/valuation.css`
- **Database, Storage & Auth**:
  - Supabase (`@supabase/supabase-js`) dùng chung 1 tài khoản đăng nhập cho toàn Studio (`src/core/PlatformContext.tsx`)
  - **Tiếng Anh**: Local-first `localStorage` (`fluentforge_english_studio_v1`) + đồng bộ `user_workspaces` & bảng phụ
  - **Thẩm định giá & các môn học thuật (`kb_*`)**: Local-first **IndexedDB** (`pls_knowledge_v1`) + **Outbox Queue & Watermark Delta Sync** lên 7 bảng `kb_*` (`domain_id = 'valuation'`) + nén ảnh `Ctrl+V` sang WebP lưu offline (`local-media://`) hoặc Supabase Storage (`valuation-media`)
- **Backup**:
  - **Master Backup v2** (`src/core/masterBackup.ts`): Xuất/Nhập 1 file JSON tổng cho cả Tiếng Anh + Thẩm định giá (tương thích ngược file backup v1)
  - **Admin Mini JSON Import** (`src/engines/knowledge/importValidator.ts`): Nạp hàng loạt JSON câu hỏi/điều luật/bài học có Dry-Run kiểm tra trước + AI chuyển văn bản PDF sang JSON
- **Hosting**: GitHub Pages (`.github/workflows/deploy.yml` + `vite.config.ts`)
- **Speech & AI**:
  - Web Speech API (`speechSynthesis`, `SpeechRecognition`) + `MediaRecorder` (`src/lib/speech.ts`)
  - BYOK Gemini API Key dùng chung toàn Studio (`src/lib/gemini.ts`)

## 2. Cấu trúc thư mục chuẩn
- **`src/core/` (Tầng 1 — Studio Core Platform)**:
  - `PlatformContext.tsx`: Quản lý `activeDomain` (`'english' | 'valuation'`, phím tắt `Alt+1` / `Alt+2`), `platformSettings` (Theme, Tên hiển thị, Gemini Key, Supabase config) và phiên Auth dùng chung.
  - `domainRegistry.ts`: Danh mục đăng ký các phân hệ (`React.lazy`). Khi mở thêm Môn thứ 3, chỉ cần đăng ký thêm 1 mục tại đây.
  - `overlayStack.ts`: Quản lý ngăn xếp phím `Esc` và thứ tự `z-index` (`FocusExpandBox` < `QuickRefDrawer` < `InlineCrudModal` < `GlobalSearchModal`).
  - `masterBackup.ts` & `components/` (`StudioShell.tsx`, `StudioSwitcher.tsx`, `GlobalSettingsModal.tsx`, `WorkspaceErrorBoundary.tsx`).
- **`src/engines/knowledge/` (Tầng 2 — Lõi Tri thức Học thuật Đa môn)**:
  - `types.ts`, `db.ts`, `syncEngine.ts`, `mediaService.ts`, `searchIndex.ts`, `importValidator.ts`, `latexMathView.tsx`
  - `components/`: `MarkdownLatexView.tsx` (Markdown + Bảng GFM + Công thức LaTeX + bảo vệ ký hiệu tiền tệ `\$` + chip `[[ref_id]]`), `MarkdownLatexEditor.tsx` (Live Preview + dán ảnh `Ctrl+V`), `QuickRefDrawer.tsx` (tra cứu nhanh + Backlinks), `GlobalSearchModal.tsx` (`Ctrl+K` không dấu).
- **`src/domains/english/` (Phân hệ 1 — Tiếng Anh)**:
  - `EnglishWorkspace.tsx`: Bọc an toàn toàn bộ hệ thống Tiếng Anh (`src/context/AppContext.tsx`, `src/types/index.ts`, `src/data/*`, `src/lib/*`, `src/components/modules/*`) và đồng bộ 2 chiều cài đặt chung với `PlatformContext`.
- **`src/domains/valuation/` (Phân hệ 2 — Thẩm định giá)**:
  - `ValuationWorkspace.tsx` + `ValuationContext.tsx` + `taxonomySeed.ts` + `styles/valuation.css`
  - `components/tabs/`: `LawStandardsTab.tsx` (Luật Giá, NĐ, TT, Chuẩn mực), `FoundationTab.tsx` (Nguyên lý, Công thức, Ký hiệu $PV, FV, PMT, IO, VO, R_e$ & Toán tài chính), `AssetValuationTab.tsx` (1 khung Template chuẩn 3 tab con `Lý thuyết · Bài tập · Model` cho BĐS, Máy thiết bị, TSVH, Doanh nghiệp), `PracticeExamTab.tsx` (Dashboard, Sổ tay lỗi sai tự động/thủ công, Phòng thi thử Mock Exam lưu nháp chống mất bài khi F5).
  - `components/models/ModelRegistrySlot.tsx`: Slot mở sẵn cho bảng tính mô hình hóa giai đoạn 2 (`kb_models`).
- `supabase/schema.sql`: Toàn bộ bảng Tiếng Anh + 7 bảng `kb_*` (`primary key (user_id, id)`) + Storage bucket `valuation-media` & RLS.

## 3. Quy ước bắt buộc khi chỉnh sửa hoặc mở rộng
1. **Giữ mỗi file mới gọn (< 400 dòng)**: Tách rõ `types/validator`, `db/sync`, `context/hooks` và `views/components`; không nhét CSS của phân hệ mới vào `src/styles/app.css`.
2. **Không phá vỡ dữ liệu Tiếng Anh cũ**: Mọi thao tác CRUD của Tiếng Anh vẫn đi qua `useApp()` (`src/context/AppContext.tsx`) và giữ nguyên key `fluentforge_english_studio_v1`; liên kết Thinking Studio qua `linkedTopicId`.
3. **Mở rộng môn mới hoặc chuyên đề Định giá mới**:
   - Chuyên đề tài sản mới điều khiển qua `kb_topics.templateKind` (`'reference-only' | 'theory-practice' | 'asset-3tab' | 'exam-hub'`).
   - Môn học thuật thứ 3 tái sử dụng nguyên bộ `src/engines/knowledge/` và 7 bảng `kb_*` bằng một `domain_id` mới + khai báo trong `src/core/domainRegistry.ts`.
4. **Dữ liệu mẫu (`isSeed: true`)**: Dữ liệu khởi tạo trong `taxonomySeed.ts` luôn đặt `isSeed: true` để không đẩy đè dữ liệu Cloud; khi người dùng chỉnh sửa sẽ tự chuyển thành `isSeed: false`.
5. **Kiểm tra trước khi commit**: Luôn chạy `npm run build` đảm bảo pass `tsc -b && vite build` và **chỉ `git push` khi người dùng yêu cầu**.
