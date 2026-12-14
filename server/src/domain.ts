import { z } from "zod";
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}
export const id = z
  .string()
  .regex(/^[1-9][0-9]{0,18}$/)
  .refine((v) => BigInt(v) <= 9223372036854775807n);
export const version = z.string().regex(/^[a-f0-9]{16}$/i);
export const money = z.number().int().min(1).max(9999999999);
export const credentials = z.object({
  email: z
    .string()
    .email()
    .max(254)
    .transform((v) => v.toLowerCase()),
  password: z.string().min(12).max(128),
});
export const registration = credentials.extend({
  name: z.string().trim().min(1).max(200),
});
export const profileInput = registration.omit({ password: true }).extend({
  phone: z.string().trim().regex(/^(?:(?:0|\+84)[0-9]{9,10})?$/),
  gender: z.enum(['', 'female', 'male', 'other']),
  dateOfBirth: z.string().refine(value => value === '' || (/^\d{4}-\d{2}-\d{2}$/.test(value)
    && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value
    && value >= '1900-01-01' && value <= new Date().toISOString().slice(0, 10)), 'Ngày sinh không hợp lệ.'),
});
export const addressInput = z.object({
  recipient: z.string().trim().min(1).max(200),
  phone: z.string().regex(/^(?:0|\+84)[0-9]{9,10}$/),
  address: z.string().trim().min(5).max(300),
  ward: z.string().trim().min(1).max(100),
  regionId: z.number().int().positive(),
  isDefault: z.boolean().default(false),
});
export const imageUrl = z
  .string()
  .max(1000)
  .refine(
    (v) =>
      (/^\/(assets|uploads)\/[a-zA-Z0-9_./% -]+$/.test(v) &&
        !v.includes("..")) ||
      /^https:\/\/[^\s]+$/.test(v),
    "Use a stable HTTPS URL or /assets/ or /uploads/ path",
  );
const image = z.object({
  role: z.enum(["default", "main", "background", "detail"]),
  url: imageUrl,
  alt: z.string().trim().min(1).max(300),
  sort: z.number().int().min(0).max(100),
});
export const productInput = z
  .object({
    code: z.string().trim().min(1).max(50),
    slug: z
      .string()
      .regex(/^[a-z0-9-]+$/)
      .max(160),
    name: z.string().trim().min(1).max(200),
    phoneticName: z.string().trim().min(1).max(200).nullable(),
    category: z.enum(["necklace", "bracelet", "earrings"]),
    element: z.enum(["kim", "moc", "thuy", "hoa", "tho"]),
    material: z.string().trim().min(1).max(500),
    listPrice: money,
    salePrice: money.nullable(),
    status: z.enum(["draft", "active", "archived"]),
    collections: z.array(z.enum(["bestSelling", "justArrived"])).max(2),
    images: z.array(image).max(103),
    story: z
      .array(
        z.object({
          heading: z.string().max(500).nullish(),
          body: z.string().max(20000),
        }),
      )
      .max(50),
    version: version.optional(),
  })
  .superRefine((v, c) => {
    if (v.salePrice !== null && v.salePrice >= v.listPrice)
      c.addIssue({
        code: "custom",
        message: "Giá giảm phải nhỏ hơn giá niêm yết.",
      });
    if (new Set(v.collections).size !== v.collections.length)
      c.addIssue({ code: "custom", message: "Nhóm sản phẩm bị trùng." });
    const keys = v.images.map((i) => i.role + ":" + i.sort);
    if (
      new Set(keys).size !== keys.length ||
      v.images.some((i) => i.role !== "detail" && i.sort !== 0)
    )
      c.addIssue({
        code: "custom",
        message: "Vai trò/thứ tự ảnh bị trùng hoặc không hợp lệ.",
      });
    if (
      v.status === "active" &&
      ["default", "main", "background"].some(
        (role) => !v.images.some((i) => i.role === role),
      )
    )
      c.addIssue({
        code: "custom",
        message: "Sản phẩm đang bán cần ảnh danh sách, ảnh chính và ảnh nền.",
      });
  });
export const checkoutInput = z
  .object({
    requestKey: z.string().uuid(),
    expectedTotal: z.number().int().min(1).max(9999999999999),
    items: z
      .array(
        z.object({ productId: id, quantity: z.number().int().min(1).max(999) }),
      )
      .min(1)
      .max(50),
    regionId: z.number().int().positive(),
    recipient: z.string().trim().min(1).max(200),
    phone: z.string().regex(/^(?:0|\+84)[0-9]{9,10}$/),
    address: z.string().trim().min(5).max(300),
    ward: z.string().trim().min(1).max(100),
    note: z.string().max(2000).default(""),
    paymentMethod: z.literal('cod').optional(),
    deliveryMethod: z.literal('standard').optional(),
  })
  .superRefine((v, c) => {
    if (new Set(v.items.map((i) => i.productId)).size !== v.items.length)
      c.addIssue({ code: "custom", message: "Sản phẩm bị trùng." });
  });
export function canTransition(from: string, to: string) {
  return (
    (
      {
        pending: ["confirmed", "cancelled"],
        confirmed: ["processing", "cancelled"],
        processing: ["shipped", "cancelled"],
        shipped: ["delivered"],
        delivered: [],
        cancelled: [],
      } as Record<string, string[]>
    )[from]?.includes(to) ?? false
  );
}
export function auditActor(name: string, deletedAt: unknown) {
  return {
    name,
    deleted: !!deletedAt,
    label: deletedAt ? "Tài khoản đã xóa" : null,
  };
}
