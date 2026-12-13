# Phần 6 — Quản trị sản phẩm và giao hàng

## Thay đổi

- Khóa toàn bộ form sản phẩm trong khi lưu hoặc tải ảnh. Không thể xóa/đổi vị trí ảnh trong lúc kết quả upload đang chờ, tránh gán URL vào hàng ảnh khác.
- Bổ sung tải lại sản phẩm/kho và khu vực để phục hồi khi lỗi hoặc có xung đột phiên bản.
- Form khu vực phân biệt thêm/sửa, có nút chuyển về tạo khu vực mới; khóa chỉnh sửa khi đang lưu và xóa thông báo lỗi cũ khi bắt đầu thao tác mới.
- Tái sử dụng form và API hiện có, không thêm thư viện hay thay đổi schema.

## Kiểm thử

- Build frontend/backend đạt. Frontend vẫn có cảnh báo bundle trên 500 kB.
- 17 kiểm thử backend đạt; hai bộ SQL không chạy trong lệnh mặc định.
- Bộ tích hợp SQL Server chạy riêng trên database tạm đạt: tạo/sửa sản phẩm, giá, bộ sưu tập, câu chuyện, điều chỉnh kho và gửi lặp; bổ sung kiểm tra không giảm kho xuống âm, ngừng bán làm sản phẩm biến mất khỏi danh sách khách nhưng giữ bản chụp đơn cũ.
- Khu vực: tạo, đổi phí/ngừng nhận đơn; nhân viên không được sửa phí; phiên bản cũ bị từ chối; khu vực ngừng hoạt động không xuất hiện ở checkout; phí đơn cũ giữ nguyên.
- Kiểm thử Chrome `server/tests/admin-products-browser.mjs` đạt hai tình huống: khóa chỉnh sửa trong khi upload và chuyển sửa khu vực sang tạo mới. API upload trong kiểm thử này được mô phỏng; không phải kiểm thử lại xử lý ảnh thật ở server.
- Công cụ Máy tính kiểm tra trang quản trị khi API chưa chạy: có lỗi và nút thử lại. Không sửa dữ liệu cửa hàng thật qua trình duyệt.

Chạy lại: mở frontend tại cổng 5180, trong `server` chạy:

```sh
CHROMIUM_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' node tests/admin-products-browser.mjs
```

Chạy SQL bằng `RUN_SQL_TESTS=true` và các biến `TEST_SQL_HOST`, `TEST_SQL_PORT`, `TEST_SQL_PASSWORD`, với lệnh `node --import tsx --test tests/integration.test.ts`. Chỉ dùng SQL phát triển có quyền tạo/xóa database tạm. Không lưu mật khẩu vào Git.

Danh mục và bộ sưu tập vẫn dùng các lựa chọn cố định hiện có. Phần này quản lý việc gán chúng cho sản phẩm, không thêm chức năng tạo loại danh mục mới. Dừng trước phần 7.
