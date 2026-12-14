# Phần 4 — Giao hàng và tạo đơn COD

Hoàn tất ngày 11/12/2026. Chỉ thay đổi checkout và phản hồi lỗi tạo đơn; không triển khai phần 5–8.

## Thay đổi

- Lưu nguyên nội dung và mã yêu cầu trước khi gửi COD. Nếu mất phản hồi, khách có thể tải lại trang và kiểm tra lại cùng yêu cầu, kể cả khi sản phẩm vừa hết hàng. Yêu cầu mới gắn tài khoản đã gửi.
- Khi backend xác nhận giá, phí hoặc tồn kho thay đổi trước khi tạo đơn, tải lại dữ liệu để khách kiểm tra và xác nhận tổng mới; giữ thông tin giao hàng đang nhập.
- Trình duyệt lưu mã yêu cầu trước khi gửi đơn để có thể thử lại khi mất kết nối. Máy chủ chỉ xóa các dòng đã mua trong cùng giao dịch SQL với việc tạo đơn. Nếu số lượng đã thay đổi ở thiết bị khác, ứng dụng yêu cầu xem lại giỏ trước khi đặt hàng.
- Giữ nguyên transaction và truy vấn tham số hiện có; bổ sung mã lỗi `CHECKOUT_CHANGED` để giao diện phân biệt trường hợp bị từ chối với trường hợp chưa biết kết quả.

## Bằng chứng kiểm thử

- 5 kiểm thử checkout bằng Chrome: dữ liệu giao hàng/tổng tiền; mất phản hồi rồi tải lại và gửi đúng mã cũ; lỗi lưu trình duyệt; đổi phí và giữ địa chỉ; lỗi khi dọn mã yêu cầu sau khi tạo đơn thành công.
- 18 kiểm thử hồi quy trình duyệt danh sách/chi tiết, tài khoản và giỏ hàng: đạt. Tổng cộng 23/23.
- 13 kiểm thử frontend: đạt. 17 kiểm thử backend: đạt; hai bộ SQL được bỏ qua trong lệnh test mặc định.
- Bộ tích hợp SQL Server chạy riêng: đạt trên database tạm độc lập, được dọn sau chạy. Kiểm tra tổng tiền backend bất chấp số tiền giả từ client; khu vực ngừng hỗ trợ; thiếu tồn; cùng mã gửi đồng thời chỉ tạo một đơn và trừ kho một lần; cùng mã khác nội dung/tài khoản bị từ chối; bản chụp tên/chất liệu/giá/ảnh giữ nguyên khi sửa sản phẩm.
- Cố ý gây lỗi ghi thanh toán sau bước ghi đơn/trừ kho: transaction rollback toàn bộ đơn, chi tiết, kho, lịch sử xuất kho và audit tạo đơn.
- Build frontend và backend đạt. Frontend còn cảnh báo bundle trên 500 kB đã có từ trước.
- Kiểm tra trực tiếp bằng công cụ Máy tính: trang checkout hiển thị trạng thái lỗi khi API tắt, nút thử lại khôi phục trang giỏ trống khi API hoạt động. Luồng tạo đơn được kiểm tra bằng fixture trình duyệt và SQL tạm, không tạo đơn trong dữ liệu cửa hàng thật.

## Chạy lại

Trong thư mục ứng dụng `little-gem`: `npm test`, `npm run build`. Trong `server`: `npm test`, `npm run build`.

Khởi động frontend tại cổng 5180; trong `server` chạy `CHROMIUM_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' npm run test:checkout:browser`. Có thể đặt `UI_BASE_URL` nếu dùng cổng khác.

SQL: trong `server`, cấu hình `RUN_SQL_TESTS=true`, `TEST_SQL_HOST`, `TEST_SQL_PORT`, `TEST_SQL_PASSWORD` qua môi trường rồi chạy `node --import tsx --test tests/integration.test.ts`. Dùng SQL Server phát triển có quyền tạo/xóa database và login tạm; không lưu mật khẩu vào lệnh hoặc tài liệu Git.

## Giới hạn

Mã chờ lưu bằng sessionStorage để phục hồi trong cùng tab qua tải lại. Không bảo đảm tự phục hồi khi đóng tab, xóa dữ liệu trình duyệt hoặc chuyển thiết bị. Nếu chưa chắc kết quả và mất mã chờ, khách cần xem lịch sử đơn trước khi đặt lại. Nếu trình duyệt không xóa được mã chờ, việc kiểm tra lại cùng mã sẽ trả về đơn đã tạo và giữ nguyên các sản phẩm vừa thêm sau đó.
