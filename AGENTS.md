# Tài khoản chủ shop cần giữ nguyên

- Email chủ shop chính thức: `focusvietnam65620@gmail.com`, quyền `owner`.
- Đây là tài khoản kinh doanh thật do người dùng chỉ định, không phải tài khoản demo. Không đổi email, mật khẩu, quyền, ID hoặc xóa tài khoản này trong các lần sửa giao diện, seed, migration, kiểm thử hay triển khai, trừ khi người dùng yêu cầu rõ ràng.
- Dùng lại cơ sở dữ liệu hiện có và giữ lịch sử liên quan. `owner:create` chỉ được tạo owner khi chưa có; giữ nguyên cơ chế từ chối ghi đè owner hiện hữu.
- Không đưa mật khẩu vào mã nguồn, tài liệu, log, fixture hoặc dữ liệu seed. Mật khẩu chỉ được lưu dưới dạng hash trong `dbo.CustomerCredentials`.
- Kiểm thử dùng tài khoản/DB riêng hoặc API giả lập. Không tự đặt lại mật khẩu chủ shop để chạy test.

Chi tiết vận hành: `docs/OWNER_ACCOUNT_VI.md`.
