import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

const requestCounts = new Map<string, { count: number; resetAt: number }>();
const maxRequestsPerMinute = 12;

type MenuCandidate = {
  id: string;
  name: string;
  category: string;
  description: string;
  calories: string;
  protein: string;
  allergen: string;
  price: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readText(value: unknown, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function readMenuCandidates(value: unknown): MenuCandidate[] | null {
  if (!Array.isArray(value) || value.length > 3) return null;

  const candidates: MenuCandidate[] = [];
  for (const candidate of value) {
    if (!isRecord(candidate)) return null;
    const id = readText(candidate.id, 80);
    const name = readText(candidate.name, 120);
    if (!id || !/^[\w-]+$/.test(id) || !name) return null;
    candidates.push({
      id,
      name,
      category: readText(candidate.category, 40),
      description: readText(candidate.description, 240),
      calories: readText(candidate.calories, 40),
      protein: readText(candidate.protein, 40),
      allergen: readText(candidate.allergen, 120),
      price: readText(candidate.price, 40),
    });
  }
  return candidates;
}

function readHistory(value: unknown) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 8) return null;

  const history: { role: "user" | "model"; text: string }[] = [];
  for (const entry of value) {
    if (!isRecord(entry) || (entry.role !== "user" && entry.role !== "assistant")) return null;
    const text = readText(entry.text, 500);
    if (!text) return null;
    history.push({ role: entry.role === "assistant" ? "model" : "user", text });
  }
  return history;
}

function isRateLimited(userId: string) {
  const now = Date.now();
  if (requestCounts.size > 500) {
    for (const [id, requestCount] of requestCounts) {
      if (requestCount.resetAt <= now) requestCounts.delete(id);
    }
  }
  const current = requestCounts.get(userId);
  if (!current || current.resetAt <= now) {
    requestCounts.set(userId, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  if (current.count >= maxRequestsPerMinute) return true;
  current.count += 1;
  return false;
}

export async function POST(request: Request) {
  const authorization = request.headers.get("authorization");
  const accessToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!accessToken) {
    return Response.json({ error: "Silakan masuk kembali untuk bertanya kepada Fibi." }, { status: 401 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 16_000) {
    return Response.json({ error: "Pesan terlalu besar. Coba kirim pertanyaan yang lebih singkat." }, { status: 413 });
  }

  let requestBody: string;
  try {
    requestBody = await request.text();
  } catch {
    return Response.json({ error: "Format pesan tidak valid." }, { status: 400 });
  }
  if (new TextEncoder().encode(requestBody).byteLength > 16_000) {
    return Response.json({ error: "Pesan terlalu besar. Coba kirim pertanyaan yang lebih singkat." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(requestBody);
  } catch {
    return Response.json({ error: "Format pesan tidak valid." }, { status: 400 });
  }

  if (!isRecord(body)) {
    return Response.json({ error: "Format pesan tidak valid." }, { status: 400 });
  }

  const rawMessage = typeof body.message === "string" ? body.message.trim() : "";
  if (rawMessage.length > 500) {
    return Response.json({ error: "Pertanyaan Fibi maksimal 500 karakter." }, { status: 400 });
  }
  const message = readText(rawMessage, 500);
  const menuCandidates = readMenuCandidates(body.menuCandidates);
  const history = readHistory(body.history);
  if (!message || !menuCandidates || !history) {
    return Response.json({ error: "Pesan atau data menu tidak valid. Coba kirim ulang." }, { status: 400 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    return Response.json({ error: "Layanan login belum dikonfigurasi." }, { status: 503 });
  }

  const authClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser(accessToken);
  if (authError || !authData.user) {
    return Response.json({ error: "Sesi login tidak valid. Silakan masuk kembali." }, { status: 401 });
  }

  const { data: profile, error: profileError } = await authClient
    .from("profiles")
    .select("role, is_active")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Fibi could not verify the user's profile.");
    return Response.json({ error: "Profil akun belum dapat diverifikasi. Coba lagi nanti." }, { status: 503 });
  }
  if (!profile?.is_active || !["employee", "karyawan"].includes(profile.role)) {
    return Response.json({ error: "Fibi hanya tersedia untuk akun karyawan yang aktif." }, { status: 403 });
  }

  if (isRateLimited(authData.user.id)) {
    return Response.json(
      { error: "Fibi menerima terlalu banyak pertanyaan. Coba lagi sebentar ya." },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  }

  const geminiApiKey = process.env.GEMINI_API_KEY;
  if (!geminiApiKey) {
    return Response.json(
      { error: "Gemini belum disiapkan. Tambahkan GEMINI_API_KEY ke .env.local, lalu mulai ulang aplikasi." },
      { status: 503 },
    );
  }

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  if (!/^[\w.-]+$/.test(model)) {
    return Response.json({ error: "Konfigurasi model Fibi tidak valid." }, { status: 503 });
  }

  const menuContext = JSON.stringify(menuCandidates);
  const geminiRequest = {
    systemInstruction: {
      parts: [{
        text: [
          "Kamu adalah Fibi, asisten menu dan nutrisi FitBite. Jawab dalam bahasa Indonesia yang ramah dan singkat.",
          "Jawab hanya tentang menu, makanan, kebiasaan makan umum, dan FitBite. Untuk pertanyaan medis, diagnosis, atau terapi, sarankan pengguna berkonsultasi dengan tenaga kesehatan.",
          "Menu yang dapat direkomendasikan hanya yang ada pada daftar kandidat berikut. Daftar ini sudah disaring aplikasi berdasarkan preferensi dan alergi yang tersimpan. Jangan menambah nama menu, klaim nutrisi, atau bahan yang tidak ada di data; arahkan pengguna ke kartu menu yang ditampilkan.",
          "Jika tidak ada kandidat yang sesuai, jangan menyarankan menu lain; jelaskan dengan ramah bahwa belum ada menu yang cocok.",
          `Kandidat menu: ${menuContext}`,
          'Kembalikan hanya JSON valid dengan bentuk {"text":"jawaban untuk pengguna","recommendationIds":["id-menu"]}. recommendationIds hanya boleh berisi id kandidat yang benar-benar direkomendasikan, maksimal 3. Jika tidak ada rekomendasi, gunakan array kosong.',
        ].join("\n"),
      }],
    },
    contents: [
      ...history.map(({ role, text }) => ({ role, parts: [{ text }] })),
      { role: "user", parts: [{ text: message }] },
    ],
    generationConfig: {
      maxOutputTokens: 350,
      responseMimeType: "application/json",
      temperature: 0.5,
    },
  };

  let geminiResponse: Response;
  try {
    geminiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": geminiApiKey,
        },
        body: JSON.stringify(geminiRequest),
        signal: AbortSignal.timeout(20_000),
      },
    );
  } catch {
    return Response.json({ error: "Fibi tidak dapat terhubung ke Gemini. Coba lagi nanti." }, { status: 502 });
  }

  if (!geminiResponse.ok) {
    if (geminiResponse.status === 429) {
      return Response.json({ error: "Kuota gratis Gemini sedang habis. Coba lagi nanti." }, { status: 429 });
    }
    console.error(`Gemini request failed with status ${geminiResponse.status}.`);
    return Response.json({ error: "Gemini sedang tidak tersedia. Coba lagi sebentar ya." }, { status: 502 });
  }

  let providerBody: unknown;
  try {
    providerBody = await geminiResponse.json();
  } catch {
    return Response.json({ error: "Jawaban Fibi tidak terbaca. Coba kirim ulang." }, { status: 502 });
  }

  const firstCandidate = isRecord(providerBody) && Array.isArray(providerBody.candidates)
    ? providerBody.candidates[0]
    : undefined;
  const content = isRecord(firstCandidate) && isRecord(firstCandidate.content)
    ? firstCandidate.content
    : undefined;
  const parts = content && Array.isArray(content.parts) ? content.parts : [];
  const generatedText = parts
    .filter(isRecord)
    .map((part) => readText(part.text, 2_000))
    .filter(Boolean)
    .join("");

  if (!generatedText) {
    return Response.json({ error: "Fibi belum dapat menjawab pertanyaan itu. Coba tanyakan dengan cara lain." }, { status: 502 });
  }

  let answer: unknown;
  try {
    answer = JSON.parse(generatedText);
  } catch {
    return Response.json({ error: "Jawaban Fibi tidak sesuai format. Coba kirim ulang." }, { status: 502 });
  }

  if (!isRecord(answer) || typeof answer.text !== "string" || !Array.isArray(answer.recommendationIds)) {
    return Response.json({ error: "Jawaban Fibi tidak lengkap. Coba kirim ulang." }, { status: 502 });
  }

  const allowedIds = new Set(menuCandidates.map((candidate) => candidate.id));
  const recommendationIds = [...new Set(
    answer.recommendationIds.filter(
      (id): id is string => typeof id === "string" && allowedIds.has(id),
    ),
  )].slice(0, 3);

  return Response.json({
    text: answer.text.trim().slice(0, 1_000),
    recommendationIds,
  });
}
