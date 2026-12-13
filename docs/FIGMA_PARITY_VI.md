> Cập nhật 12/12/2026: xem [các điều chỉnh giao diện khách hàng](UI_CUSTOMER_FIXES_VI.md). Đã thay vùng kiểm thử bằng 34 tỉnh/thành, đồng giá giao hàng 30.000đ; giao diện khách hàng dùng tiếng Việt.

# Đối chiếu giao diện Little Gem với Figma — 11/12/2026

Thiết kế gốc: [Little Gem](https://www.figma.com/design/VrUjYxvjL1T8BI4P25dqJx/little-gem--Copy-?node-id=0-1). Đối chiếu cấu trúc, ảnh thiết kế và liên kết prototype trên cả ba trang `0:1`, `151:94`, `2050:837`. Mã chạy thực tế nằm trong thư mục `little-gem/`.

## Tài khoản

| Thiết kế | Đường dẫn thật | Kết quả |
| --- | --- | --- |
| Login `1:4`, Signup `41:924` | `/login`, `/register` | Khôi phục giấy cuộn, trang sức, font, nút và biểu tượng gốc; đăng nhập/đăng ký qua API, xác nhận mật khẩu, ẩn/hiện mật khẩu, Remember me. |
| Profile `2106:628` | `/account`, `/account/profile` | Nút tài khoản mở hồ sơ khách đã đăng nhập; hiển thị thông tin và địa chỉ thật. Đổi mật khẩu là mục riêng. |
| Edit `2106:645`, avatar hover `2125:358` | `/account/edit` | Lưu họ tên, email, điện thoại, giới tính, ngày sinh; tải ảnh đại diện; hủy không lưu. |
| Add address `2125:291` | `/account/address` | Lưu địa chỉ, người nhận, điện thoại, chọn vùng giao hàng, đặt mặc định. Chỉ truy cập địa chỉ của chính tài khoản. |
| Forgot password `41:2044` | `/account/recovery` | Mở đúng màn hình Figma, có nút trở về. Gửi mã chưa khả dụng vì chưa có dịch vụ email. Không giả lập gửi mã hoặc đổi mật khẩu thành công. |

Hồ sơ dùng lại các component và tài nguyên Figma gốc; bổ sung người nhận/điện thoại ở địa chỉ để phục vụ đơn thật. Các màn hình mã khôi phục/mật khẩu mới/thành công vẫn có trong prototype, nhưng chưa mở thành luồng khôi phục thật. Đổi mật khẩu khi đã đăng nhập tại `/account/password` vẫn hoạt động.

## Giỏ hàng và thanh toán

| Thiết kế | Đường dẫn thật | Kết quả |
| --- | --- | --- |
| Cart `2028:616` | `/cart` | Danh sách hai cột và tóm tắt đơn theo Figma; tăng/giảm, bỏ sản phẩm, checkbox chọn từng món; tổng tiền chỉ tính món được chọn. |
| Checkout `2038:948` | `/checkout` | Đủ ba phần thông tin khách, giao hàng, thanh toán; lấy địa chỉ mặc định, chọn địa chỉ đã lưu hoặc nhập địa chỉ khác. Giữ dữ liệu nhập khi quay lại từ trang thanh toán hoặc tải lại. |
| Payment `2087:613`, variants `2094:1879` | `/payment`, `/payment/card`, `/payment/paypal` | Có giao diện Card và PayPal; hiển thị chưa khả dụng, khóa nhập thẻ và nút trả tiền. |
| Confirmation `2043:880` | `/order-confirmation?order=…` | Hiển thị đơn vừa được server xác nhận, tiền thật, địa chỉ, COD và trạng thái chưa thanh toán; có liên kết xem đơn và mua tiếp. |

Theo xác nhận của chủ cửa hàng: Card/PayPal và Express hiện đầy đủ nhưng **chưa khả dụng**. COD và Standard delivery hoạt động; phí do backend tính theo khu vực. API từ chối phương thức chưa hỗ trợ, không tự đổi yêu cầu thanh toán online thành COD. Khi đặt thành công chỉ trừ các món đã đặt khỏi giỏ.

## Các phần khác đã rà soát

- Home `130:94`, danh sách `244:115`, danh mục `280:1583`, chi tiết `246:485`: giữ các giao diện Figma và luồng dữ liệu sản phẩm hiện có; rà lại điều hướng, bộ lọc, gallery, câu chuyện sản phẩm, danh sách gợi ý và thêm vào giỏ.
- Header nối đến giỏ hàng, đơn hàng và tài khoản. Footer theo layout gốc; đơn vị tiền hiển thị VND cho cửa hàng Việt Nam.
- Prototype vẫn truy cập được bằng query `frame`/`prototype`; các nút lưu trong Flow 2 tiếp tục chuyển đúng frame.
- Google và Facebook hỗ trợ [OAuth trên máy local](OAUTH_LOCAL_VI.md) ở cả trang đăng nhập và đăng ký. Apple và dịch vụ chưa cấu hình hiện thông báo chưa khả dụng. Nhấn Đóng hoặc Esc để quay lại biểu mẫu, giữ nguyên dữ liệu đã nhập.
- Các nội dung footer như chính sách, FAQs, gift cards và liên kết mạng xã hội chưa có màn đích/nội dung thật trong Figma đã cung cấp. Giữ nội dung thiết kế; chưa tạo trang chính sách hoặc dịch vụ chưa được định nghĩa.

## Dữ liệu và kiểm chứng

Migration `little-gem-database/07_customer_profile.sql` bổ sung giới tính/ngày sinh và quyền ghi sổ địa chỉ. Đã áp dụng lên SQL local sau khi sao lưu `LittleGem_before_profile_20261211.bak` trong `/var/opt/mssql/data/` của container. Script có thể chạy lại; không tạo lại database.

- Frontend và backend build thành công; frontend còn cảnh báo bundle trên 500 kB.
- 13 kiểm thử prototype đạt.
- 20 kiểm thử backend thường đạt; hai bộ SQL được chạy riêng trên database thử nghiệm và đạt cả 7 kiểm thử (kể cả các ca con).
- 20 kiểm thử trình duyệt tài khoản/giỏ/checkout đạt: lưu và tải lại, lỗi lưu, địa chỉ mặc định, giới hạn tồn kho, chọn món, Card/PayPal/Express chưa khả dụng, mất phản hồi đặt hàng và gửi lại, thay đổi phí, lỗi lưu trữ trình duyệt.
- 18 kiểm thử trình duyệt danh mục và lịch sử đơn hàng đạt: lọc/phân trang, gallery/nội dung, lỗi tải, hủy đơn và cập nhật trạng thái khi dữ liệu thay đổi.
- SQL thật xác nhận cập nhật hồ sơ/ảnh đại diện, quyền sở hữu địa chỉ, một địa chỉ mặc định, cookie Remember me và hủy trạng thái xác minh khi đổi email. Các database kiểm thử được tạo riêng và xóa sau khi chạy.
- Đã xem ảnh màn hình desktop 1728px và mobile 390px; đã mở trang đang chạy bằng Chrome thật. Các kiểm thử UI dùng API fixture; kiểm thử SQL dùng API thật. Không thực hiện giao dịch thanh toán bên ngoài.

Giao diện desktop bám bố cục/tài nguyên Figma; các trường dữ liệu thật, nhãn chưa khả dụng và bố cục mobile là phần thích nghi của ứng dụng, không phải bản sao pixel tuyệt đối ở mọi kích thước.

## Nghiệm thu trên máy

Mở `http://127.0.0.1:5180`. Đăng nhập khách → bấm biểu tượng tài khoản → Edit information → lưu → Add new address → đặt mặc định. Thêm sản phẩm, mở giỏ → chọn món → checkout → kiểm tra địa chỉ, giao hàng và thanh toán → xác nhận COD → xem màn hình cảm ơn và đơn vừa tạo.
