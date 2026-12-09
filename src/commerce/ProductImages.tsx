import { useState } from "react";
import { api } from "./api";

export type ProductImage = {
  role: "default" | "main" | "background" | "detail";
  url: string;
  alt: string;
  sort: number;
};
const roles = [
  [
    "default",
    "Ảnh danh sách",
    "Danh sách, Best-selling, Just arrived, giỏ hàng và thanh toán.",
  ],
  [
    "main",
    "Ảnh chính tách nền",
    "Ảnh sản phẩm trên nền ở trang chi tiết. Dùng PNG/WebP có nền trong suốt.",
  ],
  ["background", "Ảnh nền", "Nền lớn phía sau sản phẩm ở trang chi tiết."],
] as const;

function Preview({ image }: { image: ProductImage }) {
  const [failed, setFailed] = useState(false);
  if (!image.url) return <div className="image-preview empty">Chưa có ảnh</div>;
  if (failed)
    return (
      <div className="image-preview empty" role="status">
        Không tải được ảnh. Kiểm tra đường dẫn.
      </div>
    );
  return (
    <img
      className="image-preview"
      src={image.url}
      alt={image.alt || "Xem trước ảnh sản phẩm"}
      onError={() => setFailed(true)}
    />
  );
}

export function ProductImages({
  images,
  name,
  busy,
  onChange,
  setBusy,
  onError,
}: {
  images: ProductImage[];
  name: string;
  busy: boolean;
  onChange: (images: ProductImage[]) => void;
  setBusy: (busy: boolean) => void;
  onError: (error: string) => void;
}) {
  const [progress, setProgress] = useState("");
  const details = images
    .filter((i) => i.role === "detail")
    .sort((a, b) => a.sort - b.sort);
  const primary = images.filter((i) => i.role !== "detail");
  function saveDetails(next: ProductImage[]) {
    onChange([...primary, ...next.map((i, sort) => ({ ...i, sort }))]);
  }
  function replace(image: ProductImage, patch: Partial<ProductImage>) {
    onChange(images.map((i) => (i === image ? { ...i, ...patch } : i)));
  }
  async function upload(
    files: File[],
    role: ProductImage["role"],
    target?: ProductImage,
  ) {
    if (!files.length) return;
    if (
      files.some(
        (f) =>
          !["image/png", "image/jpeg", "image/webp"].includes(f.type) ||
          f.size > 8 * 1024 * 1024,
      )
    ) {
      onError("Chọn ảnh PNG, JPEG hoặc WebP, mỗi ảnh tối đa 8 MB.");
      return;
    }
    if (role === "detail" && !target && details.length + files.length > 100) {
      onError("Tối đa 100 ảnh chi tiết.");
      return;
    }
    setBusy(true);
    onError("");
    let next = [...images];
    try {
      for (const [index, file] of files.entries()) {
        setProgress(`Đang tải ảnh ${index + 1}/${files.length}…`);
        const form = new FormData();
        form.append("image", file);
        const result = await api<{ url: string }>(
          "/admin/images",
          "POST",
          form,
        );
        const value: ProductImage = {
          role,
          url: result.url,
          alt: target?.alt || name || file.name.replace(/\.[^.]+$/, ""),
          sort:
            role === "detail"
              ? (target?.sort ?? next.filter((i) => i.role === "detail").length)
              : 0,
        };
        next = target
          ? next.map((i) => (i === target ? value : i))
          : role === "detail"
            ? [...next, value]
            : [...next.filter((i) => i.role !== role), value];
        onChange(next);
      }
      setProgress("Đã tải ảnh. Bấm Lưu sản phẩm để áp dụng.");
    } catch (error) {
      onError(
        (error as Error).message +
          " Những ảnh đã tải thành công vẫn được giữ trong bản chỉnh sửa.",
      );
      setProgress("");
    } finally {
      setBusy(false);
    }
  }
  function fields(image: ProductImage) {
    return (
      <>
        <Preview key={image.url} image={image} />
        <label>
          Đường dẫn ảnh
          <input
            value={image.url}
            required
            maxLength={1000}
            onChange={(e) => replace(image, { url: e.target.value })}
          />
        </label>
        <label>
          Mô tả ảnh
          <input
            value={image.alt}
            required
            maxLength={300}
            onChange={(e) => replace(image, { alt: e.target.value })}
          />
        </label>
        <label>
          Thay ảnh
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void upload([file], image.role, image);
            }}
          />
        </label>
        <button
          type="button"
          className="secondary"
          onClick={() =>
            image.role === "detail"
              ? saveDetails(details.filter((i) => i !== image))
              : onChange(images.filter((i) => i !== image))
          }
        >
          Xóa ảnh khỏi sản phẩm
        </button>
      </>
    );
  }
  return (
    <fieldset disabled={busy} className="product-images" aria-busy={busy}>
      <legend>Ảnh sản phẩm</legend>
      <p>
        Cần đủ ba ảnh chính để chuyển sang Đang bán. Tải ảnh lên không tự tách
        nền. Thay đổi được áp dụng khi lưu sản phẩm; xóa khỏi sản phẩm vẫn giữ
        ảnh trong đơn hàng cũ.
      </p>
      <p role="status" aria-live="polite">
        {progress}
      </p>
      <div className="image-slots">
        {roles.map(([role, title, hint]) => {
          const image = images.find((i) => i.role === role);
          return (
            <section className="image-slot" key={role} aria-label={title}>
              <h3>{title}</h3>
              <p>{hint}</p>
              {image ? (
                fields(image)
              ) : (
                <>
                  <div className="image-preview empty">Chưa có ảnh</div>
                  <label>
                    Tải {title.toLowerCase()}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (file) void upload([file], role);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() =>
                      onChange([
                        ...images,
                        { role, url: "", alt: name, sort: 0 },
                      ])
                    }
                  >
                    Dùng đường dẫn ảnh
                  </button>
                </>
              )}
            </section>
          );
        })}
      </div>
      <h3>Ảnh chi tiết ({details.length}/100)</h3>
      <p>Thứ tự bên dưới cũng là thứ tự bộ ảnh trên trang chi tiết.</p>
      <div className="image-slots">
        {details.map((image, index) => (
          <section
            className="image-slot"
            key={index}
            aria-label={`Ảnh chi tiết ${index + 1}`}
          >
            <h4>Ảnh chi tiết {index + 1}</h4>
            {fields(image)}
            <div className="actions">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => {
                  const next = [...details];
                  [next[index - 1], next[index]] = [
                    next[index],
                    next[index - 1],
                  ];
                  saveDetails(next);
                }}
              >
                Đưa lên
              </button>
              <button
                type="button"
                disabled={index === details.length - 1}
                onClick={() => {
                  const next = [...details];
                  [next[index + 1], next[index]] = [
                    next[index],
                    next[index + 1],
                  ];
                  saveDetails(next);
                }}
              >
                Đưa xuống
              </button>
            </div>
          </section>
        ))}
      </div>
      <label>
        Tải nhiều ảnh chi tiết
        <input
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp"
          disabled={details.length >= 100}
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            e.target.value = "";
            void upload(files, "detail");
          }}
        />
      </label>
      <button
        type="button"
        className="secondary"
        disabled={details.length >= 100}
        onClick={() =>
          saveDetails([
            ...details,
            { role: "detail", url: "", alt: name, sort: details.length },
          ])
        }
      >
        Thêm ảnh chi tiết bằng đường dẫn
      </button>
    </fieldset>
  );
}
