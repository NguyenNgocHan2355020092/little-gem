# Phần 3 — tài khoản và giỏ hàng

Phạm vi: đăng ký, đăng nhập, đăng xuất, phiên của tài khoản bị khóa, thêm/sửa/xóa giỏ và thông báo lỗi. Sửa trực tiếp trong ứng dụng `little-gem/`; không thay nghiệp vụ tạo đơn, trừ kho, phí giao hàng hoặc giao diện quản lý nhân viên.

## Thay đổi

- API client giữ HTTP status để phân biệt 401 với lỗi dịch vụ/mạng, thông báo dễ hiểu cho mất kết nối và giới hạn thao tác 429.
- Form đăng ký/đăng nhập có trạng thái lỗi riêng; giữ thông báo đăng ký thành công sau chuyển trang, bỏ phản hồi muộn nếu người dùng đã rời form. Khi tải tài khoản lỗi, có nút thử lại thay vì giả định người dùng đã đăng xuất.
- Đăng xuất vẫn thành công khi đã hết phiên, bị khóa hoặc đăng xuất ở nơi khác. Server chỉ thu hồi token trong cookie của yêu cầu và xóa cookie; middleware CSRF/nguồn yêu cầu vẫn áp dụng.
- Giỏ đọc dữ liệu cục bộ theo từng dòng, bỏ dòng hỏng và gộp ID trùng. Một dòng hỏng không làm toàn bộ giỏ thành rỗng. Lỗi lưu trình duyệt có thông báo, không báo thêm thành công giả.
- Thêm từ thẻ sản phẩm hoặc trang chi tiết tính cả lượng có sẵn trong giỏ, chặn vượt tồn kho đang hiển thị hoặc giới hạn 999. Đây là hỗ trợ UX; backend vẫn là nơi quyết định tồn kho/giá khi đặt hàng.
- Ô số lượng cho phép xóa và nhập lại, lưu khi rời ô hoặc Enter. Từ chối số không nguyên, ngoài 1–999 hoặc vượt tồn kho; giữ lại lượng đã lưu khi nhập sai. Có thể bỏ sản phẩm đã hết/ngừng bán.
- Giỏ đồng bộ sự kiện trong cùng tab và giữa các tab; không cho tiếp tục từ trang giỏ khi có sản phẩm không hợp lệ.
- Trang giỏ chỉ tải sản phẩm. Phí giao hàng được tải khi vào checkout. Lỗi tải có nút “Tải lại giỏ hàng” thay vì hiển thị đang tải vô hạn.

## Kết quả kiểm thử

| Kiểm tra | Kết quả |
|---|---|
| Test frontend hiện có | 13/13 qua |
| Test backend, dữ liệu giỏ và API client | 17 qua; 2 bài SQL không tự chạy khi thiếu cờ môi trường |
| SQL tài khoản chạy riêng | 4 nhóm kiểm tra qua (5 mục theo Node test gồm bài cha); database tạm đã được xóa |
| Browser tài khoản/giỏ | 9/9 qua |
| Browser hồi quy catalog phần 2 | 9/9 qua |
| Browser hồi quy có sẵn | Qua với API giả lập, gồm đăng nhập, quản trị và giỏ/COD |
| Build frontend/backend và diff whitespace | Qua; frontend còn cảnh báo bundle lớn hơn 500 kB |
| Công cụ Máy tính, giao diện thật | Xem form đăng ký/đăng nhập; thêm hàng, sửa 1 → 2, xóa về giỏ trống; thử lại khi API được khởi động |

Bài SQL tạo database `LittleGemAuthTest_<ngẫu nhiên>` và SQL login riêng; áp dụng schema/migration và role ứng dụng thực, sau đó xóa database/login thử. Không khóa/sửa tài khoản thật và không tạo đơn trên database cửa hàng.

SQL đã kiểm tra validation đăng ký, email trùng/khác hoa thường, ép role khách hàng dù request gửi role khác, hash mật khẩu, sai mật khẩu, cookie HttpOnly/SameSite/path, thu hồi phiên khi đăng xuất/khóa/đổi mật khẩu, chặn đăng nhập khi khóa và yêu cầu đăng nhập mới sau mở khóa.

Giới hạn: giỏ vẫn được lưu theo trình duyệt, dùng chung giữa các tài khoản trong cùng trình duyệt; không phải giỏ đồng bộ tài khoản qua nhiều thiết bị. Thêm vào giỏ không giữ hàng. Bộ SQL nghiệp vụ COD tổng thể chưa được chạy trong phần 3; việc tạo đơn/tồn kho là phạm vi phần 4. Không coi các kiểm tra này là nghiệm thu toàn bộ bảo mật hoặc các phần 4–8.

## Chạy lại

Từ `little-gem/`:

```sh
npm test
npm run build
npm test --prefix server
npm run build --prefix server
```

Browser fixture không ghi dữ liệu SQL. Terminal thứ nhất:

```sh
VITE_PRODUCTS_API_BASE_URL= npm run dev -- --host 127.0.0.1 --port 5180 --strictPort
```

Terminal thứ hai (cần Chromium Playwright đã cài):

```sh
npm run test:account-cart:browser --prefix server
npm run test:catalog:browser --prefix server
```

Nếu dùng Chrome trên Mac:

```sh
CHROMIUM_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' npm run test:account-cart:browser --prefix server
```

Đổi URL bằng `UI_BASE_URL` nếu không dùng cổng 5180. Test SQL cần kết nối SQL thử nghiệm với quyền tạo database/login; cung cấp `TEST_SQL_PASSWORD` qua môi trường an toàn, không ghi mật khẩu vào Git:

```sh
RUN_SQL_TESTS=true TEST_SQL_HOST=127.0.0.1 TEST_SQL_PORT=1434 npm run test:auth:sql --prefix server
```

Không đặt `DB_NAME` thành database cửa hàng cho test này; test tự tạo và cấu hình database tạm. Lệnh không chạy SQL nếu thiếu `RUN_SQL_TESTS=true`.
