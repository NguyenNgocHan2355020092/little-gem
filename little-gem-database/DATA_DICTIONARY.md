# Little Gem — Từ điển dữ liệu

25 bảng. Các tên cột được giữ giống script để dev tra cứu trực tiếp. Ý nghĩa nghiệp vụ và ánh xạ UI xem README_VI.md. Cột tính sẵn không cần gửi khi INSERT.

## SchemaVersions

| Cột | Kiểu SQL | NULL | Khóa / DEFAULT |
|---|---|---|---|
| `VersionNumber` | `int` | Không | PK |
| `Description` | `nvarchar(200)` | Không | — |
| `AppliedAt` | `datetime2(3)` | Không | DEFAULT SYSUTCDATETIME() |

## Categories

| Cột | Kiểu SQL | NULL | Khóa / DEFAULT |
|---|---|---|---|
| `CategoryCode` | `varchar(20)` | Không | PK |
| `DisplayName` | `nvarchar(100)` | Không | — |

## Elements

| Cột | Kiểu SQL | NULL | Khóa / DEFAULT |
|---|---|---|---|
| `ElementCode` | `varchar(10)` | Không | PK |
| `VietnameseName` | `nvarchar(20)` | Không | — |
| `Pinyin` | `nvarchar(20)` | Không | — |
| `DisplayColor` | `char(7)` | Có | — |

## Collections

| Cột | Kiểu SQL | NULL | Khóa / DEFAULT |
|---|---|---|---|
| `CollectionCode` | `varchar(20)` | Không | PK |
| `DisplayName` | `nvarchar(100)` | Không | — |

## Products

| Cột | Kiểu SQL | NULL | Khóa / DEFAULT |
|---|---|---|---|
| `ProductId` | `bigint` | Không | IDENTITY(1,1); PK |
| `ProductCode` | `varchar(50)` | Không | UNIQUE |
| `Slug` | `varchar(160)` | Không | UNIQUE |
| `DisplayName` | `nvarchar(200)` | Không | — |
| `PhoneticName` | `nvarchar(200)` | Có | — |
| `CategoryCode` | `varchar(20)` | Không | FK → dbo.Categories(CategoryCode) |
| `ElementCode` | `varchar(10)` | Không | FK → dbo.Elements(ElementCode) |
| `Material` | `nvarchar(500)` | Không | — |
| `ListPrice` | `decimal(12,2)` | Không | — |
| `SalePrice` | `decimal(12,2)` | Có | — |
| `Currency` | `char(3)` | Không | DEFAULT 'USD' |
| `StockQuantity` | `int` | Không | DEFAULT 0 |
| `ProductStatus` | `varchar(10)` | Không | DEFAULT 'draft' |
| `CreatedAt` | `datetime2(3)` | Không | DEFAULT SYSUTCDATETIME() |
| `UpdatedAt` | `datetime2(3)` | Không | DEFAULT SYSUTCDATETIME() |
| `RowVersion` | `rowversion` | Không | — |

## ProductImages

| Cột | Kiểu SQL | NULL | Khóa / DEFAULT |
|---|---|---|---|
| `ProductImageId` | `bigint` | Không | IDENTITY(1,1); PK |
| `ProductId` | `bigint` | Không | FK → dbo.Products(ProductId) |
| `ImageRole` | `varchar(12)` | Không | — |
| `ImageUrl` | `nvarchar(1000)` | Không | — |
| `AltText` | `nvarchar(300)` | Không | — |
| `SortOrder` | `int` | Không | DEFAULT 0 |

Khóa ghép: `CONSTRAINT UQ_ProductImages_Position UNIQUE(ProductId, ImageRole, SortOrder)`.

## ProductStoryBlocks

| Cột | Kiểu SQL | NULL | Khóa / DEFAULT |
|---|---|---|---|
| `StoryBlockId` | `bigint` | Không | IDENTITY(1,1); PK |
| `ProductId` | `bigint` | Không | FK → dbo.Products(ProductId) |
| `SortOrder` | `int` | Không | — |
| `Heading` | `nvarchar(500)` | Có | — |
| `Body` | `nvarchar(max)` | Không | DEFAULT N'' |
| `RunsJson` | `nvarchar(max)` | Có | — |

Khóa ghép: `CONSTRAINT UQ_ProductStoryBlocks_Position UNIQUE(ProductId, SortOrder)`.

## ProductCollections

| Cột | Kiểu SQL | NULL | Khóa / DEFAULT |
|---|---|---|---|
| `ProductId` | `bigint` | Không | FK → dbo.Products(ProductId) |
| `CollectionCode` | `varchar(20)` | Không | FK → dbo.Collections(CollectionCode) |
| `SortOrder` | `int` | Không | DEFAULT 0 |
| `AssignedAt` | `datetime2(3)` | Không | DEFAULT SYSUTCDATETIME() |

Khóa ghép: `CONSTRAINT PK_ProductCollections PRIMARY KEY(ProductId, CollectionCode)`.

## Customers

| Cột | Kiểu SQL | NULL | Khóa / DEFAULT |
|---|---|---|---|
| `CustomerId` | `bigint` | Không | IDENTITY(1,1); PK |
| `PublicId` | `uniqueidentifier` | Không | UNIQUE; DEFAULT NEWID() |
| `Email` | `nvarchar(254)` | Không | UNIQUE |
| `FullName` | `nvarchar(200)` | Không | — |
| `Phone` | `nvarchar(32)` | Có | — |
| `AvatarUrl` | `nvarchar(1000)` | Có | — |
| `EmailVerifiedAt` | `datetime2(3)` | Có | — |
| `IsActive` | `bit` | Không | DEFAULT 1 |
| `CreatedAt` | `datetime2(3)` | Không | DEFAULT SYSUTCDATETIME() |
| `UpdatedAt` | `datetime2(3)` | Không | DEFAULT SYSUTCDATETIME() |
| `RowVersion` | `rowversion` | Không | — |

## CustomerCredentials

| Cột | Kiểu SQL | NULL | Khóa / DEFAULT |
|---|---|---|---|
| `CustomerId` | `bigint` | Không | PK; FK → dbo.Customers(CustomerId) |
| `PasswordHash` | `varchar(512)` | Không | — |
| `PasswordChangedAt` | `datetime2(3)` | Không | DEFAULT SYSUTCDATETIME() |

## CustomerSessions

| Cột | Kiểu SQL | NULL | Khóa / DEFAULT |
|---|---|---|---|
| `SessionId` | `uniqueidentifier` | Không | PK; DEFAULT NEWID() |
| `CustomerId` | `bigint` | Không | FK → dbo.Customers(CustomerId) |
| `TokenHash` | `binary(32)` | Không | UNIQUE |
| `CreatedAt` | `datetime2(3)` | Không | DEFAULT SYSUTCDATETIME() |
| `ExpiresAt` | `datetime2(3)` | Không | — |
| `RevokedAt` | `datetime2(3)` | Có | — |

## PasswordResetTokens

| Cột | Kiểu SQL | NULL | Khóa / DEFAULT |
|---|---|---|---|
| `ResetId` | `bigint` | Không | IDENTITY(1,1); PK |
| `CustomerId` | `bigint` | Không | FK → dbo.Customers(CustomerId) |
| `TokenHash` | `binary(32)` | Không | UNIQUE |
| `CreatedAt` | `datetime2(3)` | Không | DEFAULT SYSUTCDATETIME() |
| `ExpiresAt` | `datetime2(3)` | Không | — |
| `ConsumedAt` | `datetime2(3)` | Có | — |
| `AttemptCount` | `int` | Không | DEFAULT 0 |

## CustomerAddresses

| Cột | Kiểu SQL | NULL | Khóa / DEFAULT |
|---|---|---|---|
| `AddressId` | `bigint` | Không | IDENTITY(1,1); PK |
| `CustomerId` | `bigint` | Không | FK → dbo.Customers(CustomerId) |
| `Label` | `nvarchar(100)` | Có | — |
| `RecipientName` | `nvarchar(200)` | Không | — |
| `Phone` | `nvarchar(32)` | Không | — |
| `AddressLine1` | `nvarchar(300)` | Không | — |
| `AddressLine2` | `nvarchar(300)` | Có | — |
| `City` | `nvarchar(100)` | Không | — |
| `Region` | `nvarchar(100)` | Có | — |
| `PostalCode` | `nvarchar(20)` | Có | — |
| `CountryCode` | `char(2)` | Không | — |
| `IsDefault` | `bit` | Không | DEFAULT 0 |
| `CreatedAt` | `datetime2(3)` | Không | DEFAULT SYSUTCDATETIME() |
| `UpdatedAt` | `datetime2(3)` | Không | DEFAULT SYSUTCDATETIME() |

## Carts

| Cột | Kiểu SQL | NULL | Khóa / DEFAULT |
|---|---|---|---|
| `CartId` | `uniqueidentifier` | Không | PK; DEFAULT NEWID() |
| `CustomerId` | `bigint` | Có | FK → dbo.Customers(CustomerId) |
| `GuestTokenHash` | `binary(32)` | Có | — |
| `CartStatus` | `varchar(12)` | Không | DEFAULT 'active' |
| `CreatedAt` | `datetime2(3)` | Không | DEFAULT SYSUTCDATETIME() |
| `UpdatedAt` | `datetime2(3)` | Không | DEFAULT SYSUTCDATETIME() |
| `ExpiresAt` | `datetime2(3)` | Có | — |
| `RowVersion` | `rowversion` | Không | — |

## CartItems

| Cột | Kiểu SQL | NULL | Khóa / DEFAULT |
|---|---|---|---|
| `CartId` | `uniqueidentifier` | Không | FK → dbo.Carts(CartId) |
| `ProductId` | `bigint` | Không | FK → dbo.Products(ProductId) |
| `Quantity` | `int` | Không | — |
| `AddedAt` | `datetime2(3)` | Không | DEFAULT SYSUTCDATETIME() |

Khóa ghép: `CONSTRAINT PK_CartItems PRIMARY KEY(CartId, ProductId)`.

## ShippingMethods

| Cột | Kiểu SQL | NULL | Khóa / DEFAULT |
|---|---|---|---|
| `ShippingMethodCode` | `varchar(20)` | Không | PK |
| `DisplayName` | `nvarchar(100)` | Không | — |
| `Price` | `decimal(12,2)` | Có | — |
| `Currency` | `char(3)` | Không | DEFAULT 'USD' |
| `MinBusinessDays` | `int` | Có | — |
| `MaxBusinessDays` | `int` | Có | — |
| `IsActive` | `bit` | Không | DEFAULT 0 |

## Orders

| Cột | Kiểu SQL | NULL | Khóa / DEFAULT |
|---|---|---|---|
| `OrderId` | `bigint` | Không | IDENTITY(1,1); PK |
| `PublicId` | `uniqueidentifier` | Không | UNIQUE; DEFAULT NEWID() |
| `OrderNumber` | `varchar(40)` | Không | UNIQUE |
| `CheckoutKey` | `uniqueidentifier` | Không | UNIQUE |
| `RequestHash` | `binary(32)` | Không | — |
| `CustomerId` | `bigint` | Có | FK → dbo.Customers(CustomerId) |
| `CartId` | `uniqueidentifier` | Có | FK → dbo.Carts(CartId) |
| `OrderStatus` | `varchar(20)` | Không | DEFAULT 'pending' |
| `CustomerName` | `nvarchar(200)` | Không | — |
| `CustomerEmail` | `nvarchar(254)` | Không | — |
| `CustomerPhone` | `nvarchar(32)` | Không | — |
| `RecipientName` | `nvarchar(200)` | Không | — |
| `RecipientPhone` | `nvarchar(32)` | Không | — |
| `AddressLine1` | `nvarchar(300)` | Không | — |
| `AddressLine2` | `nvarchar(300)` | Có | — |
| `City` | `nvarchar(100)` | Không | — |
| `Region` | `nvarchar(100)` | Có | — |
| `PostalCode` | `nvarchar(20)` | Có | — |
| `CountryCode` | `char(2)` | Không | — |
| `ShippingMethodCode` | `varchar(20)` | Không | FK → dbo.ShippingMethods(ShippingMethodCode) |
| `ShippingMethodName` | `nvarchar(100)` | Không | — |
| `Currency` | `char(3)` | Không | DEFAULT 'USD' |
| `Subtotal` | `decimal(14,2)` | Không | — |
| `DiscountAmount` | `decimal(14,2)` | Không | DEFAULT 0 |
| `ShippingAmount` | `decimal(12,2)` | Không | — |
| `TaxIncludedAmount` | `decimal(14,2)` | Có | — |
| `TotalAmount` | `computed` | Tính sẵn | CONVERT(decimal(15,2), Subtotal - DiscountAmount + ShippingAmount) PERSISTED |
| `CustomerNote` | `nvarchar(2000)` | Có | — |
| `PaymentDueAt` | `datetime2(3)` | Có | — |
| `CreatedAt` | `datetime2(3)` | Không | DEFAULT SYSUTCDATETIME() |
| `UpdatedAt` | `datetime2(3)` | Không | DEFAULT SYSUTCDATETIME() |
| `RowVersion` | `rowversion` | Không | — |

## OrderItems

| Cột | Kiểu SQL | NULL | Khóa / DEFAULT |
|---|---|---|---|
| `OrderItemId` | `bigint` | Không | IDENTITY(1,1); PK |
| `OrderId` | `bigint` | Không | FK → dbo.Orders(OrderId) |
| `ProductId` | `bigint` | Không | FK → dbo.Products(ProductId) |
| `ProductCode` | `varchar(50)` | Không | — |
| `DisplayName` | `nvarchar(200)` | Không | — |
| `PhoneticName` | `nvarchar(200)` | Có | — |
| `Material` | `nvarchar(500)` | Không | — |
| `CategoryCode` | `varchar(20)` | Không | — |
| `ElementCode` | `varchar(10)` | Không | — |
| `DefaultImageUrl` | `nvarchar(1000)` | Không | — |
| `Quantity` | `int` | Không | — |
| `UnitListPrice` | `decimal(12,2)` | Không | — |
| `UnitPrice` | `decimal(12,2)` | Không | — |
| `LineTotal` | `computed` | Tính sẵn | CONVERT(decimal(22,2), CONVERT(decimal(10,0), Quantity) * UnitPrice) PERSISTED |

Khóa ghép: `CONSTRAINT UQ_OrderItems_Product UNIQUE(OrderId, ProductId)`.

## OrderStatusHistory

| Cột | Kiểu SQL | NULL | Khóa / DEFAULT |
|---|---|---|---|
| `HistoryId` | `bigint` | Không | IDENTITY(1,1); PK |
| `OrderId` | `bigint` | Không | FK → dbo.Orders(OrderId) |
| `FromStatus` | `varchar(20)` | Có | — |
| `ToStatus` | `varchar(20)` | Không | — |
| `Reason` | `nvarchar(1000)` | Có | — |
| `ActorReference` | `nvarchar(200)` | Không | — |
| `ChangedAt` | `datetime2(3)` | Không | DEFAULT SYSUTCDATETIME() |

## Payments

| Cột | Kiểu SQL | NULL | Khóa / DEFAULT |
|---|---|---|---|
| `PaymentId` | `bigint` | Không | IDENTITY(1,1); PK |
| `OrderId` | `bigint` | Không | FK → dbo.Orders(OrderId) |
| `RequestKey` | `uniqueidentifier` | Không | UNIQUE |
| `PaymentMethod` | `varchar(10)` | Không | — |
| `Provider` | `varchar(50)` | Không | — |
| `ProviderTransactionId` | `varchar(200)` | Có | — |
| `PaymentStatus` | `varchar(20)` | Không | DEFAULT 'pending' |
| `Amount` | `decimal(15,2)` | Không | — |
| `Currency` | `char(3)` | Không | DEFAULT 'USD' |
| `CreatedAt` | `datetime2(3)` | Không | DEFAULT SYSUTCDATETIME() |
| `SettledAt` | `datetime2(3)` | Có | — |
| `FailureCode` | `varchar(100)` | Có | — |

## PaymentEvents

| Cột | Kiểu SQL | NULL | Khóa / DEFAULT |
|---|---|---|---|
| `PaymentEventId` | `bigint` | Không | IDENTITY(1,1); PK |
| `Provider` | `varchar(50)` | Không | — |
| `ProviderEventId` | `varchar(200)` | Không | — |
| `PaymentId` | `bigint` | Có | FK → dbo.Payments(PaymentId) |
| `EventType` | `varchar(100)` | Không | — |
| `ReceivedAt` | `datetime2(3)` | Không | DEFAULT SYSUTCDATETIME() |
| `ProcessedAt` | `datetime2(3)` | Có | — |

Khóa ghép: `CONSTRAINT UQ_PaymentEvents_ProviderEvent UNIQUE(Provider, ProviderEventId)`.

## Refunds

| Cột | Kiểu SQL | NULL | Khóa / DEFAULT |
|---|---|---|---|
| `RefundId` | `bigint` | Không | IDENTITY(1,1); PK |
| `PaymentId` | `bigint` | Không | FK → dbo.Payments(PaymentId) |
| `RequestKey` | `uniqueidentifier` | Không | UNIQUE |
| `ProviderRefundId` | `varchar(200)` | Có | — |
| `Amount` | `decimal(15,2)` | Không | — |
| `RefundStatus` | `varchar(10)` | Không | DEFAULT 'pending' |
| `Reason` | `nvarchar(1000)` | Không | — |
| `CreatedAt` | `datetime2(3)` | Không | DEFAULT SYSUTCDATETIME() |
| `CompletedAt` | `datetime2(3)` | Có | — |

## Shipments

| Cột | Kiểu SQL | NULL | Khóa / DEFAULT |
|---|---|---|---|
| `ShipmentId` | `bigint` | Không | IDENTITY(1,1); PK |
| `OrderId` | `bigint` | Không | UNIQUE; FK → dbo.Orders(OrderId) |
| `Carrier` | `nvarchar(100)` | Có | — |
| `TrackingNumber` | `nvarchar(100)` | Có | — |
| `ShipmentStatus` | `varchar(12)` | Không | DEFAULT 'preparing' |
| `ShippedAt` | `datetime2(3)` | Có | — |
| `DeliveredAt` | `datetime2(3)` | Có | — |

## Invoices

| Cột | Kiểu SQL | NULL | Khóa / DEFAULT |
|---|---|---|---|
| `InvoiceId` | `bigint` | Không | IDENTITY(1,1); PK |
| `OrderId` | `bigint` | Không | UNIQUE; FK → dbo.Orders(OrderId) |
| `InvoiceNumber` | `varchar(40)` | Không | UNIQUE |
| `InvoiceStatus` | `varchar(10)` | Không | DEFAULT 'issued' |
| `BuyerName` | `nvarchar(200)` | Không | — |
| `BuyerEmail` | `nvarchar(254)` | Không | — |
| `BillingAddress` | `nvarchar(1000)` | Không | — |
| `Currency` | `char(3)` | Không | DEFAULT 'USD' |
| `Subtotal` | `decimal(14,2)` | Không | — |
| `DiscountAmount` | `decimal(14,2)` | Không | — |
| `ShippingAmount` | `decimal(12,2)` | Không | — |
| `TaxIncludedAmount` | `decimal(14,2)` | Có | — |
| `TotalAmount` | `computed` | Tính sẵn | CONVERT(decimal(15,2), Subtotal - DiscountAmount + ShippingAmount) PERSISTED |
| `IssuedAt` | `datetime2(3)` | Không | DEFAULT SYSUTCDATETIME() |
| `DocumentUrl` | `nvarchar(1000)` | Có | — |

## InventoryMovements

| Cột | Kiểu SQL | NULL | Khóa / DEFAULT |
|---|---|---|---|
| `MovementId` | `bigint` | Không | IDENTITY(1,1); PK |
| `ProductId` | `bigint` | Không | FK → dbo.Products(ProductId) |
| `OrderId` | `bigint` | Có | FK → dbo.Orders(OrderId) |
| `RequestKey` | `uniqueidentifier` | Không | UNIQUE |
| `QuantityDelta` | `int` | Không | — |
| `QuantityAfter` | `int` | Không | — |
| `MovementType` | `varchar(12)` | Không | — |
| `Reason` | `nvarchar(1000)` | Không | — |
| `ActorReference` | `nvarchar(200)` | Không | — |
| `CreatedAt` | `datetime2(3)` | Không | DEFAULT SYSUTCDATETIME() |
