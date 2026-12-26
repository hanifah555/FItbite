export type AuthToastTone = "info" | "success";

export type AuthToastNotice = {
  message: string;
  tone: AuthToastTone;
};

const authToastStorageKey = "fitbite-auth-toast";

function isAuthToastNotice(value: unknown): value is AuthToastNotice {
  return (
    typeof value === "object"
    && value !== null
    && "message" in value
    && typeof value.message === "string"
    && "tone" in value
    && (value.tone === "info" || value.tone === "success")
  );
}

export function queueAuthToast(notice: AuthToastNotice) {
  try {
    window.sessionStorage.setItem(authToastStorageKey, JSON.stringify(notice));
  } catch (error) {
    console.error("Notifikasi autentikasi tidak dapat disimpan.", error);
  }
}

export function consumeAuthToast() {
  try {
    const storedNotice = window.sessionStorage.getItem(authToastStorageKey);
    if (!storedNotice) return null;
    window.sessionStorage.removeItem(authToastStorageKey);
    const notice: unknown = JSON.parse(storedNotice);
    if (!isAuthToastNotice(notice)) {
      throw new Error("Format notifikasi autentikasi tidak valid.");
    }
    return notice;
  } catch (error) {
    console.error("Notifikasi autentikasi tidak dapat dibaca.", error);
    return null;
  }
}
