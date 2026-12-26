export function reportBackendError(action: string, error: unknown, userMessage?: string) {
  console.error(`Supabase: ${action}`, error);

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("fitbite:backend-error", {
      detail: { message: userMessage ?? `${action}. Periksa koneksi dan konfigurasi database.` },
    }));
  }
}
