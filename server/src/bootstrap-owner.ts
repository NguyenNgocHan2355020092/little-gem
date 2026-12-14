import { registration } from "./domain.js";
import { hashPassword, audit, type User } from "./security.js";
import { query, transaction, database } from "./db.js";
const input = registration.parse({
  email: process.env.OWNER_EMAIL,
  name: process.env.OWNER_NAME,
  password: process.env.OWNER_PASSWORD,
});
const hash = await hashPassword(input.password);
await transaction(async (db) => {
  if (
    (
      await query(
        db,
        "SELECT CustomerId FROM dbo.Customers WITH (UPDLOCK,HOLDLOCK) WHERE AccountRole='owner'",
      )
    ).recordset.length
  )
    throw new Error("Owner already exists; bootstrap cannot overwrite it.");
  const id = (
    await query(
      db,
      "INSERT dbo.Customers(Email,FullName,AccountRole) OUTPUT CONVERT(varchar(20),inserted.CustomerId) id VALUES(@email,@name,'owner')",
      { email: input.email, name: input.name },
    )
  ).recordset[0].id;
  await query(
    db,
    "INSERT dbo.CustomerCredentials(CustomerId,PasswordHash) VALUES(@id,@hash)",
    { id, hash },
  );
  await audit(
    db,
    { id, name: input.name, email: input.email, role: "owner" } as User,
    "account.bootstrap",
    id,
    "Khởi tạo chủ cửa hàng",
  );
});
console.log("Owner created. Remove OWNER_PASSWORD from environment.");
await (await database()).close();
