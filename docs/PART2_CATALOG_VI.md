# Phần 2 — danh sách, bộ lọc và chi tiết sản phẩm

Hoàn thiện ngày 10/12/2026 trong ứng dụng `little-gem/`. Không thay dữ liệu cửa hàng hoặc nghiệp vụ đặt đơn.

## Hành vi đã hoàn thiện

- Danh mục và bộ sưu tập vẫn dùng bộ chọn hiện có. Bộ chọn **Mệnh** mới gồm tất cả, Kim, Mộc, Thủy, Hỏa, Thổ; kết hợp với danh mục hoặc bộ sưu tập đang mở.
- Ví dụ: `/collections/bracelet?element=thuy` và `/collections/featured?collection=justArrived&element=kim`. Reload và Back khôi phục bộ lọc; đổi danh mục/bộ sưu tập giữ mệnh.
- Mỗi lần hiển thị 12 sản phẩm, “Show more” thêm 12; đổi lọc đặt lại giới hạn. Chỉ hiện nút khi còn sản phẩm chưa hiển thị. Đây là chia trang hiển thị phía frontend; API hiện vẫn trả toàn bộ kết quả khớp.
- Danh sách/trang chủ có thông báo tải, trống và lỗi kèm thử lại. API lỗi ở chi tiết không còn bị báo nhầm là không tồn tại; 404 có đường về trang chủ.
- Chi tiết có tên, ảnh, chất liệu, giá VND, mô tả, tồn kho; nút mua bị vô hiệu hóa khi hết hàng. Nếu chưa nhập mô tả thì hiển thị thông báo rõ; không tạo nội dung thay cho chủ cửa hàng. Không hiển thị vùng ảnh chi tiết rỗng.
- Bố cục chi tiết tự tăng chiều cao theo tên/chất liệu dài; giá bán và giá gốc không chồng nhau. Giữ phong cách và cơ chế thu phóng artboard hiện có.
- Lần đầu mở danh sách nhỏ trên trang chi tiết, ứng dụng tải danh mục công khai qua `/api/products`. Sản phẩm được gợi ý nếu **cùng mệnh**, **cùng phân loại** hoặc **trùng ít nhất hai từ khóa chất liệu khác nhau**. Danh sách giữ thứ tự của cửa hàng, bỏ qua sản phẩm đang xem và chỉ hiển thị mỗi sản phẩm một lần.
- Khi đối chiếu chất liệu, ứng dụng so sánh nguyên từ, bỏ qua dấu tiếng Việt, chữ hoa thường và từ nối như “và”, “với”, “kết hợp”. “Ngọc trai và gỗ hương” khớp với “ngọc hoà điền và gỗ mộc” nhờ hai từ “ngọc” và “gỗ”.
- Nút “Xem ở phần chính” mở cùng danh sách tại `/recommendations?from=<slug>`. Khách có thể lọc thêm theo mệnh, tải lại trang hoặc dùng nút quay lại. Bộ lọc danh mục và bộ sưu tập vẫn hoạt động như trước.

## API

`GET /api/products` nhận `category`, `collection`, `element` tùy chọn và kết hợp bằng AND. `element` chỉ nhận `kim`, `moc`, `thuy`, `hoa`, `tho`; giá trị sai hoặc lặp trả 400. Truy vấn dùng tham số `@element` trên cột `elementCode` đã có trong view, không cần migration mới.

`GET /api/products/:slug` tiếp tục trả 404 nếu không có sản phẩm công khai. Quy tắc chỉ công khai sản phẩm active bằng VND có đủ ảnh chính được giữ nguyên.

## Kết quả kiểm thử

| Kiểm tra | Kết quả |
|---|---|
| Frontend `npm test` | 13/13 qua |
| Backend `npm test --prefix server` | 9 qua; 1 test tích hợp SQL bỏ qua theo cờ cấu hình hiện có |
| Build frontend/backend | Qua; Vite còn cảnh báo bundle lớn hơn 500 kB |
| Browser catalog với API giả lập | 9/9 qua; không có lỗi JavaScript `pageerror` |
| Browser hồi quy có sẵn | Qua: chi tiết VND, giỏ/COD giả lập, đăng nhập và chặn quản trị |
| API thật, chỉ đọc | 72 tổ hợp bộ lọc; chi tiết 1 sản phẩm; tham số sai 400 và slug thiếu 404 đều qua |
| UI qua API thật | Mở danh sách, chi tiết và lọc rỗng; ảnh tải được, không có lỗi JavaScript |
| Kiểm tra trực quan | Đã xem ảnh chụp danh sách, chi tiết, tên/chất liệu dài và giá VND |

Các lỗi bộ lọc, thiếu tồn kho, lỗi tải và tên dài đã có test tái hiện trước khi sửa. Bộ fixture có 15 sản phẩm để kiểm tra “Show more”, mệnh, bộ sưu tập, hết hàng và cuộn danh sách nhỏ. API thật lúc kiểm tra chỉ có một sản phẩm đang công khai; không dùng kết quả này để khẳng định đã kiểm thử mọi trạng thái dữ liệu SQL. Bộ tích hợp SQL tạo database riêng chưa chạy vì chưa cấu hình môi trường thử nghiệm riêng. Không coi kiểm tra phần 2 là nghiệm thu mobile hoặc các phần 3–8.

## Chạy lại

Từ thư mục ứng dụng `little-gem/`:

```sh
npm test
npm run build
npm test --prefix server
npm run build --prefix server
```

Browser fixture không cần database. Terminal thứ nhất dùng biến rỗng để xác nhận `/api` mặc định hoạt động:

```sh
VITE_PRODUCTS_API_BASE_URL= npm run dev -- --host 127.0.0.1 --port 5180 --strictPort
```

Terminal thứ hai:

```sh
npm run test:catalog:browser --prefix server
```

Cần Chromium của Playwright đã cài; nếu dùng Chrome trên Mac:

```sh
CHROMIUM_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' npm run test:catalog:browser --prefix server
```

Đổi URL bằng `UI_BASE_URL` nếu cần. Kiểm tra API/SQL thật chỉ đọc (cần backend đang chạy và ít nhất một sản phẩm công khai):

```sh
npm run test:catalog:live --prefix server
```

Mặc định `http://127.0.0.1:3000/api`; đổi bằng `API_BASE_URL`. Bài kiểm tra này không tạo/sửa sản phẩm, đơn hoặc tài khoản.
