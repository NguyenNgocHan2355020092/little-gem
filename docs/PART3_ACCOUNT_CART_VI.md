# Phần 3 — tài khoản và giỏ hàng

Khi đăng nhập trên nhiều thiết bị cùng kết nối đến một máy chủ Little Gem, khách dùng chung giỏ hàng của tài khoản. Xóa dữ liệu trình duyệt hoặc đăng xuất vẫn giữ giỏ trên SQL Server. Thêm vào giỏ không giữ hàng.

## Đồng bộ giỏ hàng

- Sau khi áp dụng [12_account_carts.sql](../little-gem-database/12_account_carts.sql), API đọc giỏ đang hoạt động trong `dbo.Carts` và các sản phẩm trong `dbo.CartItems`. Máy chủ xác định tài khoản từ phiên đăng nhập. Mã khách hàng trong yêu cầu ghi chỉ dùng để phát hiện trường hợp người dùng đã chuyển tài khoản.
- Khi mở trang, quay lại cửa sổ hoặc kết nối mạng trở lại, ứng dụng tải giỏ từ máy chủ. Khi trang đang hiển thị, ứng dụng kiểm tra mỗi 8 giây. Các tab cùng trình duyệt báo cho nhau khi có thay đổi. Tín hiệu không chứa thông tin giỏ.
- Lần đầu đăng nhập lại trên mỗi trình duyệt, hệ thống nhập các sản phẩm còn bán từ `little-gem-cart:<id>` của tài khoản đó. Nếu sản phẩm đã có trên máy chủ, giữ số lượng trên máy chủ. Chỉ dọn dữ liệu riêng cũ sau khi máy chủ xác nhận thành công.
- Nếu thiết bị khác đã sửa số lượng trước đó, thao tác sửa hoặc xóa với số lượng cũ bị từ chối và giỏ tự tải lại. Khi xác nhận đơn, máy chủ đối chiếu số lượng đã chọn một lần nữa. Tạo đơn thành công mới xóa các dòng đã mua. Gửi lại cùng yêu cầu không trừ lần nữa.

## Thay đổi

- API client giữ HTTP status để phân biệt 401 với lỗi dịch vụ/mạng, thông báo dễ hiểu cho mất kết nối và giới hạn thao tác 429.
- Form đăng ký/đăng nhập có trạng thái lỗi riêng; giữ thông báo đăng ký thành công sau chuyển trang, bỏ phản hồi muộn nếu người dùng đã rời form. Khi tải tài khoản lỗi, có nút thử lại thay vì giả định người dùng đã đăng xuất.
- Đăng xuất vẫn thành công khi đã hết phiên, bị khóa hoặc đăng xuất ở nơi khác. Server chỉ thu hồi token trong cookie của yêu cầu và xóa cookie; middleware CSRF/nguồn yêu cầu vẫn áp dụng.
- Giỏ và số lượng trên biểu tượng túi hàng được đọc theo ID tài khoản đã đăng nhập. Khách chưa đăng nhập thấy giỏ trống. Dữ liệu cũ ở khóa chung `little-gem-cart` không xác định được chủ sở hữu nên ứng dụng bỏ qua.
- Khi mở trang giỏ, mọi sản phẩm đều chưa được chọn. Chỉ các sản phẩm khách đánh dấu mới được tính tiền và gửi đi. Lựa chọn, bản nháp địa chỉ và yêu cầu đặt hàng đang chờ được tách theo tài khoản trong từng tab.
- Khi nhập dữ liệu cũ, ứng dụng bỏ dòng hỏng và gộp ID trùng. Nếu máy chủ không lưu được giỏ, ứng dụng báo lỗi và cho phép thử lại.
- Thêm từ thẻ sản phẩm hoặc trang chi tiết tính cả lượng có sẵn trong giỏ, chặn vượt tồn kho đang hiển thị hoặc giới hạn 999. Đây là hỗ trợ UX; backend vẫn là nơi quyết định tồn kho/giá khi đặt hàng.
- Ô số lượng cho phép xóa và nhập lại, lưu khi rời ô hoặc Enter. Từ chối số không nguyên, ngoài 1–999 hoặc vượt tồn kho; giữ lại lượng đã lưu khi nhập sai. Có thể bỏ sản phẩm đã hết/ngừng bán.
- Giỏ đồng bộ sự kiện trong cùng tab và giữa các tab; không cho tiếp tục từ trang giỏ khi có sản phẩm không hợp lệ.
- Trang giỏ tải danh sách sản phẩm và dữ liệu giỏ. Phí giao hàng được tải khi vào checkout. Lỗi tải có nút “Tải lại giỏ hàng” thay vì hiển thị đang tải vô hạn.

## Kiểm thử đồng bộ

Bài SQL tạo cơ sở dữ liệu và tài khoản SQL tạm, áp dụng quyền ứng dụng thực và dọn dữ liệu thử khi kết thúc. Bài kiểm tra hai phiên đăng nhập cùng tài khoản, hai tài khoản độc lập, các thao tác đồng thời, nhập dữ liệu cũ, lỗi lúc ghi đơn và gửi lại yêu cầu. Có thể bật thêm hai phiên Chrome độc lập để kiểm tra thêm, sửa và xóa trên giao diện.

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
npm run build
cd server
RUN_SQL_TESTS=true RUN_CART_BROWSER=true TEST_SQL_PORT=1434 node --import tsx --test tests/integration.test.ts
```

Không đặt `DB_NAME` thành database cửa hàng cho test này; test tự tạo và cấu hình database tạm. Lệnh không chạy SQL nếu thiếu `RUN_SQL_TESTS=true`.
