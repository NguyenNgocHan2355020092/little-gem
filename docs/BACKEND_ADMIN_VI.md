> Cập nhật 12/12/2026: xem [các điều chỉnh giao diện khách hàng](UI_CUSTOMER_FIXES_VI.md). Đã thay vùng kiểm thử bằng 34 tỉnh/thành, đồng giá giao hàng 30.000đ; giao diện khách hàng dùng tiếng Việt.

# Little Gem — chạy API, quản trị và đặt hàng COD

## Những gì thay đổi

Website dùng SQL Server qua backend Node.js + Express + TypeScript. Frontend không biết mật khẩu SQL và không tự quyết định giá, tiền giao hàng hay quyền người bán. Storefront, tài khoản khách, giỏ hàng và checkout dùng giao diện theo Figma với dữ liệu thật; trang quản trị dùng giao diện chức năng bằng tiếng Việt. Xem [bảng đối chiếu Figma](FIGMA_PARITY_VI.md) để biết các luồng và dịch vụ chưa kết nối.

Các quyết định đã chốt: phải đăng nhập để mua; bán tại Việt Nam bằng VND; COD trước; chủ cửa hàng tự nhập phí theo khu vực; được hủy trước khi giao cho đơn vị vận chuyển; giữ lịch sử tài khoản bị xóa và đánh dấu **Tài khoản đã xóa**. Phát hành hóa đơn điện tử bị khóa cả phía server khi chưa có nhà cung cấp. Phiếu đơn hàng in được chỉ là phiếu nội bộ.

## Chạy lần đầu trên Mac

Cần Node.js 24 và SQL Server LittleGem hiện có (container của bạn ở localhost:1434). Không tạo lại container, không xóa database, không chạy lại `01_schema.sql` trên database đã có.

1. Sao lưu database trước khi áp dụng migration mới.
2. Trong VS Code SQL Server, chọn đúng LittleGem và chạy toàn bộ `little-gem-database/05_store_backend.sql`. Script thêm vai trò, nhật ký, khu vực giao hàng và hỗ trợ VND. Chạy lại script này sẽ bỏ qua nếu đã có version 2.
3. Chạy `little-gem-database/06_app_permissions.sql` để tạo nhóm quyền cho ứng dụng.
   Chạy tiếp `little-gem-database/07_customer_profile.sql` để bổ sung hồ sơ khách hàng và quyền lưu địa chỉ.
   Chạy `little-gem-database/09_special_programs.sql` sau file 06 để tạo bảng banner và cấp quyền cho ứng dụng. Có thể chạy lại mà vẫn giữ các banner đã nhập.
   Nếu dùng Google hoặc Facebook, chạy thêm `little-gem-database/10_customer_identities.sql` và làm theo [hướng dẫn OAuth local](OAUTH_LOCAL_VI.md).
   Chạy [11_catalog_deletion.sql](../little-gem-database/11_catalog_deletion.sql) sau file 09, trước khi khởi động API mới. Script giữ nguyên sản phẩm và banner đã nhập, có thể chạy lại.
   Chạy [12_account_carts.sql](../little-gem-database/12_account_carts.sql) để bật [giỏ hàng đồng bộ theo tài khoản](PART3_ACCOUNT_CART_VI.md). Script chỉ cấp thêm quyền `INSERT` trên `dbo.Carts` và `INSERT`, `UPDATE`, `DELETE` trên `dbo.CartItems` cho role `little_gem_app`.
   Sau file 12, chạy [13_product_reviews.sql](../little-gem-database/13_product_reviews.sql) trước khi chạy API mới. Script tạo bảng `dbo.ProductReviews` và cấp quyền thêm đánh giá cho ứng dụng. Có thể chạy lại an toàn. Khi quay về phiên bản ứng dụng cũ, giữ bảng để bảo toàn đánh giá đã gửi.
4. Dùng công cụ quản trị SQL tạo một SQL Login riêng với mật khẩu mạnh, ánh xạ thành database user; thêm user vào role `little_gem_app` theo ví dụ cuối file 06. **Không dùng `sa` trong ứng dụng.** Đừng đưa mật khẩu lên Git hoặc vào chat. SQL Login này khác tài khoản chủ cửa hàng trên website.
5. Từ thư mục `little-gem 4.0`, chuyển vào ứng dụng `little-gem/` (không chạy frontend prototype ở gốc):

```bash
cd little-gem
npm ci
npm ci --prefix server
cp server/.env.example server/.env
```

Điền DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD trong `server/.env` trên máy bạn. DB_PORT=1434 cho cấu hình Mac hiện tại. `DB_TRUST_CERTIFICATE=true` chỉ phù hợp local dùng chứng chỉ tự ký. Server chạy trực tiếp trên Mac nên localhost là Mac; nếu sau này đưa backend vào Docker, phải đổi host sang service SQL và cổng nội bộ.

6. Trong cùng file, điền OWNER_EMAIL, OWNER_NAME, OWNER_PASSWORD (ít nhất 12 ký tự), rồi:

```bash
cd server
npm run owner:create
```

Lệnh chỉ tạo chủ cửa hàng khi chưa tồn tại. Không có mật khẩu mặc định. Xóa các biến OWNER_* sau khi tạo. Nếu đã có owner, lệnh sẽ dừng chứ không ghi đè.

7. Mở hai terminal từ thư mục dự án:

```bash
# Terminal 1
cd server
npm run dev
```

```bash
# Terminal 2, tại thư mục gốc little-gem
npm run dev
```

Mở URL Vite (thường http://localhost:5173), vào `/login`. `APP_ORIGIN` trong server/.env phải khớp URL bạn dùng. Vite chuyển `/api` và `/uploads` sang port 3000, vì vậy cookie và API cùng nguồn. Không mở file index.html trực tiếp.

## Cấu hình và kiểm tra khởi động

Frontend mặc định gọi `/api`, nên có thể chạy mà không tạo `.env` frontend. Nếu cần tùy chỉnh, sao chép `little-gem/.env.example` thành `little-gem/.env`. Không đặt thông tin SQL hoặc secret trong biến `VITE_*` vì các biến này được đưa vào mã trình duyệt.

Vite proxy hiện trỏ tới API cổng **3000**. Nếu thay `PORT` của backend, cần sửa cả proxy trong `vite.config.ts`. Nếu Vite dùng cổng khác 5173, cập nhật `APP_ORIGIN` rồi khởi động lại API.

Sau khi hai tiến trình đã chạy, mở `http://localhost:5173/api/health`: kết quả mong đợi có `status: "ok"`. Endpoint này xác nhận API phản hồi, không thay thế kiểm thử đọc/ghi database. Mở `/` để xem danh sách sản phẩm và `/login` để đăng nhập.

Các đường dẫn migration ở trên tính từ `little-gem 4.0`; từ thư mục ứng dụng `little-gem/` chúng nằm tại `../little-gem-database/`. Với database hoàn toàn mới, chạy `00_create_database.sql`, `01_schema.sql`, `02_catalog_views.sql` trước `05_store_backend.sql` và `06_app_permissions.sql`. Không chạy lại baseline 01 trên database đã có.

`.gitignore` bảo vệ `.env` và các biến thể, khóa riêng, backup SQL, ảnh upload và kết quả build. Chỉ `.env.example` được cho phép. Các file đã được Git theo dõi từ trước không tự được bỏ theo dõi khi thêm quy tắc ignore. Không dùng `git add -f` cho cấu hình thật hoặc backup.

## Thiết lập cửa hàng theo thứ tự

1. Đăng nhập chủ cửa hàng → `/admin` → Tài khoản → tạo nhân viên, hoặc cấp quyền bán hàng cho tài khoản đã đăng ký. Nhân viên không quản lý tài khoản/phí giao hàng.
2. Phí giao hàng: nhập khu vực và mức phí VND, bật nhận đơn. Không tự có mức phí mẫu. Tên khu vực cần rõ và không chồng lấn; hiện khách chọn khu vực, chưa có tích hợp xác minh địa chỉ/đơn vị vận chuyển.
3. Trong **Sản phẩm & kho**, nhập SKU, tên, phiên âm, chất liệu, phân loại, mệnh, giá VND và ảnh. Có thể gõ hoặc dán `4000000` hay `4.000.000`. Hai ô giá tự tách hàng nghìn bằng dấu chấm và lưu số nguyên VND. Để trống giá giảm nếu sản phẩm bán theo giá niêm yết. Ô nội dung câu chuyện hiển thị 10 dòng và có thể kéo dài theo chiều dọc. Sản phẩm mới có tồn 0.
4. Để xuất bản cần ảnh danh sách, ảnh chính và ảnh nền. Ảnh chi tiết có thứ tự riêng. Có thể chọn PNG, JPEG hoặc WebP từ máy hoặc Google Drive, tối đa 20 MB và 40 triệu điểm ảnh mỗi tệp. Máy chủ kiểm tra và lưu bản WebP với tên riêng, giữ nguyên ảnh cũ.
5. Điều chỉnh kho: nhập số tăng/giảm và lý do. Thao tác tạo bút toán kho và nhật ký trong cùng transaction. Không sửa tay cột tồn kho.
6. Chọn Best-selling/Just arrived thủ công. Có thể chọn cả hai hoặc không nhóm nào.
7. Khách đăng nhập, thêm hàng vào giỏ, đánh dấu những món muốn mua và đặt COD. Mỗi lần mở giỏ, các ô chọn đều để trống. Khi đơn thành công, hệ thống bổ sung số điện thoại nếu hồ sơ còn thiếu và lưu địa chỉ giao hàng đầu tiên làm mặc định nếu khách chưa có địa chỉ. Tên người nhận được lưu cùng địa chỉ. Tên đăng ký và các thông tin đã có được giữ nguyên. Tồn kho giảm khi tạo đơn thành công.
8. Hệ thống tự duyệt đơn COD mới sau khi kiểm tra giá, phí giao hàng và tồn kho. Lịch sử ghi cả hai mốc **Chờ duyệt** và **Đã duyệt**. Gửi lại cùng yêu cầu đặt hàng không tạo thêm đơn hay trừ kho lần nữa.
9. Vào **Quản lý đơn hàng** (`/admin?tab=orders`), mở chi tiết, chọn **Bắt đầu chuẩn bị** rồi **Bàn giao vận chuyển** khi giao hàng cho đơn vị vận chuyển. Lúc này khách thấy **Đang giao** và có thể xác nhận đã nhận hàng. Nếu đã có xác nhận giao thành công từ đơn vị vận chuyển, người bán cũng có thể chọn **Xác nhận đã giao**.
10. Khi **thực nhận tiền COD**, người bán chọn **Xác nhận đã nhận tiền COD**. Duyệt đơn, xác nhận giao hàng và viết đánh giá đều giữ nguyên trạng thái thu tiền.
11. Khách được hủy đơn khi còn chờ duyệt, đã duyệt hoặc đang chuẩn bị. Kho hoàn đúng một lần. Sau khi bàn giao cho đơn vị vận chuyển, hệ thống chặn hủy. Đổi trả sau giao chưa triển khai.

## Đánh giá sản phẩm

Khách mở **Đơn hàng của tôi** → **Theo dõi đơn**. Khi nhận đủ sản phẩm của đơn đang giao, bấm **Đã nhận được hàng**. Trang chuyển tới mục **Sản phẩm đã mua**. Chọn **Viết đánh giá** cạnh từng món, chấm từ 1 đến 5 sao và gửi. Bình luận không bắt buộc, tối đa 1.000 ký tự. Khách cũng có thể viết đánh giá dưới thư viện ảnh trên trang sản phẩm đã nhận.

Mỗi tài khoản được đánh giá một lần cho mỗi sản phẩm, kể cả khi mua lại. Đánh giá được hiển thị ngay trên trang sản phẩm. Mỗi món đã gửi có nhãn **Đã đánh giá** và số sao. Khi tất cả các món đã được đánh giá, danh sách và tiến trình đơn của khách chuyển sang **Đã đánh giá**. Trạng thái giao hàng trong hệ thống vẫn là `delivered`.

Mọi người đều xem được điểm trung bình và tối đa 5 đánh giá mới nhất. Kéo ngang hoặc dùng nút mũi tên để đọc. Khi có hơn 5 đánh giá, **Xem thêm** mở danh sách tự tải tiếp khi cuộn. Tên người mua được che một phần. Đánh giá gắn với mã định danh sản phẩm, nên sản phẩm mới dùng lại đường dẫn cũ sẽ có danh sách riêng.

API `GET /api/products/:productId/reviews` trả về các nhận xét mới nhất. Truyền giá trị `nextBefore` vào tham số `before` để đọc tiếp. Khi nhận `POST` tới cùng địa chỉ, máy chủ xác minh phiên đăng nhập, sản phẩm và đơn đã giao trước khi lưu.

## Xóa sản phẩm và chương trình đặc biệt

Chủ cửa hàng và nhân viên bán hàng có thể thao tác tại `/admin`. Kiểm tra tên, mã hoặc vị trí trong hộp xác nhận trước khi xóa.

- Trong **Sản phẩm & kho**, chọn **Ngừng bán** để giữ sản phẩm trong danh sách và có thể mở bán lại. Chọn **Xóa sản phẩm** để gỡ khỏi cửa hàng, danh sách quản trị và thống kê tồn kho. Có thể dùng lại mã và đường dẫn cho một sản phẩm mới. Banner liên kết sẽ tự ẩn. Chọn **Sửa banner** để gán sản phẩm khác, rồi bật lại **Hiện trên trang chủ**.
- Trong **Chương trình đặc biệt**, chọn **Xóa banner** để gỡ riêng banner khỏi trang chủ và danh sách quản trị. Sản phẩm và các banner khác vẫn được giữ. Để tạm ẩn banner, chọn **Sửa banner** rồi bỏ chọn **Hiện trên trang chủ**.

Hệ thống ghi thời điểm xóa và lịch sử thao tác, giữ đơn hàng, giao dịch kho và tệp ảnh. Trang quản trị không có chức năng hoàn tác sau khi xác nhận xóa. Nếu một mục vừa được người khác cập nhật, hãy tải lại danh sách và kiểm tra lại trước khi xóa.

## Chọn ảnh sản phẩm từ Google Drive

Trong **Sản phẩm & kho**, chọn **Sửa / ảnh** hoặc **Thêm sản phẩm**. Bấm **Thêm ảnh** nếu cần dòng mới. Chọn vai trò, bấm **Chọn từ Google Drive**, chọn tài khoản đang dùng Drive và cấp quyền khi Google hỏi. Chọn ảnh, kiểm tra hình xem trước và mô tả, rồi bấm **Lưu sản phẩm**. Bạn vẫn có thể **Chọn từ máy**.

Mỗi dòng ảnh danh sách, ảnh chính hoặc ảnh nền nhận một tệp. Với **Ảnh chi tiết**, bạn có thể chọn nhiều tệp. Ảnh đầu thay ảnh trên dòng hiện tại, các ảnh tiếp theo được thêm bên dưới. Nếu một tệp lỗi, hãy kiểm tra các dòng đã tải thành công trước khi thử lại. Hủy trình chọn sẽ giữ nguyên ảnh cũ.

Trình duyệt tải từng ảnh đã chọn qua [Drive API](https://developers.google.com/workspace/drive/api/reference/rest/v3/files/get) rồi gửi tệp đến `POST /api/admin/images`. Mã truy cập Google chỉ nằm trong bộ nhớ của biểu mẫu. Sản phẩm dùng bản sao trong `/uploads/`. Tệp Drive gốc có thể giữ riêng tư.

### Cấu hình trên máy mới

1. Trong cùng dự án Google Cloud với `GOOGLE_CLIENT_ID` của [OAuth web](OAUTH_LOCAL_VI.md), bật Google Drive API và Google Picker API. Thêm địa chỉ trang quản trị, ví dụ `http://localhost:5180`, vào **Authorized JavaScript origins**. Giữ nguyên các redirect URI của đăng nhập.
2. Trong **Data Access**, khai báo [quyền truy cập từng tệp](https://developers.google.com/workspace/drive/api/guides/api-specific-auth) `https://www.googleapis.com/auth/drive.file`. Nếu dự án ở chế độ **Testing**, thêm tài khoản Google của từng người bán cần dùng Drive vào **Audience → Test users**. Đăng nhập khách hàng vẫn chỉ yêu cầu thông tin hồ sơ.
3. Tạo khóa trình duyệt theo [hướng dẫn Google Picker](https://developers.google.com/workspace/drive/picker/guides/web-picker-sample). Giới hạn khóa vào hai API trên và các website cần dùng, ví dụ `http://localhost:5180/*` cùng `https://docs.google.com/*`. Thêm từng địa chỉ khác nếu thực sự sử dụng.
4. Đặt `GOOGLE_PICKER_API_KEY` trong `server/.env` rồi khởi động lại API. Chỉ chủ cửa hàng và nhân viên nhận cấu hình trình duyệt qua `GET /api/admin/images/drive-config`. Số dự án lấy từ phần đầu Client ID. Giữ `GOOGLE_CLIENT_SECRET` trên máy chủ.

Nếu không mở được cửa sổ Google, cho phép cửa sổ bật lên cho trang quản trị và kiểm tra đúng giao thức, tên máy, cổng. Nếu một ảnh không tải được, kiểm tra quyền tải xuống của tài khoản đang dùng.

## Chương trình đặc biệt trên trang chủ

Trong `/admin`, chủ cửa hàng và nhân viên bán hàng chọn **Chương trình đặc biệt → Thêm banner**. Chọn sản phẩm theo mã và tên, tải một ảnh ngang PNG, JPEG hoặc WebP (gợi ý 1728 × 786 px, tối đa 20 MB và 40 triệu điểm ảnh). Nhập thứ tự hiển thị, chọn **Hiện trên trang chủ** rồi bấm **Lưu banner**. Chọn **Sửa banner** để đổi ảnh, đổi sản phẩm hoặc bỏ dấu chọn để ẩn. Tải lại trang chủ để xem thay đổi.

- `dbo.SpecialPrograms` lưu đường dẫn ảnh và khóa ngoại `ProductId`. Liên kết `/products/<slug>` luôn dùng đường dẫn hiện tại của sản phẩm. API công khai `GET /api/special-programs` chỉ trả banner đang bật của sản phẩm công khai bán bằng VND. Ưu tiên số thứ tự nhỏ, sau đó đến ID banner.
- Banner tự chuyển sau 5 giây, có nút tạm dừng và hai mũi tên. Có thể dùng phím trái/phải khi con trỏ bàn phím nằm trong vùng banner. Nếu thiết bị bật giảm chuyển động, khách chủ động bắt đầu chuyển tự động. Một ảnh hiển thị tĩnh. Khi không có ảnh hợp lệ, phần phân loại được đẩy lên.
- Khách có thể mở trực tiếp trang sản phẩm. Khi bấm thêm từ thẻ hoặc trang chi tiết, hệ thống kiểm tra phiên. Khách chưa đăng nhập sẽ được đưa tới trang đăng nhập và trở về sản phẩm để chọn số lượng và bấm thêm. Sản phẩm hết hàng vẫn xem được, nút thêm bị khóa.
- Hai ảnh minh họa cục bộ ở `public/assets/banners/` dùng cho các sản phẩm thử nghiệm. Bản cập nhật SQL không tự tạo dữ liệu mẫu ở cửa hàng khác.

## Khóa, xóa và lịch sử

- Khóa: ngừng truy cập ngay ở yêu cầu tiếp theo, thu hồi các phiên. Có thể mở lại nhưng nhân viên phải đăng nhập lại.
- Xóa: không xóa dòng tài khoản khỏi database; đặt DeletedAt, vô hiệu hóa và xóa thông tin xác thực, thu hồi các phiên. Không thể mở lại tài khoản đã xóa.
- AuditEvents giữ mã tài khoản, tên tại thời điểm thao tác, hành động, đối tượng, ghi chú và thời gian. Danh sách nối tới trạng thái hiện tại của tài khoản để đánh dấu **mọi thao tác cũ** của người đã bị xóa.
- Nhật ký đơn hàng cũng hiển thị nhãn này. Người dùng database của API không có quyền UPDATE/DELETE các bảng lịch sử.
- Không cho khóa/xóa/đổi vai trò chủ cửa hàng duy nhất. Đăng ký công khai chỉ tạo khách hàng, không nhận role từ browser.
- Đổi mật khẩu trong `/account/profile` thu hồi mọi phiên; sau đó đăng nhập lại.

## Giá và dữ liệu cũ

Migration không đổi con số USD thành VND. Nó giữ các giao dịch USD nguyên trạng và chuyển sản phẩm USD cũ sang ngừng bán. Trong màn hình sửa sản phẩm cũ, nhập lại giá VND trước khi bán. Storefront chỉ lấy sản phẩm active bằng VND, có đủ ba ảnh chính.

Giao diện dùng mã mệnh để hiển thị chấm màu bên cạnh tên mệnh, kể cả khi dữ liệu cũ thiếu màu. Bảng màu trong `src/page2/product-data.ts` gồm Kim `#FEF6E4`, Mộc `#608F59`, Thủy `#4360AB`, Hỏa `#A03030` và Thổ `#896133`.

Giá/ảnh/tên trong đơn là bản chụp lúc mua. Sửa sản phẩm không thay đổi đơn cũ. Tiền được kiểm tra lại trên server; nếu giá hoặc phí thay đổi sau khi khách mở checkout, đơn bị chặn và yêu cầu tải lại để khách xác nhận tổng mới.

## Tìm mã để sửa lỗi

| File/thư mục | Vai trò |
|---|---|
| server/src/app.ts | Lắp API, kiểm tra nguồn yêu cầu, giới hạn tần suất và xử lý lỗi |
| server/src/db.ts | Connection pool, truy vấn có tham số, transaction |
| server/src/security.ts | Hash mật khẩu, phiên đăng nhập, kiểm tra quyền, ghi nhật ký |
| server/src/accounts.ts | Tài khoản, khóa/xóa/cấp quyền, lịch sử |
| server/src/catalog.ts | Sản phẩm, ảnh và điều chỉnh kho |
| server/src/orders.ts | Phí khu vực, COD, trạng thái đơn và thống kê |
| server/src/domain.ts | Quy tắc dữ liệu và chuyển trạng thái |
| server/src/invoice-provider.ts | Hợp đồng để tích hợp nhà cung cấp hóa đơn sau này |
| src/page2/product-data.ts | ProductRepository đọc API; không còn dữ liệu mock mặc định |
| src/commerce | Đăng nhập thật, quản trị, giỏ và checkout |
| little-gem-database/05_store_backend.sql | Migration mới; không sửa baseline 01 |

Các truy vấn dùng tham số, không ghép dữ liệu người dùng vào SQL. Giá VND là số nguyên; ID bigint được trả dưới dạng chuỗi để tránh mất chính xác JavaScript. RowVersion phát hiện hai người cùng sửa sản phẩm/khu vực/đơn; khi xung đột, tải lại trước khi lưu.

Một transaction là nhóm thao tác cùng thành công hoặc cùng hoàn tác: tạo đơn + dòng đơn + trừ kho + bút toán + nhật ký. Mã yêu cầu chống gửi lặp được giữ trên trình duyệt khi retry checkout. Trạng thái đơn được khóa khi hủy để không hoàn kho hai lần. Khóa quyền tài khoản cũng được kiểm tra lại trong transaction ghi.

## Hóa đơn điện tử

`GET /api/admin/invoices` báo chưa cấu hình; `POST /api/admin/invoices/issue` trả 503. Không tạo số hóa đơn chính thức giả. Sau khi chọn nhà cung cấp, cần bổ sung cấu hình server, thử sandbox, quy tắc lập/điều chỉnh/thay thế theo tài khoản kinh doanh, khóa chống phát hành lặp và xử lý phản hồi xác thực. Không chỉ bật cờ giao diện để phát hành.

## Kiểm thử

```bash
npm test
npm run build
npm test --prefix server
npm run build --prefix server
```

Bộ Node test cũ bảo vệ prototype animation. Test mới kiểm tra validation VND, chuyển trạng thái, hash mật khẩu, quyền truy cập, chống yêu cầu khác nguồn và nhãn tài khoản đã xóa.

Test tích hợp SQL thực nằm ở `server/tests/integration.test.ts`. Nó chỉ chạy khi RUN_SQL_TESTS=true và tạo database tên LittleGemTest_<ngẫu nhiên>, sau đó xóa database thử này. Nó không dùng database LittleGem của bạn. Cần một SQL Server **thử nghiệm riêng** cùng TEST_SQL_PASSWORD (quyền tạo database/login), TEST_SQL_HOST/PORT nếu khác localhost:1433. Workflow `.github/workflows/store-api.yml` cung cấp SQL Server 2022 dùng một lần để kiểm thử. Không đặt mật khẩu server thật vào workflow.

Bộ tích hợp kiểm tra phân quyền SQL thật, giao dịch đặt đơn, hai khách tranh hàng cuối, gửi/hủy lặp, giá snapshot, cập nhật xung đột, thu COD, khóa/xóa phiên, giữ audit và chặn sửa/xóa audit.

Kiểm thử đánh giá dùng database tạm của bộ tích hợp trên. Sau khi dựng frontend, đặt thêm `RUN_REVIEW_BROWSER=true` và `CHROMIUM_PATH` nếu cần dùng Chrome đã cài để kiểm tra từ đơn đang giao, khách xác nhận nhận hàng đến khi một khách khác đọc được nhận xét. Lệnh `npm run test:catalog:browser --prefix server` dùng dữ liệu giả lập để kiểm tra kéo ngang, mở danh sách và gửi đánh giá trên frontend đang chạy ở cổng 5180. Lệnh `npm run test:orders:browser --prefix server` kiểm tra việc bàn giao vận chuyển, xác nhận nhận hàng và tiến độ đánh giá từng món.

## Phạm vi trước khi bán thật

Bản này là nền tảng đồ án chạy được với SQL Server, chưa phải nghiệm thu production. Chưa có thanh toán online, email xác minh/khôi phục mật khẩu, tích hợp vận chuyển, xử lý hoàn trả sau giao, hay nhà cung cấp hóa đơn. UI prototype cũ vẫn nằm trong source để tham chiếu; màn hình tài khoản prototype có thể xem bằng frame query, không cấp quyền thật.

Upload đang lưu ở `server/uploads`; khi triển khai phải dùng ổ lưu bền vững và backup, hoặc chuyển sang object storage. Không xóa ảnh cũ đang được đơn hàng tham chiếu. Production cần HTTPS, COOKIE_SECURE=true, APP_ORIGIN chính xác, reverse proxy cùng nguồn cho /api và /uploads, chứng chỉ SQL hợp lệ và sao lưu/restore thử. Frontend có thể build bằng Vite nhưng static hosting một mình không chạy được backend.

Dữ liệu danh sách quản trị hiện tải toàn bộ; phù hợp đồ án/cửa hàng nhỏ. Khi số sản phẩm/đơn tăng cần phân trang và tối ưu truy vấn. Nhật ký đã có phân trang 100 dòng/lần. Thống kê là tiền thực nhận theo ngày UTC, không phải báo cáo kế toán/thuế hay lợi nhuận.
