"use client";

import { useEffect, useState } from "react";

export default function BackendErrorToast() {
  const [message, setMessage] = useState("");

  useEffect(() => {
    function showError(event: Event) {
      const customEvent = event as CustomEvent<{ message?: string }>;
      setMessage(customEvent.detail?.message ?? "Operasi backend gagal.");
    }

    window.addEventListener("fitbite:backend-error", showError);
    return () => window.removeEventListener("fitbite:backend-error", showError);
  }, []);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(""), 6000);
    return () => window.clearTimeout(timer);
  }, [message]);

  if (!message) return null;

  return (
    <div
      role="alert"
      style={{
        position: "fixed",
        zIndex: 10000,
        right: 20,
        bottom: 20,
        maxWidth: 420,
        padding: "14px 18px",
        borderRadius: 12,
        background: "#8f2d24",
        color: "#fff",
        boxShadow: "0 8px 28px rgba(0,0,0,.2)",
      }}
    >
      {message}
    </div>
  );
}
