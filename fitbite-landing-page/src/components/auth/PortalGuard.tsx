"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { reportBackendError } from "@/lib/backend-errors";
import { supabase } from "@/lib/supabase";

type AuthorizedAccount = { id: string; role: string };

function isPortalPath(pathname: string) {
  return ["/dashboard", "/dapur", "/operator"]
    .some((basePath) => pathname === basePath || pathname.startsWith(`${basePath}/`));
}

function routeForRole(role: string) {
  if (role === "employee") return "/dashboard";
  if (role === "admin" || role === "kitchen") return "/dapur";
  if (role === "operator") return "/operator";
  return null;
}

function isPathAllowedForRole(pathname: string, role: string) {
  const basePath = routeForRole(role);
  return basePath !== null && (pathname === basePath || pathname.startsWith(`${basePath}/`));
}

export default function PortalGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;
  const [authorizedAccount, setAuthorizedAccount] = useState<AuthorizedAccount | null>(null);
  const [verificationError, setVerificationError] = useState("");
  const [retryVerification, setRetryVerification] = useState(0);
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setAuthorizedAccount(null);
        setVerificationError("");
        setIsSigningOut(true);
        if (isPortalPath(pathnameRef.current)) router.replace("/");
      } else if (event === "SIGNED_IN") {
        setAuthorizedAccount(null);
        setIsSigningOut(false);
      }
    });

    return () => subscription.unsubscribe();
  }, [router]);

  useEffect(() => {
    if (!isPortalPath(pathname) || isSigningOut) return;
    let active = true;

    if (authorizedAccount) {
      const destination = routeForRole(authorizedAccount.role);
      if (!destination) {
        setAuthorizedAccount(null);
        router.replace("/login");
        return () => { active = false; };
      }
      if (!isPathAllowedForRole(pathname, authorizedAccount.role)) {
        router.replace(destination);
      }
      return () => { active = false; };
    }

    setVerificationError("");

    async function authorize() {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (!active) return;
      if (userError) {
        reportBackendError("Sesi login tidak dapat diverifikasi", userError);
        setVerificationError("Sesi login tidak dapat diverifikasi. Periksa koneksi atau masuk kembali.");
        return;
      }
      if (!userData.user) {
        setVerificationError("Sesi login tidak ditemukan. Silakan masuk kembali.");
        router.replace("/login");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role, is_active")
        .eq("id", userData.user.id)
        .maybeSingle();

      if (!active) return;
      if (profileError) {
        reportBackendError("Profil akun gagal diverifikasi", profileError);
        setVerificationError("Profil akun tidak dapat diverifikasi. Coba lagi atau masuk kembali.");
        return;
      }
      if (!profile || !profile.is_active) {
        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) {
          reportBackendError("Sesi akun nonaktif gagal dihentikan", signOutError);
          if (active) setVerificationError("Akun ini sedang nonaktif. Hubungi operator untuk bantuan.");
        }
        return;
      }

      const destination = routeForRole(profile.role);
      if (!destination) {
        router.replace("/login");
        return;
      }

      if (!isPathAllowedForRole(pathname, profile.role)) {
        setAuthorizedAccount({ id: userData.user.id, role: profile.role });
        router.replace(destination);
        return;
      }

      setAuthorizedAccount({ id: userData.user.id, role: profile.role });
    }

    void authorize();
    return () => { active = false; };
  }, [authorizedAccount, isSigningOut, pathname, retryVerification, router]);

  if (isPortalPath(pathname) && isSigningOut) {
    return (
      <main className="portal-guard-screen" aria-live="polite">
        <section className="portal-guard-card">
          <img className="portal-guard-fibi" src="/images/kucing-fibi.png" alt="Maskot kucing Fibi" />
          <h1>Keluar dari portal</h1>
          <p>Mengarahkan kembali ke halaman utama...</p>
        </section>
      </main>
    );
  }

  if (isPortalPath(pathname) && verificationError) {
    return (
      <main className="portal-guard-screen" aria-live="polite">
        <section className="portal-guard-card">
          <img className="portal-guard-fibi" src="/images/kucing-fibi.png" alt="Maskot kucing Fibi" />
          <h1>Sesi perlu diperiksa</h1>
          <p role="alert">{verificationError}</p>
          <div className="portal-guard-actions">
            <button className="portal-guard-button primary" type="button" onClick={() => setRetryVerification((attempt) => attempt + 1)}>Coba lagi</button>
            <button className="portal-guard-button" type="button" onClick={() => router.replace("/login")}>Ke halaman login</button>
          </div>
        </section>
      </main>
    );
  }

  if (isPortalPath(pathname) && (!authorizedAccount || !isPathAllowedForRole(pathname, authorizedAccount.role))) {
    return (
      <main className="portal-guard-screen portal-guard-loading-screen" aria-live="polite">
        <section className="portal-guard-card portal-guard-loading-card">
          <img
            className="portal-guard-loading-cat"
            src="/images/kucing-fibi.png"
            alt="Maskot kucing Fibi"
          />
          <p>Memverifikasi akun...</p>
        </section>
      </main>
    );
  }

  return children;
}
