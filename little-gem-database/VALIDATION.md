# Kết quả kiểm chứng — Little Gem SQL Server

Ngày: 08/12/2026.

## Đã thực hiện

SQLFluff 4.6.0, dialect `tsql`, đã parse toàn bộ nội dung năm file. Đã tắt ngưỡng bỏ qua file lớn khi kiểm tra schema và xác nhận mỗi file có parse tree không rỗng, không có đoạn `unparsable`.

| File | Kiểm tra cú pháp tĩnh |
|---|---|
| `00_create_database.sql` | PASS |
| `01_schema.sql` | PASS |
| `02_catalog_views.sql` | PASS |
| `03_queries.sql` | PASS |
| `04_smoke_tests.sql` | PASS |

Kiểm tra cấu trúc bổ sung:

- 25 bảng, 216 cột khai báo, 20 chỉ mục tường minh, 174 ràng buộc có tên.
- Tất cả bảng được tham chiếu bởi FOREIGN KEY có định nghĩa trong migration.
- Không có tên ràng buộc trùng.
- Schema chỉ seed ba phân loại, năm mệnh, hai nhóm tùy chọn và hai phương thức giao hàng chưa kích hoạt; không seed sản phẩm, giá, tồn kho hoặc khách hàng giả.
- Bốn view storefront không chọn mã quản trị `ProductCode`.

## Kiểm thử runtime đã chuẩn bị, CHƯA CHẠY

`04_smoke_tests.sql` có các kiểm tra:

- Đúng danh mục tham chiếu; sản phẩm có thể không có nhóm hoặc thuộc cả hai nhóm; không gắn trùng nhóm.
- Từ chối tồn kho âm, giá sau giảm cao hơn niêm yết, tiền tệ khác USD, mệnh không hợp lệ và mã hàng trùng.
- Nhiều ảnh detail được chấp nhận; ảnh mặc định không trùng; main chỉ có vị trí 0.
- Draft không xuất hiện công khai; sản phẩm thiếu ảnh không xuất hiện công khai; giá có/không giảm được ánh xạ đúng.
- Không có ProductCode trong view công khai; JSON câu chuyện sai định dạng bị từ chối.
- Giỏ không chấp nhận số lượng 0; một khách không có hai giỏ active.
- Đổi tên/giá catalog không đổi snapshot đơn đã tạo; tổng đơn được tính đúng; giảm giá cấp đơn không vượt subtotal.
- Tiền thanh toán âm và mã sự kiện thanh toán trùng bị từ chối; sản phẩm còn tham chiếu không bị xóa cứng.

## Giới hạn

Chưa kết nối hoặc cài SQL Server Database Engine trong môi trường làm việc. Không có kết quả thực thi migration, smoke test, kiểm thử cạnh tranh mua hàng, hoặc đo hiệu năng trên SQL Server thật. Kiểm tra parser không thay thế việc biên dịch/thực thi SQL trên engine.

Các quy tắc liên bảng như tổng đơn bằng tổng chi tiết, tổng hoàn tiền không vượt tiền đã thu, ledger khớp tồn kho, và trạng thái chuyển hợp lệ cần backend/transaction như hướng dẫn README. Chưa có backend nên chưa kiểm thử end-to-end checkout.

Không chạy test frontend vì bộ bàn giao không sửa mã nguồn frontend.
