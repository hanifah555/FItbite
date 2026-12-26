"use client";

import "./login.scss";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ChefHat,
  ClipboardList,
  Check,
  Eye,
  EyeOff,
  Leaf,
  LockKeyhole,
  Mail,
  Sparkles,
  Users,
} from "lucide-react";
import { queueAuthToast } from "@/lib/auth-toast";
import { reportBackendError } from "@/lib/backend-errors";
import { supabase } from "@/lib/supabase";

function getRoleRoute(role: string) {
  if (role === "employee") return "/dashboard";
  if (role === "admin" || role === "kitchen") return "/dapur";
  if (role === "operator") return "/operator";
  return null;
}

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function redirectAuthenticatedUser(userId: string, isCurrent: () => boolean = () => true) {
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("role, is_active")
      .eq("id", userId)
      .maybeSingle();

    if (!isCurrent()) return;
    if (error) {
      reportBackendError("Profil akun gagal diverifikasi", error);
      setMessage("Profil akun gagal diverifikasi. Periksa koneksi, lalu coba lagi.");
      return;
    }

    if (!profile || !profile.is_active) {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) reportBackendError("Sesi akun nonaktif gagal dihentikan", signOutError);
      setMessage("Akun belum tersedia atau sedang nonaktif. Hubungi operator.");
      return;
    }

    const destination = getRoleRoute(profile.role);
    if (!destination) {
      setMessage("Role akun belum diatur dengan benar. Hubungi operator untuk memastikan role akun.");
      return;
    }

    router.replace(destination);
  }

  useEffect(() => {
    let active = true;

    async function checkExistingSession() {
      const { data, error } = await supabase.auth.getSession();
      if (!active) return;
      if (error) {
        reportBackendError("Sesi login tidak dapat diverifikasi", error);
        setMessage("Sesi login tidak dapat diverifikasi. Coba muat ulang halaman.");
        return;
      }
      if (data.session?.user) {
        await redirectAuthenticatedUser(data.session.user.id, () => active);
      }
    }

    void checkExistingSession();
    return () => { active = false; };
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    setIsSubmitting(true);
    setMessage("");

    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    setIsSubmitting(false);

    if (error) {
      setMessage(
        error.message === "Invalid login credentials"
          ? "Email atau password tidak sesuai."
          : error.message
      );
      return;
    }

    const user = data.user;
    const { error: lastLoginError } = await supabase
      .from("profiles")
      .update({ last_sign_in_at: new Date().toISOString() })
      .eq("id", user.id);
    if (lastLoginError) {
      reportBackendError("Waktu login terakhir gagal diperbarui", lastLoginError);
    }

    queueAuthToast({ message: "Berhasil masuk ke akun FitBite.", tone: "success" });
    await redirectAuthenticatedUser(user.id);
  }

  async function handleGoogleLogin() {
    setMessage("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/login` },
    });

    if (error) setMessage(error.message);
  }

  return (
    <main className="login-page login-page--single">
      <div className="login-bg-shape login-bg-one" aria-hidden="true" />
      <div className="login-bg-shape login-bg-two" aria-hidden="true" />
      <span className="login-deco login-deco-one" aria-hidden="true"><Leaf /></span>
      <span className="login-deco login-deco-two" aria-hidden="true"><Leaf /></span>
      <span className="login-deco login-deco-three" aria-hidden="true">✦</span>

      <div className="login-layout">
        <section className="login-intro">
          <Link href="/" className="login-brand" aria-label="Kembali ke beranda FitBite">
            <Image src="/logo-fitbite-leaf1.png" alt="FitBite" width={250} height={61} priority />
          </Link>
          <span className="login-kicker"><Sparkles size={14} /> CATERING SEHAT UNTUK KARYAWAN</span>
          <h1>Selamat Datang<br /><em>di FitBite</em></h1>
          <p>Masuk ke akunmu dan lanjutkan kebiasaan makan sehat yang lebih praktis setiap hari.</p>

          <div className="login-role-grid" aria-label="Layanan FitBite">
            <article className="login-role-card">
              <span><Users size={19} /></span>
              <b>Karyawan</b>
              <small>Nikmati menu sehat yang sesuai kebutuhan.</small>
            </article>
            <article className="login-role-card">
              <span><ChefHat size={19} /></span>
              <b>Admin Dapur</b>
              <small>Kelola menu dan informasi dapur.</small>
            </article>
            <article className="login-role-card">
              <span><ClipboardList size={19} /></span>
              <b>Operator</b>
              <small>Pantau layanan FitBite dengan praktis.</small>
            </article>
          </div>

          <p className="login-tagline"><Leaf size={17} /> Makan Sehat, Kerja Lebih Hebat!</p>
          <div className="login-mascot" aria-hidden="true">
            <Image src="/images/login-cat-bento.png" alt="" width={576} height={384} priority />
          </div>
        </section>

        <section className="login-card-wrap">
          <div className="login-card">
            <div className="login-heading">
              <h2>Login Akun</h2>
              <p>Masuk untuk melanjutkan ke akun Anda.</p>
            </div>

            <form className="login-form" onSubmit={handleSubmit}>
              <label htmlFor="login-email">Email</label>
              <div className="login-input-wrap">
                <Mail size={18} />
                <input id="login-email" type="email" autoComplete="username" placeholder="nama@perusahaan.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>

              <label htmlFor="login-password">Password</label>
              <div className="login-input-wrap">
                <LockKeyhole size={18} />
                <input id="login-password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Masukkan password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                <button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
              </div>

              <div className="login-form-meta">
                <label className="remember-label">
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                  <span className="remember-check" aria-hidden="true">{remember && <Check />}</span>
                  <span>Ingat saya</span>
                </label>
                <a href="mailto:halo@fitbite.id?subject=Bantuan%20Reset%20Password">Lupa password?</a>
              </div>

              <button type="submit" className="login-submit" disabled={isSubmitting}>
                {isSubmitting ? "Memproses..." : "Masuk"} <ArrowRight size={18} />
              </button>
              {message && <p className="login-feedback" role="status">{message}</p>}
            </form>

            <div className="login-divider"><span />atau<span /></div>
            <button type="button" className="login-google" onClick={handleGoogleLogin}>
              <span className="google-g">G</span> Masuk dengan Google
            </button>
            <p className="login-help">Belum punya akun? <a href="mailto:halo@fitbite.id?subject=Informasi%20Akun%20FitBite">Hubungi Admin</a></p>
            <Link href="/" className="login-back"><ArrowLeft size={14} /> Kembali ke Beranda</Link>
          </div>
        </section>
      </div>

      <footer className="login-footer"><span>© {new Date().getFullYear()} FitBite</span><span>Makan sehat, kerja lebih hebat. <b>♥</b></span></footer>
    </main>
  );
}
