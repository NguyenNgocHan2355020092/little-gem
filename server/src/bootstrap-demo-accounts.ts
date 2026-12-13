import { hashPassword } from "./security.js";
import { database, query, transaction } from "./db.js";

const accounts = [
  { email: "demo-admin@littlegem.local", name: "Quản trị thử nghiệm", role: "seller", password: "LG-Admin-2026!Try" },
  { email: "demo-customer@littlegem.local", name: "Khách hàng thử nghiệm", role: "customer", password: "LG-Khach-2026!Try" },
];

await transaction(async db => {
  for (const account of accounts) {
    const existing = (await query(db, "SELECT CustomerId id FROM dbo.Customers WHERE Email=@email", { email: account.email })).recordset[0];
    if (existing) continue;
    const id = (await query(db, "INSERT dbo.Customers(Email,FullName,AccountRole) OUTPUT CONVERT(varchar(20),inserted.CustomerId) id VALUES(@email,@name,@role)", account)).recordset[0].id;
    await query(db, "INSERT dbo.CustomerCredentials(CustomerId,PasswordHash) VALUES(@id,@hash)", { id, hash: await hashPassword(account.password) });
  }
});
console.log("Demo accounts ready:", accounts.map(({ email, role }) => `${email} (${role})`).join(", "));
await (await database()).close();
