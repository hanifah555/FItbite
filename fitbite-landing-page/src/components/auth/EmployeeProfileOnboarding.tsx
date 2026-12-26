"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { ArrowRight, BriefcaseBusiness, CalendarDays, ChevronDown, Info, Leaf, Mail, Phone, UserRound, UtensilsCrossed, X } from "lucide-react";
import { reportBackendError } from "@/lib/backend-errors";
import { supabase } from "@/lib/supabase";
import styles from "./EmployeeProfileOnboarding.module.scss";

export type EmployeeProfile = {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  department: string;
  deliveryLocation: string;
  birthDate: string;
  gender: string;
  foodPreferences: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export default function EmployeeProfileOnboarding({
  profile,
  onDismiss,
  onCompleted,
}: {
  profile: EmployeeProfile;
  onDismiss: () => void;
  onCompleted: (profile: EmployeeProfile) => void;
}) {
  const [fullName, setFullName] = useState(profile.fullName);
  const [phone, setPhone] = useState(profile.phone);
  const [department, setDepartment] = useState(profile.department);
  const [deliveryLocation, setDeliveryLocation] = useState(profile.deliveryLocation);
  const [birthDate, setBirthDate] = useState(profile.birthDate);
  const [gender, setGender] = useState(profile.gender);
  const [foodPreferences, setFoodPreferences] = useState(profile.foodPreferences);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const updatedProfile = {
      full_name: fullName.trim(),
      phone: phone.trim(),
      department: department.trim(),
      delivery_location: deliveryLocation.trim(),
    };

    if (Object.values(updatedProfile).some((value) => !value)) {
      setErrorMessage("Lengkapi semua data yang wajib diisi.");
      return;
    }

    setIsSaving(true);
    setErrorMessage("");

    const { data: nutritionProfile, error: preferencesError } = await supabase
      .from("nutrition_profiles")
      .select("preferences")
      .eq("user_id", profile.id)
      .maybeSingle();

    if (preferencesError) {
      reportBackendError("Preferensi profil gagal dimuat", preferencesError);
      setIsSaving(false);
      setErrorMessage(`Profil belum dapat disimpan. ${preferencesError.message}`);
      return;
    }

    const preferences = isRecord(nutritionProfile?.preferences)
      ? { ...nutritionProfile.preferences }
      : {};
    if (birthDate.trim()) preferences.birthDate = birthDate.trim();
    if (gender.trim()) preferences.gender = gender.trim();
    if (foodPreferences.trim()) preferences.foodPreferences = foodPreferences.trim();

    const [accountResult, nutritionResult] = await Promise.all([
      supabase
        .from("profiles")
        .update(updatedProfile)
        .eq("id", profile.id)
        .select("id")
        .single(),
      supabase
        .from("nutrition_profiles")
        .upsert({
          user_id: profile.id,
          full_name: updatedProfile.full_name,
          division: updatedProfile.department,
          delivery_location: updatedProfile.delivery_location,
          preferences,
        }, { onConflict: "user_id" }),
    ]);

    setIsSaving(false);

    if (accountResult.error || nutritionResult.error) {
      if (accountResult.error) reportBackendError("Data profil gagal disimpan", accountResult.error);
      if (nutritionResult.error) reportBackendError("Preferensi profil gagal disimpan", nutritionResult.error);
      const saveError = accountResult.error ?? nutritionResult.error;
      setErrorMessage(`Profil belum dapat disimpan. ${saveError?.message ?? "Silakan coba lagi."}`);
      return;
    }

    onCompleted({
      ...profile,
      fullName: updatedProfile.full_name,
      phone: updatedProfile.phone,
      department: updatedProfile.department,
      deliveryLocation: updatedProfile.delivery_location,
      birthDate: birthDate.trim(),
      gender: gender.trim(),
      foodPreferences: foodPreferences.trim(),
    });
  }

  return (
    <div className={styles.backdrop}>
      <section
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="employee-onboarding-title"
        aria-describedby="employee-onboarding-description"
      >
        <aside className={styles.illustrationPanel}>
          <div className={styles.leafDecoration} aria-hidden="true"><Leaf /><Leaf /></div>
          <Image
            className={styles.catImage}
            src="/images/Cheerful%20Kawaii%20Eco%20Chef%20Cat.png"
            alt="Kucing chef FitBite membawa daftar profil"
            width={850}
            height={850}
            priority
          />
          <h2>Lengkapi Data Dirimu, Yuk!</h2>
          <p>Untuk pengalaman yang lebih personal dan rekomendasi menu yang sesuai, lengkapi profilmu terlebih dahulu.</p>
        </aside>

        <div className={styles.formPanel}>
          <button
            className={styles.closeButton}
            type="button"
            onClick={onDismiss}
            disabled={isSaving}
            aria-label="Nanti saja"
          >
            <X size={21} />
          </button>

          <header className={styles.header}>
            <span className={styles.headerIcon} aria-hidden="true"><UserRound size={25} /></span>
            <div>
              <h1 id="employee-onboarding-title">Lengkapi Profil</h1>
              <p id="employee-onboarding-description">Mohon isi data diri Anda dengan lengkap.</p>
            </div>
          </header>

          <form className={styles.form} onSubmit={handleSubmit}>
            <label className={`${styles.field} ${styles.fullWidth}`}>
              <span>Nama Lengkap <b>*</b></span>
              <div className={styles.inputWrap}>
                <UserRound size={18} aria-hidden="true" />
                <input
                  autoComplete="name"
                  autoFocus
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Masukkan nama lengkap Anda"
                  required
                />
              </div>
            </label>

            <div className={styles.fieldRow}>
              <label className={styles.field}>
                <span>Email</span>
                <div className={`${styles.inputWrap} ${styles.readOnly}`}>
                  <Mail size={18} aria-hidden="true" />
                  <input value={profile.email} readOnly aria-readonly="true" />
                </div>
              </label>
              <label className={styles.field}>
                <span>Nomor Telepon <b>*</b></span>
                <div className={styles.inputWrap}>
                  <Phone size={18} aria-hidden="true" />
                  <input
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="0812 3456 7890"
                    required
                  />
                </div>
              </label>
            </div>

            <label className={`${styles.field} ${styles.fullWidth}`}>
              <span>Departemen / Bagian <b>*</b></span>
              <div className={styles.inputWrap}>
                <BriefcaseBusiness size={18} aria-hidden="true" />
                <input
                  list="employee-onboarding-departments"
                  autoComplete="organization-title"
                  value={department}
                  onChange={(event) => setDepartment(event.target.value)}
                  placeholder="Pilih atau ketik departemen"
                  required
                />
                <datalist id="employee-onboarding-departments">
                  <option value="Software Engineering" />
                  <option value="Product" />
                  <option value="Marketing" />
                  <option value="Operations" />
                  <option value="Finance" />
                  <option value="Human Resources" />
                </datalist>
                <ChevronDown className={styles.dropdownIcon} size={16} aria-hidden="true" />
              </div>
            </label>

            <label className={`${styles.field} ${styles.fullWidth}`}>
              <span>Lokasi Pengiriman <b>*</b></span>
              <div className={styles.inputWrap}>
                <Leaf size={18} aria-hidden="true" />
                <input
                  autoComplete="off"
                  value={deliveryLocation}
                  onChange={(event) => setDeliveryLocation(event.target.value)}
                  placeholder="Contoh: Lantai 2, meja dekat ruang meeting"
                  required
                />
              </div>
            </label>

            <div className={styles.fieldRow}>
              <label className={styles.field}>
                <span>Tanggal Lahir <small>(opsional)</small></span>
                <div className={styles.inputWrap}>
                  <CalendarDays size={18} aria-hidden="true" />
                  <input
                    type="date"
                    max={new Date().toISOString().slice(0, 10)}
                    value={birthDate}
                    onChange={(event) => setBirthDate(event.target.value)}
                  />
                </div>
              </label>
              <label className={styles.field}>
                <span>Jenis Kelamin <small>(opsional)</small></span>
                <div className={styles.inputWrap}>
                  <UserRound size={18} aria-hidden="true" />
                  <select value={gender} onChange={(event) => setGender(event.target.value)}>
                    <option value="">Pilih jenis kelamin</option>
                    <option value="female">Perempuan</option>
                    <option value="male">Laki-laki</option>
                    <option value="prefer_not_to_say">Tidak ingin menyebutkan</option>
                  </select>
                </div>
              </label>
            </div>

            <label className={`${styles.field} ${styles.fullWidth}`}>
              <span>Preferensi Makanan <small>(opsional)</small></span>
              <div className={styles.inputWrap}>
                <UtensilsCrossed size={18} aria-hidden="true" />
                <input
                  value={foodPreferences}
                  onChange={(event) => setFoodPreferences(event.target.value)}
                  placeholder="Contoh: ayam, sayur, tanpa pedas"
                />
              </div>
            </label>

            <div className={styles.info}>
              <Info size={19} aria-hidden="true" />
              <p>Data ini membantu kami menyiapkan pengiriman dan rekomendasi menu yang lebih sesuai.</p>
            </div>

            {errorMessage && <p className={styles.error} role="alert">{errorMessage}</p>}

            <div className={styles.actions}>
              <button
                className={styles.laterButton}
                type="button"
                onClick={onDismiss}
                disabled={isSaving}
              >
                Nanti Saja
              </button>
              <button className={styles.saveButton} type="submit" disabled={isSaving}>
                {isSaving ? "Menyimpan..." : "Simpan Profil"}
                {!isSaving && <ArrowRight size={17} aria-hidden="true" />}
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
