# Tìm kiếm sản phẩm và header cố định

Bấm icon tìm kiếm trên header, nhập từ khóa, nhấn Enter hoặc nút tìm kiếm. Ô nhập màu trắng, bo tròn hai đầu; Escape hoặc nút × đóng ô nhập. Trên màn hình nhỏ, ô nhập tạm thay vị trí logo và các công cụ để nằm trọn trong header.

`/search?q=...` tìm trong tên sản phẩm, chất liệu, tên phân loại tiếng Việt và mệnh. Tìm kiếm bỏ qua chữ hoa, dấu tiếng Việt và khoảng trắng thừa. “Thuỷ” và “Thủy” cho cùng kết quả. Bộ lọc mệnh và từ khóa được áp dụng trước khi chia trang bằng nút **Xem thêm**.

Một sản phẩm có chất liệu “Ngọc Hoà điền và gỗ trầm hương” xuất hiện khi tìm “ngọc”, “gỗ” hoặc “tram huong”. Với “gỗ” và “đá”, tìm theo từ riêng để tránh khớp nhầm “ngọc” hay “dây chuyền” sau khi bỏ dấu.

Header chung được render vào body bằng portal để position: fixed hoạt động ngoài các artboard có transform/zoom. Giỏ hàng, đơn hàng, tài khoản và trang chủ giữ liên kết hiện có.

Kiểm tra: `npm test`, `npm run build` trong thư mục little-gem. Test tìm kiếm gồm Thanh, thuỷ/THUY, vòng tay, dây chuyền, từ khóa rỗng và không khớp. Đã kiểm tra mở ô nhập, gửi tìm kiếm, trạng thái lỗi API và header khi cuộn trên trình duyệt; ô tìm kiếm nằm trong header tại 320, 768, 1024 và 1440px. Đã khởi động Docker và container little-gem-sql tại cổng 1434, kết nối API và kiểm tra dữ liệu thật trên trình duyệt: “thuỷ” và “vòng tay” cùng trả về 2 sản phẩm hiện có; dữ liệu hiện tại không có tên chứa “Thanh”. Không sửa dữ liệu database khi kiểm tra.
