-- 34 tỉnh/thành phố theo Nghị quyết 202/2025/QH15.
-- https://baochinhphu.vn/nghi-quyet-cua-quoc-hoi-ve-sap-xep-don-vi-hanh-chinh-cap-tinh-102250612191145158.htm
-- Giữ mức phí hiện tại của cửa hàng: 30.000đ cho mọi tỉnh/thành.
-- Không thay đổi địa chỉ hoặc số tiền đã lưu trong đơn hàng cũ.
SET XACT_ABORT ON;
BEGIN TRANSACTION;
DECLARE @provinces TABLE (Name nvarchar(100) PRIMARY KEY);
INSERT @provinces VALUES
(N'An Giang'),(N'Bắc Ninh'),(N'Cà Mau'),(N'Cao Bằng'),(N'Cần Thơ'),
(N'Đà Nẵng'),(N'Đắk Lắk'),(N'Điện Biên'),(N'Đồng Nai'),(N'Đồng Tháp'),
(N'Gia Lai'),(N'Hà Nội'),(N'Hà Tĩnh'),(N'Hải Phòng'),(N'Hồ Chí Minh'),
(N'Huế'),(N'Hưng Yên'),(N'Khánh Hòa'),(N'Lai Châu'),(N'Lâm Đồng'),
(N'Lạng Sơn'),(N'Lào Cai'),(N'Nghệ An'),(N'Ninh Bình'),(N'Phú Thọ'),
(N'Quảng Ngãi'),(N'Quảng Ninh'),(N'Quảng Trị'),(N'Sơn La'),(N'Tây Ninh'),
(N'Thái Nguyên'),(N'Thanh Hóa'),(N'Tuyên Quang'),(N'Vĩnh Long');
UPDATE dbo.ShippingRegions SET IsActive=0
WHERE RegionName LIKE N'KIỂM THỬ%';
UPDATE r SET Fee=30000,IsActive=1
FROM dbo.ShippingRegions r JOIN @provinces p ON p.Name=r.RegionName;
INSERT dbo.ShippingRegions(RegionName,Fee,IsActive)
SELECT p.Name,30000,1 FROM @provinces p
WHERE NOT EXISTS(SELECT 1 FROM dbo.ShippingRegions r WITH(UPDLOCK,HOLDLOCK) WHERE r.RegionName=p.Name);
COMMIT;
