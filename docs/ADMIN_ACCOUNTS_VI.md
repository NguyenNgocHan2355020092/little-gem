# Quản lý tài khoản

- Header admin hiển thị “Quản trị cửa hàng”, không hiển thị tên người đăng nhập. Thông tin chủ shop trong DB vẫn giữ nguyên.
- Bộ lọc “Loại tài khoản” gồm tất cả, khách hàng, nhân viên và chủ cửa hàng. Nhân viên tương ứng quyền `seller`; tạo nhân viên bằng form riêng, không có nút cấp quyền bán hàng trên tài khoản khách.
- “Vô hiệu hoá tài khoản” dùng thao tác `lock` hiện có, giữ hồ sơ/lịch sử và thu hồi mọi phiên đăng nhập. “Kích hoạt lại tài khoản” dùng `unlock`; người dùng phải đăng nhập lại. Owner vẫn được bảo vệ ở cả giao diện và API.
- Khi rời ô email hợp lệ tại trang đăng nhập, `POST /api/auth/account-status` kiểm tra trạng thái và hiện: “Xin lỗi, tài khoản của quý khách hiện đã bị vô hiệu hoá.” Phản hồi không chứa tên, quyền hoặc hồ sơ; email đang hoạt động, không tồn tại hoặc đã xoá đều trả `message: null`. API giới hạn 30 yêu cầu/phút, không cache.
- Đổi email xoá thông báo cũ và bỏ qua phản hồi chậm. Nếu kiểm tra sớm lỗi mạng, đăng nhập vẫn kiểm tra trạng thái ở server. Tài khoản vô hiệu hoá nhận HTTP 403 với cùng thông báo, không được tạo phiên; server kiểm tra lại trong transaction trước khi cấp phiên.

## Kiểm thử

- Frontend/API: `npm run build` tại từng thư mục.
- Backend: `npm test` trong `server`.
- Chrome và API giả lập: `node --test tests/admin-accounts-browser.mjs` trong `server`, frontend chạy cổng 5180 (đổi bằng `UI_BASE_URL`). Kiểm tra header, lọc loại tài khoản, lỗi cập nhật, vô hiệu hoá/kích hoạt lại, bảo vệ owner, thông báo trước khi nhập mật khẩu, phản hồi cũ và bố cục 320–1440 px.
- SQL thực: `RUN_SQL_TESTS=true node --import tsx --test tests/auth-sql.test.ts`, với `TEST_SQL_HOST`, `TEST_SQL_PORT`, `TEST_SQL_PASSWORD` của máy chủ kiểm thử riêng. Bộ test tạo/xoá DB tạm; kiểm tra vô hiệu hoá, thu hồi phiên, kích hoạt lại, bảo vệ owner, tài khoản đã xoá và thay đổi mật khẩu. Không dùng thông tin đăng nhập hoặc dữ liệu chủ shop cho kiểm thử.
