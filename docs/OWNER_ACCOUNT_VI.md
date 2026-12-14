# Tài khoản chủ shop

Email đăng nhập chính thức là **focusvietnam65620@gmail.com**, quyền **owner**. Tài khoản đã được cập nhật trên bản ghi chủ shop hiện có (CustomerId `1` trong cơ sở dữ liệu cục bộ), giữ nguyên ID và các liên kết lịch sử. Mật khẩu người dùng cung cấp được lưu bằng scrypt trong `dbo.CustomerCredentials`; tài liệu và mã nguồn không chứa mật khẩu.

Các phiên cũ được thu hồi khi đổi thông tin đăng nhập. Đã kiểm tra đăng nhập HTTP, quyền owner, phiên `/auth/me` và đóng phiên kiểm thử.

## Giữ tài khoản qua các lần cập nhật

- Cập nhật mã nguồn và chạy migration tăng dần trên DB hiện có. Không xóa/seed lại DB đang kinh doanh.
- `server/src/bootstrap-owner.ts` từ chối chạy khi owner đã tồn tại. Không biến script này thành thao tác upsert hoặc reset mật khẩu.
- Seed demo chỉ tạo các email demo còn thiếu và không sửa owner.
- Khi triển khai với dữ liệu hiện có, phục hồi/chuyển DB để giữ bản ghi và password hash. Nếu khởi tạo DB hoàn toàn mới, dùng cùng email owner và nhập mật khẩu qua cấu hình bí mật do chủ shop quản lý; không thêm mật khẩu mặc định vào dự án.
- Chỉ thay đổi danh tính hoặc mật khẩu owner khi có yêu cầu rõ ràng của chủ shop.

Hướng dẫn bảo toàn cũng được ghi trong `AGENTS.md` để các lần sửa dự án sau tiếp tục tuân theo.
