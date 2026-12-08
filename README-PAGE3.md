# little gem — Page 3 (cập nhật 08/12/2026)

Bản giao diện React + Vite, bổ sung vào mã nguồn Page 1 và Page 2 hiện có. Thiết kế nguồn: https://www.figma.com/design/VrUjYxvjL1T8BI4P25dqJx/little-gem--Copy-?node-id=2050-837

## Chạy thử

Dùng Node.js 22.12 trở lên. Mở terminal trong thư mục `little-gem`:

```sh
npm ci
npm run dev
```

Mở `http://localhost:5173/cart`. Các trang cũ giữ đường dẫn hiện có. Biểu tượng túi hàng trên header của Home, Product list 1, Product list 2 và Product detail mở Cart. Page 3 cũng có thể mở trực tiếp theo bảng dưới.

| Đường dẫn | Frame/Component Figma | Kích thước đối chiếu |
| --- | --- | --- |
| /cart | 2028:616 | 1728 × 1470 |
| /checkout | 2038:948 | 1728 × 1720 |
| /payment | 2087:613 | 1728 × 1470 |
| /order-confirmation | 2043:880 | 1728 × 1720 |
| /payment/card | 2094:1877 | 820 × 733 |
| /payment/paypal | 2094:1878 | 820 × 733 |

## Cấu trúc mã nguồn

- `src/page3/StorefrontRouter.tsx`: chọn Page 2/Page 3 theo URL; App.tsx dùng router này thay import Page2App trực tiếp.
- `src/page3/Page3App.tsx`: ánh xạ liên kết prototype, lựa chọn giỏ hàng, kích thước desktop và thu nhỏ theo chiều rộng màn hình.
- `CartPage`, `CheckoutPage`, `OnlinePaymentPage`, `ConfirmationPage`: bốn trang độc lập, DOM thật từ các layer thiết kế.
- `PaymentForm`: component dùng chung cho Card và PayPal.
- `Chrome`: header/footer dùng chung.
- `TextField`: trường nhập nội dung; `PrototypeState`: lựa chọn giao hàng/thanh toán trong phiên Page 3.
- `figma.css`: style có phạm vi `.page3` để hạn chế ảnh hưởng trang cũ. `page3.css`: font và trạng thái tương tác.
- `public/assets/page3`: hình sản phẩm và SVG tải trực tiếp từ Figma. Không dùng ảnh toàn Frame làm nền.
- `public/assets/fonts`: font cục bộ kèm giấy phép; Montserrat variable và Inter italic được bổ sung từ Google Fonts.

## Luồng đã nối

Cart Purchase → Checkout. Checkout Confirm: Card/PayPal → Online payment; Cash on delivery → Confirmation; Back → Cart. Confirmation Review → Checkout. Hai form Card/PayPal đổi qua lại bằng nút chọn; Pay/Continue → Confirmation; Back → Checkout.

Checkout cho chọn Standard/Express và Card/Cash; lựa chọn được giữ khi chuyển giữa các trang Page 3. Các ô thông tin nhập được. Chưa có lưu form lâu dài, validation nghiệp vụ, API đơn hàng hoặc thanh toán thật.

## Những điểm giữ nguyên từ thiết kế

- Cập nhật theo yêu cầu 08/12/2026: Card/PayPal → Online payment (`/payment`); Cash on delivery → Confirmation.
- Online payment đã được cập nhật theo Figma mới: tóm tắt đơn bên trái, component Card/PayPal tại x=753, y=286, rộng 820, cao 733. Đổi Card ↔ PayPal ngay trong `/payment`, không chuyển sang trang form rời. Các route `/payment/card` và `/payment/paypal` vẫn được giữ để xem component riêng.
- Giá/tổng tiền là dữ liệu minh họa nguyên bản, có khác biệt giữa các frame (Cart 178, Checkout 176, Online payment 190). Chọn phương thức chưa tính lại tổng; chưa gắn database.
- Không tự thêm duration/easing: dữ liệu transition tương ứng không cung cấp giá trị; Motion chưa xác định được.
- Ưu tiên desktop gốc. Màn hình nhỏ thu tỷ lệ toàn bố cục, chưa có thiết kế mobile riêng.
- Nền xám ở hai route form là nền trình bày theo ảnh xuất Figma, không phải trang checkout mới.

## Kiểm tra bản cập nhật ngày 08/12/2026

- `npm run build`: TypeScript và Vite thành công.
- `npm test`: 13/13 kiểm tra có sẵn thành công.
- Chromium/Playwright: chụp đủ sáu route ở kích thước trong bảng, đợi font và ảnh tải xong. Không có ảnh hỏng, lỗi JavaScript hoặc tràn ngang tại các kích thước gốc.
- Đối chiếu ảnh chụp với ảnh xuất Figma: đã kiểm tra bố cục tổng thể, vị trí khối, ảnh sản phẩm, header/footer và hai form; chỉnh nền preview form. Chưa khẳng định khớp tuyệt đối từng pixel vì rasterization chữ có thể khác.
- Kiểm tra trình duyệt tự động: chọn sản phẩm, nhập trường checkout/card, đổi giao hàng và thanh toán, Purchase/Confirm/Review/Back, đổi Card ↔ PayPal và gửi hai form đều thành công.

Ảnh đối chiếu chỉ phục vụ kiểm tra, không được đưa vào tài nguyên giao diện.

## Cập nhật liên kết Page 2 → Cart

Đọc lại prototype Figma ngày 07/12/2026: các hotspot Shopping bag `165:114`, `I273:1017;165:114`, `I280:1779;165:114`, `I273:1423;165:114` đều On Click → Navigate → Cart `2028:616`, transition null. Header dùng chung trong `src/page2/Chrome.tsx` đã đổi vùng Shopping bag thành liên kết `/cart`, dùng router hiện có và hỗ trợ Enter, mở tab mới. Không đổi layout, icon hoặc nút Add to cart.

Kiểm tra Chromium: click, Enter và Back trên Home, hai bộ sưu tập featured, ba danh mục và chi tiết chang-qing đều đạt (7 route). Không có lỗi JavaScript. Build TypeScript/Vite đạt.

## Phạm vi đối chiếu Figma mới nhất

Page 3 `2050:837` hiện chứa Checkout `2038:948`, Online payment `2087:613`, Order confirmation `2043:880` và component online payment `2094:1879`. Không dựng hai frame palette. Cart giữ nguyên route và nội dung từ bản trước vì hiện không nằm trong Page 3.

Đã đọc lại cả bốn node, cập nhật bố cục, nội dung, hình sản phẩm, footer, đường phân cách, căn tổng tiền và input. Dùng `updated.css` với phạm vi `.page3`; assets mới nằm trong `public/assets/page3-update`. Header tiếp tục dùng chung với Page 1 theo yêu cầu trước.

Ở Figma, Confirm purchase vẫn có liên kết trực tiếp đến Order confirmation và Back to cart có đích null; code tiếp tục ưu tiên yêu cầu đã chốt của bạn: Card/PayPal → Online payment, Cash → Order confirmation, Back to cart → Cart. Không tự bổ sung hiệu ứng khi transition null.

### Chạy thử trước khi đóng gói

- TypeScript và Vite build: đạt.
- 13/13 bài kiểm tra hiện có: đạt.
- Chụp và kiểm tra sáu route desktop; không có ảnh lỗi hoặc lỗi JavaScript. Đối chiếu ba trang chính và form với hình Figma.
- Checkout → Card → Pay → Confirmation: đạt.
- Đổi Card → PayPal → Card tại `/payment`, không rời trang: đạt.
- Checkout → PayPal → Continue → Confirmation: đạt.
- Cash on delivery → Confirmation: đạt; hiển thị phương thức Cash.
- Review checkout, Back to checkout và Back to cart: đạt.
- Nhập thông tin giao hàng/thẻ và chọn Express: đạt.
- Hai nhánh Confirm, đổi Cash → Card, thao tác Enter và Back: đạt.
- Kiểm tra Header, sáu asset Header và liên kết Home/Cart trên 11 route: đạt.

Thanh toán vẫn là prototype giao diện, không gọi cổng thanh toán hay gửi dữ liệu thẻ. Tổng tiền mẫu được giữ theo từng frame; chưa có tính giá hoặc dữ liệu đơn hàng thật.
