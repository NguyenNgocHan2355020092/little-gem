# Kế hoạch hoàn thiện tiêu chí Little Gem 4.0

Mỗi lượt xử lý một phần nhỏ, ghi bằng chứng kiểm tra và vấn đề còn lại trước khi chuyển phần. Có mã nguồn không đồng nghĩa đã nghiệm thu luồng thật.

| Phần | Phạm vi | Điều kiện hoàn tất |
|---|---|---|
| 1 | Cấu trúc chạy, mẫu cấu hình, bảo vệ Git | Hướng dẫn trỏ đúng frontend/API; template không bị ignore; cấu hình thật và backup bị ignore |
| 2 | Danh sách, lọc, chi tiết sản phẩm | Kiểm tra API và UI: danh mục/bộ sưu tập/thuộc tính, ảnh, chất liệu, giá, mô tả, tồn kho và trạng thái lỗi/rỗng |
| 3 | Tài khoản và giỏ hàng | Đăng ký/đăng nhập/đăng xuất; khóa tài khoản; thêm/sửa/xóa giỏ và thông báo lỗi |
| 4 | Giao hàng và tạo đơn COD | Backend tính tiền; kiểm tra tồn; transaction; chống gửi lặp; snapshot; kiểm thử SQL thật độc lập |
| 5 | Theo dõi và hủy đơn | Lịch sử/chi tiết; chuyển trạng thái đúng; chỉ hủy trước giao vận chuyển; hoàn kho một lần |
| 6 | Quản trị sản phẩm và giao hàng | Thêm/sửa/ngừng bán/upload; giá/danh mục/bộ sưu tập/mô tả; kho; khu vực/phí |
| 7 | Quản trị đơn, nhân viên và audit | Phân quyền; trạng thái; thu COD; tài khoản nhân viên; giữ lịch sử sau vô hiệu hóa |
| 8 | Nghiệm thu kỹ thuật | Validation/lỗi; parameter SQL; hash; migration; build/test; rà soát secret và hướng dẫn tái lập |

## Phần 1 — thay đổi

- Bổ sung `.gitignore` ở gốc và mở rộng trong ứng dụng cho cấu hình thật, backup, khóa riêng, upload và tệp sinh ra.
- README gốc phân biệt prototype và ứng dụng có backend; hướng dẫn cài đặt chỉ rõ thư mục làm việc.
- Hướng dẫn backend bổ sung thứ tự tạo database mới, proxy/cổng, cấu hình frontend và kiểm tra health.
- Giữ các mẫu cấu hình hiện có; không thay mật khẩu hoặc dữ liệu trên máy.

Giới hạn: hai repository đang theo dõi `node_modules` từ trước; ignore chỉ ngăn file mới. Chưa thay Git index, chưa rà soát toàn bộ lịch sử Git để kết luận không từng có secret. Tại thời điểm kết thúc phần 1, các phần 2–8 chưa được nghiệm thu.

## Phần 2 — hoàn tất trong phạm vi danh sách/lọc/chi tiết

- Bộ lọc danh mục/bộ sưu tập đã kiểm tra; bổ sung lọc mệnh qua API có validation và truy vấn tham số.
- Lọc mệnh lưu trong URL, khôi phục khi tải lại/Back; giữ mệnh khi đổi danh mục/bộ sưu tập; đặt lại số lượng hiển thị khi đổi lọc.
- Có trạng thái tải/rỗng/lỗi và thử lại; phân biệt 404 với lỗi API ở chi tiết.
- Hiển thị tồn kho, xử lý hết hàng, sửa tên dài/giá VND chồng lấn; ảnh chi tiết phóng to và đóng bằng Escape.
- Danh sách nhỏ dùng API mặc định, không dùng ảnh demo; giới hạn cuộn để không mất toàn bộ sản phẩm khỏi vùng nhìn thấy.
- Kết quả và lệnh tái lập: [PART2_CATALOG_VI.md](PART2_CATALOG_VI.md).

Các phần 3–8 chưa được xử lý trong lượt phần 2.

## Phần 3 — hoàn tất tài khoản và giỏ hàng

- Đăng ký/đăng nhập/đăng xuất đã kiểm tra; lỗi đăng ký không còn lẫn sang form đăng nhập; phân biệt lỗi tải tài khoản với phiên chưa đăng nhập và có nút thử lại.
- Đăng xuất an toàn khi lặp lại hoặc phiên đã bị thu hồi; vẫn kiểm tra nguồn yêu cầu và mã xác nhận CSRF.
- Giỏ hàng nhập dữ liệu riêng hợp lệ, đồng bộ giữa hai thiết bị cùng tài khoản và tách biệt khi chuyển tài khoản. Kiểm tra xung đột số lượng và lỗi lưu trên máy chủ.
- Thêm sản phẩm kiểm tra cả số đã có trong giỏ với tồn kho đang hiển thị; chỉnh số lượng có validation, sản phẩm hết/ngừng bán vẫn xóa được.
- API phí giao hàng chỉ được tải ở checkout; lỗi phí không làm hỏng trang giỏ. Có tải lại khi API sản phẩm lỗi.
- Đã chạy test tài khoản trên SQL Server thật bằng database tạm riêng; không sửa tài khoản hoặc dữ liệu cửa hàng. Kết quả và lệnh tái lập: [PART3_ACCOUNT_CART_VI.md](PART3_ACCOUNT_CART_VI.md).

Dừng tại phần 3. Các phần 4–8 chưa được thực hiện trong lượt này.

## Phần 4 — hoàn tất giao hàng và tạo đơn COD

- Hoàn thiện phục hồi yêu cầu sau mất phản hồi, xác nhận lại khi giá/phí/tồn thay đổi và xử lý lỗi lưu trình duyệt.
- Kiểm chứng SQL thật trên database tạm: tính tiền backend, chống gửi trùng, tồn kho đồng thời, rollback và snapshot.
- 23 kiểm thử trình duyệt, 13 frontend, 17 backend và bộ tích hợp SQL đạt; build frontend/backend đạt.
- Chi tiết và giới hạn: [PART4_CHECKOUT_VI.md](PART4_CHECKOUT_VI.md).

Dừng tại phần 4; chưa chuyển sang phần 5.

## Phần 5 — hoàn tất theo dõi và hủy đơn

- Danh sách/chi tiết có tải, lỗi và thử lại; hiển thị trạng thái COD, ngày đặt, ghi chú và chất liệu trong bản chụp đơn.
- Hủy đơn cập nhật lại kết quả từ server, xử lý xung đột và mất phản hồi.
- SQL thật xác nhận phân quyền, chặn hủy sau giao vận chuyển, hoàn kho một lần khi hủy đồng thời và rollback khi lỗi.
- Kết quả và cách chạy lại: [PART5_ORDERS_VI.md](PART5_ORDERS_VI.md).

Dừng tại phần 5; chưa chuyển sang phần 6.

## Phần 6 — quản trị sản phẩm và giao hàng

- Sửa khóa form khi upload/lưu, phục hồi dữ liệu bằng tải lại và chuyển form khu vực giữa thêm/sửa.
- Build, 17 kiểm thử backend, bộ SQL tích hợp và hai tình huống giao diện Chrome đạt.
- Phạm vi, bằng chứng và giới hạn: [PART6_ADMIN_PRODUCTS_VI.md](PART6_ADMIN_PRODUCTS_VI.md).

Dừng tại phần 6; chưa chuyển sang phần 7.

## Phần 7 — quản trị đơn, nhân viên và lịch sử

- Hoàn thiện phục hồi kết quả COD, form tạo nhân viên và tải lại tài khoản/audit.
- Build, 17 kiểm thử backend, bộ SQL tích hợp và kiểm thử Chrome hiện có đạt.
- Bằng chứng và giới hạn: [PART7_ADMIN_OPERATIONS_VI.md](PART7_ADMIN_OPERATIONS_VI.md).

Dừng tại phần 7; chưa chuyển sang phần 8.

## Phần 8 — nghiệm thu tổng thể

Đã chạy các bộ frontend, backend, SQL, Chrome và API thật; sửa phản hồi JSON quá lớn và vá Vite. Kết quả từng tiêu chí, cách chạy lại và vấn đề còn lại nằm trong [PART8_ACCEPTANCE_VI.md](PART8_ACCEPTANCE_VI.md). Các giới hạn được ghi riêng, không kết luận mọi tiêu chí production hoặc lịch sử Git đã được chứng minh.
