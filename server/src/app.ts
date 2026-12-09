import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import { ZodError } from "zod";
import { accounts } from "./accounts.js";
import { catalog } from "./catalog.js";
import { orders } from "./orders.js";
import { HttpError } from "./domain.js";
import { randomUUID } from "node:crypto";
export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet({ crossOriginResourcePolicy: { policy: "same-site" } }));
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());
  app.use(
    "/uploads",
    express.static("uploads", {
      immutable: true,
      maxAge: "1y",
      dotfiles: "deny",
    }),
  );
  app.use(
    "/api",
    rateLimit({
      windowMs: 60000,
      limit: 300,
      standardHeaders: "draft-8",
      legacyHeaders: false,
    }),
  );
  app.use("/api", (req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
      if (req.get("X-Little-Gem") !== "1")
        throw new HttpError(403, "Thiếu mã xác nhận yêu cầu.");
      const origin = req.get("Origin");
      if (
        origin &&
        origin !== (process.env.APP_ORIGIN || "http://localhost:5173")
      )
        throw new HttpError(403, "Nguồn yêu cầu không hợp lệ.");
    }
    next();
  });
  app.get("/api/health", (_req, res) =>
    res.json({ status: "ok", invoiceProvider: "not_configured" }),
  );
  app.use("/api", accounts, catalog, orders);
  app.use("/api", (_req, _res) => {
    throw new HttpError(404, "Không tìm thấy API.");
  });
  app.use(
    (
      err: any,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      if (err instanceof ZodError) {
        res.status(400).json({
          message: err.issues
            .map((i) => {
              const labels: Record<string, string> = {
                code: "Mã quản lý",
                slug: "Đường dẫn sản phẩm",
                name: "Tên",
                material: "Chất liệu",
                listPrice: "Giá niêm yết VND",
                salePrice: "Giá giảm VND",
                category: "Phân loại",
                element: "Mệnh",
                status: "Trạng thái",
                images: "Ảnh sản phẩm",
                alt: "Mô tả ảnh",
                url: "Đường dẫn ảnh",
                sort: "Thứ tự ảnh",
                collections: "Nhóm hiển thị",
                version: "Phiên bản dữ liệu",
              };
              const field = i.path
                .map((p) =>
                  typeof p === "number"
                    ? `#${p + 1}`
                    : labels[String(p)] || String(p),
                )
                .join(" / ");
              const message =
                i.code === "custom"
                  ? i.message
                  : "Giá trị không hợp lệ hoặc chưa được nhập đầy đủ.";
              return field ? `${field}: ${message}` : message;
            })
            .join("; "),
        });
        return;
      }
      if (err instanceof HttpError) {
        res.status(err.status).json({ message: err.message });
        return;
      }
      const number = err.number || err.originalError?.info?.number;
      if ([2601, 2627].includes(number)) {
        res.status(409).json({
          message: "Email, mã hàng, đường dẫn hoặc mã yêu cầu đã tồn tại.",
        });
        return;
      }
      if ([1205, 3960].includes(number)) {
        res.status(409).json({
          message:
            "Dữ liệu đang được cập nhật. Vui lòng thử lại với cùng mã yêu cầu.",
        });
        return;
      }
      if (err.type === "entity.parse.failed") {
        res.status(400).json({ message: "JSON không hợp lệ." });
        return;
      }
      if (["LIMIT_UNEXPECTED_FILE", "LIMIT_FILE_COUNT"].includes(err.code)) {
        res
          .status(400)
          .json({
            message: "Mỗi yêu cầu tải lên chỉ nhận một ảnh trong trường image.",
          });
        return;
      }
      if (err.code === "LIMIT_FILE_SIZE") {
        res.status(400).json({ message: "Ảnh tối đa 8 MB." });
        return;
      }
      const requestId = randomUUID();
      console.error(
        JSON.stringify({
          requestId,
          errorName: err.name,
          code: err.code || number || "INTERNAL",
        }),
      );
      res.status(500).json({
        message: "Không thể xử lý yêu cầu. Kiểm tra cấu hình server/database.",
        requestId,
      });
    },
  );
  return app;
}
