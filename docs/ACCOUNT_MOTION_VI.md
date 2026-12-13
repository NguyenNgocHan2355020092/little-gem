# Chuyển cảnh tài khoản

Nguồn: Page 1 của [Figma Little Gem](https://www.figma.com/design/VrUjYxvjL1T8BI4P25dqJx/little-gem--Copy-?node-id=0-1).

Các đường dẫn thật `/login`, `/register`, `/account/recovery`, `/account/profile`, `/account/edit`, `/account/address`, `/account/password` dùng chung `AccountScene`. Giấy và hai trục cuộn được giữ nguyên trong DOM khi tải trang mới; các biểu mẫu vẫn gọi API hiện có.

- Đăng nhập ↔ đăng ký: ẩn nội dung 0,3 giây; chờ 0,3 giây; đóng 0,8 giây; chờ 0,8 giây; mở 0,8 giây; chờ 0,8 giây; hiện nội dung 0,3 giây. Giấy đóng ở giữa, rộng 222 px, theo các frame `41:368` và `41:1480`.
- Đăng nhập ↔ khôi phục: cuộn về bên phải, đóng/mở 1 giây, theo `48:2624` và `50:3547`. Trở về từ khôi phục chờ 0,8 giây sau khi ẩn nội dung.
- Các bước khôi phục: giữ giấy mở, ẩn 0,3 giây, chờ 0,8 giây, hiện 0,3 giây.
- Hồ sơ ↔ sửa thông tin/thêm địa chỉ/đổi mật khẩu: cuộn giấy đóng ở giữa và mở lại như luồng đăng nhập/đăng ký. Đây là yêu cầu bổ sung của người dùng so với hiệu ứng fade của Flow 2 trong Figma.
- Tải trực tiếp một đường dẫn: hiện nội dung sau khi dữ liệu sẵn sàng. Khôi phục có ba màn nhập riêng: email → mã xác nhận (`48:3203`) → mật khẩu mới và xác nhận (`48:3318`), sau đó là màn thành công. Mã được kiểm tra bằng API trước khi mở màn mật khẩu. Sáu ô số dùng vị trí từng đường gạch trong SVG gốc, hỗ trợ gõ, dán, tự điền và bàn phím; không hiển thị mã gợi ý.
- Đổi mật khẩu trong hồ sơ yêu cầu xác nhận mật khẩu mới. Hai mật khẩu không khớp sẽ hiện lỗi và không gửi yêu cầu đổi mật khẩu.
- Khi đang chuyển, nội dung là `inert` và ẩn khỏi cây accessibility. Sau chuyển, tiêu điểm đặt vào tiêu đề. Back/Forward hủy chuyển động và bộ đếm cũ.
- `prefers-reduced-motion` bỏ chuyển động và thời gian chờ, kể cả khi đổi cài đặt lúc trang đang mở. Dưới 768 px giữ bố cục biểu mẫu dọc hiện có và chuyển độ mờ; cuộn giấy trang trí vẫn được ẩn như bố cục mobile trước đó.

Kiểm tra:

```sh
npm test
npm run build
cd server
node --test tests/account-motion-browser.mjs
node --test --test-name-pattern='Figma login and registration|account opens profile' tests/figma-flows-browser.mjs
```

Browser tests dùng API giả lập để kiểm tra giao diện, không thay đổi tài khoản hay mật khẩu thật. Chúng kiểm tra hình học giấy đóng/mở, các bước khôi phục, lịch sử trình duyệt, tiêu điểm, nội dung ẩn không nhận thao tác, hồ sơ và các chiều rộng 320/768/1024/1440 px.
