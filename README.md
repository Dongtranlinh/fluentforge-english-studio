# FluentForge — Personal English Spaced Repetition & Deliberate Practice Studio

Ứng dụng web học tiếng Anh cá nhân xây dựng bằng **React + TypeScript + Vite**, tích hợp **Supabase Auth & Cloud Sync**, **Export/Import JSON**, và **GitHub Pages**.

## 1. Cài đặt & Chạy trên máy (Local)
1. Cài **Node.js LTS** (v20 trở lên) từ [nodejs.org](https://nodejs.org/) hoặc mở PowerShell quyền Administrator chạy:
   ```powershell
   choco install nodejs-lts -y
   ```
2. Cài thư viện và chạy dev server:
   ```powershell
   npm install
   npm run dev
   ```

## 2. Kết nối Supabase (Đăng nhập & Đồng bộ Cloud)
1. Tạo project miễn phí tại [supabase.com](https://supabase.com).
2. Vào **SQL Editor -> New Query**, dán toàn bộ nội dung file `supabase/schema.sql` rồi bấm **Run**.
3. Copy `Project URL` và `Anon Public Key` vào file `.env` (tạo từ `.env.example`) hoặc nhập trực tiếp trong tab **Cloud & Sao lưu** của ứng dụng.

## 3. Đưa lên GitHub & GitHub Pages
1. Tạo repository mới trên GitHub và push code:
   ```powershell
   git add .
   git commit -m "Initial FluentForge English Studio"
   git remote add origin https://github.com/<username>/<repo-name>.git
   git push -u origin main
   ```
2. Trong GitHub Repository -> **Settings -> Pages -> Source**, chọn **GitHub Actions**.
3. (Tùy chọn nếu dùng Supabase) Vào **Settings -> Secrets and variables -> Actions**, thêm `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY`.
4. Nếu repo là `<username>.github.io`, chỉnh `VITE_BASE_PATH: /` trong `.github/workflows/deploy.yml`.
