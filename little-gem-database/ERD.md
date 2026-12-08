# Little Gem — quan hệ dữ liệu

## Sản phẩm

```mermaid
erDiagram
    Categories ||--o{ Products : classifies
    Elements ||--o{ Products : assigns
    Products ||--o{ ProductImages : images
    Products ||--o{ ProductStoryBlocks : story
    Products ||--o{ ProductCollections : memberships
    Collections ||--o{ ProductCollections : contains
```

Mỗi sản phẩm chỉ có một Category và một Element. `ProductCollections` không có dòng nào nếu sản phẩm không được gắn nhóm đặc biệt; mỗi cặp sản phẩm/nhóm chỉ tồn tại một lần. Ba ảnh đầu là duy nhất theo vai trò, ảnh detail có thứ tự.

## Khách hàng và giỏ hàng

```mermaid
erDiagram
    Customers ||--o{ CustomerAddresses : saves
    Customers ||--o| CustomerCredentials : authenticates
    Customers ||--o{ CustomerSessions : sessions
    Customers ||--o{ PasswordResetTokens : recovery
    Customers o|--o{ Carts : owns
    Carts ||--o{ CartItems : contains
    Products ||--o{ CartItems : selects
```

Giỏ khách vãng lai dùng hash guest token thay cho CustomerId. Có thể có nhiều giỏ lịch sử nhưng tối đa một giỏ active cho mỗi khách hàng. Địa chỉ mặc định tối đa một dòng mỗi khách.

## Đơn hàng và kho

```mermaid
erDiagram
    Customers o|--o{ Orders : places
    Carts o|--o| Orders : converts
    Orders ||--|{ OrderItems : contains
    Products ||--o{ OrderItems : references
    Orders ||--o{ OrderStatusHistory : records
    Orders o|--o{ InventoryMovements : explains
    Products ||--o{ InventoryMovements : changes
```

Đơn có ít nhất một dòng là quy tắc backend, chưa được khóa ngoại SQL bảo đảm. Sản phẩm/giá/người nhận trong đơn là snapshot; sửa hồ sơ hay catalog không thay đổi chúng. Kho trừ khi đặt đơn trong transaction, không trừ khi thêm giỏ.

## Thanh toán, chứng từ và giao hàng

```mermaid
erDiagram
    Orders ||--o{ Payments : attempts
    Payments o|--o{ PaymentEvents : receives
    Payments ||--o{ Refunds : refunds
    Orders ||--o| Invoices : documents
    Orders ||--o| Shipments : ships
    ShippingMethods ||--o{ Orders : selected
```

Trạng thái thanh toán tách khỏi trạng thái đơn. Một đơn có thể thử thanh toán nhiều lần; backend đối chiếu số tiền thu và hoàn. Bản đầu hỗ trợ một kiện và một chứng từ nội bộ mỗi đơn.
