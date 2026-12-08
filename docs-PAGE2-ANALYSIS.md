# Little Gem — Phân tích Page 2

Nguồn: Figma `VrUjYxvjL1T8BI4P25dqJx`, Page 2 (`151:94`). Page 1 đã có frontend riêng và không thuộc phạm vi dựng lại. Loại trừ `pallette`, `webname`, hình tham chiếu rời và các component set khỏi danh sách màn hình.

## Màn hình theo thứ tự trên Page

| Thứ tự | Frame | ID | Kích thước gốc | Vai trò |
|---|---|---|---|---|
| 1 | home | `130:94` | 1728 × 2363 | Trang chủ, nhóm phân loại và sản phẩm nổi bật |
| 2 | product list 1 | `244:115` | 1728 × 2183 | Best-selling / Just arrived, lưới 4 cột × 3 hàng |
| 3 | product list 2 | `280:1583` | 1728 × 2183 | Necklace / Bracelet / Earrings, lưới 4 cột × 3 hàng |
| 4 | product detail | `246:485` | 1728 × 2134 | Sản phẩm Cháng Qīng, chuyện sản phẩm và ảnh chi tiết |

## Cấu trúc và style

- Cả bốn màn hình có header 1728 × 88 ở đầu và footer 1728 × 358 ở cuối. Header gồm logo và cụm search / bag / login. Footer dùng Auto Layout dọc, gap 48 px, padding 56 / 163 / 28 / 155 px; các cột liên kết dùng gap 16 px.
- `home`: footer ở y=2005, Component 3 (dải sản phẩm) ở x=156 y=1380, ba instance phân loại ở x=314/789/1250 và y≈943–959. Component 3 rộng 3280 px, tràn khỏi artboard để tạo dải ngang. 61 node có Auto Layout.
- `product list 1`: 12 card rộng 382.5 × 466 px; cột x=67/485/903/1321, hàng y=255/767/1279. Tiêu đề ở x=67 y=175, Show more ở y=1761, footer y=1825. 82 node có Auto Layout.
- `product list 2`: cùng lưới và footer, tiêu đề mặc định Bracelet. 82 node có Auto Layout.
- `product detail`: nền sản phẩm ở 0..1041, thông tin và sản phẩm trên nền, thanh mini ảnh bên trái, bộ ảnh detail phía dưới, footer ở y=1776. 14 node có Auto Layout.
- Font được dùng: Bona Nova SC, Montserrat, và một số layer Inter. Màu chủ đạo được quan sát trong design context: nền trắng `#fff`, header/footer xám đậm `#5a5854`, chữ nâu `#9a7f62`, nhấn vàng `#d18d00`, chữ phụ xám. Các giá trị từng node phải lấy từ context tương ứng khi triển khai.

## Luồng điều hướng

```mermaid
flowchart TD
  H[home] -->|SEE MORE, Component 3| L1[product list 1]
  H -->|Necklace / Bracelet / Earrings| L2[product list 2]
  L1 -->|Sale product model| D[product detail]
  L1 -->|logo| H
  L2 -->|logo| H
  D -->|logo| H
```

Figma xác nhận các cạnh SEE MORE, Sale product model và logo. Ba cạnh phân loại từ home sang `product list 2` là yêu cầu nghiệp vụ do chủ dự án xác nhận; không có reaction `NAVIGATE` tương ứng trong file. Không có `flowStartingPoints` ở cấp Page 2; dùng `home` làm entry theo thứ tự Page và phạm vi đã xác nhận.

## Tương tác và animation

| Thành phần | Trigger / hành động | Thông số từ Figma |
|---|---|---|
| Category instances 6/7/8 ở home | ON_HOVER → variant hover | SMART_ANIMATE, EASE_OUT, 0.2 s |
| Cart add button mini | ON_CLICK → variant Check | transition `null` (đổi tức thì) |
| Selector ở list 1 | ON_CLICK → variant Bectsellsection | SMART_ANIMATE, EASE_OUT, 0.3 s |
| Selector ở list 2 | ON_CLICK → variant braceletsection | SMART_ANIMATE, EASE_OUT, 0.2 s |
| Product Story Show more | ON_CLICK → variant full | transition `null` |
| Add to cart ở detail | ON_CLICK → variant remove | transition `null` |
| Năm product mini ở detail | ON_HOVER → variant hover | SMART_ANIMATE, GENTLE, 1.0220938 s |
| Open mini product list | ON_CLICK → variant OPEN | SMART_ANIMATE, EASE_OUT, 0.3 s |

`get_motion_context(recursive=true)` trả `nodes: []` cho cả bốn màn hình. Không phát hiện dữ liệu keyframe độc lập hoặc cạnh Dissolve/Move In/Slide In. `GENTLE` chưa có đường cong cubic-bezier cụ thể trong reaction; cần mô phỏng gần nhất và ghi chú trong code. Không tự gán thời gian cho các cạnh NAVIGATE có transition `null`.

## Assets

- Header: logo Little Gems, search, shopping bag, login.
- Home: SVG Necklace / Bracelet / Earrings ở variant thường và hover; icon cart, arrow, Instagram; ảnh sản phẩm.
- Danh mục: ảnh `Product photograph`, icon cart, footer Instagram, icon header. `product list 1` có ảnh riêng cho Sale product model.
- Detail: main product image (`liftapp`), product background (`Gemini_Generated_Image_z2q2o5z2q2o5z2q2`), năm ảnh `Product detail pic`, năm `Product mini`, cart plus, arrow/line và header/footer assets.
- Các URL asset trả từ `get_design_context` là tạm thời. Tải từng asset về `public` và dùng đường dẫn local; không dùng ảnh chụp toàn Frame làm UI.

## Mô hình dữ liệu chuẩn bị cho database

Mỗi sản phẩm có `id/slug`, `mainPic` (dùng chung ở hero và mini list), `background`, `name`, `transName?`, `material`, `salePrice`, `originalPrice?`, `menh`, `story`, `detailPictures[]`, `category` (`necklace` / `bracelet` / `earrings`) và nhóm hiển thị (`bestSelling`, `justArrived`). `category` chỉ dùng lọc, không hiện trong detail. Dữ liệu hiện tại là mock; nguồn dữ liệu được trừu tượng hóa để đổi sang API/database sau này. Chỉ card Sale product model của list 1 mở detail trong bản minh hoạ. Bộ ảnh detail có chế độ xem toàn màn hình theo yêu cầu nghiệp vụ, dù Figma chưa khai báo reaction tương ứng.

## Chưa xác định trong Figma

- Chi tiết easing `GENTLE` và keyframe layer-level.
- Reaction điều hướng từ ba nhóm category ở home, tương tác phóng toàn màn hình ảnh detail và hành vi sau khi có database: được triển khai theo yêu cầu đã xác nhận, đánh dấu là logic ứng dụng bổ sung.
- Backend, API endpoint, cấu trúc database và ảnh/thông tin thật của các sản phẩm chưa được cung cấp; frontend dùng repository mock có cùng contract.
