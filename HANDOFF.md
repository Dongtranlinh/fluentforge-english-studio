# HANDOFF — Eng Stu (Personal English Studio)

## 1. Mục tiêu dự án
Web học tiếng Anh cá nhân (React + Vite + TypeScript) áp dụng Spaced Repetition (SM-2) và Deliberate Practice, hỗ trợ đa khóa học (Course), Luyện tư duy, Luyện dịch, Luyện nghe video/podcast, đồng bộ Supabase Cloud, sao lưu JSON và deploy GitHub Pages.

## 2. Việc đã xong
- Môi trường Windows: Node.js & npm tại ổ D; đã pass `npm run build` (`tsc -b && vite build`, `dist/assets/index-BLXxjUwN.js` ~1,400.93 kB, CSS ~68.12 kB).
- Tên web & thương hiệu: đã cập nhật tiêu đề/nhãn hiển thị thành **Eng Stu** (`index.html`, `src/App.tsx`), bổ sung SVG favicon + `theme-color` trong `index.html`, giữ nguyên các `localStorage` key cũ để tương thích dữ liệu.
- **Kết nối & Đồng bộ (Laptop ở nhà + Điện thoại 4G — 1 link Git dùng chung)**:
  - Cấu hình sẵn Supabase mặc định (`https://vencxcylcpddgylgtnta.supabase.co` + publishable key trong `src/lib/supabase.ts` và `.env` cục bộ) để dùng đúng 1 link GitHub Pages `https://dongtranlinh.github.io/fluentforge-english-studio/` trên mọi thiết bị.
  - Đã đẩy commit `be5c4fb` lên `main`: sửa đồng bộ 2 chiều (`isUntouchedSeedState()` tránh dữ liệu mẫu ghi đè Cloud, kiểm tra `updated_at` mỗi 10s + `focus`/`visibilitychange`/`online`, tách lỗi bảng phụ để không chặn `user_workspaces`, hiển thị nút `Chưa đồng bộ Cloud` / `Cloud HH:mm` ngay trên Dashboard & Topbar).
  - Đã hoàn thiện sửa lỗi link truy cập đa thiết bị & đồng bộ Cloud (deploy lên `main` cho GitHub Pages):
    - `src/lib/supabase.ts`: chuẩn hóa `CANONICAL_WEB_URL` + `getPublicAppUrl()` (luôn trả về `https://dongtranlinh.github.io/fluentforge-english-studio/` khi chia sẻ từ `localhost`/LAN để tránh dính link `localhost` trên điện thoại); tự bỏ ngoặc kép/khoảng trắng, bỏ qua placeholder (`your-project-id`) và fallback về cấu hình mặc định nếu URL tùy chỉnh không hợp lệ; bổ sung `testSupabaseConnection()` & `diagnoseSupabaseConnectivity()`.
    - `src/lib/localSync.ts`: chặn cả `fetchLanWorkspace()` và `pushLanWorkspace()` trên các host tĩnh (`*.github.io`, `*.netlify.app`, `*.vercel.app`, `*.pages.dev`, ...) để không gọi `./api/workspace` gây lỗi 404.
    - `src/lib/storage.ts`: mở rộng `isUntouchedSeedState()` kiểm tra thêm `listeningVideos`, `bilingualArticles`, `translationParagraphs`, `translationSentences`, `customClozeItems`.
    - `src/context/AppContext.tsx`: thêm `hasPendingLocalPushRef` để tự đẩy bù các thay đổi cục bộ nếu trước đó mất mạng/4G chập chờn; flush auto-push ngay khi tab bị ẩn hoặc thoát trang trên mobile (`visibilitychange` + `pagehide`); kéo Cloud sạch khi không có sửa cục bộ (tránh lệch đồng hồ giữa 2 máy); retry 1 lần khi đăng nhập gặp lỗi mạng tạm thời; gắn `emailRedirectTo: getPublicAppUrl()` khi đăng ký.
    - `src/components/auth/AuthModal.tsx`, `src/components/settings/SettingsBackupTab.tsx`, `src/components/auth/PersonalProfileModal.tsx`: hiển thị cảnh báo & nút mở/copy đúng 1 link Git chuẩn nếu đang mở từ `localhost`/LAN; nút **Copy link dùng chung (Laptop ↔ ĐT)** luôn tạo link công khai; nút **Kiểm tra kết nối Cloud** chẩn đoán lỗi kết nối thực tế và **Khôi phục cấu hình mặc định** khi có override cũ.
- **Tối ưu giao diện điện thoại (`390×844`)**:
  - Đã kiểm thử thực tế toàn bộ 6 mục & các modal trên viewport `390×844` (`0` tràn ngang toàn trang).
  - Rút gọn nhãn thanh điều hướng dưới (`Tổng quan · Ôn thẻ · Tư duy · Nghe · Thư viện · Cài đặt`), đưa toàn bộ `@media` về cuối `src/styles/app.css` để sửa lỗi **3 phần học** bị dính 3 cột trên mobile, sửa `.dashboard-topbar`, cho phép `.segmented` tự xuống dòng, ẩn badge phím tắt desktop trên mobile, giữ nút đóng modal `×` ở góc trên bên phải, tự cuộn lên đầu trang khi đổi tab, và mặc định mở **Thẻ (`grid`)** trong Thư viện trên mobile.
- Điều hướng & Layout (`src/App.tsx`, `src/styles/theme.css`, `src/styles/app.css`):
  - 6 mục điều hướng chính: **Tổng quan · Ôn thẻ · Luyện tư duy · Luyện nghe · Thư viện · Cài đặt** (đã tách **Luyện nghe** thành nhánh riêng và đổi **Luyện tập** thành **Luyện tư duy**).
  - Bổ sung skill `frontend-design` (`.agents/skills/frontend-design/`, `skills-lock.json`) và tinh chỉnh typography, design tokens, hiệu ứng chuyển mượt giữa các tab/panel.
  - **Ẩn/hiện thanh điều hướng bên trái** tùy người dùng (nút thu gọn trên sidebar, nút mở lại trên topbar/Tổng quan, phím tắt `Alt+B` hoặc `Ctrl+\`, lưu vào `localStorage` `fluentforge_sidebar_hidden`).
  - **Mở to để tập trung (`FocusExpandBox`)** cho mọi tab và khối chức năng (`src/components/common/FocusExpandBox.tsx`): mở toàn màn hình riêng phần đang làm việc, nhấn `Esc` hoặc **Thu gọn** mà vẫn giữ nguyên state/video/dữ liệu đang nhập.
- **Tổng quan (`DashboardTab.tsx`, `src/lib/analytics.ts`)**:
  - Giữ 5 vùng theo dữ liệu thật & múi giờ `Asia/Bangkok`: Hôm nay, 4 chỉ số, Lịch học tháng (`MonthlyCalendarCard`), Luyện tập có chủ đích, Bảng trạng thái chủ đề (`TopicsStatusTable`).
  - Bổ sung vùng **Tổng kết theo dõi 3 phần (Từ vựng · Tư duy · Nghe)** qua `computeThreePillarSummary()` để theo dõi tách biệt tiến độ từng kỹ năng kèm nút mở thẳng từng phần.
- **Ôn thẻ & Hệ thống Sắp xếp Lịch học 3 Tab (`TopicsFlashcardTab.tsx`, `ReviewSchedulePlanner.tsx`, `TopicSrsScheduleModal.tsx`, `MasterScheduleCalendar.tsx`, `src/lib/srs.ts`, `src/lib/srsPlanner.ts`, `src/lib/analytics.ts`)**:
  - Đầy đủ chế độ tập trung (Flashcard SM-2, Kết hợp, Speaking, Hội thoại IELTS/AI, Dịch câu, Đọc hiểu Cloze/MCQ, Test/Game, Nghe chép, Sắp xếp & Lịch học) và hỗ trợ `FocusExpandBox`.
  - **Thiết kế lại giao diện Sắp xếp & Lịch học 3 tab trực quan**:
    1. **Tab `Tổng sắp xếp`**: thanh lịch tuần 7 ngày + lộ trình tổng hợp trong ngày sắp theo khung giờ (`HH:mm`), cho phép tạo & quản lý **Task Ôn thẻ riêng** (chọn chủ đề + chế độ Flashcard/Speaking/Hội thoại/Dịch câu/Đọc hiểu/Test/Nghe chép), **Task Luyện tư duy**, **Task Luyện dịch**, **Task Luyện nghe** (chọn video + Dictation/Shadowing/Quiz/Subtitles), kèm nút **Gợi ý lịch cân bằng 3 kỹ năng** và nút **Vào học** mở thẳng đúng bài/chế độ (`launchStudyTask` + `practiceDeepLink`).
    2. **Tab `Lịch SRS từng Topic & Toàn bộ`**: bổ sung **Thời gian bắt đầu (`startDate` + `startTime`)** cho từng topic vẫn tuân thủ chặt chẽ thuật toán SM-2 (thẻ mới rải dần từ ngày bắt đầu, thẻ đã học giữ nguyên chu kỳ nhớ); hỗ trợ chỉnh nhanh trực tiếp trên từng dòng topic hoặc mở modal chi tiết, kèm khối **Chỉnh SRS & Phân bổ gối đầu tối ưu cho Toàn bộ Topic** (`applyGlobalSrsSchedule`).
    3. **Tab `Lịch Ngày / Tuần / Tháng`**: hiển thị đồng thời cả chủ đề SRS (có khung giờ) và các task đa kỹ năng trên lịch Ngày / Tuần / Tháng kèm gợi ý điều phối SM-2.
  - **Nút `Sắp xếp lịch` xuyên suốt toàn bộ chức năng**: bổ sung trên thanh Topbar chung (`src/App.tsx`), Tổng quan (Hero Hôm nay, 3 phần học, Bảng chủ đề, Lịch tháng), Ôn thẻ (cả Hub lẫn trong cả 8 chế độ tập trung), Luyện tư duy, Luyện dịch, Luyện nghe (cả Hub lẫn màn hình đang nghe video), Thư viện và Cài đặt (`openReviewSchedule` tự mở đúng tab/kỹ năng tương ứng).
  - **Đồng bộ & Tương thích dữ liệu**: chuẩn hóa `studyTasks` và `srsSchedule.startDate`/`startTime` trong `src/types/index.ts`, `src/lib/storage.ts` (`normalizeAppState`, `isUntouchedSeedState`, mirror Supabase) và `supabase/schema.sql` (`public.study_tasks`); đồng bộ 2 chiều chặt giữa Task Ôn thẻ trong `Tổng sắp xếp` và lịch SRS của topic (thêm/xóa/dời ngày/đổi giờ ở phần tổng tự cập nhật sang Phần SRS, Lịch Ngày/Tuần/Tháng, Dashboard & Phiên hôm nay, và ngược lại).
  - **Bảng màu Pastel dễ nhìn (`src/styles/theme.css`, `src/styles/app.css`)**: chuyển toàn bộ sidebar, Hero Hôm nay, 3 phần học, các nút bấm (`.btn-primary`, `.btn-secondary`, `.btn-danger`, `.btn-light-solid`), thanh điều hướng mobile và từng loại task/kỹ năng sang tone màu pastel dịu mắt, tương phản rõ (hỗ trợ cả Sáng & Tối).
- **Luyện tư duy & Luyện dịch (`PracticeHubTab.tsx`, `ThinkingStudioTab.tsx`, `TranslationStudioTab.tsx`, `src/lib/textContext.ts`)**:
  - Danh sách bài Luyện tư duy kèm trạng thái (`Chưa xong / Đang luyện`, `Đã hoàn thành`, `Chờ lưu trữ`) và bộ lọc.
  - Bước 2 note từ nhanh kèm nút tắt và tự gắn câu/đoạn chứa từ làm `example`, gom vào danh sách note chờ lưu hàng loạt vào từng Topic; có liên kết `openLibraryEditor` tới thẳng trình sửa thẻ/topic.
- **Luyện nghe (`ListeningStudioTab.tsx`, `src/data/listeningData.ts`, `src/lib/transcriptParser.ts`, `src/lib/gemini.ts`)**:
  - Hub Video luyện tập: Gợi ý bắt đầu, Chọn chức năng (`Dictation`, `Shadowing`, `Quiz`, `Subtitles`), Khám phá, Dán link YouTube/file `.srt`/`.vtt`/text (có AI tự dịch & trích từ vựng đề xuất), Kho nguồn miễn phí trên Internet (`INTERNET_LISTENING_SOURCES`).
  - Mục **Các bài nghe của tôi & Trạng thái** theo dõi từng bài (`Đang nghe`, `Hoàn thành`, `Chờ lưu trữ`, `Tự thêm`), tiến độ Dictation/Shadowing, điểm Quiz, đổi trạng thái ngay trên Hub và thanh topbar workspace.
  - **Dictation tối ưu**: gõ trực tiếp trên từng gạch ngang của từ (`Space`/paste tự nhảy từ tiếp, `Backspace` lùi từ, `Enter` kiểm tra); nút **Hiện cả câu (`Alt+V`)** chỉ hiện câu đang nghe bên trái (không làm lộ các câu bên phải); đầy đủ nút tắt & phím tắt (`Alt+Space` Phát/Dừng, `Alt+J`/`Alt+L` -5s/+5s, `Alt+R`, `Alt+H`, `Alt+S`, `Alt+←/→`).
  - **Đồng bộ video từng câu**: hỗ trợ cả YouTube IFrame & `<video>`, tự nội suy timestamp nếu thiếu, tự dừng/lặp cuối câu ở Dictation & Shadowing và tự chạy/cuộn theo câu ở Subtitles & Quiz.
  - **Subtitles & Lưu từ vựng**: bỏ danh sách phụ đề trùng lặp ở cột trái (cột trái chỉ hiện 1 câu đang phát để bấm từ), cho phép click từ trên phụ đề để note kèm câu làm `example`, tạo nhanh Topic mới (`category: 'listening'`) và lưu hàng loạt qua `addCardsBulk`.
  - **Quiz AI**: tự động tạo trắc nghiệm từ transcript bằng Gemini AI (thông báo rõ nếu chưa có API Key hoặc lỗi mạng).
- **Thư viện (`LibraryTab.tsx`, `TopicStudyStatsModal.tsx`)**:
  - Chia quản lý chủ đề thành **4 nhóm khớp logic toàn app**: **Nhóm riêng (Ôn thẻ)**, **Từ báo / Paper (Luyện chủ đích)**, **Từ hội thoại (Luyện dịch)** và **Từ luyện nghe (Listening)**.
  - Bổ sung modal xem **Số lần học & ôn** chi tiết của từng chủ đề (`buildTopicStudyStatsMap`).
  - Trình chỉnh sửa tập trung cho **1 chủ đề** (sửa cả thông tin chủ đề lẫn thêm/sửa/xóa thẻ ngay bên trong) và **1 thẻ riêng** qua `openLibraryEditor` ở mọi nơi có lưu từ vựng mới.
- GitHub Pages deploy workflow tại `.github/workflows/deploy.yml` (repo `https://github.com/Dongtranlinh/fluentforge-english-studio`, nhánh `main`).

## 3. Việc đang dở / Cần kiểm tra thực tế
- Đã commit & `git push` bản nâng cấp **Sắp xếp lịch học 3 Tab + Thời gian bắt đầu từng Topic + Chỉnh SRS toàn bộ + Task đa kỹ năng** lên `main` để deploy GitHub Pages (`https://dongtranlinh.github.io/fluentforge-english-studio/`).
- Cần kiểm tra thực tế trên cả Laptop và Điện thoại (4G) tại link `https://dongtranlinh.github.io/fluentforge-english-studio/` để xác nhận đồng bộ lịch SRS & `studyTasks` giữa 2 thiết bị.
- Chưa kiểm thử trực tiếp với **YouTube video đang phát thực tế** & **Gemini API Key thật** cho các luồng **Luyện nghe** (AI Quiz, AI Enrich) và **Hội thoại IELTS / Đọc hiểu AI**.
- (Tùy chọn) Nếu muốn URL GitHub Pages đổi từ `/fluentforge-english-studio/` sang `/eng-stu/`, đổi tên repository trên GitHub Settings → `eng-stu` rồi chạy lại workflow Actions.

## 4. Quyết định đã chốt
- Giữ thuật toán SM-2, chuẩn hóa ngày theo `Asia/Bangkok`, hỗ trợ Local Demo + Supabase Cloud + Export/Import JSON tương thích ngược.
- Mọi tính năng AI dùng Gemini API Key cá nhân (BYOK) lưu cục bộ trình duyệt; khi chưa có key vẫn báo rõ và hỗ trợ đầy đủ luồng thủ công/cục bộ.
- Mọi thao tác CRUD Topic/Card/ThinkingSession/ListeningProgress đều đi qua `useApp()` trong `src/context/AppContext.tsx`; khi thêm trường mới cho Topic/ListeningProgress giữ optional để tương thích dữ liệu cũ.

## 5. Lưu ý kỹ thuật
- Môi trường Windows PowerShell 5.1: dùng `;` thay cho `&&` khi chạy lệnh nối tiếp.
- Dữ liệu `localStorage` tách theo domain (giữa `localhost` và GitHub Pages): dùng **Xuất JSON → Nhập JSON** hoặc đăng nhập cùng tài khoản Supabase Cloud để đồng bộ.
- Nếu kết nối Supabase cũ, chạy lại `supabase/schema.sql` trong SQL Editor để có đủ cột mới.
- Bundle JS hiện ~1,389.08 kB (cảnh báo chunk > 500 kB của Vite); có thể tách `React.lazy` sau nếu muốn tối ưu tốc độ tải ban đầu.
- Quy ước từ người dùng: **chỉ `git push` khi người dùng yêu cầu**.

## 6. Bước tiếp theo gợi ý
1. Mở đúng 1 link `https://dongtranlinh.github.io/fluentforge-english-studio/` trên cả Laptop và Điện thoại, đăng nhập cùng 1 tài khoản Supabase (dùng **Kiểm tra kết nối Cloud** nếu mạng/extension báo lỗi) để xác nhận đồng bộ 2 chiều qua Wi-Fi và 4G.
2. Test phát YouTube thực tế và các tính năng Gemini AI (Quiz, Enrich, Hội thoại IELTS) bằng API Key thật.
3. (Tùy chọn) Code-split các tab lớn (`ListeningStudioTab`, `LibraryTab`, `ThinkingStudioTab`) bằng `React.lazy` để giảm cảnh báo bundle size của Vite.

## 7. Các file chính
- Cấu hình & tài liệu: `GEMINI.md`, `HANDOFF.md`, `README.md`, `package.json`, `vite.config.ts`, `skills-lock.json`, `.agents/skills/frontend-design/`, `.github/workflows/deploy.yml`, `supabase/schema.sql`
- Lõi & Kiểu dữ liệu: `src/types/index.ts`, `src/context/AppContext.tsx`, `src/lib/analytics.ts`, `src/lib/storage.ts`, `src/lib/supabase.ts`, `src/lib/localSync.ts`, `src/lib/srs.ts`, `src/lib/srsPlanner.ts`, `src/lib/time.ts`, `src/lib/gemini.ts`, `src/lib/speech.ts`, `src/lib/textContext.ts`, `src/lib/transcriptParser.ts`, `src/lib/vocabImport.ts`
- Dữ liệu mẫu: `src/data/seedData.ts`, `src/data/listeningData.ts`
- Giao diện chính & Component dùng chung: `src/App.tsx`, `src/styles/theme.css`, `src/styles/app.css`, `src/components/auth/AuthModal.tsx`, `src/components/auth/PersonalProfileModal.tsx`, `src/components/common/FocusExpandBox.tsx`, `src/components/common/TopicStudyStatsModal.tsx`, `src/components/common/TopicSrsScheduleModal.tsx`, `src/components/common/MasterScheduleCalendar.tsx`, `src/components/common/PracticeSettingsModal.tsx`
- Các module: `src/components/modules/DashboardTab.tsx`, `src/components/modules/TopicsFlashcardTab.tsx`, `src/components/modules/PracticeHubTab.tsx`, `src/components/modules/ThinkingStudioTab.tsx`, `src/components/modules/TranslationStudioTab.tsx`, `src/components/modules/ListeningStudioTab.tsx`, `src/components/modules/LibraryTab.tsx`, `src/components/settings/SettingsBackupTab.tsx`
