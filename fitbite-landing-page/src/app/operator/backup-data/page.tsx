"use client";

import Image from "next/image";
import { ChangeEvent, useEffect, useRef, useState } from "react";
import {
  ArrowDownToLine,
  ArrowRight,
  Bell,
  CalendarDays,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Database,
  Download,
  FolderOpen,
  HardDrive,
  LoaderCircle,
  RotateCcw,
  ShieldCheck,
  Upload,
  Zap,
} from "lucide-react";
import OperatorSidebar from "../_components/OperatorSidebar";
import OperatorIdentityBadge from "../_components/OperatorIdentityBadge";
import "../operator.scss";
import "./backup-data.scss";

const dataKeys = [
  "fitbite-nutrition-profile",
  "fitbite-profile-photo",
  "fitbite-dashboard-tracking",
  "fitbite-dapur-evaluasi-v1",
  "fitbite-dapur-stok-v1",
  "fitbite-dapur-menu-v1",
  "fitbite-dapur-pesanan-v1",
  "fitbite-dapur-request-tambahan-v1",
] as const;

const historyStorageKey = "fitbite-backup-history-v1";
const settingsStorageKey = "fitbite-backup-settings-v1";
const databaseName = "fitbite-backup-v1";
const historyLimit = 8;

type DataKey = (typeof dataKeys)[number];
type BackupPayload = {
  application: "FitBite";
  version: 1;
  exportedAt: string;
  data: Partial<Record<DataKey, string>>;
};
type BackupRecord = {
  id: string;
  fileName: string;
  createdAt: string;
  size: number;
  source: "manual" | "automatic";
};
type CreatedBackup = { record: BackupRecord; cleanupWarning: boolean };
type BackupSettings = {
  enabled: boolean;
  time: string;
  destination: "browser" | "download";
  nextRunAt: string | null;
};
type StoredSnapshot = { id: string; payload: BackupPayload };

const defaultSettings: BackupSettings = {
  enabled: false,
  time: "14:30",
  destination: "browser",
  nextRunAt: null,
};

function openBackupDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains("snapshots")) {
        request.result.createObjectStore("snapshots", { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error("Penyimpanan backup tidak dapat dibuka."));
  });
}

async function saveSnapshot(snapshot: StoredSnapshot) {
  const database = await openBackupDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction("snapshots", "readwrite");
    transaction.objectStore("snapshots").put(snapshot);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(new Error("Backup tidak berhasil disimpan di browser."));
    transaction.onabort = () => reject(new Error("Penyimpanan backup dibatalkan oleh browser."));
  }).finally(() => database.close());
}

async function readSnapshot(id: string): Promise<StoredSnapshot | undefined> {
  const database = await openBackupDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction("snapshots", "readonly");
    const request = transaction.objectStore("snapshots").get(id);
    request.onsuccess = () => resolve(request.result as StoredSnapshot | undefined);
    request.onerror = () => reject(new Error("File backup tidak dapat dibaca."));
    transaction.oncomplete = () => database.close();
    transaction.onerror = () => database.close();
  });
}

async function deleteSnapshots(ids: string[]) {
  if (!ids.length) return;
  const database = await openBackupDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction("snapshots", "readwrite");
    const store = transaction.objectStore("snapshots");
    ids.forEach((id) => store.delete(id));
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(new Error("Riwayat backup lama tidak dapat dibersihkan."));
  }).finally(() => database.close());
}

function downloadPayload(payload: BackupPayload, fileName: string) {
  const file = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function createFileName(date: Date) {
  const timestamp = date.toISOString().replace(/[:.]/g, "-");
  return `fitbite-backup-${timestamp}.json`;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

function nextScheduledRun(time: string, from: Date) {
  const [hours, minutes] = time.split(":").map(Number);
  const next = new Date(from);
  next.setHours(hours, minutes, 0, 0);
  if (next <= from) next.setDate(next.getDate() + 1);
  return next.toISOString();
}

function isBackupPayload(value: unknown): value is BackupPayload {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<BackupPayload>;
  if (candidate.application !== "FitBite" || candidate.version !== 1 || typeof candidate.exportedAt !== "string") return false;
  if (!candidate.data || typeof candidate.data !== "object" || Array.isArray(candidate.data)) return false;
  return Object.entries(candidate.data).every(([key, item]) =>
    dataKeys.includes(key as DataKey) && typeof item === "string",
  );
}

export default function BackupDataPage() {
  const [history, setHistory] = useState<BackupRecord[]>([]);
  const [settings, setSettings] = useState(defaultSettings);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"success" | "error">("success");
  const fileInput = useRef<HTMLInputElement>(null);
  const automaticBackupRunning = useRef(false);
  const historyRef = useRef<BackupRecord[]>([]);

  function updateHistory(nextHistory: BackupRecord[]) {
    historyRef.current = nextHistory;
    setHistory(nextHistory);
  }

  useEffect(() => {
    try {
      const savedHistory = window.localStorage.getItem(historyStorageKey);
      if (savedHistory) {
        const parsed: unknown = JSON.parse(savedHistory);
        if (Array.isArray(parsed)) {
          updateHistory(parsed.filter((record): record is BackupRecord =>
            record &&
            typeof record.id === "string" &&
            typeof record.fileName === "string" &&
            typeof record.createdAt === "string" &&
            typeof record.size === "number" &&
            (record.source === "manual" || record.source === "automatic"),
          ).slice(0, historyLimit));
        }
      }
      const savedSettings = window.localStorage.getItem(settingsStorageKey);
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings) as Partial<BackupSettings>;
        if (typeof parsed.enabled === "boolean" && /^\d{2}:\d{2}$/.test(parsed.time ?? "")) {
          setSettings({
            enabled: parsed.enabled,
            time: parsed.time ?? defaultSettings.time,
            destination: parsed.destination === "download" ? "download" : "browser",
            nextRunAt: typeof parsed.nextRunAt === "string" ? parsed.nextRunAt : null,
          });
        }
      }
    } catch {
      setMessage("Pengaturan atau riwayat backup sebelumnya tidak dapat dibaca.");
      setMessageTone("error");
    } finally {
      setReady(true);
    }
  }, []);

  async function createBackup(source: BackupRecord["source"], shouldDownload: boolean): Promise<CreatedBackup> {
    const now = new Date();
    const data: Partial<Record<DataKey, string>> = {};
    dataKeys.forEach((key) => {
      const value = window.localStorage.getItem(key);
      if (value !== null) data[key] = value;
    });

    const payload: BackupPayload = {
      application: "FitBite",
      version: 1,
      exportedAt: now.toISOString(),
      data,
    };
    const fileName = createFileName(now);
    const record: BackupRecord = {
      id: `${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
      fileName,
      createdAt: now.toISOString(),
      size: new Blob([JSON.stringify(payload)]).size,
      source,
    };
    const previousHistory = historyRef.current;
    const nextHistory = [record, ...previousHistory].slice(0, historyLimit);

    await saveSnapshot({ id: record.id, payload });
    try {
      window.localStorage.setItem(historyStorageKey, JSON.stringify(nextHistory));
    } catch (error) {
      await deleteSnapshots([record.id]);
      throw error;
    }
    updateHistory(nextHistory);
    let cleanupWarning = false;
    try {
      await deleteSnapshots(previousHistory.slice(historyLimit - 1).map((item) => item.id));
    } catch {
      cleanupWarning = true;
    }
    if (shouldDownload) downloadPayload(payload, fileName);
    return { record, cleanupWarning };
  }

  useEffect(() => {
    if (!ready || !settings.enabled || !settings.nextRunAt) return;
    let active = true;
    const checkSchedule = async () => {
      if (
        !active ||
        automaticBackupRunning.current ||
        Date.parse(settings.nextRunAt ?? "") > Date.now()
      ) return;
      automaticBackupRunning.current = true;
      setBusy(true);
      try {
        const { record, cleanupWarning } = await createBackup("automatic", settings.destination === "download");
        const nextSettings = { ...settings, nextRunAt: nextScheduledRun(settings.time, new Date()) };
        window.localStorage.setItem(settingsStorageKey, JSON.stringify(nextSettings));
        if (active) {
          setSettings(nextSettings);
          setMessage(cleanupWarning
            ? `Backup otomatis tersimpan pada ${formatDate(record.createdAt)}, tetapi riwayat lama belum dibersihkan.`
            : `Backup otomatis berhasil dibuat pada ${formatDate(record.createdAt)}.`);
          setMessageTone(cleanupWarning ? "error" : "success");
        }
      } catch {
        if (active) {
          setMessage("Backup otomatis gagal. Periksa ruang penyimpanan browser lalu coba lagi.");
          setMessageTone("error");
        }
      } finally {
        automaticBackupRunning.current = false;
        if (active) setBusy(false);
      }
    };
    void checkSchedule();
    const timer = window.setInterval(() => void checkSchedule(), 30_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [ready, settings]);

  async function handleManualBackup() {
    setBusy(true);
    setMessage("");
    try {
      const { record, cleanupWarning } = await createBackup("manual", true);
      setMessage(cleanupWarning
        ? `Backup berhasil diunduh (${formatBytes(record.size)}), tetapi riwayat lama belum dibersihkan.`
        : `Backup berhasil dibuat dan diunduh (${formatBytes(record.size)}).`);
      setMessageTone(cleanupWarning ? "error" : "success");
    } catch {
      setMessage("Backup gagal dibuat. Pastikan penyimpanan browser tersedia, lalu coba lagi.");
      setMessageTone("error");
    } finally {
      setBusy(false);
    }
  }

  async function handleDownload(record: BackupRecord) {
    try {
      const snapshot = await readSnapshot(record.id);
      if (!snapshot) throw new Error("File backup tidak ditemukan di penyimpanan browser.");
      downloadPayload(snapshot.payload, record.fileName);
      setMessage(`File ${record.fileName} berhasil diunduh.`);
      setMessageTone("success");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "File backup gagal diunduh.");
      setMessageTone("error");
    }
  }

  async function handleRestore(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      setMessage("Ukuran file terlalu besar. Pilih file backup maksimal 50 MB.");
      setMessageTone("error");
      return;
    }

    try {
      const payload: unknown = JSON.parse(await file.text());
      if (!isBackupPayload(payload)) {
        throw new Error("Format file tidak cocok. Pilih file backup FitBite yang valid.");
      }
      const dataCount = Object.keys(payload.data).length;
      if (!window.confirm(`Pulihkan ${dataCount} bagian data dari backup ${formatDate(payload.exportedAt)}? Data FitBite saat ini akan diganti.`)) return;

      const previousData = new Map<DataKey, string | null>();
      dataKeys.forEach((key) => previousData.set(key, window.localStorage.getItem(key)));
      try {
        dataKeys.forEach((key) => window.localStorage.removeItem(key));
        Object.entries(payload.data).forEach(([key, value]) => {
          window.localStorage.setItem(key, value as string);
        });
      } catch (error) {
        dataKeys.forEach((key) => {
          const previous = previousData.get(key);
          if (previous === null || previous === undefined) window.localStorage.removeItem(key);
          else window.localStorage.setItem(key, previous);
        });
        throw error;
      }
      setMessage(`Data berhasil dipulihkan dari ${file.name}. Muat ulang halaman untuk melihat perubahan.`);
      setMessageTone("success");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "File backup tidak dapat dipulihkan.");
      setMessageTone("error");
    }
  }

  function saveSettings() {
    const nextSettings: BackupSettings = {
      ...settings,
      nextRunAt: settings.enabled ? nextScheduledRun(settings.time, new Date()) : null,
    };
    try {
      window.localStorage.setItem(settingsStorageKey, JSON.stringify(nextSettings));
      setSettings(nextSettings);
      setMessage(nextSettings.enabled
        ? `Jadwal backup disimpan. Backup berikutnya ${formatDate(nextSettings.nextRunAt ?? "")}.`
        : "Pengaturan backup berhasil disimpan.");
      setMessageTone("success");
    } catch {
      setMessage("Pengaturan gagal disimpan. Periksa penyimpanan browser.");
      setMessageTone("error");
    }
  }

  const latestBackup = history[0];
  const usedBytes = history.reduce((total, item) => total + item.size, 0);
  const usedPercent = Math.min(100, Math.round((usedBytes / (20 * 1024 * 1024)) * 100));

  return (
    <main className="operator-page backup-page">
      <OperatorSidebar active="backup" />
      <section className="operator-main backup-main">
        <header className="operator-header backup-header">
          <div className="operator-welcome">
            <span className="operator-eyebrow">KEAMANAN &amp; PENYIMPANAN</span>
            <h1>Backup &amp; Data</h1>
            <p>Kelola cadangan data FitBite dengan aman dan mudah.</p>
          </div>
          <div className="operator-header-actions">
            <div className="operator-date-pill"><CalendarDays size={17} /> {new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(new Date())}</div>
            <button type="button" className="operator-icon-button" aria-label="Notifikasi"><Bell size={20} /><span className="operator-notification-count">3</span></button>
            <OperatorIdentityBadge />
          </div>
        </header>

        <div className="backup-content">
          <section className="backup-overview" aria-label="Status dan penggunaan penyimpanan">
            <article className="backup-panel backup-status-panel">
              <div className="backup-section-title"><ShieldCheck size={25} /><h2>Status Backup</h2></div>
              <div className="backup-status-body">
                <div className="backup-status-copy">
                  <strong>Backup Terakhir</strong>
                  <span>{latestBackup ? formatDate(latestBackup.createdAt) : "Belum ada backup"}</span>
                  <span className={`backup-status-badge${latestBackup ? "" : " is-pending"}`}>
                    {latestBackup ? <CheckCircle2 size={16} /> : <Clock3 size={16} />}
                    {latestBackup ? "Berhasil" : "Siap dicadangkan"}
                  </span>
                </div>
                <div className="backup-next-copy">
                  <span className="backup-next-title"><Clock3 size={20} /> Berikutnya</span>
                  <span>{settings.enabled && settings.nextRunAt ? formatDate(settings.nextRunAt) : "Jadwal belum diatur"}</span>
                  <span className="backup-next-badge">{settings.enabled ? "Otomatis aktif" : "Atur jadwal backup"}</span>
                </div>
                <div className="backup-status-mascot"><Image src="/images/backup-cat-tiffin.png" alt="Kucing FitBite membawa bekal" width={310} height={420} priority /></div>
              </div>
            </article>

            <article className="backup-panel backup-storage-panel">
              <div className="backup-section-title"><HardDrive size={23} /><h2>Penggunaan Penyimpanan</h2></div>
              <div className="backup-storage-body">
                <div className="backup-storage-ring" style={{ "--backup-used": `${usedPercent}%` } as React.CSSProperties}>
                  <div><strong>{usedPercent}%</strong><span>Terpakai</span></div>
                </div>
                <div className="backup-storage-legend">
                  <p><i className="used-dot" /><span>Data Backup<strong>{formatBytes(usedBytes)}</strong></span></p>
                  <p><i className="free-dot" /><span>Sisa Ruang<strong>{formatBytes(Math.max(0, 20 * 1024 * 1024 - usedBytes))}</strong></span></p>
                  <small>Estimasi kapasitas: 20 MB</small>
                </div>
              </div>
              <span className="backup-storage-note">Penyimpanan lokal browser</span>
            </article>
          </section>

          <section className="backup-actions-panel backup-panel">
            <div className="backup-actions-copy">
              <div className="backup-section-title"><Zap size={24} /><h2>Aksi Backup</h2></div>
              <p>Lakukan backup kapan saja untuk menjaga keamanan data FitBite.</p>
            </div>
            <div className="backup-action-list">
              <button type="button" className="backup-action-card primary" onClick={handleManualBackup} disabled={busy || !ready}>
                {busy ? <LoaderCircle className="backup-spinner" size={23} /> : <Database size={23} />}
                <span><strong>Backup Sekarang</strong><small>Unduh salinan data terbaru</small></span><ArrowRight size={17} />
              </button>
              <button type="button" className="backup-action-card" onClick={saveSettings}>
                <CalendarDays size={23} /><span><strong>Atur Jadwal Backup</strong><small>Kelola backup otomatis harian</small></span><ArrowRight size={17} />
              </button>
              <button type="button" className="backup-action-card" onClick={() => latestBackup && void handleDownload(latestBackup)} disabled={!latestBackup}>
                <Download size={23} /><span><strong>Unduh Backup</strong><small>{latestBackup ? "Unduh backup terakhir" : "Belum ada file backup"}</small></span><ArrowRight size={17} />
              </button>
              <button type="button" className="backup-action-card" onClick={() => fileInput.current?.click()}>
                <RotateCcw size={23} /><span><strong>Restore Data</strong><small>Pulihkan dari file backup</small></span><ArrowRight size={17} />
                <input ref={fileInput} className="backup-file-input" type="file" accept=".json,application/json" onChange={handleRestore} />
              </button>
            </div>
            <div className="backup-cat-message">
              <Image src="/images/backup-cat-message.png" alt="Data aman, FitBite tetap optimal!" width={580} height={490} />
            </div>
          </section>

          {message && (
            <div className={`backup-feedback ${messageTone}`} role="status">
              {messageTone === "success" ? <Check size={17} /> : <ShieldCheck size={17} />}
              <span>{message}</span>
              <button type="button" aria-label="Tutup notifikasi" onClick={() => setMessage("")}>×</button>
            </div>
          )}

          <section className="backup-bottom-grid">
            <article className="backup-panel backup-history-panel">
              <div className="backup-section-title backup-history-heading">
                <span><Database size={22} /><h2>Riwayat Backup</h2></span>
                <span className="backup-history-count">{history.length} file</span>
              </div>
              <div className="backup-table-wrap">
                <table className="backup-table">
                  <thead><tr><th>Tanggal &amp; Waktu</th><th>Jenis Backup</th><th>Ukuran File</th><th>Status</th><th>Aksi</th></tr></thead>
                  <tbody>
                    {history.length ? history.map((record) => (
                      <tr key={record.id}>
                        <td>{formatDate(record.createdAt)}</td>
                        <td>{record.source === "automatic" ? "Backup Terjadwal" : "Backup Manual"}</td>
                        <td>{formatBytes(record.size)}</td>
                        <td><span className="backup-status-pill"><CheckCircle2 size={14} /> Berhasil</span></td>
                        <td><button className="backup-download-button" type="button" aria-label={`Unduh ${record.fileName}`} onClick={() => void handleDownload(record)}><ArrowDownToLine size={17} /></button></td>
                      </tr>
                    )) : (
                      <tr><td className="backup-empty-row" colSpan={5}>Belum ada riwayat. Buat backup pertama untuk mulai menyimpan data.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="backup-retention-note"><Clock3 size={14} /> Menyimpan hingga {historyLimit} backup terakhir di browser ini.</p>
            </article>

            <article className="backup-panel backup-settings-panel">
              <div className="backup-section-title"><CalendarClock size={23} /><h2>Pengaturan Backup</h2></div>
              <p className="backup-settings-intro">Atur preferensi backup sesuai kebutuhan Anda.</p>
              <label className="backup-setting-row backup-toggle-row">
                <span className="backup-setting-icon"><CalendarDays size={20} /></span>
                <span className="backup-setting-copy"><strong>Backup Otomatis</strong><small>Cadangkan data secara otomatis setiap hari</small></span>
                <input type="checkbox" checked={settings.enabled} onChange={(event) => setSettings({ ...settings, enabled: event.target.checked })} />
              </label>
              <label className="backup-setting-row" htmlFor="backup-time">
                <span className="backup-setting-icon"><Clock3 size={21} /></span>
                <span className="backup-setting-copy"><strong>Waktu Backup</strong><small>Setiap hari pukul {settings.time} WIB</small></span>
                <input id="backup-time" className="backup-time-input" type="time" value={settings.time} onChange={(event) => setSettings({ ...settings, time: event.target.value })} />
              </label>
              <label className="backup-setting-row" htmlFor="backup-destination">
                <span className="backup-setting-icon"><FolderOpen size={21} /></span>
                <span className="backup-setting-copy"><strong>Simpan di</strong><small>{settings.destination === "browser" ? "Penyimpanan browser" : "Unduh ke perangkat"}</small></span>
                <select id="backup-destination" className="backup-destination-select" value={settings.destination} onChange={(event) => setSettings({ ...settings, destination: event.target.value as BackupSettings["destination"] })}>
                  <option value="browser">Browser</option><option value="download">Unduhan</option>
                </select>
                <ChevronDown className="backup-destination-chevron" size={16} />
              </label>
              <button className="backup-save-settings" type="button" onClick={saveSettings}><CheckCircle2 size={16} /> Simpan Pengaturan</button>
              <p className="backup-schedule-note"><Upload size={13} /> Jadwal berjalan saat halaman ini terbuka. Pastikan browser tetap aktif.</p>
            </article>
          </section>

          <div className="backup-security-footnote"><ShieldCheck size={16} /> Backup hanya mencakup data FitBite di browser ini dan tersimpan secara lokal.</div>
        </div>
      </section>
    </main>
  );
}
