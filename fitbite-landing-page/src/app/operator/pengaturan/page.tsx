"use client";

import Image from "next/image";
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import {
  Bell,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  Check,
  ChevronDown,
  Cog,
  Mail,
  MessageCircle,
  Phone,
  Save,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import OperatorSidebar from "../_components/OperatorSidebar";
import { reportBackendError } from "@/lib/backend-errors";
import { supabase } from "@/lib/supabase";
import "../operator.scss";
import "./pengaturan.scss";

type OperatorProfile = {
  fullName: string;
  username: string;
  email: string;
  phone: string;
  about: string;
};

const defaultProfile: OperatorProfile = {
  fullName: "",
  username: "",
  email: "",
  phone: "",
  about: "",
};

const defaultNotifications = {
  email: true,
  inApp: true,
  help: true,
  reports: true,
  system: true,
};

type NotificationPreferences = typeof defaultNotifications;
type NotificationKey = keyof NotificationPreferences;

const notificationOptions: {
  key: NotificationKey;
  title: string;
  description: string;
  icon: typeof Mail;
}[] = [
  { key: "email", title: "Notifikasi Email", description: "Info penting dan laporan sistem", icon: Mail },
  { key: "inApp", title: "Notifikasi Dalam Aplikasi", description: "Update terbaru dan aktivitas pengguna", icon: Bell },
  { key: "help", title: "Notifikasi Bantuan", description: "Laporan dan pesan dari pengguna", icon: MessageCircle },
  { key: "reports", title: "Notifikasi Laporan", description: "Ringkasan laporan bulanan", icon: ChartNoAxesColumnIncreasing },
  { key: "system", title: "Notifikasi Sistem", description: "Pembaruan dan pemeliharaan sistem", icon: Cog },
];

function isOperatorProfile(value: unknown): value is OperatorProfile {
  if (!value || typeof value !== "object") return false;
  const profile = value as Partial<OperatorProfile>;
  return ["fullName", "username", "email", "phone", "about"].every(
    (key) => typeof profile[key as keyof OperatorProfile] === "string",
  );
}

function isNotificationPreferences(value: unknown): value is NotificationPreferences {
  if (!value || typeof value !== "object") return false;
  return Object.keys(defaultNotifications).every(
    (key) => typeof (value as Record<string, unknown>)[key] === "boolean",
  );
}

function getInitials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] ?? "").join("").toUpperCase() || "OP";
}

export default function OperatorSettingsPage() {
  const [profile, setProfile] = useState(defaultProfile);
  const [photo, setPhoto] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [notifications, setNotifications] = useState(defaultNotifications);
  const [feedback, setFeedback] = useState("");
  const [feedbackTone, setFeedbackTone] = useState<"success" | "error">("success");
  const [showNotifications, setShowNotifications] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;

    async function loadSettings() {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData.user) {
        reportBackendError("Sesi operator gagal dimuat", userError);
        setFeedback("Sesi operator tidak tersedia. Silakan masuk kembali.");
        setFeedbackTone("error");
        return;
      }

      const [{ data: account, error: accountError }, { data: settings, error: settingsError }] = await Promise.all([
        supabase.from("profiles")
          .select("full_name, email, phone, avatar_path, notification_preferences")
          .eq("id", userData.user.id)
          .single(),
        supabase.from("operator_settings")
          .select("preferences")
          .eq("user_id", userData.user.id)
          .maybeSingle(),
      ]);

      if (accountError || settingsError) {
        reportBackendError("Pengaturan operator gagal dimuat", accountError ?? settingsError);
        setFeedback("Pengaturan akun tidak dapat dimuat dari server.");
        setFeedbackTone("error");
        return;
      }
      if (!active) return;

      const preferences = settings?.preferences;
      const storedProfile = preferences && typeof preferences === "object"
        ? preferences as Partial<OperatorProfile>
        : {};
      const email = userData.user.email || account.email || "";
      const metadataName = userData.user.user_metadata?.full_name ?? userData.user.user_metadata?.name;
      const nextProfile = {
        ...defaultProfile,
        ...storedProfile,
        fullName: account.full_name || (typeof metadataName === "string" ? metadataName : ""),
        username: storedProfile.username || email.split("@")[0],
        email,
        phone: account.phone || "",
        about: storedProfile.about || "",
      };
      if (isOperatorProfile(nextProfile)) setProfile(nextProfile);

      const storedNotifications = account.notification_preferences;
      if (isNotificationPreferences(storedNotifications)) setNotifications(storedNotifications);

      if (account.avatar_path) {
        setPhoto(supabase.storage.from("fitbite-avatars").getPublicUrl(account.avatar_path).data.publicUrl);
      }
    }

    void loadSettings();
    return () => { active = false; };
  }, []);

  function handleProfileChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { name, value } = event.target;
    setProfile((current) => ({ ...current, [name]: value }));
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextProfile = {
      ...profile,
      fullName: profile.fullName.trim(),
      username: profile.username.trim(),
      email: profile.email.trim(),
      phone: profile.phone.trim(),
      about: profile.about.trim(),
    };
    if (!nextProfile.fullName || !nextProfile.username || !nextProfile.email) {
      setFeedback("Nama lengkap, username, dan email wajib diisi.");
      setFeedbackTone("error");
      return;
    }

    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      reportBackendError("Sesi operator tidak valid", userError);
      setFeedback("Sesi operator tidak valid. Silakan masuk kembali.");
      setFeedbackTone("error");
      return;
    }

    let avatarPath: string | null = null;
    if (photoFile) {
      const fileExtension = photoFile.name.split(".").pop()?.toLowerCase() || "jpg";
      avatarPath = `${userData.user.id}/${crypto.randomUUID()}.${fileExtension}`;
      const { error: uploadError } = await supabase.storage
        .from("fitbite-avatars")
        .upload(avatarPath, photoFile, { contentType: photoFile.type, upsert: false });
      if (uploadError) {
        reportBackendError("Foto profil gagal diunggah", uploadError);
        setFeedback("Foto profil gagal diunggah.");
        setFeedbackTone("error");
        return;
      }
    }

    const { error: profileError } = await supabase
      .from("profiles")
      .update({
        full_name: nextProfile.fullName,
        email: nextProfile.email,
        phone: nextProfile.phone,
        ...(avatarPath ? { avatar_path: avatarPath } : {}),
      })
      .eq("id", userData.user.id);
    if (profileError) {
      reportBackendError("Profil operator gagal disimpan", profileError);
      setFeedback("Profil operator gagal disimpan.");
      setFeedbackTone("error");
      return;
    }

    const { error: preferencesError } = await supabase.from("operator_settings").upsert({
      user_id: userData.user.id,
      preferences: { username: nextProfile.username, about: nextProfile.about },
    });
    if (preferencesError) {
      reportBackendError("Preferensi profil gagal disimpan", preferencesError);
      setFeedback("Profil tersimpan, tetapi sebagian preferensi gagal disimpan.");
      setFeedbackTone("error");
      return;
    }

    if (avatarPath) {
      setPhoto(supabase.storage.from("fitbite-avatars").getPublicUrl(avatarPath).data.publicUrl);
      setPhotoFile(null);
    }
    setProfile(nextProfile);
    setFeedback("Perubahan profil berhasil disimpan.");
    setFeedbackTone("success");
  }

  async function updateNotification(key: NotificationKey) {
    const nextPreferences = { ...notifications, [key]: !notifications[key] };
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      reportBackendError("Sesi operator tidak valid", userError);
      setFeedback("Sesi operator tidak valid. Silakan masuk kembali.");
      setFeedbackTone("error");
      return;
    }

    const { error } = await supabase
      .from("profiles")
      .update({ notification_preferences: nextPreferences })
      .eq("id", userData.user.id);
    if (error) {
      reportBackendError("Preferensi notifikasi gagal diperbarui", error);
      setFeedback("Preferensi notifikasi gagal disimpan.");
      setFeedbackTone("error");
      return;
    }

    setNotifications(nextPreferences);
    setFeedback("Preferensi notifikasi berhasil diperbarui.");
    setFeedbackTone("success");
  }

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFeedback("Pilih file gambar untuk foto profil.");
      setFeedbackTone("error");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setFeedback("Ukuran foto maksimal 2 MB.");
      setFeedbackTone("error");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setFeedback("Foto profil tidak dapat dibaca.");
        setFeedbackTone("error");
        return;
      }
      setPhotoFile(file);
      setPhoto(reader.result);
      setFeedback("Foto siap digunakan. Simpan perubahan untuk mengunggahnya.");
      setFeedbackTone("success");
    };
    reader.onerror = () => {
      setFeedback("Foto profil tidak dapat dibaca.");
      setFeedbackTone("error");
    };
    reader.readAsDataURL(file);
  }

  const dateLabel = new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  return (
    <main className="operator-page operator-settings-page">
      <OperatorSidebar active="settings" />
      <section className="operator-main operator-settings-main">
        <header className="operator-header operator-settings-header">
          <div className="operator-welcome">
            <span className="operator-eyebrow">AKUN OPERATOR</span>
            <h1>Pengaturan</h1>
            <p>Kelola informasi profil dan preferensi akun operator.</p>
          </div>
          <div className="operator-header-actions">
            <div className="operator-date-pill"><CalendarDays size={17} /> {dateLabel}</div>
            <div className="operator-notification-wrap">
              <button
                type="button"
                className="operator-icon-button"
                aria-label="Notifikasi terbaru"
                aria-expanded={showNotifications}
                onClick={() => setShowNotifications((shown) => !shown)}
              >
                <Bell size={20} /><span className="operator-notification-count">3</span>
              </button>
              {showNotifications && (
                <div className="operator-notification-popover" role="status">
                  <strong>Notifikasi operator</strong>
                  <span>Atur jenis pemberitahuan yang ingin Anda terima di halaman ini.</span>
                </div>
              )}
            </div>
            <div className="operator-user-pill">
              <span className="operator-user-avatar">{getInitials(profile.fullName)}</span>
              <span>{profile.fullName}<br /><small>Operator</small></span>
              <ChevronDown size={15} />
            </div>
          </div>
        </header>

        <div className="operator-settings-content">
          <form className="operator-settings-panel operator-profile-panel" onSubmit={saveProfile}>
            <div className="operator-settings-panel-heading">
              <UserRound size={23} aria-hidden="true" />
              <div><h2>Informasi Profil</h2><p>Perbarui informasi akun operator FitBite.</p></div>
            </div>

            <div className="operator-profile-fields">
              <div className="operator-profile-photo-area">
                <div className="operator-profile-photo">
                  {photo
                    ? <Image src={photo} alt={`Foto profil ${profile.fullName}`} width={112} height={112} unoptimized />
                    : <span>{getInitials(profile.fullName)}</span>}
                </div>
                <button type="button" className="operator-photo-button" onClick={() => photoInput.current?.click()}>
                  <UserRound size={14} /> Ubah Foto
                </button>
                <input
                  ref={photoInput}
                  className="operator-photo-input"
                  type="file"
                  accept="image/*"
                  aria-label="Pilih foto profil"
                  onChange={handlePhotoChange}
                />
              </div>

              <div className="operator-profile-inputs">
                <label className="operator-setting-field">
                  <span>Nama Lengkap</span>
                  <input name="fullName" autoComplete="name" value={profile.fullName} onChange={handleProfileChange} required />
                </label>
                <label className="operator-setting-field">
                  <span>Username</span>
                  <input name="username" autoComplete="username" value={profile.username} onChange={handleProfileChange} required />
                </label>
                <label className="operator-setting-field">
                  <span>Email</span>
                  <span className="operator-setting-input-with-icon"><Mail size={15} /><input name="email" type="email" autoComplete="email" value={profile.email} readOnly aria-label="Email akun" /></span>
                </label>
                <label className="operator-setting-field">
                  <span>No. Telepon</span>
                  <span className="operator-setting-input-with-icon"><Phone size={15} /><input name="phone" type="tel" autoComplete="tel" value={profile.phone} onChange={handleProfileChange} /></span>
                </label>
                <div className="operator-setting-field">
                  <span>Peran</span>
                  <span className="operator-role-badge"><ShieldCheck size={13} /> Operator</span>
                </div>
              </div>
            </div>

            <label className="operator-setting-field operator-about-field">
              <span>Tentang Saya</span>
              <textarea name="about" maxLength={200} value={profile.about} onChange={handleProfileChange} rows={3} />
              <small>{profile.about.length}/200</small>
            </label>
            <div className="operator-profile-actions">
              <button type="submit" className="operator-settings-save"><Save size={16} /> Simpan Perubahan</button>
            </div>
          </form>

          <section className="operator-settings-panel operator-notification-panel" aria-labelledby="operator-notification-heading">
            <div className="operator-settings-panel-heading">
              <Bell size={23} aria-hidden="true" />
              <div><h2 id="operator-notification-heading">Preferensi Notifikasi</h2><p>Atur notifikasi yang ingin Anda terima.</p></div>
            </div>
            <div className="operator-notification-options">
              {notificationOptions.map(({ key, title, description, icon: Icon }) => (
                <div className="operator-notification-option" key={key}>
                  <Icon className="operator-notification-option-icon" size={21} aria-hidden="true" />
                  <div className="operator-notification-option-copy"><strong>{title}</strong><span>{description}</span></div>
                  <button
                    type="button"
                    role="switch"
                    className={`operator-setting-switch${notifications[key] ? " is-on" : ""}`}
                    aria-checked={notifications[key]}
                    aria-label={title}
                    onClick={() => updateNotification(key)}
                  ><span /></button>
                </div>
              ))}
            </div>
            <p className="operator-notification-note"><Check size={14} /> Preferensi tersimpan otomatis saat diubah.</p>
          </section>
        </div>

        {feedback && (
          <p className={`operator-settings-feedback ${feedbackTone}`} role="status">
            {feedbackTone === "success" ? <Check size={16} /> : <ShieldCheck size={16} />}
            {feedback}
            <button type="button" aria-label="Tutup pesan" onClick={() => setFeedback("")}>×</button>
          </p>
        )}
      </section>
    </main>
  );
}
