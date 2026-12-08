# Little Gem — Database SQL Server

Ngày thiết kế: 08/12/2026. Bản 1, dành cho SQL Server 2019 trở lên.

Đây là bộ script tạo database và thiết kế tích hợp; chưa phải backend đã nối vào website. Bộ script không sửa repository, không sửa Figma, không nhập dữ liệu mẫu của giao diện thành dữ liệu bán hàng thật, và chưa được chạy trên một SQL Server trong phiên làm việc này.

## 1. Yêu cầu đã chốt

- Một sản phẩm có một mã quản trị duy nhất, một lượng tồn kho, một phân loại và một mệnh; không có biến thể.
- Hai trường tên: tên hiển thị bắt buộc, phiên âm tùy chọn. Không có trường tên dịch.
- Phân loại: `necklace`, `bracelet`, `earrings`.
- Mệnh: Kim — jīn; Mộc — mù; Thủy — shuǐ; Hỏa — huǒ; Thổ — tǔ.
- Giá niêm yết trước giảm và giá sau giảm, dùng USD. Không giảm giá thì `SalePrice = NULL`.
- Bốn vai trò ảnh: `default`, `main`, `background`, `detail`.
- Best-selling và Just arrived là hai nhóm được chủ cửa hàng gắn thủ công, không phải thuộc tính bắt buộc của mọi sản phẩm. Một sản phẩm có 0, 1 hoặc 2 dòng trong `ProductCollections`.
- Mã sản phẩm có trong dữ liệu quản trị và snapshot nội bộ đơn hàng, không xuất hiện trong dữ liệu sản phẩm dành cho giao diện khách hàng.
- Có cấu trúc để sau này phát triển trang quản trị; chưa tạo trang quản trị trong giai đoạn này.

## 2. Chạy các script

Mở SQL Server Management Studio, kết nối SQL Server của bạn, rồi chạy từng file theo thứ tự. Dừng ngay nếu một file báo lỗi.

| File | Công dụng |
|---|---|
| `00_create_database.sql` | Tạo `LittleGem` nếu chưa tồn tại; không xóa database cũ |
| `01_schema.sql` | Tạo bảng, chỉ mục, ràng buộc và dữ liệu tham chiếu; chạy một lần |
| `02_catalog_views.sql` | Tạo/cập nhật các view đọc sản phẩm cho storefront |
| `03_queries.sql` | Ví dụ truy vấn danh sách, chi tiết và kiểm tra lệch dữ liệu; chỉ đọc |
| `04_smoke_tests.sql` | Kiểm thử ràng buộc trên database phát triển; dữ liệu thử được rollback |

File `01_schema.sql` chạy trong transaction. Nếu lỗi thực thi trong transaction, thay đổi được rollback. Nếu đã có `SchemaVersions`, script từ chối chạy lại thay vì ghi đè. Các thay đổi schema sau này phải được viết thành migration mới. Nếu database đã chứa bảng trùng tên nhưng chưa có migration marker, cần kiểm tra database đó trước; không dùng script để ghi đè.

Ví dụ bằng `sqlcmd` với Windows Authentication:

```powershell
sqlcmd -S localhost -E -b -f 65001 -i 00_create_database.sql
sqlcmd -S localhost -E -b -f 65001 -i 01_schema.sql
sqlcmd -S localhost -E -b -f 65001 -i 02_catalog_views.sql
sqlcmd -S localhost -E -b -f 65001 -i 04_smoke_tests.sql
```

`GO` là dấu phân tách batch của SSMS/sqlcmd. Nếu chạy từ migration runner, runner phải tách batch; không gửi nguyên file chứa `GO` như một câu query. Nếu đổi tên database, sửa `USE [LittleGem]` trong các file. Bản kiểm thử chỉ dùng database dev/test vì số IDENTITY có thể tăng dù rollback.

## 3. Nhóm bảng và quan hệ

| Nhóm | Bảng | Vai trò |
|---|---|---|
| Sản phẩm | `Products`, `Categories`, `Elements` | Nội dung, mã quản trị, giá, tồn kho, phân loại, mệnh |
| Trình bày | `ProductImages`, `ProductStoryBlocks` | Ảnh theo vai trò và câu chuyện có thứ tự |
| Nhóm đặc biệt | `Collections`, `ProductCollections` | Hai nhóm tùy chọn, có thứ tự hiển thị |
| Khách hàng | `Customers`, `CustomerAddresses` | Hồ sơ và nhiều địa chỉ; tối đa một địa chỉ mặc định |
| Tài khoản | `CustomerCredentials`, `CustomerSessions`, `PasswordResetTokens` | Hash mật khẩu, hash token phiên/reset; không lưu mật khẩu rõ |
| Giỏ hàng | `Carts`, `CartItems` | Giỏ của khách đăng nhập hoặc khách vãng lai |
| Đặt hàng | `Orders`, `OrderItems`, `OrderStatusHistory` | Snapshot người nhận, sản phẩm, giá; lịch sử trạng thái |
| Giao hàng | `ShippingMethods`, `Shipments` | Phương thức, phí được cấu hình và theo dõi vận chuyển |
| Thanh toán | `Payments`, `PaymentEvents`, `Refunds` | Nhiều lần thử thanh toán, chống xử lý webhook trùng, hoàn tiền |
| Hóa đơn | `Invoices` | Chứng từ bán hàng nội bộ, snapshot thông tin khi xuất |
| Kho | `InventoryMovements` | Lịch sử tăng/giảm số lượng, liên kết đơn khi có |
| Migration | `SchemaVersions` | Phiên bản schema đã áp dụng |

Các quan hệ chi tiết nằm trong `ERD.md`; danh sách cột và kiểu dữ liệu nằm trong `DATA_DICTIONARY.md`.

## 4. Sản phẩm và hình ảnh

| Cột | Ý nghĩa |
|---|---|
| `ProductId` | Khóa kỹ thuật nội bộ, không phải mã hàng; API chuyển thành string để tránh giới hạn số nguyên JavaScript |
| `ProductCode` | Mã hàng/SKU duy nhất do chủ cửa hàng đặt; không dùng làm tên hay slug |
| `Slug` | Đường dẫn đọc được, ví dụ `chang-qing`; duy nhất |
| `DisplayName` | Tên hiển thị do chủ cửa hàng nhập |
| `PhoneticName` | Phiên âm tùy chọn, có thể NULL; không tự chuyển dữ liệu `Evergreen` vào đây |
| `CategoryCode` | Một trong ba phân loại |
| `ElementCode` | Một trong năm mệnh; tên tiếng Việt và pinyin nằm trong `Elements` |
| `Material` | Mô tả chất liệu; có thể gồm nhiều chất liệu trong cùng chuỗi |
| `ListPrice` | Giá niêm yết trước giảm, USD, hai chữ số thập phân |
| `SalePrice` | Giá khuyến mại tùy chọn; khi có phải lớn hơn 0 và thấp hơn giá niêm yết |
| `StockQuantity` | Số lượng còn có thể bán, mặc định 0; không phải tổng hàng đã nhập |
| `ProductStatus` | `draft`, `active`, `archived`; sản phẩm ngừng bán nên archive thay vì xóa |
| `RowVersion` | Dùng phát hiện cập nhật đồng thời trên trang quản trị; không phải ngày giờ |

| Vai trò ảnh | Vị trí hiển thị | Quy tắc |
|---|---|---|
| `default` | Product list, cart, checkout, payment | Tối đa một ảnh; `SortOrder = 0` |
| `main` | Hero Product detail và mini product list | Tối đa một ảnh tách nền; `SortOrder = 0` |
| `background` | Nền phía sau main pic, phủ nửa trên Product detail | Tối đa một ảnh; `SortOrder = 0` |
| `detail` | Bộ ảnh nhỏ trong product info | Nhiều ảnh, sắp xếp theo `SortOrder` không trùng |

Sản phẩm đang soạn có thể thiếu ảnh. View storefront chỉ trả sản phẩm `active` có đủ ba ảnh `default`, `main`, `background`; điều này tránh phát hành sản phẩm thiếu ảnh. Bộ ảnh chi tiết và câu chuyện có thể bổ sung dần. Admin API cần kiểm tra đủ ảnh trước khi cho bấm Publish để chủ cửa hàng nhận lỗi dễ hiểu, thay vì chỉ thấy sản phẩm không xuất hiện.

Database chỉ lưu đường dẫn ổn định hoặc object-storage key được ánh xạ thành URL. Dữ liệu ảnh lưu ở thư mục assets hoặc dịch vụ lưu trữ ảnh. Không lưu URL Figma tạm thời. Không xóa file ảnh đang được đơn cũ tham chiếu; thay ảnh bằng đường dẫn mới.

`ProductStoryBlocks` giữ từng đoạn và tiêu đề theo thứ tự. `RunsJson` tùy chọn giúp giữ chữ đậm/nghiêng như `story[].runs` hiện tại. API phải kiểm tra mỗi phần tử có `text` và `emphasis` hợp lệ, và bảo đảm nội dung text của runs khớp `Body`; CHECK của SQL chỉ kiểm tra JSON dạng mảng, chưa kiểm tra cấu trúc từng phần tử. Không nhận HTML tùy ý.

## 5. Ánh xạ với mã nguồn hiện tại

Đã đối chiếu repository `NguyenNgocHan2355020092/little-gem`, commit `7cdf4a00739aeb16466c7cc17698c75dda33e025`, đặc biệt `src/page2/product-data.ts`, `src/page3/CheckoutPage.tsx`, `package.json`; cùng ba bản HANDOVER_AI và Figma Product detail/Checkout.

| Dữ liệu database | Trường API/frontend | Lưu ý tích hợp |
|---|---|---|
| `Products.ProductId` | `id` | Chuyển bigint thành chuỗi; không dùng `ProductCode` |
| `Slug` | `slug` | Giữ route `/products/:slug` |
| `DisplayName` | `name` | Tên chính |
| `PhoneticName` | `phoneticName` | Bổ sung trường rõ nghĩa; thay vùng UI đang hiển thị `transName` |
| `Material` | `material` | Mô tả chất liệu |
| `COALESCE(SalePrice, ListPrice)` | `salePrice` | Trường hiện tại của UI là giá đang bán, kể cả không giảm |
| `ListPrice` khi có giảm | `originalPrice` | Bỏ/null khi không giảm; không hiển thị giá gạch ngang vô nghĩa |
| `Currency` | `currency` | Bổ sung `'USD'`; định dạng tiền tại frontend |
| `StockQuantity` | `stockQuantity`, `inStock` | Bổ sung để giới hạn số lượng và trạng thái hết hàng |
| `Elements.Pinyin` | `menh.label` | Dùng pinyin có dấu đã chốt |
| `Elements.DisplayColor` | `menh.color` | Ba màu chưa có bằng chứng trong nguồn được để NULL; UI dùng màu dự phòng trước khi đối chiếu Figma |
| `default` | `cardPic` | Dùng thống nhất cho list/cart/checkout/payment |
| `main` | `mainPic` | Hero và mini list |
| `background` | `background` | Nền hero |
| Ảnh `detail` có thứ tự | `detailPictures[]` | DTO hiện tại nhận mảng URL; có thể bổ sung alt text sau |
| `ProductStoryBlocks` | `story[]` | Parse `runsJson`, bỏ `sortOrder` khỏi DTO nếu không cần |
| `CategoryCode` | `category` | Giữ các giá trị hiện có |
| Dòng trong `ProductCollections` | `collections[]` | Không có nhóm thì trả `[]`; không trả NULL |
| Tính từ hai mức giá | `badge` | Nhãn giảm giá được tính, không lưu chuỗi `40% OFF` cố định |

Không đổi `transName` thành phiên âm một cách ngầm định: hiện `transName = Evergreen` là bản dịch. Backend và frontend mới nên cùng dùng `phoneticName`. Tên hiển thị/phiên âm thực tế sẽ do chủ cửa hàng nhập; script không đoán tên của các mẫu minh họa.

View `v_StorefrontProducts` cố ý bỏ `ProductCode`. API công khai phải chọn DTO theo danh sách cho phép; tương tự API lịch sử đơn không trả mã SKU nếu giao diện khách hàng không cần. Điều này không thay thế xác thực/phân quyền. Client không kết nối SQL Server trực tiếp và không nhận connection string. Chỉ backend giữ tài khoản truy cập database.

`ProductRepository` hiện gọi `GET /products` và `GET /products/:slug`. Backend sẽ ghép kết quả bốn view thành đối tượng `Product`, không trả nguyên hàng SQL phẳng. Khi lấy danh sách, tải ảnh/câu chuyện/nhóm theo cả tập ID hoặc chỉ tải nội dung chi tiết ở endpoint chi tiết; tránh một query riêng cho từng sản phẩm. Khi không tìm thấy slug, trả HTTP 404 và cập nhật adapter frontend để đổi 404 thành `null` đúng interface hiện có.

Giỏ hàng và checkout hiện vẫn có dữ liệu/ảnh cố định trong JSX. Chỉ chạy SQL sẽ chưa làm các trang này hiển thị dữ liệu mới; cần bước backend và nối state/API riêng.

## 6. Quy tắc nghiệp vụ bổ sung được đề xuất

Các điểm sau được suy luận để có nền tảng bán hàng; không phải số liệu kinh doanh đã được xác nhận:

1. **Khách vãng lai:** schema hỗ trợ cả mua không đăng nhập và mua bằng tài khoản. Mỗi giỏ thuộc đúng một khách hàng hoặc một guest token; token được lưu dưới dạng hash. UI có cho phép checkout không đăng nhập hay không có thể quyết định sau mà không đổi schema.
2. **Kho:** số lượng trong giỏ không giữ hàng. Khi tạo đơn hợp lệ, backend trừ `StockQuantity` và ghi lịch sử kho trong cùng transaction. Đơn hủy trước giao hàng được cộng lại đúng một lần. Đơn online chưa thanh toán cần hạn `PaymentDueAt` và tác vụ hủy/hoàn kho. Thời gian hết hạn chưa được đặt cố định.
3. **Thanh toán:** tách trạng thái đơn và trạng thái thanh toán. COD ở trạng thái chờ thu tiền cho tới khi xác nhận thu được, dù đơn đã được tạo. Card/PayPal chỉ thành công khi backend xác minh kết quả với nhà cung cấp. Không lưu số thẻ, CVC, hoặc mật khẩu PayPal.
4. **Phí vận chuyển:** seed tên Standard/Express, để phí NULL và chưa kích hoạt. Chủ cửa hàng cấu hình phí thật trước khi checkout hoạt động. Không lấy $12 minh họa làm chính sách thật. Bản đầu hỗ trợ một mức phí cho mỗi phương thức; phí theo khu vực/trọng lượng có thể thêm bảng quy tắc sau.
5. **Thuế:** theo cách trình bày “Taxes included” trong Figma, tổng là `Subtotal - DiscountAmount + ShippingAmount`. `TaxIncludedAmount` là phần thuế nằm trong tổng, không cộng lần hai; NULL nghĩa chưa xác định, không có nghĩa miễn thuế. Chưa áp dụng mức thuế hay quy tắc quốc gia nào. Nếu kinh doanh thực tế cần thuế cộng ngoài giá thì phải chỉnh công thức trước khi triển khai.
6. **Hóa đơn:** `Invoices` là chứng từ bán hàng nội bộ, một bản cho mỗi đơn, có số riêng và snapshot địa chỉ thanh toán. Chi tiết lấy từ `OrderItems` đã khóa sau khi đặt. Chưa phải tích hợp hóa đơn điện tử/thuế theo quốc gia. Hoàn tiền có bản ghi `Refunds`, không sửa ngược chứng từ đã xuất.
7. **Giao hàng:** bản đầu một kiện cho mỗi đơn. Chưa hỗ trợ chia nhiều kiện hoặc trả hàng theo từng dòng; `Refunds` ghi hoàn tiền, không tự động nhập lại kho.
8. **Quản trị:** dự kiến API riêng có xác thực chủ cửa hàng. Chưa tạo tài khoản admin mặc định và chưa chọn cơ chế đăng nhập admin. Khi triển khai trang chủ cửa hàng, bổ sung quyền/actor có định danh thực; hiện lịch sử giữ `ActorReference` để ghi tác nhân từ backend.

Nếu các quy tắc suy luận này không phù hợp, cần chỉnh trước khi nối checkout thật; dữ liệu demo chưa bị dùng làm căn cứ nghiệp vụ.

## 7. Ranh giới giữa database và backend

Schema bảo vệ khóa ngoại, mã/slug trùng, mệnh/phân loại hợp lệ, USD, số lượng không âm, giá hợp lệ, vai trò ảnh, nhóm không trùng, giỏ không trùng của một khách, một đơn cho một giỏ và khóa chống gửi trùng. Các CHECK/UNIQUE này không thể thay thế transaction nghiệp vụ.

Backend bắt buộc thực hiện các việc sau:

- Không tin giá, phí, customer ID, quyền quản trị hoặc tồn kho gửi từ trình duyệt; kiểm tra ở server.
- Khi đặt hàng: kiểm tra chủ sở hữu giỏ, khóa sản phẩm theo thứ tự ID ổn định, đọc giá hiện tại, kiểm tra đủ hàng, tạo snapshot, tính tổng, trừ kho, ghi ledger, tạo lịch sử trạng thái và đánh dấu giỏ converted trong một transaction. Nếu một sản phẩm không đủ thì rollback cả đơn. Không giảm kho từng dòng ngoài transaction.
- Dùng phép cập nhật có điều kiện `UPDATE ... SET StockQuantity = StockQuantity - @Qty WHERE ProductId = @Id AND StockQuantity >= @Qty AND ProductStatus = 'active'`; kiểm tra `@@ROWCOUNT = 1`. Ghi `InventoryMovements` cùng transaction; mọi lần nhập kho/cân chỉnh cũng theo cách đó. Các sản phẩm mới bắt đầu ở 0, tồn ban đầu cần bút toán `opening`.
- Dùng `CheckoutKey` chống tạo đơn hai lần. Khi gặp khóa đã tồn tại, kiểm tra chủ sở hữu và `RequestHash` của cùng nội dung trước khi trả đơn cũ. Không coi GUID là bằng chứng quyền truy cập.
- Chống webhook trùng bằng `(Provider, ProviderEventId)`, xác minh chữ ký, đối chiếu order/amount/currency. Cập nhật event đã xử lý và kết quả thanh toán trong cùng transaction. Nếu hai lần thanh toán cùng thành công, xử lý thanh toán dư rõ ràng.
- Kiểm tra tổng hoàn tiền không vượt tiền đã thu, không xử lý một yêu cầu hoàn tiền hoặc hủy đơn hai lần. Việc hoàn tiền và hoàn kho là hai nghiệp vụ riêng.
- `Orders.Subtotal` phải bằng tổng `OrderItems.LineTotal`. `Invoices` phải được tạo từ đơn trong transaction và giữ nguyên sau khi xuất; lịch sử đơn và ledger chỉ thêm mới. Schema không có trigger tự đồng bộ các bảng này. Chạy các truy vấn audit trong `03_queries.sql` để phát hiện lệch.
- Kiểm tra chuỗi trạng thái hợp lệ: ví dụ không hủy một đơn đã giao để cộng kho trực tiếp, không giao đơn online chưa thanh toán. CHECK chỉ giới hạn các giá trị trạng thái, không kiểm soát thứ tự chuyển trạng thái.
- Chỉ trả dữ liệu khách/đơn đúng chủ sở hữu. Mật khẩu dùng thư viện hash có salt; không dùng SHA đơn thuần để hash mật khẩu. Token ngẫu nhiên mạnh được hash trước khi lưu; mã reset ngắn cần HMAC với secret phía server, giới hạn lần thử và thời hạn.
- Validate email, số điện thoại, mã quốc gia, trường địa chỉ không rỗng, story runs và URL ảnh. Chuẩn hóa email trước khi ghi. SQL không xác minh được khả năng nhận email hay tính hợp lệ đầy đủ của địa chỉ.
- Cập nhật `UpdatedAt` trong mỗi lệnh thay đổi; giá trị DEFAULT chỉ có tác dụng khi insert. Admin dùng `RowVersion` trong điều kiện UPDATE để báo xung đột khi hai người sửa cùng lúc.
- Hạn chế quyền ghi trực tiếp bảng trong production. Không cấp tài khoản database cho browser và không đặt secret trong `VITE_*`.

## 8. Kiểm chứng và giới hạn bàn giao

- Đã đọc cấu trúc mã nguồn và API adapter từ commit nêu trên; đã đối chiếu ba tài liệu bàn giao và các node sản phẩm/checkout Figma.
- Kiểm tra cú pháp tĩnh bằng SQLFluff dialect T-SQL; kết quả cụ thể trong `VALIDATION.md`.
- Có bộ smoke test T-SQL kiểm tra các yêu cầu quan trọng. Chưa chạy thực tế vì môi trường này không có SQL Server/SQL Server connection; không khẳng định migration hay smoke tests đã PASS trên engine.
- Không có dữ liệu sản phẩm/khách hàng thật, thông tin đăng nhập, hoặc phí/thuế bịa đặt trong script.
- Chưa tạo API, sửa UI, triển khai SQL Server, hay tạo trang quản trị. Các việc này là bước tích hợp sau khi database được chạy và kiểm thử trên server đích.

## 9. Nguồn đối chiếu

- [Mã nguồn Little Gem tại commit đã đọc](https://github.com/NguyenNgocHan2355020092/little-gem/tree/7cdf4a00739aeb16466c7cc17698c75dda33e025)
- [Thiết kế Figma](https://www.figma.com/design/VrUjYxvjL1T8BI4P25dqJx/little-gem--Copy-?node-id=273-1006)
- Các tài liệu người dùng cung cấp: `HANDOVER_AI.md`, `HANDOVER2_AI.md`, `HANDOVER3_AI.md`.
- [Microsoft: CREATE TABLE, khóa và kiểu dữ liệu](https://learn.microsoft.com/en-us/sql/t-sql/statements/create-table-transact-sql?view=sql-server-ver16)
- [Microsoft: unique constraint và filtered unique index](https://learn.microsoft.com/en-us/sql/relational-databases/tables/create-unique-constraints?view=sql-server-ver16)

Các nguồn Microsoft chỉ dùng kiểm tra hành vi T-SQL. Quyết định nghiệp vụ trong thiết kế này dựa trên yêu cầu người dùng và các giả định được ghi riêng ở mục 6.
