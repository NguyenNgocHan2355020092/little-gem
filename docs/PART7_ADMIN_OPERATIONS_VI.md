# Phần 7 — Quản trị đơn, nhân viên và lịch sử

## Thay đổi

- Xác nhận thu COD xóa lỗi cũ và tải lại đơn ngay cả khi mất phản hồi, để kiểm tra kết quả đã được server ghi nhận.
- Form tạo nhân viên bị khóa trong khi gửi; lỗi cũ được xóa khi bắt đầu tạo/thay đổi tài khoản. Có nút tải lại danh sách tài khoản.
- Làm mới hoặc tải trang lịch sử tiếp theo xóa thông báo lỗi cũ.
- Tái sử dụng API, transaction và phân quyền hiện có; không thêm thư viện, không thay schema.

## Kiểm thử đạt

- Build frontend/backend; frontend còn cảnh báo bundle trên 500 kB như trước.
- 17 kiểm thử backend; hai bộ SQL bỏ qua trong lệnh mặc định.
- Bộ tích hợp SQL chạy riêng trên database tạm: tạo nhân viên, khóa/mở khóa, thu hồi phiên, xóa quyền đăng nhập nhưng giữ audit; chủ cửa hàng được bảo vệ. Chuyển trạng thái đơn theo chuỗi hợp lệ, chặn chuyển sai, ghi COD lặp chỉ tạo một audit thu tiền.
- Bổ sung xác nhận khách không được xem danh sách đơn quản trị/audit hoặc thu COD; con trỏ phân trang audit chỉ trả bản ghi cũ hơn; tài khoản đã xóa không mở khóa được.
- Chrome với API fixture: nhãn tài khoản đã xóa, ẩn thao tác tài khoản đã xóa, đăng nhập và chặn truy cập quản trị; hồi quy giỏ/COD và hiển thị giá đạt.
- Không thay đổi tài khoản hay đơn hàng cửa hàng thật. Luồng SQL dùng database tạm được dọn sau kiểm thử.

## Tái lập

Trong `server`: `npm test`, `npm run build`. Trong thư mục frontend: `npm run build`.
Mở frontend cổng 5180, chạy trong `server`:

```sh
UI_BASE_URL=http://127.0.0.1:5180 CHROMIUM_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' node tests/browser.mjs
```

SQL: đặt `RUN_SQL_TESTS=true`, `TEST_SQL_HOST`, `TEST_SQL_PORT`, `TEST_SQL_PASSWORD` qua môi trường rồi chạy `node --import tsx --test tests/integration.test.ts`. Cần Docker/SQL hoạt động và quyền tạo/xóa database thử.

Kiểm thử trình duyệt hiện có không mô phỏng riêng tình huống mất phản hồi thu COD. Backend được kiểm tra gửi lặp; giao diện đã bổ sung tải lại kết quả sau lỗi. Dừng trước phần 8.
