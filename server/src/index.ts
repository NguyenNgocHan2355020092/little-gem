import { createApp } from "./app.js";
import { database, query } from "./db.js";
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
  console.log("Little Gem API ready"),
);
