# Nghiệm thu kỹ thuật Little Gem 4.0

Phạm vi: ứng dụng trong `little-gem/`, API trong `server/`, SQL Server phát triển. Đây là nghiệm thu các bộ kiểm thử hiện có và rà soát mã nguồn, không phải chứng nhận bảo mật hay nghiệm thu triển khai production.

## Sửa trong phần 8

- JSON vượt 1 MB trả HTTP 413 kèm thông báo dễ hiểu, thay vì lỗi server chung. Có kiểm thử hồi quy.
- Cập nhật Vite 7.2.2 lên 7.3.8 theo kết quả npm audit, giữ cùng phiên bản major; cập nhật lockfile. Audit frontend và backend sau sửa không còn cảnh báo đã biết tại thời điểm chạy.

## Đối chiếu tiêu chí

| Nhóm | Kết quả và bằng chứng |
|---|---|
| Danh sách/lọc/chi tiết | Đạt trong kiểm thử: 9 tình huống Chrome; API thật kiểm tra 72 tổ hợp lọc và chi tiết 1 sản phẩm |
| Tài khoản, giỏ hàng | Đạt: 9 tình huống Chrome, SQL xác thực/khóa/thu hồi phiên; giỏ thêm/sửa/xóa/đồng bộ |
| Giao hàng và COD | Đạt: 5 tình huống Chrome, SQL kiểm tra tổng backend, tồn kho, transaction và chống trùng |
| Lịch sử, chi tiết, hủy | Đạt: 9 tình huống Chrome; SQL chặn sai quyền/sai trạng thái, hoàn kho một lần và rollback |
| Quản trị sản phẩm/kho/phí | Đạt các kiểm tra SQL tạo/sửa/ngừng bán, kho, khu vực và phiên bản; Chrome kiểm tra khóa form upload và chuyển thêm/sửa khu vực |
| Quản trị đơn/nhân viên/audit | Đạt các kiểm tra SQL chuyển trạng thái, COD lặp, quyền truy cập, khóa/xóa tài khoản và giữ audit; Chrome kiểm tra nhãn và quyền giao diện |
| React/TypeScript, API riêng | Đạt: build frontend/backend; frontend gọi API, không chứa truy cập mssql hoặc DB_PASSWORD trong src |
| SQL tham số | Đạt trong mã đã rà soát: helper query truyền request.input; đoạn động tài khoản chọn từ danh sách action cố định, không nối trực tiếp dữ liệu người dùng |
| Hash và phân quyền | Đạt: scrypt có salt, so sánh timing-safe; phiên lưu token hash; kiểm tra quyền lại trong transaction |
| Validation và lỗi | Có Zod, CSRF header/origin, giới hạn request, lỗi JSON/413/trùng/xung đột; lỗi không dự kiến trả mã tham chiếu |
| Migration | Có schema và các script SQL 05/06; bộ SQL tạo database mới và áp dụng script thành công. Chưa có nghiệm thu nâng cấp từ mọi phiên bản dữ liệu cũ |
| Cấu hình/README | Có .env.example frontend/backend và README trỏ hướng dẫn backend tiếng Việt |
| Secret/backup trong Git | Kiểm tra tên tệp đang theo dõi không thấy .env, .bak, .pfx, .pem; server/.env được ignore. Chưa đủ bằng chứng để khẳng định toàn bộ nội dung/lịch sử Git sạch secret |

## Bộ kiểm thử đã chạy

- Frontend: 13/13; backend: 18/18. Hai bộ SQL được bỏ qua trong lệnh mặc định và chạy riêng.
- SQL: cả bộ tài khoản và tích hợp thương mại đều đạt (runner báo 6 test, gồm các subtest tài khoản). Database tạm được dọn; không tạo/hủy đơn cửa hàng thật.
- Chrome: 32 test danh mục/tài khoản/checkout/đơn hàng; thêm script quản trị sản phẩm và script hồi quy quản trị tổng hợp. Chạy lại sau cập nhật Vite.
- API thật chỉ đọc: 72 tổ hợp lọc, chi tiết 1 sản phẩm, bộ lọc sai và 404 đạt.
- Build frontend/backend đạt; npm audit frontend và toàn bộ backend: 0 cảnh báo.
- Công cụ Máy tính xác nhận khách chưa đăng nhập được yêu cầu đăng nhập ở trang đơn hàng.

## Vấn đề và giới hạn còn lại

1. Git vẫn theo dõi 3.491 tệp trong node_modules từ trước. Cập nhật package làm thay đổi cả các tệp dependency đang được theo dõi; nên bỏ node_modules khỏi Git index trong một thay đổi riêng, giữ package-lock.json. Chưa sửa lịch sử Git.
2. Bundle frontend khoảng 530 kB, còn cảnh báo trên 500 kB; chưa đo hiệu năng tải thực tế hoặc kiểm thử tải lớn.
3. Chưa quét secret toàn lịch sử Git; không kết luận tiêu chí này đạt tuyệt đối.
4. Upload hiện được kiểm tra khóa form bằng API giả; chưa chạy lại trọn luồng upload ảnh thật và các tệp hỏng trong lượt này. Luồng thật đã được người dùng xác nhận trước đó.
5. Browser fixture và SQL chạy tách biệt; chưa có một kịch bản trình duyệt nối SQL thật bao phủ toàn bộ mua hàng/quản trị. Không coi số test là độ bao phủ 100%.
6. Chưa nghiệm thu HTTPS/cookie secure, backup-restore, vận hành production, đa trình duyệt hoặc accessibility toàn diện.
7. Danh mục/bộ sưu tập là lựa chọn cố định để gán sản phẩm. Hóa đơn điện tử vẫn chưa cấu hình và nằm ngoài yêu cầu COD.

## Chạy lại

Frontend: `npm test`, `npm run build`, `npm audit`.
Backend trong `server`: `npm test`, `npm run build`, `npm audit`.
Mở frontend cổng 5180, đặt `CHROMIUM_PATH` tới Chrome rồi chạy:

```sh
node --test tests/catalog-browser.mjs tests/account-cart-browser.mjs tests/checkout-browser.mjs tests/orders-browser.mjs
node tests/admin-products-browser.mjs
UI_BASE_URL=http://127.0.0.1:5180 node tests/browser.mjs
node tests/catalog-live.mjs
```

Script live cần API chạy cổng 3000 và ít nhất một sản phẩm công khai. SQL: đặt `RUN_SQL_TESTS=true`, `TEST_SQL_HOST`, `TEST_SQL_PORT`, `TEST_SQL_PASSWORD` qua môi trường rồi chạy `node --import tsx --test tests/auth-sql.test.ts tests/integration.test.ts`. Chỉ dùng SQL phát triển cho phép tạo/xóa database và login tạm.
