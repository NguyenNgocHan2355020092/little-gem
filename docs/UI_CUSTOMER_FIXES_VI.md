# Điều chỉnh giao diện khách hàng — 12/12/2026

Mã chạy thực tế: thư mục `little-gem/`. Đối chiếu các frame Figma giỏ hàng `2028:616`, đặt hàng `2038:948`, hồ sơ `2106:628` trong [thiết kế gốc](https://www.figma.com/design/VrUjYxvjL1T8BI4P25dqJx/little-gem--Copy-?node-id=2050-837).

- Header tài khoản và luồng mua hàng dùng cùng tỉ lệ khung 1728px như storefront, chiều cao thiết kế 66px. Mobile dùng bố cục riêng để giữ trường nhập và nút dễ thao tác.
- Bỏ thanh tên khách/tài khoản/đổi mật khẩu/đăng xuất dưới header. Đổi mật khẩu nằm cạnh chỉnh sửa thông tin; đăng xuất nằm dưới các địa chỉ trong khung hồ sơ. Nhiều địa chỉ có thể cuộn bên trong khung.
- Ảnh tải lên luôn cắt tròn, giữ tỉ lệ, dùng `object-fit: cover`. Header cập nhật ảnh sau tải lên và trở lại biểu tượng khi hết phiên/đăng xuất.
- SQL bổ sung 34 tỉnh/thành, giữ đồng giá 30.000đ. Vùng kiểm thử ngừng nhận địa chỉ mới; địa chỉ và đơn hàng cũ được giữ nguyên. Địa chỉ cũ dùng vùng kiểm thử cần chọn lại tỉnh/thành khi đặt hàng.
- Giỏ hàng, đặt hàng, thanh toán, danh sách/chi tiết đơn và xác nhận đơn thống nhất tỉ lệ. Mã đơn dài được tách khỏi tiêu đề để không phóng lớn cả trang. Xác nhận và chi tiết đơn dùng ảnh đã lưu trong đơn hàng.
- Nhãn khách hàng, thông báo, tên danh mục, mệnh, giảm giá, trợ năng và chân trang chuyển sang tiếng Việt. Tên thương hiệu và nội dung sản phẩm do người bán nhập được giữ nguyên.

## Dữ liệu địa phương

Nguồn: [Nghị quyết 202/2025/QH15 trên Cổng Thông tin điện tử Chính phủ](https://baochinhphu.vn/nghi-quyet-cua-quoc-hoi-ve-sap-xep-don-vi-hanh-chinh-cap-tinh-102250612191145158.htm).

Đã sao lưu SQL local tại `/var/opt/mssql/data/LittleGem_before_regions_20261212.bak`, sau đó áp dụng `little-gem-database/08_vietnam_shipping_regions.sql`. Có bản cùng nội dung ở thư mục database của dự án cha. Script chạy lại không thêm bản ghi trùng. API đã xác nhận 34 lựa chọn, cùng mức phí 30.000đ.

## Kiểm chứng

- Frontend và backend build thành công; cảnh báo bundle frontend lớn hơn 500 kB đã có từ trước.
- 13 kiểm thử prototype và 20 kiểm thử backend thường đạt. Hai bộ SQL tích hợp cần cấu hình riêng nên không chạy trong `npm test` mặc định; thay đổi vùng giao hàng được kiểm tra trực tiếp trên SQL local sau sao lưu.
- 39 kiểm thử trình duyệt về danh mục, tài khoản, giỏ hàng, đặt hàng và lịch sử đơn; bổ sung kiểm tra header tại 966/1280/1728px, avatar tròn và cập nhật header, vị trí nút tài khoản, ảnh xác nhận, không tràn ngang.
- Luồng có thay đổi dữ liệu dùng API fixture trong trình duyệt; không tạo đơn mua hàng thật. Đã xem ảnh desktop/mobile và kiểm tra giao diện đăng nhập trên Chrome thật.
