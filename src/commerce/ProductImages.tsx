import { useEffect, useRef, useState } from "react";
import { api } from "./api";
import { imageTypes, maxImageBytes, prepareDrive, tooLarge } from "./googleDrive";

type Image = {
  role: "default" | "main" | "background" | "detail";
  url: string;
  alt: string;
  sort: number;
};
type Props = {
  images: Image[];
  productName: string;
  onChange: (images: Image[]) => void;
  setUploading: (busy: boolean) => void;
};
type Source = File | { name: string; download: () => Promise<File> };
type Picker = Awaited<ReturnType<typeof prepareDrive>>;
const maxImages = 103;
const maxSort = 100;

export function ProductImages({ images, productName, onChange, setUploading }: Props) {
  const [drive, setDrive] = useState<Picker>();
  const [driveError, setDriveError] = useState("");
  const [retry, setRetry] = useState(0);
  const [pending, setPending] = useState<{ index: number; text: string }>();
  const [error, setError] = useState<{ index: number; text: string }>();
  const current = useRef<AbortController | null>(null);
  const hasImages = images.length > 0;

  useEffect(() => {
    if (!hasImages) return;
    let active = true;
    setDrive(undefined);
    setDriveError("");
    prepareDrive().then(pick => {
      if (active) setDrive(() => pick);
    }).catch(e => {
      if (active) setDriveError(e.message);
    });
    return () => {
      active = false;
      current.current?.abort();
    };
  }, [hasImages, retry]);

  const orders = new Set(images.filter(image => image.role === "detail").map(image => image.sort));
  const nextSort = Math.max(-1, ...orders) + 1;
  let newSort = nextSort > maxSort ? 0 : nextSort;
  while (orders.has(newSort)) newSort++;
  function update(index: number, patch: Partial<Image>) {
    onChange(images.map((image, i) => i === index ? { ...image, ...patch } : image));
  }

  async function upload(index: number, localFiles?: File[]) {
    if (current.current || (!localFiles && !drive)) return;
    const controller = new AbortController();
    current.current = controller;
    setUploading(true);
    setError(undefined);
    const remaining = Math.min(maxImages - images.length, maxSort + 1 - nextSort);
    const max = images[index].role === "detail" ? 1 + Math.max(0, remaining) : 1;
    try {
      let files: Source[] = localFiles ?? [];
      if (!localFiles && drive) {
        setPending({ index, text: "Đang chọn ảnh từ Google Drive…" });
        files = await drive(max, controller.signal);
      }
      if (files.length > max) throw new Error("Quá nhiều ảnh. Hãy chọn ít ảnh hơn hoặc sắp xếp lại ảnh chi tiết.");

      // Fetch and upload one file at a time, even for a large Drive selection.
      const failures: string[] = [];
      const next = [...images];
      for (const [offset, source] of files.entries()) {
        if (controller.signal.aborted) break;
        setPending({ index, text: `Đang tải ảnh ${offset + 1}/${files.length}…` });
        try {
          const file = source instanceof File ? source : await source.download();
          if (controller.signal.aborted) break;
          if (file.size > maxImageBytes) throw new Error(tooLarge);
          const form = new FormData();
          form.append("image", file);
          const { url } = await api<{ url: string }>("/admin/images", "POST", form);
          if (offset === 0 || !next[index].url) {
            next[index] = { ...next[index], url };
          } else {
            next.push({ role: "detail", url, alt: productName || file.name, sort: nextSort + next.length - images.length });
          }
          onChange([...next]);
        } catch (e) {
          failures.push(source.name + " — " + (e as Error).message);
        }
      }
      if (failures.length) setError({ index, text: failures.join("\n") });
    } catch (e) {
      setError({ index, text: (e as Error).message });
    } finally {
      current.current = null;
      setPending(undefined);
      setUploading(false);
    }
  }

  return (
    <fieldset className="product-images">
      <legend>Ảnh sản phẩm</legend>
      <p>Để bán cần có ảnh danh sách, ảnh chính và ảnh nền. Đơn hàng cũ vẫn giữ ảnh ban đầu.</p>
      <p>Chọn ảnh PNG, JPEG hoặc WebP từ máy hoặc Google Drive, tối đa 20 MB mỗi ảnh.</p>
      {hasImages && drive === null && <p className="notice">Chưa cấu hình Google Drive. Bạn vẫn có thể chọn ảnh từ máy.</p>}
      {hasImages && driveError && <p role="alert">{driveError}{" "}
        <button type="button" className="secondary" onClick={() => setRetry(retry + 1)}>Thử kết nối lại</button>
      </p>}
      {images.map((image, index) => (
        <div className="product-image-row" key={index} role="group" aria-label={`Ảnh ${index + 1}`}>
          <div className="grid">
            <label>Vai trò
              <select value={image.role} onChange={e => update(index, {
                role: e.target.value as Image["role"], sort: e.target.value === "detail" ? newSort : 0,
              })}>
                <option value="default">Ảnh danh sách</option>
                <option value="main">Ảnh chính tách nền</option>
                <option value="background">Ảnh nền</option>
                <option value="detail">Ảnh chi tiết</option>
              </select>
            </label>
            <label>Đường dẫn ảnh
              <input value={image.url} required onChange={e => update(index, { url: e.target.value })} />
            </label>
            <label>Mô tả ảnh
              <input value={image.alt} required onChange={e => update(index, { alt: e.target.value })} />
            </label>
            <label>Thứ tự
              <input type="number" min={0} max={maxSort} value={image.sort} disabled={image.role !== "detail"}
                onChange={e => update(index, { sort: Number(e.target.value) })} />
            </label>
          </div>
          <div className="actions">
            {/^\/(uploads|assets)\//.test(image.url) &&
              <img className="admin-product-thumbnail" src={image.url} alt={image.alt || "Xem trước ảnh sản phẩm"} />}
            <label className="image-file">
              Chọn từ máy
              <input type="file" aria-label="Chọn từ máy – Tải ảnh (tối đa 20 MB mỗi ảnh)" accept={imageTypes}
                disabled={!!pending} multiple={image.role === "detail"}
                onChange={e => {
                  const files = Array.from(e.currentTarget.files ?? []);
                  e.currentTarget.value = "";
                  if (files.length) void upload(index, files);
                }} />
            </label>
            <button type="button" className="secondary" disabled={!drive} onClick={() => void upload(index)}>
              {drive === undefined && !driveError ? "Đang kết nối Drive…" : "Chọn từ Google Drive"}
            </button>
            <button type="button" className="secondary remove-image" onClick={() => {
              setError(undefined);
              onChange(images.filter((_, i) => i !== index));
            }}>Bỏ ảnh khỏi sản phẩm</button>
          </div>
          {image.role === "detail" && <small>Có thể chọn nhiều ảnh. Ảnh đầu thay ảnh ở dòng này, các ảnh tiếp theo được thêm bên dưới.</small>}
          {pending?.index === index && <p role="status">{pending.text}</p>}
          {error?.index === index && <p role="alert">{error.text}</p>}
        </div>
      ))}
      <button type="button" disabled={images.length >= maxImages} onClick={() => onChange([
        ...images, { role: "detail", url: "", alt: productName, sort: newSort },
      ])}>Thêm ảnh</button>
    </fieldset>
  );
}
