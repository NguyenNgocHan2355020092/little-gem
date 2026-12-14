# Đăng nhập Google và Facebook trên máy Mac

Bạn có thể bật Google trước và để trống Facebook. Apple luôn hiện thông báo chưa khả dụng. Các bước dưới đây dùng bản có backend trong thư mục `little-gem/`. Bản mẫu Figma và lệnh `dev:prototype` chỉ mô phỏng giao diện.

## 1. Chuẩn bị một lần

1. Sao lưu database `LittleGem`. Trong VS Code với tiện ích SQL Server, kết nối SQL Server local bằng tài khoản quản trị cơ sở dữ liệu. Chọn `LittleGem` và chạy toàn bộ [10_customer_identities.sql](../little-gem-database/10_customer_identities.sql) sau khi đã có quyền ứng dụng từ file 06. Script tạo bảng liên kết và quyền đọc, thêm bản ghi. Chạy lại được. Giữ nguyên các tài khoản hiện có, không chạy lại file 01 hay lệnh tạo chủ cửa hàng.
2. Kiểm tra bằng câu lệnh sau. Kết quả cần có một dòng phiên bản 5.

```sql
SELECT VersionNumber, Description FROM dbo.SchemaVersions
WHERE VersionNumber = 5 AND OBJECT_ID('dbo.CustomerIdentities', 'U') IS NOT NULL;
```

3. Mở `little-gem/server/.env` trên máy. Giữ nguyên thông tin SQL và các mục khác. Sửa dòng `APP_ORIGIN` hiện có và thêm những biến còn thiếu theo [mẫu](../server/.env.example). Không tạo hai dòng trùng tên. Không gửi khóa qua chat, đưa vào Git hoặc dùng tiền tố `VITE_` cho khóa.

```dotenv
APP_ORIGIN=http://localhost:5180
COOKIE_SECURE=false
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
FACEBOOK_APP_ID=
FACEBOOK_APP_SECRET=
```

Dùng cùng một địa chỉ trên trình duyệt, trong cấu hình API và trên trang quản trị dịch vụ. `localhost` và `127.0.0.1` có cookie riêng. Đăng nhập cùng một tài khoản trên hai địa chỉ sẽ thấy cùng giỏ hàng nếu dùng chung cơ sở dữ liệu. Nếu đổi địa chỉ khi đang thử, hãy bắt đầu lại từ trang đăng nhập. Cổng 5180 của Vite chuyển yêu cầu `/api` đến cổng 3000.

## 2. Google

1. Mở [Google Cloud Console](https://console.cloud.google.com/auth/clients). Chọn hoặc tạo dự án Little Gem. Trong Google Auth Platform, khai báo tên ứng dụng, email hỗ trợ và email liên hệ. Với Gmail cá nhân, chọn **External** và giữ chế độ **Testing**. Little Gem chỉ xin `openid email profile` nên [Google cho phép thử mà không cần thêm từng địa chỉ vào Test users](https://support.google.com/cloud/answer/15549945?hl=en). Nếu sau này xin thêm quyền, hãy kiểm tra lại điều kiện này.
2. Trong **Clients → Create client**, chọn **Web application**. Thêm địa chỉ dưới đây vào **Authorized redirect URIs**, lưu lại. Luồng này dùng máy chủ trao đổi mã xác thực, chỉ xin `openid email profile`.

```text
http://localhost:5180/api/auth/oauth/google/callback
```

3. Điền Client ID và Client secret vào hai biến `GOOGLE_` tương ứng. Lưu khóa ngay khi tạo. Xem [hướng dẫn OAuth web của Google](https://developers.google.com/identity/protocols/oauth2/web-server) và [thông tin hồ sơ Google](https://developers.google.com/identity/openid-connect/reference).

## 3. Facebook

1. Mở [Meta for Developers](https://developers.facebook.com/apps/), tạo ứng dụng Little Gem với chức năng xác thực người dùng bằng Facebook Login. Giữ chế độ phát triển. Dùng tài khoản có [vai trò trong ứng dụng](https://developers.facebook.com/docs/apps/managing-development-cycle), ví dụ quản trị viên, nhà phát triển hoặc người thử đã nhận lời mời.
2. Trong phần tùy chỉnh Facebook Login, bật đăng nhập OAuth trên web và quyền `email` cùng `public_profile`. Ở chế độ phát triển, Meta tự cho phép chuyển hướng về `http://localhost`. Mở Little Gem bằng `http://localhost:5180`. Bạn không cần nhập địa chỉ HTTP dưới đây vào **URI chuyển hướng OAuth hợp lệ**, kể cả khi công cụ kiểm tra URI báo lỗi. Nếu dùng HTTPS, đăng ký chính xác địa chỉ HTTPS ở mục 5.

```text
http://localhost:5180/api/auth/oauth/facebook/callback
```

3. Trong **App settings → Basic**, điền App ID và App secret vào `FACEBOOK_APP_ID` và `FACEBOOK_APP_SECRET` trên máy. Xem [luồng đăng nhập của Meta](https://developers.facebook.com/docs/facebook-login/guides/advanced/manual-flow/) và [bảo vệ yêu cầu Graph API](https://developers.facebook.com/docs/graph-api/guides/secure-requests/).

## 4. Khởi động và thử

Sau mỗi lần sửa `server/.env`, dừng và chạy lại API. Từ thư mục `little-gem/`, chạy hai lệnh sau trong hai cửa sổ Terminal riêng. Nếu frontend đã chạy đúng cổng, giữ nguyên tiến trình đó.

```sh
npm --prefix server run dev
```

```sh
npm run dev -- --host 127.0.0.1 --port 5180 --strictPort
```

- Mở [Đăng ký](http://localhost:5180/register) trên trình duyệt có kết nối Internet. Chọn Google hoặc Facebook và cho phép chia sẻ email. Dùng một email mới cho mỗi dịch vụ. Tránh tài khoản chủ cửa hàng.
- Lần đầu, cả hai nút đăng nhập và đăng ký đều tạo khách hàng rồi đăng nhập. Mở [Tài khoản](http://localhost:5180/account), kiểm tra tên và email, đăng xuất rồi [đăng nhập lại](http://localhost:5180/login) bằng cùng dịch vụ. Hồ sơ cũ phải xuất hiện.
- Nếu email đã dùng với mật khẩu hoặc dịch vụ khác, hãy đăng nhập theo cách ban đầu. Hệ thống không tự liên kết theo email. Chỉ khách hàng đang hoạt động được đăng nhập qua OAuth. Tài khoản OAuth chưa có mật khẩu riêng.
- Thử hủy ở trang xác thực. Bạn sẽ về biểu mẫu với thông báo hủy. Sau 10 phút, khi API khởi động lại hoặc khi mở lượt xác thực mới trong cùng trình duyệt, hãy bắt đầu lại.
- Nếu nút vẫn báo chưa khả dụng, kiểm tra cặp biến của dịch vụ, thư mục chạy API và việc khởi động lại. Nếu gặp lỗi redirect, kiểm tra giao thức, tên máy, cổng và đường dẫn, kể cả dấu gạch chéo cuối. Nếu Facebook thiếu email, kiểm tra quyền chia sẻ và email tài khoản. Nếu lỗi xảy ra sau khi quay lại Little Gem, kiểm tra bước SQL và quyền của `little_gem_app`.
- Để tắt một dịch vụ, để trống cặp biến của dịch vụ rồi khởi động lại API. Giữ lại bảng liên kết để các tài khoản có thể dùng lại khi bật dịch vụ.

## 5. Nếu Meta yêu cầu HTTPS trên localhost

Vite hỗ trợ hai biến đường dẫn chứng chỉ bên dưới. Nếu bạn đã có chứng chỉ localhost tin cậy, dùng trực tiếp đường dẫn của mình. Nếu cần tạo chứng chỉ trên Mac, có thể dùng [mkcert](https://github.com/FiloSottile/mkcert). Lệnh `mkcert -install` thêm cơ quan chứng thực cục bộ vào kho tin cậy của máy. Chỉ thực hiện khi bạn chấp nhận thay đổi này. Giữ khóa riêng ở ngoài thư mục dự án, không chia sẻ khóa của cơ quan chứng thực.

```sh
brew install mkcert
mkcert -install
mkdir -p "$HOME/.little-gem-certs"
mkcert -cert-file "$HOME/.little-gem-certs/localhost.pem" -key-file "$HOME/.little-gem-certs/localhost-key.pem" localhost 127.0.0.1
```

Đổi `APP_ORIGIN=https://localhost:5180`, `COOKIE_SECURE=true`, rồi khởi động lại API. Đăng ký các địa chỉ HTTPS tương ứng với từng dịch vụ đang dùng và đổi Site URL của Meta sang `https://localhost:5180/`.

```text
https://localhost:5180/api/auth/oauth/facebook/callback
https://localhost:5180/api/auth/oauth/google/callback
```

Dừng Vite HTTP, sau đó chạy lệnh sau từ `little-gem/` và mở [trang đăng nhập HTTPS](https://localhost:5180/login).

```sh
LG_HTTPS_CERT="$HOME/.little-gem-certs/localhost.pem" \
LG_HTTPS_KEY="$HOME/.little-gem-certs/localhost-key.pem" \
npm run dev -- --host 127.0.0.1 --port 5180 --strictPort
```

Nếu bảng điều khiển Meta vẫn từ chối địa chỉ, kiểm tra loại ứng dụng và thiết lập Facebook Login trước khi tiếp tục. Không bỏ qua cảnh báo chứng chỉ của trình duyệt. Cấu hình này dành cho một tiến trình API local. Không công khai máy chủ thử nghiệm, đặc biệt khi đang bật khôi phục mật khẩu demo.
