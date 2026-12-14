# Phần 5 — Theo dõi và hủy đơn

Hoàn tất ngày 11/12/2026, trong ứng dụng `little-gem`. Không triển khai phần 6–8.

## Thay đổi

- Danh sách đơn phân biệt đang tải, rỗng và lỗi; có nút tải lại. Bỏ phản hồi cũ khi rời trang hoặc đổi tài khoản.
- API danh sách đơn của khách trả trạng thái thanh toán; giao diện thể hiện đã thu/chưa thu/đã hủy.
- Chi tiết có trạng thái tải và thử lại khi lỗi hoặc không tìm thấy đơn; xóa dữ liệu cũ trong lúc tải, bỏ phản hồi đã hết hiệu lực.
- Hiển thị ngày đặt, ghi chú và chất liệu từ bản chụp sản phẩm trong đơn, cùng địa chỉ, số lượng, giá, phí và lịch sử đã có.
- Sau thao tác hủy hoặc lỗi gửi hủy, tải lại trạng thái từ server. Nếu đơn đã giao vận chuyển hoặc đã hủy thì nút hủy không còn. Khách phải nhập lý do; đóng hộp thoại không gửi yêu cầu.
- Giữ nguyên cơ chế backend đã có: kiểm tra chủ đơn, phiên bản, trạng thái cho phép; khóa đơn và transaction cho hoàn kho, hủy khoản COD chờ thu, ghi lịch sử và audit. Gửi hủy lặp không hoàn kho thêm.

## Kết quả kiểm thử

- 9/9 kiểm thử Chrome phần 5: danh sách lỗi/thử lại/rỗng; chi tiết bản chụp và giao hàng; hủy và lịch sử; đóng xác nhận; xung đột phiên bản; mất phản hồi; chi tiết không tồn tại/thử lại; không có nút hủy ở các trạng thái shipped, delivered, cancelled.
- 14/14 kiểm thử hồi quy Chrome tài khoản, giỏ hàng và checkout.
- Frontend 13/13 và backend 17/17 đạt. Hai bộ SQL được bỏ qua trong lệnh test mặc định; bộ tích hợp SQL chạy riêng bên dưới.
- Build frontend/backend đạt; cảnh báo bundle frontend trên 500 kB vẫn còn như trước.
- Bộ tích hợp SQL Server đạt trên database tạm, dọn sau chạy: danh sách chỉ có đơn của mình; xem đơn người khác trả 404; hủy đơn người khác hoặc tự xác nhận đơn trả 403; phiên bản cũ trả 409; hủy ở processing thành công; hai yêu cầu hủy đồng thời và một lần gửi lại chỉ có một lần hoàn kho, một lịch sử hủy và một audit hủy; COD chuyển cancelled. Hủy khi shipped/delivered bị chặn.
- Cố ý gây lỗi ghi lịch sử hủy sau bước hoàn kho: toàn bộ transaction rollback, tồn kho, trạng thái processing và khoản COD pending giữ nguyên.
- Công cụ Máy tính kiểm tra trực tiếp trang `/orders`: khách chưa đăng nhập được yêu cầu đăng nhập. Các thao tác hủy được kiểm tra bằng dữ liệu giả trên Chrome và SQL tạm, không hủy đơn cửa hàng thật.

## Chạy lại

Trong thư mục ứng dụng: `npm test`, `npm run build`.
Trong `server`: `npm test`, `npm run build`.

Khởi động frontend ở cổng 5180. Trong `server`:

```sh
CHROMIUM_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' npm run test:orders:browser
```

Có thể đặt `UI_BASE_URL` nếu dùng cổng khác. Để chạy SQL, cấu hình `RUN_SQL_TESTS=true`, `TEST_SQL_HOST`, `TEST_SQL_PORT`, `TEST_SQL_PASSWORD` qua môi trường rồi chạy `node --import tsx --test tests/integration.test.ts`. Dùng SQL Server phát triển cho phép tạo/xóa database và login thử; không ghi mật khẩu vào Git.

## Cập nhật ngày 14/12/2026

Đơn COD mới được tự duyệt trong giao dịch đặt hàng. Trang đơn hàng tự kiểm tra trạng thái mỗi 15 giây khi đang mở, khi quay lại thẻ trình duyệt và sau các thao tác trên đơn. Máy chủ kiểm tra chủ đơn và trạng thái hiện tại trước khi cho khách xác nhận nhận hàng. Khách có thể viết đánh giá cho từng sản phẩm ngay sau khi nhận hàng. Xem [hướng dẫn vận hành và đánh giá](BACKEND_ADMIN_VI.md#đánh-giá-sản-phẩm).
