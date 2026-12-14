import { api } from "./api";

export const imageTypes = "image/png,image/jpeg,image/webp";
export const maxImageBytes = 20 * 1024 * 1024;
export const tooLarge = "Ảnh vượt 20 MB. Hãy giảm dung lượng rồi chọn lại.";
const scope = "https://www.googleapis.com/auth/drive.file";
const loadError = "Không tải được Google Drive. Hãy kiểm tra kết nối và thử lại.";
type Config = { clientId: string; appId: string; apiKey: string };
type DriveFile = google.picker.DocumentObject;

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      clearTimeout(timer);
      script.remove();
      reject(new Error(loadError));
    };
    const timer = setTimeout(fail, 15000);
    script.src = src;
    script.onload = () => { clearTimeout(timer); resolve(); };
    script.onerror = fail;
    document.head.append(script);
  });
}

let libraries: Promise<void> | undefined;
async function loadLibraries() {
  await Promise.all([
    window.google?.accounts?.oauth2 || loadScript("https://accounts.google.com/gsi/client"),
    window.gapi?.load || loadScript("https://apis.google.com/js/api.js"),
  ]);
  if (!window.google?.accounts?.oauth2 || !window.gapi?.load) throw new Error(loadError);
  await new Promise<void>((resolve, reject) => {
    const fail = () => reject(new Error(loadError));
    gapi.load("picker", { callback: resolve, onerror: fail, timeout: 15000, ontimeout: fail });
  });
}

// Request only file-level access, separately from customer sign-in.
function authorize(clientId: string) {
  return new Promise<google.accounts.oauth2.TokenResponse | null>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Đã hết thời gian kết nối Google Drive. Hãy thử lại.")), 120000);
    google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope,
      include_granted_scopes: false,
      prompt: "",
      callback(response) {
        clearTimeout(timer);
        if (response.error || !response.access_token || !google.accounts.oauth2.hasGrantedAllScopes(response, scope)) {
          reject(new Error("Chưa được cấp quyền. Hãy chọn tài khoản Google và cho phép truy cập các tệp đã chọn."));
        } else resolve(response);
      },
      error_callback(error) {
        clearTimeout(timer);
        if (error.type === "popup_closed") resolve(null);
        else reject(new Error("Không mở được Google. Hãy cho phép cửa sổ bật lên rồi thử lại."));
      },
    }).requestAccessToken();
  });
}

async function openPicker(config: Config, token: string, max: number, signal: AbortSignal) {
  const { picker } = google;
  const view = new picker.DocsView()
    .setMode(picker.DocsViewMode.LIST)
    .setIncludeFolders(true)
    .setSelectFolderEnabled(false)
    .setMimeTypes(imageTypes);
  const builder = new picker.PickerBuilder()
    .setAppId(config.appId)
    .setDeveloperKey(config.apiKey)
    .setOAuthToken(token)
    .setLocale("vi")
    .setTitle("Chọn ảnh sản phẩm")
    .setSelectableMimeTypes(imageTypes)
    .setMaxItems(max)
    .addView(view);
  if (max > 1) builder.enableFeature(picker.Feature.MULTISELECT_ENABLED);

  let dialog: google.picker.Picker | undefined;
  let cancel: (() => void) | undefined;
  try {
    return await new Promise<DriveFile[]>((resolve, reject) => {
      dialog = builder.setCallback(({ action, docs }) => {
        if (action === picker.Action.CANCEL) resolve([]);
        else if (action === picker.Action.PICKED) resolve(docs ?? []);
        else if (action === picker.Action.ERROR) reject(new Error("Không mở được trình chọn ảnh Google Drive. Hãy kết nối lại."));
      }).build();
      cancel = () => resolve([]);
      signal.addEventListener("abort", cancel, { once: true });
      dialog.setVisible(true);
    });
  } finally {
    if (cancel) signal.removeEventListener("abort", cancel);
    dialog?.dispose();
  }
}

async function download(doc: DriveFile, token: string, signal: AbortSignal, expired: () => void) {
  if (!doc.id || !/^[\w-]+$/.test(doc.id) || (doc.mimeType && !imageTypes.split(",").includes(doc.mimeType)))
    throw new Error("Chỉ chấp nhận ảnh PNG, JPEG hoặc WebP.");
  if (Number(doc.sizeBytes) > maxImageBytes) throw new Error(tooLarge);

  const url = "https://www.googleapis.com/drive/v3/files/" + doc.id + "?alt=media&supportsAllDrives=true";
  const headers = new Headers({ Authorization: "Bearer " + token });
  if (doc.resourceKey) headers.set("X-Goog-Drive-Resource-Keys", doc.id + "/" + doc.resourceKey);
  const response = await fetch(url, {
    headers, credentials: "omit", cache: "no-store",
    signal: AbortSignal.any([signal, AbortSignal.timeout(60000)]),
  }).catch(() => { throw new Error("Không tải được ảnh từ Drive. Hãy kiểm tra kết nối."); });
  if (response.status === 401) {
    expired();
    throw new Error("Phiên Google đã hết hạn. Hãy chọn lại ảnh.");
  }
  if (!response.ok) throw new Error("Không tải được ảnh. Hãy kiểm tra quyền tải xuống trên Drive.");
  if (Number(response.headers.get("Content-Length")) > maxImageBytes) {
    await response.body?.cancel();
    throw new Error(tooLarge);
  }
  const blob = await response.blob().catch(() => { throw new Error("Quá trình tải ảnh từ Drive bị gián đoạn. Hãy thử lại."); });
  return new File([blob], doc.name || "image", { type: blob.type || doc.mimeType });
}

// Prepare the SDK before the click so the OAuth popup retains user activation.
// The token lives only in this editor's closure and never goes to the shop API.
export async function prepareDrive() {
  const config = await api<Config | null>("/admin/images/drive-config");
  if (!config?.clientId || !config.apiKey || !config.appId) return null;
  libraries ??= loadLibraries().catch(error => { libraries = undefined; throw error; });
  await libraries;

  let token = "";
  let expires = 0;
  return async (max: number, signal: AbortSignal) => {
    if (!token || Date.now() >= expires) {
      const response = await authorize(config.clientId);
      if (!response || signal.aborted) return [];
      token = response.access_token;
      expires = Date.now() + Number(response.expires_in) * 1000 - 60000;
    }
    const docs = await openPicker(config, token, max, signal).catch(error => {
      expires = 0;
      throw error;
    });
    return docs.map(doc => ({
      name: doc.name || "Ảnh Drive",
      download: () => download(doc, token, signal, () => { expires = 0; }),
    }));
  };
}
