"use client";

import { Info, CircleCheck } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { consumeAuthToast, type AuthToastNotice } from "@/lib/auth-toast";

export default function AuthToast() {
  const pathname = usePathname();
  const [notice, setNotice] = useState<AuthToastNotice | null>(null);

  useEffect(() => {
    setNotice(consumeAuthToast());
  }, [pathname]);

  useEffect(() => {
    if (!notice) return;
    const timeoutId = window.setTimeout(() => setNotice(null), 4200);
    return () => window.clearTimeout(timeoutId);
  }, [notice]);

  if (!notice) return null;
  const Icon = notice.tone === "success" ? CircleCheck : Info;

  return (
    <div className={`auth-toast auth-toast-${notice.tone}`} role="status" aria-live="polite">
      <Icon size={20} aria-hidden="true" />
      <span>{notice.message}</span>
    </div>
  );
}
