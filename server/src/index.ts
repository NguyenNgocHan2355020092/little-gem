import { createApp } from "./app.js";
import { database, query } from "./db.js";
async function start() {
const db = await database();
if (
  !(
    await query(
      db,
      "SELECT VersionNumber FROM dbo.SchemaVersions WHERE VersionNumber=2",
    )
  ).recordset.length
)
  throw new Error("Run migration 05_store_backend.sql before starting API.");
if (
  process.env.NODE_ENV === "production" &&
  process.env.COOKIE_SECURE !== "true"
)
  throw new Error("Production requires HTTPS and COOKIE_SECURE=true.");
createApp().listen(Number(process.env.PORT || 3000), "0.0.0.0", () =>
  console.log(`Little Gem API ready: http://localhost:${process.env.PORT || 3000}`),
);
}
start().catch((error) => {
  const code = error.code || error.originalError?.code;
  const number = error.number || error.originalError?.info?.number;
  const reason = !process.env.DB_USER || !process.env.DB_PASSWORD || process.env.DB_USER.toLowerCase() === "sa"
    ? "Điền DB_USER và DB_PASSWORD của tài khoản SQL ứng dụng trong server/.env. Không dùng sa và không chép đè .env hiện có."
    : code === "ELOGIN" ? "SQL Server từ chối đăng nhập. Kiểm tra DB_USER, DB_PASSWORD và quyền vào DB_NAME."
    : ["ESOCKET", "ETIMEOUT", "ECONNREFUSED"].includes(code) ? "Không kết nối được SQL Server. Kiểm tra SQL đã chạy và DB_HOST/DB_PORT khớp cổng Docker."
    : number === 208 || String(error.message).includes("migration") ? "Database thiếu cấu trúc backend. Kiểm tra DB_NAME và migration 05_store_backend.sql."
    : "Không khởi động được API. Kiểm tra cấu hình SQL, chứng chỉ và quyền database trong docs/BACKEND_ADMIN_VI.md.";
  console.error(`Little Gem: backend chưa chạy. ${reason} (Mã: ${code || number || "CONFIG"})`);
  process.exit(1);
});
