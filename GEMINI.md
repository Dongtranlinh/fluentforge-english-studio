# Personal English Studio — Project Guide (`GEMINI.md`)

Tài liệu này giúp Antigravity (và bạn) luôn nắm đúng kiến trúc dự án mỗi khi quay lại chỉnh sửa, thêm tính năng hoặc thêm bài học mới.

## 1. Tổng quan công nghệ
- **Frontend**: React 18 + TypeScript + Vite
- **Icons**: `lucide-react`
- **Styling**: CSS Design Tokens (`src/styles/theme.css`) + Layout/Component styles (`src/styles/app.css`)
- **Database & Auth**: Supabase (`@supabase/supabase-js`) với chế độ fallback **Local Demo** (`localStorage`) khi chưa cấu hình `.env`
- **Backup**: Export / Import toàn bộ dữ liệu dạng JSON (`src/lib/storage.ts`)
- **Hosting**: GitHub Pages (`.github/workflows/deploy.yml` + `vite.config.ts`)
- **Speech & AI**:
  - Thuần trình duyệt miễn phí: Web Speech API (`speechSynthesis`, `SpeechRecognition`) + `MediaRecorder` (`src/lib/speech.ts`)
  - Tùy chọn AI nâng cao (BYOK): Gemini API Key nhập trong Cài đặt (`src/lib/gemini.ts`)

## 2. Cấu trúc thư mục
- `src/types/index.ts`: Toàn bộ kiểu dữ liệu (`Topic`, `VocabCard`, `PracticeExercise`, `ThinkingSession`, `AppState`, ...)
- `src/data/seedData.ts`: Dữ liệu mẫu khởi tạo (Topics, Flashcards, Speaking, Hội thoại, Ngữ pháp, Đọc hiểu, Nghe chép, Thinking Studio)
- `src/lib/srs.ts`: Thuật toán Spaced Repetition (SM-2)
- `src/lib/speech.ts`: Phát âm TTS, nhận diện giọng nói STT, ghi âm Speak Out Loud
- `src/lib/gemini.ts`: Tích hợp Gemini API tùy chọn (Hội thoại AI, chấm Rewrite)
- `src/lib/supabase.ts`: Khởi tạo Supabase client (từ `.env` hoặc cấu hình trong UI)
- `src/lib/storage.ts`: Lưu/tải LocalStorage, đồng bộ Supabase, xuất/nhập JSON
- `src/context/AppContext.tsx`: State trung tâm, đồng bộ giữa **Thinking Studio** và **Topic Database**
- `src/components/modules/`:
  - `DashboardTab.tsx`: Tổng quan tiến độ & lịch ôn SRS
  - `TopicsFlashcardTab.tsx`: Quản lý Topic/Từ vựng + Flashcard SRS
  - `PracticeHubTab.tsx`: Học, Speaking, Hội thoại, Ngữ pháp, Đọc hiểu, Test/Game, Nghe Chép
  - `ThinkingStudioTab.tsx`: Nạp Podcast/Bài báo/Video -> Note từ mới (tạo Topic riêng) -> Speak Out Loud -> Rewrite
- `supabase/schema.sql`: Script tạo bảng và Row Level Security (RLS) trên Supabase

## 3. Quy ước khi chỉnh sửa hoặc mở rộng sau này
1. **Không sửa trực tiếp vào logic dữ liệu thô trong nhiều component**: Mọi thao tác thêm/sửa/xóa Topic, VocabCard, ThinkingSession đi qua `useApp()` trong `src/context/AppContext.tsx`.
2. **Liên kết dữ liệu từ Thinking Studio**: Khi tạo hoặc cập nhật `ThinkingSession` và note từ mới, luôn liên kết qua `linkedTopicId` để từ mới xuất hiện ngay trong Flashcard SRS, Test/Game và Nghe chép.
3. **Luôn giữ tương thích Export/Import JSON**: Nếu thêm trường dữ liệu mới vào `Topic`, `VocabCard` hoặc `ThinkingSession`, cần cập nhật `src/types/index.ts`, `supabase/schema.sql` và kiểm tra hàm import trong `src/lib/storage.ts`.
4. **GitHub Pages Base Path**: Nếu đổi tên repository GitHub, cập nhật `VITE_BASE_PATH` trong `.github/workflows/deploy.yml` hoặc `vite.config.ts`.
5. **Kiểm tra trước khi commit**: Chạy `npm run build` để đảm bảo không lỗi TypeScript và Vite build thành công.
