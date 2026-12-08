# Little Gem — Bản sửa tương tác Page 2

## Chạy thử

Giải nén ZIP, mở Terminal trong thư mục `little-gem` (nơi có `package.json`).
Dùng Node.js 22.12 trở lên, rồi chạy:

```sh
npm ci
npm run dev
```

Mở địa chỉ Local do Vite in trong Terminal, thường là `http://localhost:5173`.
Không mở trực tiếp `index.html` bằng cách nhấp đúp.

Kiểm tra bản build:

```sh
npm run build
npm run preview
```

Khi triển khai lên hosting, cấu hình SPA fallback về `index.html` cho các đường dẫn
`/collections/*`, `/products/*`, `/account`. Asset base là `/` để tải lại một
đường dẫn con vẫn lấy đúng JS/CSS. Nếu chạy dưới subdirectory, phải cấu hình lại
base, đường dẫn asset và router tương ứng.

## Các lỗi đã sửa

| Khu vực | Thay đổi |
| --- | --- |
| Home: Bracelet hover | Tách điểm neo căn giữa khỏi phần thay đổi kích thước. Cả ba phân loại lớn lên từ cạnh dưới, giữ nguyên tâm ngang. Motion ease-out 0.2 giây. |
| Home: Best-selling / Just arrived | Tab thực sự đổi trạng thái, gọi bộ lọc collection và cập nhật URL đích của See more. Kích thước và màu chữ chuyển đổi. |
| Hai dải ảnh ngang | Dùng chung HorizontalScroller: kéo bằng chuột, cuộn bằng wheel/trackpad, vuốt chạm, phím trái/phải. Kéo ảnh không kích hoạt nhầm click mở ảnh. |
| See more | Bỏ stroke/viền ngoài màu nâu. |
| Product list 1 | Thay tab nằm ngang chồng lên thiết kế bằng một tiêu đề vàng, mũi tên và lựa chọn xổ xuống theo chiều dọc như Component 5. |
| Product list 2 | Bổ sung chuyển Necklace / Bracelet / Earrings, cập nhật URL và truy vấn dữ liệu theo category. |
| Mini product list | Portal ngoài artboard có transform; neo fixed theo viewport. OPEN đổi thành CLOSE; Show in main section nằm sát đáy viewport. Đóng và mở đều ease-out 0.3 giây. |
| Vị trí ảnh mini | Lúc đầu ở y=112 trong hệ tọa độ thiết kế, thấp hơn header 88. Sau đó kéo/cuộn dọc tự do, không clamp giới hạn trên/dưới; giữ offset khi đóng/mở. |
| Mini list khi focus | Dùng overflow:clip thay vì hidden để browser không tự cuộn khung fixed khi focus nút dưới cùng. Quy đổi tọa độ drag theo scale của artboard. |
| Product background | Khôi phục gradient trong suốt → #fffefb; khung gradient y=336, cao 705, stop cuối 88.462%, tên sản phẩm ở phía trên gradient. |
| Product Story short | Bỏ blur trên toàn bộ khối; chỉ blur 20 px cuối vùng hiển thị, tương ứng dòng cuối. |
| Product Story full | Nội dung nằm trong luồng bố cục bình thường; gallery/footer tự dịch xuống khi mở và dịch lên khi thu gọn. Không dùng vùng cuộn riêng cho story. |
| Chiều cao trang | ResizeObserver đo chiều cao thực tế và cập nhật khoảng trống bên ngoài artboard theo tỷ lệ. Không khóa chiều cao Product detail ở 2134 px. |
| Xem ảnh toàn màn hình | Dialog nằm ngoài artboard scaled, phủ viewport; đóng bằng nút, nền hoặc Escape; trả focus lại ảnh đã mở. |

Page 1 đăng nhập/đăng ký/khôi phục mật khẩu giữ nguyên source. Yêu cầu gọi
“Product detail 1” về bộ chọn Best-selling/Just arrived được áp dụng tại
**Product list 1**, là màn hình chứa Component 5 trong Figma.

## Cấu trúc source

- `src/page2/Chrome.tsx`: header/footer chung, dùng asset Figma đã có.
- `Home.tsx`: phân loại hover và collection tabs.
- `CategorySelector.tsx`: bộ chọn dùng chung, mở bằng click, hỗ trợ Escape/phím mũi tên và click ngoài.
- `ProductListing.tsx`, `ProductCard.tsx`: lưới/card tái sử dụng cho hai danh sách.
- `HorizontalScroller.tsx`: kéo/cuộn ngang, tính khoảng kéo theo scale, chặn click sau drag.
- `MiniProductList.tsx`: panel cố định và dải ảnh dọc dùng Motion.
- `ProductStory.tsx`, `ProductGallery.tsx`: bố cục nội dung linh hoạt và gallery/lightbox.
- `Page2App.tsx`: route, back/forward và đo kích thước.
- `product-data.ts`, `useProducts.ts`: mock/API adapter và hủy cập nhật từ request cũ khi đổi bộ lọc.
- `page2.css`: style cho phần tương tác; `figma.css` giữ các giá trị layout từ Figma.

## Dữ liệu minh họa và kết nối API

Hiện vẫn chưa có database. Các danh mục dùng ảnh minh họa lặp lại từ Figma;
đổi danh mục không có nghĩa là đã có bộ ảnh sản phẩm thật khác nhau.
Chỉ card Cháng Qīng trong Product list 1 mở được detail trong chế độ mock.
Các ảnh mini hiện là fixture độc lập; chọn chúng không tạo trang detail giả.
Show in main section đưa người xem về phần chính đầu trang.

Sau khi có backend, đặt `VITE_PRODUCTS_API_BASE_URL` trong `.env`, rồi khởi động
lại Vite (hoặc build lại khi deploy). Không đưa thông tin truy cập database hay
secret vào biến `VITE_*` vì biến này được gửi xuống trình duyệt.

API contract:

- `GET /products?collection=bestSelling` hoặc `collection=justArrived`
- `GET /products?category=necklace|bracelet|earrings`
- `GET /products` cho mini list
- `GET /products/:slug` cho chi tiết

Các API list trả mảng Product, API detail trả Product hoặc null. Schema là
interface `Product` trong `product-data.ts`. Backend cần xử lý bộ lọc và quyền
truy cập; frontend không truy cập trực tiếp database.

`mainPic` là ảnh tách nền cho hero/mini list. `cardPic` là trường tùy chọn cho
ảnh card tổng hợp trong bản Figma; thiếu trường này sẽ dùng mainPic. `badge` là
nhãn khuyến mại tùy chọn để giữ nội dung demo đúng Figma. Story nhận mảng đoạn
`heading`, `body`, có thể thêm `runs` để giữ chữ đậm/nghiêng. Bộ dữ liệu mock đã
chuyển toàn bộ nội dung story gốc sang model, không dùng bản tóm tắt ngắn.
Khi bật API, card/mini dùng slug của sản phẩm trả về để điều hướng.

## Kiểm chứng

- `npm run build`: TypeScript và Vite build thành công.
- `npm test`: 13 test sẵn có của prototype Page 1 đạt. Đây không phải 13 test UI mới của Page 2.
- Kiểm tra tương tác thực tế bằng trình duyệt desktop, viewport 1363 × 936,
  vùng nội dung 1348 px sau khi trừ scrollbar; artboard thiết kế 1728 px được scale.
- Bracelet trước/sau hover giữ cùng tâm ngang và cạnh đáy; kích thước đổi từ 163.012 × 223 thành 250 × 342 trong tọa độ thiết kế.
- Home kéo ngang được; tab đổi aria-selected và URL See more mang collection đang chọn.
- Product list 1 đổi Best-selling/Just arrived, lưới phản ánh bộ lọc. Product list 2 đổi sang Earrings cập nhật cả URL và ID fixture theo category.
- Gallery kéo đến ảnh cuối không mở nhầm dialog; click mở được dialog và Escape đóng được.
- Product Story short/full: chiều cao artboard đo được lần lượt 2135 / 2563 px,
  gallery luôn nằm dưới story; thu gọn trở về 2135 px. Chênh 1 px so với chiều cao frame gốc do chiều cao footer được tính theo layout/font trình duyệt.
- Mini list giữ nguyên tọa độ nút khi cuộn trang và mở story. Sau bấm Show in main section,
  scrollY về 0; mini design top=0; ảnh đầu top≈87.37 px, header bottom≈68.65 px;
  nút dưới cùng bottom≈935.99 px trong viewport cao 936 px.
- Không có ảnh hỏng ở các màn hình đã kiểm tra.

### Giới hạn được ghi rõ

- Chưa kiểm thử backend thật hoặc thiết bị cảm ứng thật. Bản hiện tại giữ cách scale
  artboard desktop, chưa phải một thiết kế mobile riêng.
- Chuyển tab Home dùng ease-out 0.3 giây để mô phỏng yêu cầu bổ sung; dữ liệu Figma
  đã đọc không có thông số riêng cho chuyển tab này.
- Hover mini giữ duration GENTLE 1.0220937728881836 giây, mô phỏng bằng spring Motion
  với bounce 0.2. Đây là phép mô phỏng; chưa xác nhận được đầy đủ thông số spring
  vật lý của preset GENTLE từ Figma. Đóng/mở panel dùng đúng ease-out 0.3 giây.
- Các giới hạn chức năng của prototype cũ ngoài danh sách lỗi (ví dụ tìm kiếm,
  thanh toán và đường dẫn footer) không thuộc bản sửa này.
