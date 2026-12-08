# Page 1 — Flow 2 và Header

Cập nhật 08/12/2026. Bản này chứa đầy đủ mã nguồn Page 1–3, bao gồm các liên kết từ Page 2 sang Cart đã bổ sung trước đó.

## Chạy

Node.js 22.12 trở lên. Trong thư mục little-gem:

```sh
npm ci
npm run dev
```

- Flow 2: http://localhost:5173/account/profile
- Flow 1 giữ nguyên: http://localhost:5173/account
- Home: http://localhost:5173/
- Xem riêng một frame, dừng tự chuyển: `/account?flow=2&frame=2125:419&review=1`.

## Phạm vi

Chỉ đọc và tái tạo 6 frame thuộc Flow 2 của Page 1. Không đọc lại thiết kế/animation Flow 1. Header mới từ component Figma `170:84` được gắn vào lớp ngoài dùng chung của toàn bộ 29 frame Page 1. Không sửa file Figma.

| Frame | ID | Hành vi |
| --- | --- | --- |
| profile — điểm bắt đầu Flow 2 | 2106:628 | Edit information → change info - fade; Add new address → add address - fade |
| change info - fade | 2125:419 | Chờ 800 ms rồi tới change info |
| change info | 2106:645 | Save hoặc Cancel → profile - allfade |
| add address - fade | 2125:456 | Chờ 800 ms rồi tới add address |
| add address | 2125:291 | Add new address hoặc Cancel → profile - allfade |
| profile - allfade | 2125:557 | Chờ 800 ms rồi về profile |

Mỗi chuyển cảnh Smart Animate dùng Ease Out, 300 ms. Các frame có cùng hình cuộn giấy, vị trí và kích thước; khác biệt ở opacity nội dung nên code giữ cuộn giấy đứng yên và nội suy opacity các lớp nội dung. After Delay chỉ bắt đầu sau khi animation trước hoàn tất. Chặn bấm lặp trong khi chuyển; hủy animation/timer khi rời trang hoặc dùng Back. `review=1` dừng After Delay phục vụ kiểm tra. Người bật reduced motion được bỏ chuyển động, giữ thời gian chờ.

Ảnh đại diện ở Edit information có hover: pic → pic edit, Ease Out 200 ms. Checkbox địa chỉ mặc định đổi trạng thái tức thời. MCP không trả về track keyframe Motion cho frame bắt đầu; animation triển khai theo dữ liệu prototype đã đọc, không tự thêm chuyển động.

## Header và điều hướng

Header ở đỉnh canvas 1728 × 1117, cùng tỷ lệ thu nhỏ với màn hình, không di chuyển/ẩn theo animation nội dung.

- Túi hàng → `/cart`, giữ On Click/Navigate và transition null.
- Logo → `/`, giữ liên kết Home đã có trong các instance Page 2.
- Account → `/account`, giữ đường vào Flow 1 hiện có.
- Search chưa có đích prototype. Biểu tượng order mới có destinationId null. Hai biểu tượng vẫn hiển thị, không tự gán trang đích.

## Kiến trúc

- `src/account/Flow2.tsx`: frame graph, timer và điều khiển animation.
- `Profile.tsx`, `ChangeInfo.tsx`, `AddAddress.tsx`: các lớp giao diện từ Figma, DOM thật.
- `PicProfile.tsx`: component ảnh đại diện và hover.
- `Header.tsx`, `AccountHeader.tsx`: header dùng chung Page 1, liên kết bàn phím/chuột.
- `generated.css`: style chuyển từ kết quả Figma sang CSS, phạm vi `.account-design`.
- `account.css`: lớp nền cuộn giấy ổn định, lớp nội dung và Header.
- `public/assets/account`: assets tải trực tiếp từ Figma. Không dùng ảnh chụp toàn frame làm nền.
- `App.tsx`: phân tuyến Flow 1 / Flow 2 / storefront, theo dõi Back và navigation.
- `components/PrototypeScene.tsx`: chỉ thêm AccountHeader; giữ nguyên logic animation Flow 1.

## Giới hạn dữ liệu

Đây là giao diện/prototype. Trường form cho nhập thử và giữ trong phiên component; Save/Add chạy liên kết prototype, chưa lưu database hoặc đồng bộ dữ liệu lên Profile. Chưa có API đổi ảnh. City/District cho nhập thử với nội dung Figma, chưa tự tạo danh sách địa phương không có trong thiết kế. Dữ liệu mẫu và hình caro của ảnh đại diện giữ nguyên từ Figma.

## Kiểm tra

- Build TypeScript + Vite thành công.
- 13/13 bài kiểm tra Flow 1 có sẵn đạt.
- Chụp và kiểm tra cả 6 frame Flow 2 tại desktop 1728 × 1117; đối chiếu bố cục/ảnh/font với kết quả Figma. Header là phần bổ sung theo yêu cầu.
- 19 assets tham chiếu đều tồn tại, có dữ liệu; không ảnh hỏng trên trình duyệt.
- Playwright/Chromium: Profile → Edit → Save → Profile và Profile → Address → Cancel → Profile; kiểm tra frame trung gian, After Delay 800 ms + animation 300 ms, hover, nhập tên, checkbox, rời trang trong khi chuyển không bị timer kéo trở lại.
- Header → Cart, Back và Header → Home trên đủ 29 frame Page 1 đạt; không lỗi JavaScript.

## Cập nhật Checkout và Header — 08/12/2026

Confirm purchase lấy phương thức thanh toán đang chọn: Card/PayPal tới `/payment`, Cash on delivery tới `/order-confirmation`. Cả href của liên kết và xử lý click đều theo lựa chọn.

Các trang Page 2, Cart, Checkout, Online payment và Order confirmation dùng lại AccountHeader của Page 1. Giữ số lượng giỏ minh họa ở các trang thanh toán là 2; các trang khác là 0. Giữ nguyên các liên kết đã có; không tự gán đích cho Search/Order.

Đã kiểm tra hai nhánh thanh toán, đổi cash → card, Enter, Back; đối chiếu kích thước và tọa độ sáu assets Header với Page 1 trên 11 route và kiểm tra Home/Cart. Không có lỗi JavaScript.
