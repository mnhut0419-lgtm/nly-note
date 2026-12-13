# NLY Note

Ứng dụng **Ghi chú cá nhân & Quản lý dòng tiền hằng ngày** (PWA Dark Mode), đồng bộ dữ liệu và hình ảnh riêng tư qua **Supabase Cloud**.

## Tính năng chính
- **Tổng quan 1 chạm:** Tạo Ghi chú nhanh hoặc nhập Thu / Chi nhanh ngay màn hình chính; nút con mắt ẩn/hiện toàn bộ số dư tiền.
- **Ghi chú đầy đủ tiện ích:**
  - Tạo nhiều mục ghi chú (1 cấp), đổi tên, đổi màu, xóa mục.
  - Trình soạn thảo hỗ trợ tiêu đề, in đậm, in nghiêng, gạch chân, danh sách, **checklist việc cần làm**, trích dẫn.
  - Gắn thẻ (`#tag`), ghim ghi chú quan trọng, tìm kiếm nhanh.
  - Đính kèm hình ảnh (tự nén nhẹ trước khi tải lên kho ảnh riêng tư `note-images` trên Supabase, hỗ trợ phóng to Lightbox).
- **Quản lý dòng tiền:**
  - Tách rõ **Tiền mặt** và **Tiền tài khoản** (tạo sẵn *Tiền mặt, MB Bank, MoMo, Sacombank, Visa*).
  - Tự thêm, đổi tên, chỉnh sửa hoặc ẩn tài khoản; hỗ trợ cả **Tài khoản thường (Debit)** lẫn **Thẻ tín dụng (Credit)** có hạn mức & theo dõi dư nợ.
  - Ghi Thu / Chi thuần túy với trigger Postgres tự động cập nhật số dư/dư nợ, kèm chức năng khớp số dư nhanh và lọc lịch sử theo tháng & từng nguồn tiền.
- **Cài đặt & Sao lưu:** Xuất toàn bộ dữ liệu ra file `.json`, cài đặt PWA lên màn hình chính điện thoại & máy tính.

## Chạy thử trên máy tính
```bash
npm install
npm run dev
```
Mở trình duyệt tại `http://localhost:5173`.

## Cập nhật bản đang chạy trên mạng (Cloudflare Workers)
Ứng dụng đã được cấu hình sẵn trong `cloudflare.config.ts` để triển khai lên **Cloudflare Workers Static Assets**. Mỗi khi sửa code xong, chỉ cần chạy:
```bash
npm run deploy
```
Mở link web bằng Chrome (Android) hoặc Safari (iPhone) → chọn **Thêm vào màn hình chính** để dùng như app thật.
