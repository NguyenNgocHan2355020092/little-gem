# Kiểm thử sản phẩm, ảnh và dữ liệu cửa hàng

Phạm vi: tạo sản phẩm từ quản trị, lưu SQL Server, xuất bản, hiển thị ảnh và dữ liệu trên cửa hàng, giỏ hàng và thanh toán. Nhánh gốc: `feature/store-api-admin-cod`, commit `0f4c007`.

## Quy ước ảnh

| Vai trò | Nơi sử dụng | Số lượng |
| --- | --- | --- |
| default | Danh sách theo phân loại; Best-selling; Just arrived; giỏ hàng; thanh toán | 1 |
| main | Ảnh chính trên trang chi tiết; danh sách sản phẩm thu nhỏ | 1 |
| background | Nền khu vực sản phẩm trên trang chi tiết | 1 |
| detail | Bộ ảnh kéo ngang và ảnh xem toàn màn hình | Tối đa 100 |

Sản phẩm nháp có thể chưa có ảnh. Đang bán phải có đủ default/main/background và mô tả. PNG/WebP trong suốt được dùng cho ảnh chính; hệ thống không tự tách nền. Upload kiểm tra nội dung file, giới hạn 8 MB và 40 triệu điểm ảnh, chuyển sang WebP. Các ô ảnh bắt buộc riêng biệt ngăn trùng vai trò. Ảnh chi tiết được sắp bằng nút Đưa lên/Đưa xuống; lưu thứ tự liên tiếp từ 0. Mô tả detailImages được trả cùng URL; detailPictures được giữ để tương thích dữ liệu cũ.

Thay ảnh/xóa ảnh trong biểu mẫu chỉ áp dụng sau khi bấm Lưu sản phẩm. Không xóa file ảnh trên ổ đĩa vì đơn hàng cũ có thể đang tham chiếu. Các upload thành công trước một upload lỗi vẫn còn trong bản chỉnh sửa.

## Luồng xác minh SQL thật

Workflow `.github/workflows/store-api.yml` tạo SQL Server dùng riêng cho CI. `server/tests/integration.test.ts` tạo database `LittleGemTest_<UUID>` và login riêng có role `little_gem_app`; không chạy vào database LittleGem của cửa hàng.

Với `RUN_SQL_TESTS=true` và `RUN_BROWSER_SQL_TESTS=true`, kiểm thử mở Express ở cổng 3000 và dùng `server/tests/product-flow.mjs` thao tác trình duyệt:

1. Đăng nhập tài khoản owner thử nghiệm, tạo sản phẩm nháp bằng giao diện.
2. Kiểm tra chặn xuất bản khi thiếu ảnh; tải ảnh cho ba vai trò và nhiều ảnh chi tiết; sửa mô tả, xóa và đổi thứ tự.
3. Truy vấn trực tiếp Products, ProductImages và ProductCollections để đối chiếu trạng thái, VND, giá, kho, phân loại, mệnh, vai trò/mô tả/thứ tự ảnh và nhóm hiển thị.
4. Kiểm tra API công khai không trả bản nháp.
5. Nhập tồn kho 4 qua giao diện; đổi Đang bán; đối chiếu SQL lần nữa.
6. Kiểm tra ảnh thực sự tải được và đúng URL ở danh sách, Best-selling, Just arrived, chi tiết, giỏ và checkout; kiểm tra gallery/lightbox và tổng VND.
7. Sửa phân loại, mệnh, nhóm qua API thật; kiểm tra bộ lọc cập nhật. Archive sản phẩm và kiểm tra biến mất khỏi API công khai.
8. Kiểm tra file hỏng trả 400. Kiểm thử cũ tiếp tục bảo vệ giao dịch tồn kho, quyền, hủy đơn, snapshot và COD.

Chạy trên SQL Server thử nghiệm riêng, từ thư mục gốc:

```bash
npm ci
npm ci --prefix server
server/node_modules/.bin/playwright install --with-deps chromium
npm run dev -- --host 127.0.0.1
# Terminal khác, nhập thông tin TEST_SQL_* của server thử nghiệm qua môi trường.
RUN_SQL_TESTS=true RUN_BROWSER_SQL_TESTS=true npm test --prefix server
```

`TEST_SQL_PASSWORD` là biến môi trường bắt buộc, không ghi mật khẩu thật vào lệnh được chia sẻ hoặc commit. Các biến tùy chọn: TEST_SQL_HOST, TEST_SQL_PORT. Bài kiểm thử tự tạo/xóa database thử nghiệm; cần quyền tạo database/login trên SQL thử nghiệm.

## Kiểm thử giao diện với dữ liệu giả lập

```bash
node server/tests/browser.mjs
node server/tests/product-browser.mjs
node server/tests/product-errors.mjs
```

Các bài trên cần Vite chạy ở 127.0.0.1:5173. Có thể đặt UI_BASE_URL và CHROMIUM_PATH. Chúng kiểm tra thao tác giao diện và lỗi/tải lại; không phải bằng chứng dữ liệu đã lưu SQL. Ảnh kiểm tra nằm trong `qa/product-flow/` và artifact GitHub Actions; không commit ảnh sinh tự động.

## Đối chiếu Figma

Nguồn: file `VrUjYxvjL1T8BI4P25dqJx`, danh sách `244:115`, giỏ `2028:616`, checkout `2038:948`, chi tiết `246:485`. Giữ header/footer từ component và asset local hiện có; giỏ/checkout dùng bố cục hai cột, màu nền, đường phân cách, typography và khối tổng tiền theo thiết kế. Dữ liệu tên/ảnh/giá/phân loại/mệnh là dữ liệu động. Giá VND dùng chiều rộng theo nội dung để không chồng lên giá gốc. Header/footer giỏ và checkout giữ kích thước đọc được trên điện thoại; biểu mẫu chuyển sang một cột.

Những khác biệt nghiệp vụ có chủ ý: dùng tiếng Việt/VND, chỉ COD, chọn khu vực do owner cấu hình; không khôi phục tùy chọn thẻ/PayPal, số tiền USD hoặc mức phí mẫu của Figma. Số dòng sản phẩm và chiều cao biểu mẫu thay đổi theo dữ liệu thật. Chưa có thiết kế admin trong các frame đã xác định; giao diện admin ưu tiên xem và quản lý dữ liệu rõ ràng.

## Khi API lỗi

### Bổ sung giao diện quản trị và đăng nhập

Quản trị dùng khung profile Figma `2106:628`: giấy nền kem, hai trục cuộn, thông tin người đăng nhập và ảnh đại diện mặc định. Các nút mở sản phẩm/kho, đơn hàng, thống kê, lịch sử, hóa đơn; chủ cửa hàng có thêm tài khoản nhân viên và phí giao hàng. Nội dung dài cuộn trong khung giấy, không kéo méo tài nguyên trang trí. Đăng nhập dùng frame `1:4` với tài nguyên vòng tay, biểu tượng và khung giấy hiện có; dùng chung cho khách và quản trị, điều hướng theo quyền sau xác thực.

Hiện/ẩn mật khẩu và ghi nhớ email hoạt động; không lưu mật khẩu vào localStorage. Đăng nhập Google/Facebook/Apple và khôi phục mật khẩu tự động chưa có backend, nên khi bấm sẽ giải thích rõ; không giả lập đăng nhập thành công. Hóa đơn điện tử tiếp tục khóa khi chưa có nhà cung cấp.

API lỗi không có JSON vẫn có thông báo dễ hiểu. Proxy phát triển trả 503 và `API_UNAVAILABLE` khi Express không chạy. Lỗi kiểm tra phiên đăng nhập được phân biệt với 401; có thử lại thay vì coi lỗi máy chủ là đã đăng xuất. Tài khoản, phí vận chuyển, thống kê, đơn hàng và chi tiết đơn có trạng thái tải/lỗi/thử lại. Kiểm thử `server/tests/admin-design.mjs` kiểm tra proxy thật khi backend tắt, lỗi đăng nhập, giữ dữ liệu biểu mẫu, quyền truy cập và tải lại các tab, kèm ảnh chụp desktop/mobile.

Danh sách, chi tiết và giỏ hàng phân biệt đang tải, không có dữ liệu, không tìm thấy và lỗi API; có nút thử lại. Giỏ không tải phí vận chuyển khi chỉ xem cart. Checkout tải lại giá/kho khi chuyển từ cart. Lỗi upload hỏng/không đúng loại trả 400; lỗi hệ thống có mã hỗ trợ. Checkout giữ requestKey cho cùng payload khi thử lại sau lỗi mạng.
