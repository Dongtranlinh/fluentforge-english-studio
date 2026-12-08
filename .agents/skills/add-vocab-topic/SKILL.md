---
name: add-vocab-topic
description: Hướng dẫn Antigravity thêm nhanh một chủ đề từ vựng tiếng Anh mới (kèm flashcard, câu ví dụ, hội thoại, ngữ pháp, đọc hiểu và nghe chép) đúng chuẩn cấu trúc của dự án.
---

# Quy trình thêm Chủ đề & Bài luyện mới

Khi người dùng yêu cầu thêm một chủ đề tiếng Anh mới (ví dụ: "thêm chủ đề Du lịch 15 từ" hoặc "tạo bài học mới về Business Meetings"):

1. Đọc `src/types/index.ts` và `src/data/seedData.ts` để đảm bảo khớp hoàn toàn cấu trúc `Topic`, `VocabCard`, và `TopicPracticePack`.
2. Mỗi `VocabCard` cần có đủ:
   - `word`: từ hoặc cụm từ tiếng Anh
   - `phonetic`: phiên âm IPA (ví dụ `/ˌser.ənˈdɪp.ə.ti/`)
   - `partOfSpeech`: loại từ (`noun`, `verb`, `adj`, `adv`, `phrase`, `idiom`)
   - `meaning`: nghĩa tiếng Việt ngắn gọn, rõ ràng
   - `example`: câu ví dụ tự nhiên bằng tiếng Anh có chứa từ đó
   - `exampleTranslation`: nghĩa tiếng Việt của câu ví dụ
   - `collocations`: 2-3 cụm từ hay đi kèm
   - Khởi tạo mặc định SRS: `easeFactor: 2.5`, `interval: 0`, `repetitions: 0`, `nextReviewAt: new Date().toISOString()`
3. Tạo thêm bộ luyện tập đi kèm trong `TopicPracticePack` (hội thoại mẫu 4-6 lượt, 2 điểm ngữ pháp chính + câu hỏi trắc nghiệm, 1 đoạn đọc hiểu ngắn có chứa các từ vựng mới, và 3-5 câu nghe chép).
4. Chạy `npm run build` để kiểm tra không có lỗi TypeScript trước khi báo hoàn thành.
