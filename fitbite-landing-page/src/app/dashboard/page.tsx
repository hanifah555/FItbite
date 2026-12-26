"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronDown,
  ChevronRight,
  Clock3,
  ClipboardList,
  Dumbbell,
  Flame,
  Headset,
  Heart,
  House,
  ImagePlus,
  Leaf,
  LogOut,
  Minus,
  Plus,
  Search,
  Send,
  ShieldCheck,
  ShoppingBasket,
  ShoppingCart,
  Sparkles,
  Star,
  Trash2,
  Truck,
  Droplets,
  UserRound,
  UtensilsCrossed,
  Wheat,
  X,
} from "lucide-react";
import "./dashboard.scss";
import { queueAuthToast } from "@/lib/auth-toast";
import { reportBackendError } from "@/lib/backend-errors";
import { supabase } from "@/lib/supabase";
import EmployeeProfileOnboarding, { type EmployeeProfile } from "@/components/auth/EmployeeProfileOnboarding";

const menuCatalogExamples = [
  {
    id: "buah-1",
    category: "Buah",
    image: "/images/menu-buah.jpg",
    name: "Buah Potong Campur",
    description: "Mangga, melon, buah naga, dan anggur segar dalam cangkir.",
    calories: "150 kkal",
    protein: "2g protein",
    carbohydratesGrams: 35,
    fatGrams: 0,
    allergen: "susu, gluten",
    price: "Rp 12.000",
    isVegetarian: true,
    isVegan: true,
  },
  {
    id: "buah-2",
    category: "Buah",
    image: "/images/menu-yougurt.jpg",
    name: "Yogurt Granola Buah",
    description: "Yogurt Yunani dengan granola renyah dan stroberi segar.",
    calories: "260 kkal",
    protein: "12g protein",
    carbohydratesGrams: 36,
    fatGrams: 7,
    allergen: "susu, gluten",
    price: "Rp 16.000",
    isVegetarian: true,
    isVegan: false,
  },
  {
    id: "makanan-1",
    category: "Makanan",
    image: "/images/menu-tempe.jpg",
    name: "Bowl Tempe Tahu",
    description: "Tempe dan tahu dengan nasi, sayur segar, dan saus ringan.",
    calories: "380 kkal",
    protein: "24g protein",
    carbohydratesGrams: 44,
    fatGrams: 12,
    allergen: "kedelai, kacang",
    price: "Rp 15.000",
    isVegetarian: true,
    isVegan: true,
  },
  {
    id: "makanan-2",
    category: "Makanan",
    image: "/images/menu-ayam-panggang.jpg",
    name: "Nasi Ayam Panggang",
    description: "Dada ayam panggang dengan bumbu rempah dan nasi hangat.",
    calories: "425 kkal",
    protein: "42g protein",
    carbohydratesGrams: 48,
    fatGrams: 7,
    allergen: "kedelai",
    price: "Rp 18.000",
    isVegetarian: false,
    isVegan: false,
  },
  {
    id: "makanan-3",
    category: "Makanan",
    image: "/images/menu-ayam-kari.jpg",
    name: "Nasi Merah Ayam Kari",
    description: "Nasi merah dengan ayam kari, sayur, dan kuah gurih.",
    calories: "480 kkal",
    protein: "38g protein",
    carbohydratesGrams: 52,
    fatGrams: 13,
    allergen: "kedelai, santan",
    price: "Rp 19.000",
    isVegetarian: false,
    isVegan: false,
  },
  {
    id: "makanan-4",
    category: "Makanan",
    image: "/images/menu-oatmeal.jpg",
    name: "Oatmeal Pisang Madu",
    description: "Pisang, madu, dan oatmeal hangat dengan rasa lembut.",
    calories: "320 kkal",
    protein: "10g protein",
    carbohydratesGrams: 55,
    fatGrams: 7,
    allergen: "gluten",
    price: "Rp 17.000",
    isVegetarian: true,
    isVegan: false,
  },
  {
    id: "makanan-5",
    category: "Makanan",
    image: "/images/menu-salad.jpg",
    name: "Salad Ayam Segar",
    description: "Campuran sayuran segar, ayam panggang, dan dressing ringan.",
    calories: "350 kkal",
    protein: "35g protein",
    carbohydratesGrams: 18,
    fatGrams: 15,
    allergen: "telur",
    price: "Rp 18.000",
    isVegetarian: false,
    isVegan: false,
  },
  {
    id: "makanan-6",
    category: "Makanan",
    image: "/images/subscription-meal-weekly.png",
    name: "Salmon Panggang Nasi",
    description: "Salmon panggang dengan nasi merah, sayur, dan lemon.",
    calories: "520 kkal",
    protein: "45g protein",
    carbohydratesGrams: 52,
    fatGrams: 14,
    allergen: "ikan, susu",
    price: "Rp 20.000",
    isVegetarian: false,
    isVegan: false,
  },
  {
    id: "minuman-1",
    category: "Minuman",
    image: "/images/menu-jus.jpg",
    name: "Jus Jeruk Segar",
    description: "Jus jeruk segar tanpa tambahan pemanis.",
    calories: "120 kkal",
    protein: "2g protein",
    carbohydratesGrams: 28,
    fatGrams: 0,
    allergen: "sitrus",
    price: "Rp 10.000",
    isVegetarian: true,
    isVegan: true,
  },
  {
    id: "minuman-2",
    category: "Minuman",
    image: "/images/menu-smoothie.jpg",
    name: "Smoothie Stroberi",
    description: "Stroberi dan yogurt lembut untuk teman aktivitasmu.",
    calories: "180 kkal",
    protein: "6g protein",
    carbohydratesGrams: 28,
    fatGrams: 5,
    allergen: "susu",
    price: "Rp 14.000",
    isVegetarian: true,
    isVegan: false,
  },
  {
    id: "minuman-3",
    category: "Minuman",
    image: "/images/menu-teh.jpg",
    name: "Teh Hijau Melati",
    description: "Teh hijau melati ringan tanpa gula.",
    calories: "0 kkal",
    protein: "0g protein",
    carbohydratesGrams: 0,
    fatGrams: 0,
    allergen: "tidak ada",
    price: "Rp 8.000",
    isVegetarian: true,
    isVegan: true,
  },
];

type SubscriptionPlan = {
  id: string;
  name: string;
  price: string;
  workDays: string;
  pricePerDay: string;
  image: string;
  badge?: string;
  benefits: string[];
};

type SubscriptionRecord = {
  id: string;
  plan: SubscriptionPlan;
  activatedAt: string;
  status: "Menunggu Pembayaran" | "Aktif" | "Tidak Aktif" | "Dijeda";
  totalPrice: string;
  paymentMethod: "bank_transfer" | "cash";
  paymentStatus: "Menunggu Pembayaran" | "Menunggu Verifikasi" | "Lunas" | "Ditolak";
  paymentProofPath: string | null;
  paymentReviewNote: string;
};

type RequestCategory = "meal" | "snack";

type ExtraFoodRequest = {
  id: string;
  category: RequestCategory;
  date: string;
  menu: string;
  note: string;
};

const subscriptionPlanExamples: SubscriptionPlan[] = [
  {
    id: "budget",
    name: "Paket Hemat",
    price: "Rp 95.000",
    workDays: "5 hari / minggu",
    pricePerDay: "Rp 19.000/hari",
    image: "/images/menu-ayam-panggang.jpg",
    benefits: ["Menu standar", "Cocok untuk kebutuhan harian"],
  },
  {
    id: "healthy",
    name: "Paket Sehat",
    price: "Rp 120.000",
    workDays: "5 hari / minggu",
    pricePerDay: "Rp 24.000/hari",
    image: "/images/subscription-meal-monthly.png",
    badge: "Populer",
    benefits: ["Menu lebih bervariasi", "Nutrisi lebih lengkap"],
  },
  {
    id: "premium",
    name: "Paket Premium",
    price: "Rp 150.000",
    workDays: "7 hari / minggu",
    pricePerDay: "Rp 21.500/hari",
    image: "/images/subscription-meal-weekly.png",
    benefits: ["Menu premium", "Lebih banyak pilihan"],
  },
];

const subscriptionWeekdays = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
const subscriptionRecommendedMenuIds = ["makanan-2", "makanan-6", "makanan-5", "makanan-1"];

const navItems = [
  { id: "beranda", label: "Beranda", Icon: House },
  { id: "menu", label: "Menu Harian", Icon: UtensilsCrossed },
  { id: "request", label: "Request Tambahan", Icon: ClipboardList },
  { id: "subscription", label: "Langganan", Icon: CalendarDays },
  { id: "orders", label: "Pesanan Saya", Icon: ShoppingBasket },
  { id: "nutrition", label: "Rekap Nutrisi", Icon: ChartNoAxesColumnIncreasing },
  { id: "profile", label: "Profil Saya", Icon: UserRound },
];

const menuCategories = ["Semua", "Makanan", "Minuman", "Buah"];
const employeeRecommendationOrder = ["makanan-5", "buah-2", "makanan-1", "makanan-2"];
const orderSteps = ["Mengunggu", "Dikonfirmasi", "Diproses", "Siap", "Selesai"];

function getOrderStepStates(status: string) {
  const normalizedStatus = status === "Siap Diantar" ? "Siap" : status;
  const statusIndex = orderSteps.indexOf(normalizedStatus);
  const activeIndex = statusIndex >= 0 ? statusIndex : 1;

  return orderSteps.map((name, index) => ({ name, active: index <= activeIndex }));
}

const quickPrompts = [
  "Saya alergi kacang, rekomendasi makan siang di bawah 500 kkal dong",
  "Menu apa yang tinggi protein untuk olahraga?",
  "Saya mau menu vegetarian tanpa daging",
  "Minuman segar rendah gula apa yang cocok?",
  "Buah apa yang pas untuk camilan sore?",
];
const dashboardQuickPrompts = [
  { label: "Menu <500 kkal", prompt: quickPrompts[0] },
  { label: "Tinggi protein", prompt: quickPrompts[1] },
  { label: "Menu vegetarian", prompt: quickPrompts[2] },
];
const requestQuickPrompts = [
  { label: "Ide makan siang", prompt: "Aku ingin ide makanan tambahan yang bergizi untuk makan siang." },
  { label: "Camilan sore", prompt: "Rekomendasikan camilan sehat yang cocok untuk sore hari." },
  { label: "Tanpa kacang", prompt: "Aku alergi kacang, menu apa yang aman untukku?" },
];

type MenuItem = (typeof menuCatalogExamples)[number] & {
  available: boolean;
  showToday: boolean;
  stock: number;
};
type CustomerOrderItem = {
  label: string;
  price: string;
  menuItemId: string;
  quantity: number;
};
type CustomerOrder = {
  id: string;
  code: string;
  status: string;
  date: string;
  items: CustomerOrderItem[];
  total: string;
};
type NutritionProfile = {
  fullName: string;
  division: string;
  deliveryLocation: string;
  dietTarget: string | null;
  allergies: string[];
  healthConditions: string[];
};
type AiMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  recommendations?: MenuItem[];
};

type SubmittedReview = {
  id: string;
  orderCode: string;
  items: string[];
  rating: number;
  message: string;
  sentAt: string;
  photoUrl: string | null;
  photoName: string | null;
  reply: string | null;
};

type ReviewPhoto = {
  file: File;
  previewUrl: string;
};

const maxReviewPhotoSize = 5 * 1024 * 1024;
const maxPaymentProofSize = 5 * 1024 * 1024;
const maxProfilePhotoSize = 2 * 1024 * 1024;
const dietTargets = ["Defisit Kalori", "High Protein", "Clean Eating", "Weight Loss", "Balanced"];
const commonAllergies = ["Udang", "Kacang Tanah", "Susu Sapi", "Gluten", "Telur", "Ikan Laut"];
const commonHealthConditions = ["GERD / Maag", "Hipertensi", "Asam Urat", "Diabetes"];
const allergyAliases: Record<string, string[]> = {
  udang: ["udang", "seafood", "kerang", "kepiting"],
  "kacang tanah": ["kacang", "peanut"],
  "susu sapi": ["susu", "yogurt", "yoghurt"],
  gluten: ["gluten", "gandum"],
  telur: ["telur", "egg"],
  "ikan laut": ["ikan", "salmon", "seafood", "udang", "kerang"],
};

function getNutritionValue(value: string) {
  return Number(value.match(/\d+/)?.[0] ?? 0);
}

function getProgressPercent(value: number, goal: number) {
  return Math.min(100, Math.round((value / goal) * 100));
}

function getAllergenTerms(allergy: string) {
  const normalizedAllergy = allergy.trim().toLowerCase();
  const knownAllergy = Object.entries(allergyAliases).find(([name, aliases]) =>
    normalizedAllergy.includes(name) || aliases.some((alias) => normalizedAllergy.includes(alias)),
  );
  return knownAllergy ? knownAllergy[1] : [normalizedAllergy];
}

function recommendMenu(query: string, profile: NutritionProfile | undefined, menuCatalog: MenuItem[]) {
  const normalizedQuery = query.toLowerCase();
  const wantsVegan = /\bvegan\b/.test(normalizedQuery);
  const wantsVegetarian = wantsVegan || /vegetarian|tanpa daging/.test(normalizedQuery);
  const wantsDrinks = /minuman|minum|jus|teh|smoothie/.test(normalizedQuery);
  const wantsLowSugar = /rendah gula|tanpa gula|gula rendah/.test(normalizedQuery);
  const wantsFruit = /buah|camilan|cemilan|snack/.test(normalizedQuery);
  const wantsMeals = /makan siang|makanan|makan malam|sarapan/.test(normalizedQuery)
    || (wantsVegetarian && !wantsDrinks && !wantsFruit);
  const wantsProtein = /protein|olahraga|gym/.test(normalizedQuery);
  const calorieMatch = normalizedQuery.match(/(\d{2,4})\s*kkal/);
  const budgetMatch = normalizedQuery.match(/\brp\s*([\d.]+)/);
  const maxCalories = calorieMatch ? Number(calorieMatch[1]) : undefined;
  const maxBudget = budgetMatch ? Number(budgetMatch[1].replace(/\./g, "")) : undefined;
  const hasAvoidIntent = /alergi|alergik|hindari|tanpa|tidak bisa|sensitif/.test(normalizedQuery);
  const queryAllergens = hasAvoidIntent
    ? ["kacang", "susu", "gluten", "telur", "kedelai", "ikan", "seafood", "udang", "sitrus"]
      .filter((allergen) => normalizedQuery.includes(allergen))
    : [];
  const profileAllergens = profile?.allergies.flatMap(getAllergenTerms) ?? [];
  const allergensToAvoid = [...new Set([...queryAllergens, ...profileAllergens])];
  const healthConditions = profile?.healthConditions ?? [];
  const conditionTerms = healthConditions.flatMap((condition) => {
    const normalizedCondition = condition.toLowerCase();
    if (normalizedCondition.includes("gerd") || normalizedCondition.includes("maag")) {
      return ["sitrus", "jeruk", "lemon", "pedas"];
    }
    if (normalizedCondition.includes("asam urat")) {
      return ["seafood", "ikan", "salmon", "udang", "kerang", "jeroan"];
    }
    if (normalizedCondition.includes("diabetes")) {
      return ["madu", "gula tambahan", "sirup", "jus jeruk", "smoothie"];
    }
    if (normalizedCondition.includes("hipertensi")) {
      return ["tinggi natrium", "tinggi garam", "asin"];
    }
    return [normalizedCondition];
  });
  const excludedTerms = [...new Set([...allergensToAvoid, ...conditionTerms])];

  let recommendations = menuCatalog.filter((item) => {
    if (!item.available || !item.showToday || item.stock < 1) return false;
    if (wantsVegan && !item.isVegan) return false;
    if (wantsVegetarian && !item.isVegetarian) return false;
    if (wantsDrinks && !wantsMeals && item.category !== "Minuman") return false;
    if (wantsLowSugar && getNutritionValue(item.calories) > 100) return false;
    if (wantsFruit && !wantsDrinks && item.category !== "Buah") return false;
    if (wantsMeals && !wantsDrinks && !wantsFruit && item.category !== "Makanan") return false;
    if (maxCalories !== undefined && getNutritionValue(item.calories) > maxCalories) return false;
    if (maxBudget !== undefined && getPriceValue(item.price) > maxBudget) return false;
    const menuDetails = `${item.name} ${item.description} ${item.allergen}`.toLowerCase();
    if (excludedTerms.some((term) => menuDetails.includes(term))) return false;
    return true;
  });

  if (wantsProtein || profile?.dietTarget === "High Protein") {
    recommendations = recommendations.sort(
      (first, second) => getNutritionValue(second.protein) - getNutritionValue(first.protein),
    );
  } else if (
    maxCalories !== undefined
    || profile?.dietTarget === "Defisit Kalori"
    || profile?.dietTarget === "Weight Loss"
    || profile?.dietTarget === "Clean Eating"
  ) {
    recommendations = recommendations.sort(
      (first, second) => getNutritionValue(first.calories) - getNutritionValue(second.calories),
    );
  } else if (profile?.dietTarget === "Balanced") {
    recommendations = recommendations.sort(
      (first, second) => Math.abs(getNutritionValue(first.calories) - 350) - Math.abs(getNutritionValue(second.calories) - 350),
    );
  }

  const selected = recommendations.slice(0, 3);
  if (selected.length === 0) {
    return {
      text: "Belum ada menu yang cocok dengan semua kebutuhan itu. Coba longgarkan batas kalori atau budget, atau sebutkan preferensi lain ya.",
      recommendations: selected,
    };
  }

  const criteria = [
    wantsVegan ? "pilihan vegan" : wantsVegetarian ? "pilihan vegetarian" : "",
    profile?.dietTarget ? `target ${profile.dietTarget}` : "",
    wantsDrinks && wantsMeals
      ? "makanan dan minuman"
      : wantsDrinks
        ? "minuman"
        : wantsFruit
          ? "buah"
          : wantsMeals
            ? "menu makanan"
            : "",
    maxCalories !== undefined ? `maksimal ${maxCalories} kkal` : "",
    maxBudget !== undefined ? `budget ${formatPrice(maxBudget)}` : "",
    allergensToAvoid.length > 0 ? `menghindari alergen ${[...(profile?.allergies ?? []), ...queryAllergens].join(", ")}` : "",
    healthConditions.length > 0 ? `mempertimbangkan kondisi ${healthConditions.join(", ")}` : "",
    wantsProtein ? "tinggi protein" : "",
  ].filter(Boolean);

  return {
    text: wantsVegetarian && wantsMeals
      ? "Untuk pilihan vegetarian tanpa daging, ini menu utama yang tersedia:"
      : criteria.length > 0
      ? `Ini rekomendasi yang paling mendekati kebutuhanmu: ${criteria.join(", ")}.`
      : "Ini beberapa pilihan menu yang bisa kamu coba hari ini.",
    recommendations: selected,
  };
}

type CartEntry = {
  item: MenuItem;
  quantity: number;
};

type DailyMenuEntry = {
  itemId: string;
  quantity: number;
};

type NutritionTotals = {
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
};

type HealthChecklist = {
  healthyMeal: boolean;
  water: boolean;
  activity: boolean;
};

type NutritionTracking = {
  dailyMenuEntries: Record<string, DailyMenuEntry[]>;
  healthChecks: Record<string, HealthChecklist>;
  weeklyHealthyMealGoal: number;
};

const nutritionTrackingStorageKey = "fitbite-dashboard-tracking";
const emptyHealthChecklist: HealthChecklist = {
  healthyMeal: false,
  water: false,
  activity: false,
};
const emptyNutritionTracking: NutritionTracking = {
  dailyMenuEntries: {},
  healthChecks: {},
  weeklyHealthyMealGoal: 5,
};
const nutritionGoals = {
  calories: 2000,
  protein: 120,
  carbohydrates: 300,
  fat: 80,
};
const healthTaskItems: { key: keyof HealthChecklist; label: string }[] = [
  { key: "healthyMeal", label: "Makan sehat" },
  { key: "water", label: "Minum air minimal 8 gelas" },
  { key: "activity", label: "Aktivitas fisik ≥ 30 menit" },
];

function formatPrice(amount: number) {
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

function getPriceValue(price: string) {
  return Number(price.replace(/[^\d]/g, ""));
}

function getLocalDateInputValue(date: Date) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
}

function shiftDateKey(dateKey: string, days: number) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(year, month - 1, day, 12);
  date.setDate(date.getDate() + days);
  return getLocalDateInputValue(date);
}

function getWeekDateKeys(dateKey: string) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const monday = new Date(year, month - 1, day, 12);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return getLocalDateInputValue(date);
  });
}

function getNutritionTotals(entries: DailyMenuEntry[], menuCatalog: MenuItem[]): NutritionTotals {
  return entries.reduce<NutritionTotals>(
    (totals, entry) => {
      const item = menuCatalog.find((menuItem) => menuItem.id === entry.itemId);
      if (!item) return totals;
      return {
        calories: totals.calories + getNutritionValue(item.calories) * entry.quantity,
        protein: totals.protein + getNutritionValue(item.protein) * entry.quantity,
        carbohydrates: totals.carbohydrates + item.carbohydratesGrams * entry.quantity,
        fat: totals.fat + item.fatGrams * entry.quantity,
      };
    },
    { calories: 0, protein: 0, carbohydrates: 0, fat: 0 },
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isDailyMenuEntry(value: unknown): value is DailyMenuEntry {
  if (!isRecord(value)) return false;
  return typeof value.itemId === "string"
    && typeof value.quantity === "number"
    && Number.isFinite(value.quantity)
    && value.quantity > 0;
}

function isHealthChecklist(value: unknown): value is HealthChecklist {
  if (!isRecord(value)) return false;
  return typeof value.healthyMeal === "boolean"
    && typeof value.water === "boolean"
    && typeof value.activity === "boolean";
}

function isNutritionTracking(value: unknown): value is NutritionTracking {
  if (!isRecord(value)) return false;
  const { dailyMenuEntries, healthChecks, weeklyHealthyMealGoal } = value;
  if (
    !isRecord(dailyMenuEntries)
    || !isRecord(healthChecks)
    || typeof weeklyHealthyMealGoal !== "number"
    || !Number.isInteger(weeklyHealthyMealGoal)
    || weeklyHealthyMealGoal < 1
    || weeklyHealthyMealGoal > 7
  ) {
    return false;
  }

  const validMenuEntries = Object.values(dailyMenuEntries).every((entries) =>
    Array.isArray(entries) && entries.every((entry) =>
      isRecord(entry)
      && typeof entry.itemId === "string"
      && typeof entry.quantity === "number"
      && Number.isInteger(entry.quantity)
      && entry.quantity > 0,
    ),
  );
  const validHealthChecks = Object.values(healthChecks).every((checks) =>
    isRecord(checks)
    && typeof checks.healthyMeal === "boolean"
    && typeof checks.water === "boolean"
    && typeof checks.activity === "boolean",
  );

  return validMenuEntries && validHealthChecks;
}

export default function DashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("beranda");
  const [menuCatalog, setMenuCatalog] = useState<MenuItem[]>([]);
  const [subscriptionPlans, setSubscriptionPlans] = useState<SubscriptionPlan[]>([]);
  const [menuCategory, setMenuCategory] = useState("Semua");
  const [menuQuery, setMenuQuery] = useState("");
  const [aiMessages, setAiMessages] = useState<AiMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Hai! Aku Fibi, asisten nutrisi FitBite. Ceritakan kebutuhan makanmu dan aku bantu pilihkan menu yang cocok.",
      recommendations: [],
    },
  ]);
  const [aiInput, setAiInput] = useState("");
  const [isAiLoading, setIsAiLoading] = useState(false);
  const aiRequestInProgressRef = useRef(false);
  const conversationRef = useRef<HTMLDivElement>(null);
  const aiInputRef = useRef<HTMLInputElement>(null);
  const reviewPhotoInputRef = useRef<HTMLInputElement>(null);
  const profilePhotoInputRef = useRef<HTMLInputElement>(null);
  const reviewPhotoUrlsRef = useRef(new Set<string>());
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [notification, setNotification] = useState("");
  const [kitchenNote, setKitchenNote] = useState("");
  const [isOrderSubmitting, setIsOrderSubmitting] = useState(false);
  const [activeSubscription, setActiveSubscription] = useState<SubscriptionRecord | null>(null);
  const [subscriptionHistory, setSubscriptionHistory] = useState<SubscriptionRecord[]>([]);
  const [subscriptionPaymentMethod, setSubscriptionPaymentMethod] = useState<"bank_transfer" | "cash">("bank_transfer");
  const [selectedTransferBank, setSelectedTransferBank] = useState<"BCA" | "BNI" | "Mandiri" | "BRI" | "BSI" | null>(null);
  const [isSubscriptionPaymentModalOpen, setIsSubscriptionPaymentModalOpen] = useState(false);
  const [checkoutSubscriptionId, setCheckoutSubscriptionId] = useState<string | null>(null);
  const [isSubscriptionSubmitting, setIsSubscriptionSubmitting] = useState(false);
  const [uploadingPaymentProofId, setUploadingPaymentProofId] = useState<string | null>(null);
  const [subscriptionMode, setSubscriptionMode] = useState<"preset" | "custom">("preset");
  const [selectedSubscriptionPlanId, setSelectedSubscriptionPlanId] = useState("healthy");
  const [subscriptionDays, setSubscriptionDays] = useState(["Senin", "Selasa", "Rabu", "Kamis", "Jumat"]);
  const [subscriptionDuration, setSubscriptionDuration] = useState("1");
  const [subscriptionMenuIds, setSubscriptionMenuIds] = useState(["makanan-2", "makanan-6", "makanan-5"]);
  const [showAllSubscriptionMenus, setShowAllSubscriptionMenus] = useState(false);
  const [requestCategory, setRequestCategory] = useState<RequestCategory | "">("");
  const [requestDate, setRequestDate] = useState("");
  const [requestMenu, setRequestMenu] = useState("");
  const [requestNote, setRequestNote] = useState("");
  const [extraFoodRequests, setExtraFoodRequests] = useState<ExtraFoodRequest[]>([]);
  const [orderHistory, setOrderHistory] = useState<CustomerOrder[]>([]);
  const [activeReviewOrderCode, setActiveReviewOrderCode] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [reviewPhoto, setReviewPhoto] = useState<ReviewPhoto | null>(null);
  const [submittedReviews, setSubmittedReviews] = useState<SubmittedReview[]>([]);
  const [nutritionProfile, setNutritionProfile] = useState<NutritionProfile>({
    fullName: "Budi Pratama",
    division: "Software Engineering",
    deliveryLocation: "Gedung A, Lantai 4 - Meja E-12",
    dietTarget: null,
    allergies: [],
    healthConditions: [],
  });
  const [employeeOnboardingProfile, setEmployeeOnboardingProfile] = useState<EmployeeProfile | null>(null);
  const [isEmployeeOnboardingOpen, setIsEmployeeOnboardingOpen] = useState(false);
  const [isEmployeeProfileReady, setIsEmployeeProfileReady] = useState(false);
  const employeeOnboardingDismissedRef = useRef(false);
  const [profilePhotoFile, setProfilePhotoFile] = useState<File | null>(null);
  const [currentAvatarPath, setCurrentAvatarPath] = useState<string | null>(null);
  const [newAllergy, setNewAllergy] = useState("");
  const [newHealthCondition, setNewHealthCondition] = useState("");
  const [todayLabel, setTodayLabel] = useState("");
  const [todayDateKey, setTodayDateKey] = useState("");
  const [reportDateKey, setReportDateKey] = useState("");
  const [nutritionTracking, setNutritionTracking] = useState(emptyNutritionTracking);
  const [nutritionTrackingLoaded, setNutritionTrackingLoaded] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);

  const employeeRecommendations = useMemo(
    () => employeeRecommendationOrder.flatMap((id) => menuCatalog.filter((item) => item.id === id)),
    [menuCatalog],
  );
  const cartCount = cart.reduce((total, entry) => total + entry.quantity, 0);
  const cartTotal = cart.reduce(
    (total, entry) => total + getPriceValue(entry.item.price) * entry.quantity,
    0,
  );
  const dailyNutritionTotals = useMemo(
    () => getNutritionTotals(nutritionTracking.dailyMenuEntries[todayDateKey] ?? [], menuCatalog),
    [menuCatalog, todayDateKey, nutritionTracking.dailyMenuEntries],
  );
  const selectedReportDateKey = reportDateKey || todayDateKey;
  const reportWeekDateKeys = useMemo(
    () => selectedReportDateKey ? getWeekDateKeys(selectedReportDateKey) : [],
    [selectedReportDateKey],
  );
  const reportDailyEntries = nutritionTracking.dailyMenuEntries[selectedReportDateKey] ?? [];
  const reportDailyTotals = useMemo(
    () => getNutritionTotals(reportDailyEntries, menuCatalog),
    [menuCatalog, reportDailyEntries],
  );
  const reportWeekStart = reportWeekDateKeys[0] ?? "";
  const currentWeekStart = todayDateKey ? getWeekDateKeys(todayDateKey)[0] : "";
  const isCurrentOrFutureReportWeek = Boolean(reportWeekStart && currentWeekStart && reportWeekStart >= currentWeekStart);
  const reportNutritionScore = Math.round(
    [
      reportDailyTotals.calories / nutritionGoals.calories,
      reportDailyTotals.protein / nutritionGoals.protein,
      reportDailyTotals.carbohydrates / nutritionGoals.carbohydrates,
      reportDailyTotals.fat / nutritionGoals.fat,
    ].reduce((total, progress) => total + Math.min(progress, 1), 0) / 4 * 100,
  );
  const dailyHealthChecks = nutritionTracking.healthChecks[todayDateKey] ?? emptyHealthChecklist;
  const completedHealthChecks = Object.values(dailyHealthChecks).filter(Boolean).length;
  const healthProgress = Math.round((completedHealthChecks / 3) * 100);
  const currentWeekDateKeys = useMemo(
    () => todayDateKey ? getWeekDateKeys(todayDateKey) : [],
    [todayDateKey],
  );
  const healthyMealDaysThisWeek = currentWeekDateKeys.filter(
    (dateKey) => nutritionTracking.healthChecks[dateKey]?.healthyMeal,
  ).length;
  const weeklyHealthyMealProgress = Math.min(
    100,
    Math.round((healthyMealDaysThisWeek / nutritionTracking.weeklyHealthyMealGoal) * 100),
  );
  const minimumRequestDate = getLocalDateInputValue(new Date());
  const isRequestFormValid =
    requestCategory !== "" &&
    requestDate >= minimumRequestDate &&
    requestMenu.trim().length >= 3;
  const isReviewFormValid = reviewText.trim().length >= 3 && reviewRating > 0;

  const currentTitle = useMemo(() => {
    const match = navItems.find((item) => item.id === activeTab);
    return match?.label ?? "Beranda";
  }, [activeTab]);
  const filteredMenuItems = useMemo(() => {
    const query = menuQuery.trim().toLowerCase();
    return menuCatalog.filter((item) => {
      const matchesCategory = menuCategory === "Semua" || item.category === menuCategory;
      const isAvailableToday = item.available && item.showToday && item.stock > 0;
      const matchesQuery = !query || [item.name, item.description, item.category].some((value) =>
        value.toLowerCase().includes(query),
      );
      return isAvailableToday && matchesCategory && matchesQuery;
    });
  }, [menuCatalog, menuCategory, menuQuery]);
  const customSubscriptionPrice = Math.round(120000 * (subscriptionDays.length / 5) * Number(subscriptionDuration));
  const selectedSubscriptionPlan = useMemo<SubscriptionPlan>(() => {
    if (subscriptionMode === "custom") {
      return {
        id: "custom",
        name: "Paket Kustom",
        price: formatPrice(customSubscriptionPrice),
        workDays: `${subscriptionDays.length} hari/minggu`,
        pricePerDay: "Jadwal fleksibel",
        image: "/images/subscription-meal-monthly.png",
        benefits: ["Atur jadwal sesuai kebutuhan", "Pilih menu favoritmu"],
      };
    }

    return subscriptionPlans.find((plan) => plan.id === selectedSubscriptionPlanId) ?? subscriptionPlans[0] ?? {
      id: "",
      name: "Paket belum tersedia",
      price: "-",
      workDays: "-",
      pricePerDay: "-",
      image: "/images/subscription-meal-monthly.png",
      benefits: [],
    };
  }, [customSubscriptionPrice, selectedSubscriptionPlanId, subscriptionDays.length, subscriptionMode, subscriptionDuration, subscriptionPlans]);
  const subscriptionTotalPrice = subscriptionMode === "custom"
    ? getPriceValue(selectedSubscriptionPlan.price)
    : getPriceValue(selectedSubscriptionPlan.price) * Number(subscriptionDuration);
  const selectedSubscriptionMenus = useMemo(
    () => subscriptionMenuIds.flatMap((id) => menuCatalog.filter((item) => item.id === id)),
    [menuCatalog, subscriptionMenuIds],
  );
  const checkoutSubscription = subscriptionHistory.find((record) => record.id === checkoutSubscriptionId) ?? null;
  const subscriptionMenuOptions = useMemo(() => {
    const recommended = subscriptionRecommendedMenuIds.flatMap((id) => menuCatalog.filter((item) => item.id === id));
    const availableRecommended = recommended.filter((item) => item.available && item.stock > 0);
    if (!showAllSubscriptionMenus) return availableRecommended;
    return [
    ...availableRecommended,
    ...menuCatalog.filter((item) =>
      item.available && item.stock > 0 && !subscriptionRecommendedMenuIds.includes(item.id),
    ),
    ];
  }, [menuCatalog, showAllSubscriptionMenus]);
  const allVisibleSubscriptionMenusSelected = subscriptionMenuOptions.every(
    (item) => subscriptionMenuIds.includes(item.id),
  );

  async function logOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      reportBackendError("Gagal keluar dari akun", error);
      return;
    }
    queueAuthToast({ message: "Kamu sudah keluar. Sampai jumpa!", tone: "info" });
    router.push("/");
  }

  useEffect(() => {
    if (!notification) return;
    const timeoutId = window.setTimeout(() => setNotification(""), 3000);
    return () => window.clearTimeout(timeoutId);
  }, [notification]);

  useEffect(() => {
    const currentDate = new Date();
    const dateKey = getLocalDateInputValue(currentDate);
    setTodayDateKey(dateKey);
    setReportDateKey(dateKey);
    setTodayLabel(new Intl.DateTimeFormat("id-ID", {
      weekday: "short",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(currentDate));
  }, []);

  useEffect(() => {
    let active = true;

    async function loadCustomerData(userId: string) {
      const [logsResult, nutritionResult, accountResult, subscriptionsResult, ordersResult, reviewsResult, requestsResult, menusResult, plansResult] = await Promise.all([
        supabase.from("nutrition_logs")
          .select("log_date, menu_entries, health_checks, weekly_healthy_meal_goal")
          .eq("user_id", userId),
        supabase.from("nutrition_profiles")
          .select("full_name, division, delivery_location, diet_target, allergies, health_conditions, photo_path, preferences")
          .eq("user_id", userId)
          .maybeSingle(),
        supabase.from("profiles")
          .select("full_name, email, phone, department, delivery_location, avatar_path, role")
          .eq("id", userId)
          .single(),
        supabase.from("subscriptions")
          .select("id, plan_id, plan_name, status, total_price, duration_days, created_at, payment_method, payment_status, payment_proof_path, payment_review_note")
          .eq("customer_id", userId)
          .order("created_at", { ascending: false }),
        supabase.from("orders")
          .select("id, status, total, ordered_at")
          .eq("customer_id", userId)
          .order("ordered_at", { ascending: false }),
        supabase.from("reviews")
          .select("id, order_id, rating, comment, photo_urls, created_at")
          .eq("user_id", userId)
          .order("created_at", { ascending: false }),
        supabase.from("additional_requests")
          .select("id, category, requested_for, item, note")
          .eq("customer_id", userId)
          .order("created_at", { ascending: false }),
        supabase.from("menu_items")
          .select("id, category, image_url, name, description, calories, protein, carbs, fat, allergens, price, is_vegetarian, is_vegan, available, show_today, stock")
          .order("name"),
        supabase.from("subscription_plans")
          .select("id, name, price, duration_days, benefits, is_active")
          .eq("is_active", true)
          .order("price"),
      ]);

      if (!active) return;

      if (menusResult.error) {
        reportBackendError("Menu harian gagal dimuat", menusResult.error);
      } else {
        const loadedMenu = (menusResult.data ?? []).map((item) => ({
          id: item.id,
          category: item.category,
          image: item.image_url || "/images/menu-ayam-panggang.jpg",
          name: item.name,
          description: item.description,
          calories: `${Number(item.calories)} kkal`,
          protein: `${Number(item.protein)}g protein`,
          carbohydratesGrams: Number(item.carbs),
          fatGrams: Number(item.fat),
          allergen: item.allergens.length > 0 ? item.allergens.join(", ") : "tidak ada",
          price: formatPrice(Number(item.price)),
          isVegetarian: item.is_vegetarian,
          isVegan: item.is_vegan,
          available: item.available,
          showToday: item.show_today,
          stock: item.stock,
        }));
        setMenuCatalog(loadedMenu);
        const availableMenuIds = new Set(loadedMenu
          .filter((item) => item.available && item.showToday && item.stock > 0)
          .map((item) => item.id));
        setSubscriptionMenuIds((current) => current.filter((id) => availableMenuIds.has(id)));
      }

      if (plansResult.error) {
        reportBackendError("Paket langganan gagal dimuat", plansResult.error);
      } else {
        const planImages: Record<string, string> = {
          budget: "/images/menu-ayam-panggang.jpg",
          healthy: "/images/subscription-meal-monthly.png",
          premium: "/images/subscription-meal-weekly.png",
        };
        setSubscriptionPlans((plansResult.data ?? []).map((plan) => ({
          id: plan.id,
          name: plan.name,
          price: formatPrice(Number(plan.price)),
          workDays: `${plan.duration_days} hari`,
          pricePerDay: `${formatPrice(Math.round(Number(plan.price) / plan.duration_days))}/hari`,
          image: planImages[plan.id] ?? "/images/subscription-meal-monthly.png",
          benefits: plan.benefits ?? [],
        })));
      }

      if (logsResult.error) {
        reportBackendError("Statistik nutrisi gagal dimuat", logsResult.error);
        setNotification("Statistik nutrisi gagal dimuat dari server.");
      } else {
        const dailyMenuEntries: NutritionTracking["dailyMenuEntries"] = {};
        const healthChecks: NutritionTracking["healthChecks"] = {};
        let weeklyHealthyMealGoal = 5;

        for (const row of logsResult.data ?? []) {
          if (Array.isArray(row.menu_entries) && row.menu_entries.every(isDailyMenuEntry)) {
            dailyMenuEntries[row.log_date] = row.menu_entries;
          }
          if (isHealthChecklist(row.health_checks)) {
            healthChecks[row.log_date] = row.health_checks;
          }
          if (Number.isInteger(row.weekly_healthy_meal_goal) && row.weekly_healthy_meal_goal >= 1 && row.weekly_healthy_meal_goal <= 7) {
            weeklyHealthyMealGoal = row.weekly_healthy_meal_goal;
          }
        }

        const tracking = { dailyMenuEntries, healthChecks, weeklyHealthyMealGoal };
        if (isNutritionTracking(tracking)) setNutritionTracking(tracking);
        setNutritionTrackingLoaded(true);
      }

      if (accountResult.error) {
        setIsEmployeeProfileReady(false);
      } else {
        const account = accountResult.data;
        const isEmployeeProfileIncomplete = account.role === "employee"
          && (!account.full_name?.trim()
            || !account.phone?.trim()
            || !account.department?.trim()
            || !account.delivery_location?.trim());
        setIsEmployeeProfileReady(true);

        if (isEmployeeProfileIncomplete) {
          const preferences = nutritionResult.data?.preferences;
          const preferenceString = (key: string) => {
            if (!isRecord(preferences)) return "";
            const value = preferences[key];
            return typeof value === "string" ? value : "";
          };
          const onboardingProfile: EmployeeProfile = {
            id: userId,
            email: account.email || "",
            fullName: account.full_name || "",
            phone: account.phone || "",
            department: account.department || "",
            deliveryLocation: account.delivery_location || "",
            birthDate: preferenceString("birthDate"),
            gender: preferenceString("gender"),
            foodPreferences: preferenceString("foodPreferences"),
          };
          setEmployeeOnboardingProfile(onboardingProfile);
          if (!employeeOnboardingDismissedRef.current) setIsEmployeeOnboardingOpen(true);
        } else {
          setEmployeeOnboardingProfile(null);
          setIsEmployeeOnboardingOpen(false);
          employeeOnboardingDismissedRef.current = false;
        }
      }

      if (nutritionResult.error || accountResult.error) {
        reportBackendError("Profil nutrisi gagal dimuat", nutritionResult.error ?? accountResult.error);
        setNotification("Profil nutrisi gagal dimuat dari server.");
      } else {
        const profile = nutritionResult.data;
        const account = accountResult.data;
        setNutritionProfile({
          fullName: profile?.full_name || account.full_name || "",
          division: profile?.division || account.department || "",
          deliveryLocation: profile?.delivery_location || account.delivery_location || "",
          dietTarget: profile?.diet_target ?? null,
          allergies: profile?.allergies ?? [],
          healthConditions: profile?.health_conditions ?? [],
        });
        const avatarPath = profile?.photo_path || account.avatar_path;
        if (avatarPath) {
          setCurrentAvatarPath(avatarPath);
          setProfilePhoto(supabase.storage.from("fitbite-avatars").getPublicUrl(avatarPath).data.publicUrl);
        }
      }

      if (subscriptionsResult.error) {
        const errorMessage = subscriptionsResult.error.message ?? "";
        const paymentSchemaMissing = /payment_(method|status|proof_path|review_note)/i.test(errorMessage)
          && /(column|schema cache|does not exist|could not find)/i.test(errorMessage);
        reportBackendError(
          "Riwayat langganan gagal dimuat",
          subscriptionsResult.error,
          paymentSchemaMissing
            ? "Kolom pembayaran belum tersedia. Jalankan migrasi 202612070002_manual_subscription_payments.sql di Supabase SQL Editor."
            : undefined,
        );
      } else {
        const records = (subscriptionsResult.data ?? []).flatMap((subscription) => {
          const plan = (plansResult.data ?? []).find((candidate) => candidate.id === subscription.plan_id);
          const recordPlan: SubscriptionPlan = plan
            ? {
              id: plan.id,
              name: subscription.plan_name || plan.name,
              price: formatPrice(Number(plan.price)),
              workDays: `${plan.duration_days} hari`,
              pricePerDay: `${formatPrice(Math.round(Number(plan.price) / plan.duration_days))}/hari`,
              image: plan.id === "premium" ? "/images/subscription-meal-weekly.png" : "/images/subscription-meal-monthly.png",
              benefits: plan.benefits ?? [],
            }
            : {
              id: subscription.plan_id ?? subscription.id,
              name: subscription.plan_name || "Paket langganan",
              price: formatPrice(Number(subscription.total_price)),
              workDays: `${subscription.duration_days} hari`,
              pricePerDay: `${formatPrice(Math.round(Number(subscription.total_price) / Math.max(1, subscription.duration_days)))}/hari`,
              image: "/images/subscription-meal-monthly.png",
              benefits: [],
            };
          return [{
            id: subscription.id,
            plan: recordPlan,
            activatedAt: new Intl.DateTimeFormat("id-ID", {
              day: "numeric",
              month: "short",
              year: "numeric",
              timeZone: "Asia/Jakarta",
            }).format(new Date(subscription.created_at)),
            status: subscription.status,
            totalPrice: formatPrice(Number(subscription.total_price)),
            paymentMethod: subscription.payment_method === "cash" ? "cash" as const : "bank_transfer" as const,
            paymentStatus: subscription.payment_status === "Menunggu Verifikasi"
              || subscription.payment_status === "Lunas"
              || subscription.payment_status === "Ditolak"
              ? subscription.payment_status
              : "Menunggu Pembayaran",
            paymentProofPath: subscription.payment_proof_path ?? null,
            paymentReviewNote: subscription.payment_review_note ?? "",
          }];
        });
        setSubscriptionHistory(records);
        setActiveSubscription(records.find((record) => record.status === "Aktif") ?? null);
      }

      if (requestsResult.error) {
        reportBackendError("Riwayat request tambahan gagal dimuat", requestsResult.error);
      } else {
        setExtraFoodRequests((requestsResult.data ?? []).map((request) => ({
          id: request.id,
          category: request.category,
          date: request.requested_for,
          menu: request.item,
          note: request.note,
        })));
      }

      if (ordersResult.error) {
        reportBackendError("Riwayat pesanan gagal dimuat", ordersResult.error);
      } else {
        const orderRows = ordersResult.data ?? [];
        const orderIds = orderRows.map((order) => order.id);
        const itemsResult = orderIds.length > 0
          ? await supabase.from("order_items")
              .select("order_id, menu_item_id, menu_name, quantity, unit_price")
              .in("order_id", orderIds)
          : { data: [], error: null };
        if (itemsResult.error) reportBackendError("Rincian pesanan gagal dimuat", itemsResult.error);

        const itemsByOrder = new Map<string, CustomerOrderItem[]>();
        for (const row of itemsResult.data ?? []) {
          const currentItems = itemsByOrder.get(row.order_id) ?? [];
          currentItems.push({
            label: `${row.quantity}x ${row.menu_name}`,
            price: formatPrice(Number(row.unit_price)),
            menuItemId: row.menu_item_id ?? "",
            quantity: row.quantity,
          });
          itemsByOrder.set(row.order_id, currentItems);
        }

        const orders = orderRows.map((order) => ({
          id: order.id,
          code: `#${order.id.slice(-6).toLowerCase()}`,
          status: order.status === "Baru"
            ? "Dikonfirmasi"
            : order.status === "Dalam Proses" || order.status === "Diproses"
              ? "Diproses"
              : order.status === "Siap Diantar"
                ? "Siap"
                : order.status,
          date: new Intl.DateTimeFormat("id-ID", {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "Asia/Jakarta",
          }).format(new Date(order.ordered_at)),
          items: itemsByOrder.get(order.id) ?? [],
          total: formatPrice(Number(order.total)),
        }));
        setOrderHistory(orders);

        if (reviewsResult.error) {
          reportBackendError("Ulasan gagal dimuat", reviewsResult.error);
        } else {
          const orderById = new Map(orders.map((order) => [order.id, order]));
          const reviewRows = reviewsResult.data ?? [];
          const repliesResult = reviewRows.length
            ? await supabase.from("review_replies").select("review_id, reply").in("review_id", reviewRows.map((review) => review.id))
            : { data: [], error: null };
          if (!active) return;
          if (repliesResult.error) {
            if (repliesResult.error.code === "42P01" || repliesResult.error.code === "PGRST205") {
              setNotification("Balasan dari dapur belum tersedia untuk saat ini.");
            } else {
              reportBackendError("Balasan ulasan gagal dimuat", repliesResult.error);
            }
          }
          const repliesByReviewId = new Map((repliesResult.data ?? []).map((reply) => [reply.review_id, reply.reply]));
          setSubmittedReviews(reviewRows.map((review) => {
            const order = review.order_id ? orderById.get(review.order_id) : undefined;
            return {
              id: review.id,
              orderCode: order?.code ?? "",
              items: order?.items.map((item) => item.label) ?? [],
              rating: Number(review.rating),
              message: review.comment,
              sentAt: new Intl.DateTimeFormat("id-ID", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "Asia/Jakarta",
              }).format(new Date(review.created_at)),
              photoUrl: review.photo_urls[0] ?? null,
              photoName: null,
              reply: repliesByReviewId.get(review.id) ?? null,
            };
          }));
        }
      }
    }

    let channel: ReturnType<typeof supabase.channel> | null = null;
    let refreshTimer: number | undefined;

    async function startCustomerRealtime() {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) {
        reportBackendError("Sesi pengguna tidak dapat diverifikasi", error);
        setNotification("Sesi login tidak valid. Silakan masuk kembali.");
        return;
      }
      if (!active) return;

      const userId = data.user.id;
      const refreshCustomerData = () => {
        window.clearTimeout(refreshTimer);
        refreshTimer = window.setTimeout(() => {
          void loadCustomerData(userId);
        }, 150);
      };

      void loadCustomerData(userId);
      channel = supabase
        .channel(`customer-dashboard-${userId}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "nutrition_logs", filter: `user_id=eq.${userId}` }, refreshCustomerData)
        .on("postgres_changes", { event: "*", schema: "public", table: "nutrition_profiles", filter: `user_id=eq.${userId}` }, refreshCustomerData)
        .on("postgres_changes", { event: "*", schema: "public", table: "profiles", filter: `id=eq.${userId}` }, refreshCustomerData)
        .on("postgres_changes", { event: "*", schema: "public", table: "subscriptions", filter: `customer_id=eq.${userId}` }, refreshCustomerData)
        .on("postgres_changes", { event: "*", schema: "public", table: "orders", filter: `customer_id=eq.${userId}` }, refreshCustomerData)
        .on("postgres_changes", { event: "*", schema: "public", table: "order_items" }, refreshCustomerData)
        .on("postgres_changes", { event: "*", schema: "public", table: "reviews", filter: `user_id=eq.${userId}` }, refreshCustomerData)
        .on("postgres_changes", { event: "*", schema: "public", table: "review_replies" }, refreshCustomerData)
        .on("postgres_changes", { event: "*", schema: "public", table: "additional_requests", filter: `customer_id=eq.${userId}` }, refreshCustomerData)
        .on("postgres_changes", { event: "*", schema: "public", table: "menu_items" }, refreshCustomerData)
        .on("postgres_changes", { event: "*", schema: "public", table: "subscription_plans" }, refreshCustomerData)
        .subscribe((status) => {
          if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            reportBackendError("Koneksi realtime dashboard gagal", new Error(status));
          }
        });
    }

    void startCustomerRealtime();
    return () => {
      active = false;
      window.clearTimeout(refreshTimer);
      if (channel) void supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (!nutritionTrackingLoaded) return;

    async function saveNutritionTracking() {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData.user) {
        reportBackendError("Sesi login tidak valid untuk menyimpan statistik", userError);
        return;
      }

      const dates = Array.from(new Set([
        ...Object.keys(nutritionTracking.dailyMenuEntries),
        ...Object.keys(nutritionTracking.healthChecks),
      ]));
      if (dates.length === 0) return;

      const { error } = await supabase.from("nutrition_logs").upsert(
        dates.map((date) => ({
          user_id: userData.user.id,
          log_date: date,
          menu_entries: nutritionTracking.dailyMenuEntries[date] ?? [],
          health_checks: nutritionTracking.healthChecks[date] ?? emptyHealthChecklist,
          weekly_healthy_meal_goal: nutritionTracking.weeklyHealthyMealGoal,
        })),
        { onConflict: "user_id,log_date" },
      );
      if (error) reportBackendError("Statistik nutrisi gagal disimpan", error);
    }

    void saveNutritionTracking();
  }, [nutritionTracking, nutritionTrackingLoaded]);

  useEffect(() => {
    const conversation = conversationRef.current;
    if (conversation) conversation.scrollTop = conversation.scrollHeight;
  }, [activeTab, aiMessages, isAiLoading]);

  useEffect(() => () => {
    reviewPhotoUrlsRef.current.forEach((previewUrl) => URL.revokeObjectURL(previewUrl));
  }, []);

  useEffect(() => {
    const retainedPhotoUrls = new Set(
      submittedReviews.flatMap((review) => review.photoUrl ? [review.photoUrl] : []),
    );
    for (const previewUrl of reviewPhotoUrlsRef.current) {
      if (previewUrl !== reviewPhoto?.previewUrl && !retainedPhotoUrls.has(previewUrl)) {
        URL.revokeObjectURL(previewUrl);
        reviewPhotoUrlsRef.current.delete(previewUrl);
      }
    }
  }, [reviewPhoto, submittedReviews]);

  function addToCart(item: MenuItem) {
    setCart((currentCart) => {
      const existing = currentCart.find((entry) => entry.item.id === item.id);
      if (existing) {
        return currentCart.map((entry) =>
          entry.item.id === item.id ? { ...entry, quantity: entry.quantity + 1 } : entry,
        );
      }
      return [...currentCart, { item, quantity: 1 }];
    });
    setNotification(`${item.name} masuk keranjang!`);
  }

  async function sendAiPrompt(prompt: string) {
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt || aiRequestInProgressRef.current) return;

    aiRequestInProgressRef.current = true;
    setIsAiLoading(true);
    const localRecommendations = recommendMenu(trimmedPrompt, nutritionProfile, menuCatalog).recommendations;
    const recentHistory = aiMessages
      .filter((message) => message.id !== "welcome")
      .slice(-6)
      .map(({ role, text }) => ({ role, text }));
    setAiMessages((messages) => [
      ...messages,
      { id: `${Date.now()}-user`, role: "user", text: trimmedPrompt },
    ]);
    setAiInput("");

    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !sessionData.session) {
        throw new Error("Sesi login tidak valid. Silakan masuk kembali.");
      }

      const response = await fetch("/api/fibi", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionData.session.access_token}`,
        },
        body: JSON.stringify({
          message: trimmedPrompt,
          history: recentHistory,
          menuCandidates: localRecommendations.map((item) => ({
            id: item.id,
            name: item.name,
            category: item.category,
            description: item.description,
            calories: item.calories,
            protein: item.protein,
            allergen: item.allergen,
            price: item.price,
          })),
        }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const errorMessage = typeof result === "object" && result !== null
          && "error" in result && typeof result.error === "string"
          ? result.error
          : "Fibi belum bisa menjawab sekarang. Coba lagi nanti.";
        throw new Error(errorMessage);
      }
      if (typeof result !== "object" || result === null
        || !("text" in result) || typeof result.text !== "string"
        || !("recommendationIds" in result) || !Array.isArray(result.recommendationIds)) {
        throw new Error("Jawaban Fibi tidak terbaca. Coba kirim ulang.");
      }

      const candidateById = new Map(localRecommendations.map((item) => [item.id, item]));
      const recommendations = [...new Set(
        result.recommendationIds.filter((id): id is string => typeof id === "string" && candidateById.has(id)),
      )]
        .slice(0, 3)
        .map((id) => candidateById.get(id))
        .filter((item): item is MenuItem => item !== undefined);
      const answerText = result.text.trim();
      if (!answerText) throw new Error("Fibi belum dapat menjawab pertanyaan itu. Coba tanyakan dengan cara lain.");

      setAiMessages((messages) => [
        ...messages,
        {
          id: `${Date.now()}-assistant`,
          role: "assistant",
          text: answerText,
          recommendations,
        },
      ]);
    } catch (error) {
      setAiMessages((messages) => [
        ...messages,
        {
          id: `${Date.now()}-assistant-error`,
          role: "assistant",
          text: error instanceof Error ? error.message : "Fibi tidak dapat terhubung sekarang. Coba lagi nanti.",
        },
      ]);
    } finally {
      aiRequestInProgressRef.current = false;
      setIsAiLoading(false);
    }
  }

  function toggleDietTarget(target: string) {
    setNutritionProfile((profile) => ({
      ...profile,
      dietTarget: profile.dietTarget === target ? null : target,
    }));
  }

  function toggleProfileValue(field: "allergies" | "healthConditions", value: string) {
    setNutritionProfile((profile) => {
      const currentValues = profile[field];
      const alreadySelected = currentValues.some((item) => item.toLowerCase() === value.toLowerCase());
      return {
        ...profile,
        [field]: alreadySelected
          ? currentValues.filter((item) => item.toLowerCase() !== value.toLowerCase())
          : [...currentValues, value],
      };
    });
  }

  function addProfileValue(field: "allergies" | "healthConditions", value: string) {
    const trimmedValue = value.trim();
    if (!trimmedValue) return false;
    setNutritionProfile((profile) => {
      const currentValues = profile[field];
      if (currentValues.some((item) => item.toLowerCase() === trimmedValue.toLowerCase())) return profile;
      return { ...profile, [field]: [...currentValues, trimmedValue] };
    });
    if (field === "allergies") setNewAllergy("");
    else setNewHealthCondition("");
    return true;
  }

  function handleProfilePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setNotification("Foto profil harus berformat JPG, PNG, atau WebP.");
      input.value = "";
      return;
    }
    if (file.size > maxProfilePhotoSize) {
      setNotification("Ukuran foto profil maksimal 2 MB.");
      input.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      console.error("Foto profil tidak dapat dibaca.", reader.error);
      setNotification("Foto profil tidak dapat dibaca. Coba pilih gambar lain.");
      input.value = "";
    };
    reader.onload = () => {
      if (typeof reader.result !== "string" || !reader.result.startsWith("data:image/")) {
        const error = new Error("Format foto profil yang dibaca tidak valid.");
        console.error("Foto profil tidak dapat digunakan.", error);
        setNotification("Foto profil tidak dapat digunakan. Coba pilih gambar lain.");
        input.value = "";
        return;
      }
      setProfilePhotoFile(file);
      setProfilePhoto(reader.result);
      setNotification("Foto siap digunakan. Simpan profil untuk menerapkan perubahan.");
      input.value = "";
    };
    reader.readAsDataURL(file);
  }

  function removeProfilePhoto() {
    setProfilePhotoFile(null);
    setProfilePhoto(null);
    setNotification("Foto profil dihapus. Simpan profil untuk menerapkan perubahan.");
    if (profilePhotoInputRef.current) profilePhotoInputRef.current.value = "";
  }

  async function saveNutritionProfile() {
    const profileToSave: NutritionProfile = {
      ...nutritionProfile,
      fullName: nutritionProfile.fullName.trim(),
      division: nutritionProfile.division.trim(),
      deliveryLocation: nutritionProfile.deliveryLocation.trim(),
    };
    setNutritionProfile(profileToSave);

    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      reportBackendError("Sesi login tidak valid untuk menyimpan profil", userError);
      setNotification("Profil belum tersimpan. Silakan masuk kembali.");
      return;
    }

    let avatarPath = profilePhoto ? currentAvatarPath : null;
    if (profilePhotoFile) {
      const extension = profilePhotoFile.name.split(".").pop()?.toLowerCase() || "jpg";
      avatarPath = `${userData.user.id}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from("fitbite-avatars")
        .upload(avatarPath, profilePhotoFile, {
          contentType: profilePhotoFile.type,
          upsert: false,
        });
      if (uploadError) {
        reportBackendError("Foto profil gagal diunggah", uploadError);
        setNotification("Profil belum tersimpan karena foto gagal diunggah.");
        return;
      }
    }

    const [accountResult, nutritionResult] = await Promise.all([
      supabase.from("profiles")
        .update({
          full_name: profileToSave.fullName,
          department: profileToSave.division,
          delivery_location: profileToSave.deliveryLocation,
          avatar_path: avatarPath,
        })
        .eq("id", userData.user.id),
      supabase.from("nutrition_profiles")
        .upsert({
          user_id: userData.user.id,
          full_name: profileToSave.fullName,
          division: profileToSave.division,
          delivery_location: profileToSave.deliveryLocation,
          photo_path: avatarPath,
          diet_target: profileToSave.dietTarget,
          allergies: profileToSave.allergies,
          health_conditions: profileToSave.healthConditions,
        }, { onConflict: "user_id" }),
    ]);

    if (accountResult.error || nutritionResult.error) {
      reportBackendError("Profil nutrisi gagal disimpan", accountResult.error ?? nutritionResult.error);
      setNotification("Profil belum tersimpan sepenuhnya. Silakan coba lagi.");
      return;
    }

    setCurrentAvatarPath(avatarPath);
    setProfilePhoto(avatarPath
      ? supabase.storage.from("fitbite-avatars").getPublicUrl(avatarPath).data.publicUrl
      : null);
    setProfilePhotoFile(null);
    const response = recommendMenu("Rekomendasikan makanan dan minuman sesuai profil giziku", profileToSave, menuCatalog);
    setAiMessages((messages) => [
      ...messages,
      {
        id: `${Date.now()}-profile`,
        role: "assistant",
        text: response.text,
        recommendations: response.recommendations,
      },
    ]);
    setActiveTab("beranda");
    setNotification("Profil diperbarui. Fibi sudah menyesuaikan rekomendasimu.");
  }

  function updateCartQuantity(itemId: string, change: number) {
    setCart((currentCart) =>
      currentCart
        .map((entry) =>
          entry.item.id === itemId ? { ...entry, quantity: entry.quantity + change } : entry,
        )
        .filter((entry) => entry.quantity > 0),
    );
  }

  function removeFromCart(itemId: string) {
    setCart((currentCart) => currentCart.filter((entry) => entry.item.id !== itemId));
  }

  function toggleHealthCheck(task: keyof HealthChecklist) {
    const dateKey = todayDateKey || getLocalDateInputValue(new Date());
    setNutritionTracking((currentTracking) => {
      const currentChecks = currentTracking.healthChecks[dateKey] ?? emptyHealthChecklist;
      return {
        ...currentTracking,
        healthChecks: {
          ...currentTracking.healthChecks,
          [dateKey]: {
            ...currentChecks,
            [task]: !currentChecks[task],
          },
        },
      };
    });
  }

  function requireCompleteEmployeeProfile() {
    if (!isEmployeeProfileReady) {
      setNotification("Profil akun belum berhasil dimuat. Coba lagi sebentar.");
      return false;
    }

    if (employeeOnboardingProfile) {
      setIsEmployeeOnboardingOpen(true);
      setNotification("Lengkapi profil sebelum checkout.");
      return false;
    }

    return true;
  }

  function getOrderSubmissionErrorMessage(error: { code: string; message: string }) {
    if (error.code === "PGRST202" || error.code === "42883") {
      return "Fitur checkout belum tersedia di database. Jalankan supabase/migrations/202612030001_fitbite_backend.sql di Supabase SQL Editor.";
    }
    if (error.code === "42501") {
      return "Akun ini belum memiliki izin untuk membuat pesanan. Pastikan akun karyawan aktif dan migrasi backend sudah diterapkan.";
    }
    if (error.code === "P0001") {
      const knownErrors = [
        "Format item pesanan tidak valid",
        "Pesanan harus memiliki minimal satu menu",
        "Jumlah menu tidak valid",
        "Menu tidak tersedia",
        "Profil akun tidak aktif atau belum tersedia",
      ];
      if (error.message === "Login karyawan aktif diperlukan untuk membuat pesanan") {
        return "Checkout hanya untuk akun karyawan aktif. Periksa sesi login serta pastikan profil akun memiliki role karyawan dan status aktif.";
      }
      if (knownErrors.includes(error.message)) return error.message;
      if (error.message.startsWith("Stok menu ") && error.message.endsWith(" tidak mencukupi")) {
        return error.message;
      }
    }
    return `Pesanan gagal dikirim ke database (kode ${error.code || "tidak tersedia"}). Keranjang masih tersimpan.`;
  }

  async function confirmOrder() {
    if (cart.length === 0 || isOrderSubmitting) return;
    if (!requireCompleteEmployeeProfile()) return;
    setIsOrderSubmitting(true);

    const { error } = await supabase.rpc("create_order_with_items", {
      p_items: cart.map(({ item, quantity }) => ({
        menu_item_id: item.id,
        quantity,
      })),
      p_delivery_location: nutritionProfile.deliveryLocation,
      p_note: kitchenNote,
    });

    if (error) {
      const errorMessage = getOrderSubmissionErrorMessage(error);
      reportBackendError("Pesanan gagal dikirim ke dapur", error, errorMessage);
      setNotification(errorMessage);
      setIsOrderSubmitting(false);
      return;
    }

    const dateKey = todayDateKey || getLocalDateInputValue(new Date());
    const orderedEntries = cart.map(({ item, quantity }) => ({ itemId: item.id, quantity }));
    setNutritionTracking((currentTracking) => ({
      ...currentTracking,
      dailyMenuEntries: {
        ...currentTracking.dailyMenuEntries,
        [dateKey]: [...(currentTracking.dailyMenuEntries[dateKey] ?? []), ...orderedEntries],
      },
    }));
    setCart([]);
    setKitchenNote("");
    setIsCartOpen(false);
    setNotification("Pesanan berhasil dikirim ke dapur dan tercatat pada statistik nutrisi.");
    setIsOrderSubmitting(false);
  }

  function reorderOrder(order: (typeof orderHistory)[number]) {
    if (order.status !== "Selesai") return;

    const itemsToAdd: CartEntry[] = [];
    for (const orderItem of order.items) {
      const item = menuCatalog.find((menuItem) => menuItem.id === orderItem.menuItemId);
      if (!item) {
        setNotification(`${orderItem.label} tidak tersedia untuk dipesan kembali.`);
        return;
      }
      itemsToAdd.push({ item, quantity: orderItem.quantity });
    }

    setCart((currentCart) => {
      let updatedCart = currentCart;
      for (const entry of itemsToAdd) {
        const existingEntry = updatedCart.find(({ item }) => item.id === entry.item.id);
        updatedCart = existingEntry
          ? updatedCart.map((currentEntry) =>
              currentEntry.item.id === entry.item.id
                ? { ...currentEntry, quantity: currentEntry.quantity + entry.quantity }
                : currentEntry,
            )
          : [...updatedCart, entry];
      }
      return updatedCart;
    });
    setIsCartOpen(true);
    setNotification(`Menu dari pesanan ${order.code} masuk ke keranjang!`);
  }

  async function activateSubscription(plan: SubscriptionPlan) {
    if (isSubscriptionSubmitting) return;
    if (activeSubscription?.plan.id === plan.id) {
      setNotification(`${plan.name} sudah aktif.`);
      return;
    }

    if (subscriptionHistory.some((record) => record.plan.id === plan.id && record.status === "Menunggu Pembayaran")) {
      setNotification(`${plan.name} sudah tersimpan dan menunggu pembayaran.`);
      return;
    }

    if (!requireCompleteEmployeeProfile()) return;

    setIsSubscriptionSubmitting(true);
    try {
      const { data: subscriptionId, error } = await supabase.rpc("create_subscription_request_with_payment", {
        p_plan_id: plan.id,
        p_duration_months: Number(subscriptionDuration),
        p_selected_days: subscriptionDays,
        p_menu_item_ids: subscriptionMenuIds,
        p_payment_method: subscriptionPaymentMethod,
      });
      if (error || !subscriptionId) {
        reportBackendError("Permintaan langganan gagal disimpan", error);
        setNotification("Paket belum tersimpan. Periksa migrasi pembayaran dan coba lagi.");
        return;
      }

      const totalPrice = formatPrice(subscriptionMode === "custom"
        ? getPriceValue(plan.price)
        : getPriceValue(plan.price) * Number(subscriptionDuration));
      const record: SubscriptionRecord = {
        id: subscriptionId,
        plan,
        activatedAt: new Intl.DateTimeFormat("id-ID", {
          day: "numeric",
          month: "short",
          year: "numeric",
          timeZone: "Asia/Jakarta",
        }).format(new Date()),
        status: "Menunggu Pembayaran",
        totalPrice,
        paymentMethod: subscriptionPaymentMethod,
        paymentStatus: "Menunggu Pembayaran",
        paymentProofPath: null,
        paymentReviewNote: "",
      };

      setSubscriptionHistory((history) => [record, ...history]);
      setCheckoutSubscriptionId(record.id);
      setNotification(`${plan.name} tersimpan. Unggah bukti pembayaran di jendela ini atau dari riwayat langganan.`);
    } catch (error) {
      reportBackendError("Permintaan langganan gagal disimpan", error);
      setNotification("Paket belum tersimpan. Coba lagi atau hubungi operator.");
    } finally {
      setIsSubscriptionSubmitting(false);
    }
  }

  function openSubscriptionPaymentModal() {
    const pendingSubscription = subscriptionHistory.find((record) =>
      record.plan.id === selectedSubscriptionPlan.id
      && record.status === "Menunggu Pembayaran",
    );
    setCheckoutSubscriptionId(pendingSubscription?.id ?? null);
    if (pendingSubscription) setSubscriptionPaymentMethod(pendingSubscription.paymentMethod);
    setIsSubscriptionPaymentModalOpen(true);
  }

  async function uploadSubscriptionPaymentProof(
    subscription: SubscriptionRecord,
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > maxPaymentProofSize) {
      setNotification("Pilih foto JPG, PNG, atau WebP dengan ukuran maksimal 5 MB.");
      return;
    }
    if (uploadingPaymentProofId) return;

    setUploadingPaymentProofId(subscription.id);
    let uploadedPath: string | null = null;
    try {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData.user) {
        throw new Error("Sesi login tidak valid. Silakan masuk kembali.");
      }

      const extension = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
      uploadedPath = `${userData.user.id}/${subscription.id}/${window.crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from("subscription-payment-proofs")
        .upload(uploadedPath, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;

      const { error: proofError } = await supabase.rpc("submit_subscription_payment_proof", {
        p_subscription_id: subscription.id,
        p_proof_path: uploadedPath,
      });
      if (proofError) throw proofError;

      setSubscriptionHistory((history) => history.map((record) => record.id === subscription.id
        ? { ...record, paymentStatus: "Menunggu Verifikasi", paymentProofPath: uploadedPath, paymentReviewNote: "" }
        : record));
      setNotification("Bukti pembayaran terkirim. Langganan menunggu persetujuan operator.");
    } catch (error) {
      if (uploadedPath) {
        const { error: cleanupError } = await supabase.storage.from("subscription-payment-proofs").remove([uploadedPath]);
        if (cleanupError) reportBackendError("File bukti pembayaran sementara gagal dibersihkan", cleanupError);
      }
      reportBackendError("Bukti pembayaran gagal diunggah", error);
      setNotification(error instanceof Error && error.message.includes("permission")
        ? "Bukti belum dapat diunggah. Pastikan migrasi pembayaran sudah dijalankan."
        : "Bukti pembayaran belum terkirim. Coba lagi.");
    } finally {
      setUploadingPaymentProofId(null);
    }
  }

  async function submitExtraFoodRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isRequestFormValid || !requestCategory) return;

    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      reportBackendError("Request tambahan membutuhkan sesi login aktif", userError);
      setNotification("Sesi login tidak valid. Silakan masuk kembali.");
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", userData.user.id)
      .single();
    if (profileError) {
      reportBackendError("Profil pemesan tidak dapat dimuat", profileError);
      setNotification("Request belum terkirim. Coba lagi beberapa saat.");
      return;
    }

    const { data: savedRequest, error } = await supabase
      .from("additional_requests")
      .insert({
        customer_id: userData.user.id,
        customer_name: profile.full_name,
        category: requestCategory,
        item: requestMenu.trim(),
        note: requestNote.trim(),
        requested_for: requestDate,
      })
      .select("id, category, requested_for, item, note")
      .single();
    if (error) {
      reportBackendError("Request makanan tambahan gagal dikirim", error);
      setNotification("Request belum terkirim. Coba lagi beberapa saat.");
      return;
    }

    setExtraFoodRequests((requests) => [{
      id: savedRequest.id,
      category: savedRequest.category,
      date: savedRequest.requested_for,
      menu: savedRequest.item,
      note: savedRequest.note,
    }, ...requests]);
    setRequestCategory("");
    setRequestDate("");
    setRequestMenu("");
    setRequestNote("");
    setNotification("Request makanan tambahan berhasil dikirim ke dapur.");
  }

  function handleReviewPhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setNotification("Lampiran harus berformat JPG, PNG, atau WebP.");
      event.currentTarget.value = "";
      return;
    }
    if (file.size > maxReviewPhotoSize) {
      setNotification("Ukuran foto maksimal 5 MB.");
      event.currentTarget.value = "";
      return;
    }

    if (reviewPhoto) {
      URL.revokeObjectURL(reviewPhoto.previewUrl);
      reviewPhotoUrlsRef.current.delete(reviewPhoto.previewUrl);
    }
    const previewUrl = URL.createObjectURL(file);
    reviewPhotoUrlsRef.current.add(previewUrl);
    setReviewPhoto({ file, previewUrl });
  }

  function removeReviewPhoto() {
    if (reviewPhoto) {
      URL.revokeObjectURL(reviewPhoto.previewUrl);
      reviewPhotoUrlsRef.current.delete(reviewPhoto.previewUrl);
    }
    setReviewPhoto(null);
    if (reviewPhotoInputRef.current) reviewPhotoInputRef.current.value = "";
  }

  function resetReviewDraft() {
    setReviewRating(0);
    setReviewText("");
    removeReviewPhoto();
  }

  async function submitOrderReview(event: FormEvent<HTMLFormElement>, order: CustomerOrder) {
    event.preventDefault();
    if (order.status !== "Selesai" || !isReviewFormValid) {
      setNotification("Pilih bintang dan tulis ulasan minimal 3 karakter.");
      return;
    }

    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      reportBackendError("Sesi login tidak valid untuk mengirim ulasan", userError);
      setNotification("Ulasan belum terkirim. Silakan masuk kembali.");
      return;
    }

    let photoUrl: string | null = null;
    if (reviewPhoto) {
      const extension = reviewPhoto.file.name.split(".").pop()?.toLowerCase() || "jpg";
      const photoPath = `${userData.user.id}/${order.id}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from("fitbite-review-photos")
        .upload(photoPath, reviewPhoto.file, {
          contentType: reviewPhoto.file.type,
          upsert: false,
        });
      if (uploadError) {
        reportBackendError("Foto ulasan gagal diunggah", uploadError);
        setNotification("Ulasan belum terkirim karena foto gagal diunggah.");
        return;
      }
      photoUrl = supabase.storage.from("fitbite-review-photos").getPublicUrl(photoPath).data.publicUrl;
    }

    const { data: savedReview, error } = await supabase
      .from("reviews")
      .insert({
        user_id: userData.user.id,
        order_id: order.id,
        customer_name: nutritionProfile.fullName,
        rating: reviewRating,
        comment: reviewText.trim(),
        photo_urls: photoUrl ? [photoUrl] : [],
      })
      .select("id, created_at")
      .single();
    if (error) {
      reportBackendError("Ulasan pesanan gagal disimpan", error);
      setNotification("Ulasan belum terkirim. Silakan coba lagi.");
      return;
    }

    const review: SubmittedReview = {
      id: savedReview.id,
      orderCode: order.code,
      items: order.items.map((item) => item.label),
      rating: reviewRating,
      message: reviewText.trim(),
      sentAt: new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Jakarta",
      }).format(new Date(savedReview.created_at)),
      photoUrl,
      photoName: reviewPhoto?.file.name ?? null,
      reply: null,
    };

    setSubmittedReviews((reviews) => [review, ...reviews]);
    setActiveReviewOrderCode(null);
    setReviewRating(0);
    setReviewText("");
    setReviewPhoto(null);
    if (reviewPhotoInputRef.current) reviewPhotoInputRef.current.value = "";
    setNotification(`Ulasan untuk pesanan ${order.code} berhasil dikirim.`);
  }

  const renderContent = (section = activeTab) => {
    switch (section) {
      case "beranda":
        return (
          <div className="employee-home">
            <div className="employee-home-grid">
              <section className="nutrition-overview-card">
                <div className="employee-card-heading">
                  <h2><span className="heading-icon"><Flame size={17} /></span> Statistik Nutrisi Harianmu</h2>
                  <button type="button" onClick={() => setActiveTab("profile")}>Lihat Detail <ArrowRight size={13} /></button>
                </div>
                <div className="nutrition-metrics">
                  <div className="nutrition-metric" aria-label="Kalori hari ini">
                    <div
                      className="nutrition-ring calories-ring"
                      style={{ background: `conic-gradient(var(--ring-color) ${getProgressPercent(dailyNutritionTotals.calories, nutritionGoals.calories)}%, #e9f1e7 0)` }}
                    >
                      <span>
                        <Flame size={17} />
                        <strong>{dailyNutritionTotals.calories.toLocaleString("id-ID")}</strong>
                        <small>kkal</small>
                        <em>/ {nutritionGoals.calories.toLocaleString("id-ID")}</em>
                      </span>
                    </div>
                  </div>
                  <div className="nutrition-metric" aria-label="Protein hari ini">
                    <div
                      className="nutrition-ring protein-ring"
                      style={{ background: `conic-gradient(var(--ring-color) ${getProgressPercent(dailyNutritionTotals.protein, nutritionGoals.protein)}%, #e9f1e7 0)` }}
                    >
                      <span>
                        <Dumbbell size={17} />
                        <strong>{dailyNutritionTotals.protein}</strong>
                        <small>gram</small>
                        <em>/ {nutritionGoals.protein}</em>
                      </span>
                    </div>
                  </div>
                  <div className="nutrition-metric" aria-label="Karbohidrat hari ini">
                    <div
                      className="nutrition-ring carb-ring"
                      style={{ background: `conic-gradient(var(--ring-color) ${getProgressPercent(dailyNutritionTotals.carbohydrates, nutritionGoals.carbohydrates)}%, #e9f1e7 0)` }}
                    >
                      <span>
                        <Wheat size={17} />
                        <strong>{dailyNutritionTotals.carbohydrates}</strong>
                        <small>gram</small>
                        <em>/ {nutritionGoals.carbohydrates}</em>
                      </span>
                    </div>
                  </div>
                  <div className="nutrition-metric" aria-label="Lemak hari ini">
                    <div
                      className="nutrition-ring fat-ring"
                      style={{ background: `conic-gradient(var(--ring-color) ${getProgressPercent(dailyNutritionTotals.fat, nutritionGoals.fat)}%, #e9f1e7 0)` }}
                    >
                      <span>
                        <Droplets size={17} />
                        <strong>{dailyNutritionTotals.fat}</strong>
                        <small>gram</small>
                        <em>/ {nutritionGoals.fat}</em>
                      </span>
                    </div>
                  </div>
                </div>
                <p className="nutrition-data-note">
                  Berdasarkan pesanan yang dikonfirmasi hari ini. Karbohidrat dan lemak merupakan estimasi menu.
                </p>
              </section>

              <section className="employee-recommendations">
                <div className="employee-card-heading recommendations-heading">
                  <div><h2><Leaf size={20} /> Rekomendasi untukmu</h2><p>Menu sehat yang cocok untuk gaya hidupmu</p></div>
                  <button type="button" onClick={() => setActiveTab("menu")}>Lihat Semua <ChevronRight size={13} /></button>
                </div>
                <div className="employee-menu-grid">
                  {employeeRecommendations.map((item) => (
                    <article className="employee-menu-card" key={item.id}>
                      <div className="employee-menu-image">
                        <Image src={item.image} alt={item.name} fill sizes="(max-width: 700px) 80vw, 220px" />
                        <Heart size={16} aria-hidden="true" />
                      </div>
                      <div className="employee-menu-copy">
                        <h3>{item.name}</h3>
                        <p><Flame size={13} /> {item.calories} <span /> {item.protein}</p>
                        <button type="button" onClick={() => addToCart(item)}><Plus size={13} /> Tambah</button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              <div className="employee-insights-grid">
                <aside className="fibi-dashboard-widget">
                  <div className="fibi-widget-heading">
                    <Image src="/images/fibi-cat-ai.png" alt="Fibi, asisten kucing FitBite AI" width={54} height={54} priority />
                    <div><h2>FitBite AI</h2><p>Asisten nutrisi pribadi karyawan 💚</p></div>
                    <button type="button" aria-label="Fokus ke chat Fibi" onClick={() => aiInputRef.current?.focus()}><ChevronRight size={15} /></button>
                  </div>
                  <div className="fibi-chat-preview" aria-live="polite" aria-busy={isAiLoading} ref={conversationRef}>
                    {aiMessages.map((message) => (
                      <div className={`fibi-${message.role}-bubble`} key={message.id}>
                        <p>{message.text}</p>
                        {message.recommendations && message.recommendations.length > 0 && (
                          <div className="fibi-message-recommendations">
                            {message.recommendations.map((item) => (
                              <button className="fibi-menu-suggestion" type="button" key={item.id} onClick={() => addToCart(item)}>
                                <Image src={item.image} alt="" width={40} height={40} />
                                <span><strong>{item.name}</strong><small>{item.calories} · {item.protein}</small></span>
                                <Plus size={14} aria-hidden="true" />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                    {isAiLoading && <p className="fibi-loading-bubble">Fibi sedang menyiapkan jawaban...</p>}
                  </div>
                  <div className="fibi-quick-questions">
                    {dashboardQuickPrompts.map(({ label, prompt }) => (
                      <button type="button" key={label} disabled={isAiLoading} onClick={() => void sendAiPrompt(prompt)}>✦ {label}</button>
                    ))}
                  </div>
                  <form
                    className="fibi-ask-form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      sendAiPrompt(aiInput);
                    }}
                  >
                    <input
                      ref={aiInputRef}
                      type="text"
                      maxLength={500}
                      value={aiInput}
                      onChange={(event) => setAiInput(event.target.value)}
                      placeholder="Tanyakan sesuatu..."
                      aria-label="Tulis pertanyaan untuk Fibi"
                    />
                    <button type="submit" disabled={!aiInput.trim() || isAiLoading} aria-label="Kirim pertanyaan ke Fibi">
                      <ArrowRight size={16} />
                    </button>
                  </form>
                  <p className="fibi-privacy-note">Pesan, termasuk info alergi yang kamu ketik, dikirim ke Google Gemini. Pada tier gratis, Google dapat memakai input untuk meningkatkan layanan. Hindari nama atau alamat pribadi.</p>
                </aside>

                <section className="employee-warning-card employee-tip-card">
                  <div className="warning-heading tip-heading"><Sparkles size={17} /><h2>Tips</h2></div>
                  <p>Kalori dan nutrisi tercatat otomatis</p>
                  <span>
                    Setelah pesanan makanan atau minuman dikonfirmasi, kalori, protein, karbohidrat, dan lemak akan terisi otomatis. Kamu tidak perlu mengisinya sendiri.
                  </span>
                  <button type="button" onClick={() => setActiveTab("menu")}>Lihat Menu <ArrowRight size={13} /></button>
                  <div className="nutrition-tip-art" aria-hidden="true">
                    <UtensilsCrossed size={27} />
                    <Sparkles size={14} />
                  </div>
                </section>
              </div>

              <div className="employee-progress-row">
                <aside className="employee-mascot-card">
                  <Image src="/images/fibi-cat-ai.png" alt="Fibi menyemangati karyawan" width={142} height={132} />
                  <span className="employee-mascot-speech">Semangat<br />sehat hari ini!</span>
                  <span className="employee-mascot-leaf" aria-hidden="true"><Leaf size={17} /></span>
                </aside>
                <section className="health-progress-card">
                  <div className="progress-title"><span>✨</span><h2>Progress Kesehatanmu</h2><button type="button" onClick={() => setActiveTab("profile")}>Lihat Detail <ChevronRight size={13} /></button></div>
                  <div className="progress-body">
                    <div
                      className="progress-ring"
                      style={{ background: `conic-gradient(#2c9253 0 ${healthProgress}%, #e0ead9 ${healthProgress}% 100%)` }}
                    >
                      <span><strong>{healthProgress}%</strong><Leaf size={17} /></span>
                    </div>
                    <ul className="health-check-list">
                      {healthTaskItems.map(({ key, label }) => (
                        <li key={key}>
                          <label className={dailyHealthChecks[key] ? "health-check-item checked" : "health-check-item"}>
                            <input
                              type="checkbox"
                              checked={dailyHealthChecks[key]}
                              onChange={() => toggleHealthCheck(key)}
                            />
                            <span className="health-check-box"><Check size={10} /></span>
                            <span>{label}</span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  </div>
                </section>
                <section className="weekly-target-card">
                  <div className="weekly-target-title"><span>🏆</span><h2>Target Mingguan</h2><Leaf size={17} /></div>
                  <strong>Makan sehat<br />{healthyMealDaysThisWeek} dari {nutritionTracking.weeklyHealthyMealGoal} hari</strong>
                  <label className="weekly-goal-picker">
                    <span>Target hari per minggu</span>
                    <select
                      aria-label="Target hari makan sehat per minggu"
                      value={nutritionTracking.weeklyHealthyMealGoal}
                      onChange={(event) => {
                        const goal = Number(event.currentTarget.value);
                        if (Number.isInteger(goal) && goal >= 1 && goal <= 7) {
                          setNutritionTracking((currentTracking) => ({
                            ...currentTracking,
                            weeklyHealthyMealGoal: goal,
                          }));
                        }
                      }}
                    >
                      {Array.from({ length: 7 }, (_, index) => index + 1).map((days) => (
                        <option key={days} value={days}>{days} hari</option>
                      ))}
                    </select>
                  </label>
                  <div className="weekly-progress">
                    <span style={{ width: `${weeklyHealthyMealProgress}%` }} />
                  </div>
                </section>
              </div>
            </div>
          </div>
        );
      case "nutrition":
        return (
          <div className="nutrition-report-page">
            <section className="nutrition-report-intro">
              <div className="nutrition-report-title">
                <span className="nutrition-report-leaf"><Leaf size={27} /></span>
                <div>
                  <p>KEBIASAAN SEHAT DIMULAI DARI PILIHAN KECIL</p>
                  <h2>Rekap Nutrisi Harian</h2>
                  <span>Pantau asupan dari menu FitBite yang kamu pesan.</span>
                </div>
              </div>
              <div className="nutrition-report-week-controls" aria-label="Pilih minggu">
                <button
                  type="button"
                  aria-label="Lihat minggu sebelumnya"
                  disabled={!selectedReportDateKey}
                  onClick={() => setReportDateKey(shiftDateKey(selectedReportDateKey, -7))}
                >
                  <ChevronLeft size={17} />
                </button>
                <span>
                  {reportWeekDateKeys.length
                    ? `${new Date(`${reportWeekDateKeys[0]}T12:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short" })} – ${new Date(`${reportWeekDateKeys[6]}T12:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}`
                    : "Memuat tanggal"}
                </span>
                <button
                  type="button"
                  aria-label="Lihat minggu berikutnya"
                  disabled={!selectedReportDateKey || isCurrentOrFutureReportWeek}
                  onClick={() => setReportDateKey(shiftDateKey(selectedReportDateKey, 7))}
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            </section>

            <section className="nutrition-report-day-picker" aria-label="Pilih hari untuk melihat rekap">
              {reportWeekDateKeys.map((dateKey) => {
                const date = new Date(`${dateKey}T12:00:00`);
                const hasEntries = (nutritionTracking.dailyMenuEntries[dateKey] ?? []).length > 0;
                const isSelected = dateKey === selectedReportDateKey;
                return (
                  <button
                    type="button"
                    key={dateKey}
                    className={`nutrition-report-day${isSelected ? " is-selected" : ""}${hasEntries ? " has-entries" : ""}`}
                    aria-pressed={isSelected}
                    onClick={() => setReportDateKey(dateKey)}
                  >
                    <span>{date.toLocaleDateString("id-ID", { weekday: "short" })}</span>
                    <strong>{date.getDate()}</strong>
                    <i aria-hidden="true" />
                  </button>
                );
              })}
            </section>

            <section className="nutrition-report-metrics" aria-label="Ringkasan nutrisi hari terpilih">
              <article className="nutrition-report-metric">
                <span className="nutrition-report-metric-icon calories"><Flame size={21} /></span>
                <div><span>Kalori</span><strong>{reportDailyTotals.calories.toLocaleString("id-ID")} <small>kkal</small></strong></div>
                <span className="nutrition-report-target">{getProgressPercent(reportDailyTotals.calories, nutritionGoals.calories)}% target</span>
              </article>
              <article className="nutrition-report-metric">
                <span className="nutrition-report-metric-icon protein"><Dumbbell size={21} /></span>
                <div><span>Protein</span><strong>{reportDailyTotals.protein} <small>gram</small></strong></div>
                <span className="nutrition-report-target">{getProgressPercent(reportDailyTotals.protein, nutritionGoals.protein)}% target</span>
              </article>
              <article className="nutrition-report-metric">
                <span className="nutrition-report-metric-icon carbs"><Wheat size={21} /></span>
                <div><span>Karbohidrat</span><strong>{reportDailyTotals.carbohydrates} <small>gram</small></strong></div>
                <span className="nutrition-report-target">{getProgressPercent(reportDailyTotals.carbohydrates, nutritionGoals.carbohydrates)}% target</span>
              </article>
              <article className="nutrition-report-metric">
                <span className="nutrition-report-metric-icon fat"><Droplets size={21} /></span>
                <div><span>Lemak</span><strong>{reportDailyTotals.fat} <small>gram</small></strong></div>
                <span className="nutrition-report-target">{getProgressPercent(reportDailyTotals.fat, nutritionGoals.fat)}% target</span>
              </article>
            </section>

            <div className="nutrition-report-details">
              <section className="nutrition-report-table-card">
                <div className="nutrition-report-card-heading">
                  <div>
                    <span className="nutrition-report-heading-icon"><CalendarDays size={18} /></span>
                    <div>
                      <h3>Detail Asupan</h3>
                      <p>{selectedReportDateKey ? new Date(`${selectedReportDateKey}T12:00:00`).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "Pilih hari untuk melihat detail"}</p>
                    </div>
                  </div>
                  <button type="button" onClick={() => setActiveTab("menu")}>Tambah menu <ArrowRight size={14} /></button>
                </div>
                {reportDailyEntries.length ? (
                  <div className="nutrition-report-table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th scope="col">Menu</th>
                          <th scope="col">Porsi</th>
                          <th scope="col">Kalori</th>
                          <th scope="col">Protein</th>
                          <th scope="col">Karbohidrat</th>
                          <th scope="col">Lemak</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reportDailyEntries.map((entry, index) => {
                          const item = menuCatalog.find((menuItem) => menuItem.id === entry.itemId);
                          if (!item) return null;
                          return (
                            <tr key={`${entry.itemId}-${index}`}>
                              <td>
                                <span className="nutrition-report-menu">
                                  <span className="nutrition-report-menu-image">
                                    <Image src={item.image} alt="" fill sizes="44px" />
                                  </span>
                                  <strong>{item.name}</strong>
                                </span>
                              </td>
                              <td>{entry.quantity}</td>
                              <td>{getNutritionValue(item.calories) * entry.quantity} kkal</td>
                              <td>{getNutritionValue(item.protein) * entry.quantity} g</td>
                              <td>{item.carbohydratesGrams * entry.quantity} g</td>
                              <td>{item.fatGrams * entry.quantity} g</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="nutrition-report-empty">
                    <span><UtensilsCrossed size={23} /></span>
                    <strong>Belum ada asupan tercatat</strong>
                    <p>Menu yang dikonfirmasi akan otomatis muncul di rekap harianmu.</p>
                    <button type="button" onClick={() => setActiveTab("menu")}>Pilih menu hari ini <ArrowRight size={14} /></button>
                  </div>
                )}
              </section>

              <aside className="nutrition-report-insight">
                <div className="nutrition-report-insight-heading">
                  <span><Leaf size={19} /></span>
                  <h3>Insight Nutrisi</h3>
                </div>
                <div className="nutrition-report-score">
                  <div
                    className="nutrition-report-score-ring"
                    style={{ background: `conic-gradient(#1b9b57 ${reportNutritionScore}%, #e1efda 0)` }}
                  >
                    <strong>{reportNutritionScore}%</strong>
                  </div>
                  <div>
                    <strong>{reportDailyEntries.length ? "Pantau keseimbanganmu" : "Mulai catat asupanmu"}</strong>
                    <p>{reportDailyEntries.length ? "Capaian rata-rata target nutrisi untuk hari yang dipilih." : "Pesan menu FitBite untuk melihat progres nutrisi harian."}</p>
                  </div>
                </div>
                <div className="nutrition-report-progress-list">
                  {[
                    { label: "Protein", value: reportDailyTotals.protein, goal: nutritionGoals.protein, icon: <Dumbbell size={15} /> },
                    { label: "Karbohidrat", value: reportDailyTotals.carbohydrates, goal: nutritionGoals.carbohydrates, icon: <Wheat size={15} /> },
                    { label: "Lemak", value: reportDailyTotals.fat, goal: nutritionGoals.fat, icon: <Droplets size={15} /> },
                  ].map(({ label, value, goal, icon }) => {
                    const progress = getProgressPercent(value, goal);
                    return (
                      <div className="nutrition-report-progress" key={label}>
                        <div className="nutrition-report-progress-label"><span>{icon}{label}</span><strong>{progress}%</strong></div>
                        <div className="nutrition-report-progress-track"><span style={{ width: `${progress}%` }} /></div>
                      </div>
                    );
                  })}
                </div>
                <p className="nutrition-report-tip"><Sparkles size={16} /><span><strong>Tips FitBite</strong>Lengkapi piringmu dengan sayur dan buah, lalu sesuaikan pilihan dengan kebutuhan tubuhmu.</span></p>
                <small className="nutrition-report-disclaimer">Target ini bersifat umum dan bukan pengganti saran tenaga kesehatan.</small>
              </aside>
            </div>
            <p className="nutrition-report-data-note">Rekap dihitung dari menu yang kamu konfirmasi dan disimpan di browser ini. Karbohidrat dan lemak merupakan estimasi menu.</p>
          </div>
        );
      case "menu":
        return (
          <>
            <div className="menu-page-layout">
              <div className="menu-toolbar">
                <div className="filter-pills">
                  {menuCategories.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      className={menuCategory === chip ? "chip active" : "chip"}
                      aria-pressed={menuCategory === chip}
                      onClick={() => setMenuCategory(chip)}
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                <label className="search-box" aria-label="Cari menu">
                  <Search size={15} />
                  <input
                    type="search"
                    placeholder="Cari menu..."
                    value={menuQuery}
                    onChange={(event) => setMenuQuery(event.target.value)}
                  />
                </label>
              </div>

              <div className="menu-grid">
                {filteredMenuItems.map((item) => (
                  <article className="menu-card" key={item.id}>
                    <div className="menu-card-image">
                      <span className="menu-card-tag">{item.category}</span>
                      <Image src={item.image} alt={item.name} fill sizes="(max-width: 700px) 50vw, 25vw" />
                    </div>
                    <div className="menu-card-body">
                      <h4>{item.name}</h4>
                      <p className="menu-description">{item.description}</p>
                      <div className="menu-metrics">
                        <span><Flame size={13} /> {item.calories}</span>
                        <span><Dumbbell size={13} /> {item.protein}</span>
                      </div>
                      <p className="menu-allergen">Alergen: {item.allergen}</p>
                      <div className="menu-card-footer">
                        <strong>{item.price}</strong>
                        <button type="button" className="add-button" onClick={() => addToCart(item)}><Plus size={14} /> Keranjang</button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
              {filteredMenuItems.length === 0 && (
                <p className="empty-menu-results" role="status">Menu tidak ditemukan. Coba kata kunci atau kategori lain.</p>
              )}
            </div>
          </>
        );
      case "request":
        return (
          <div className="request-layout">
            <form className="request-form-card" onSubmit={submitExtraFoodRequest}>
              <h3>Form Request Makanan Tambahan</h3>
              <p>Ajukan menu spesial untuk tanggal yang kamu pilih.</p>

              <span className="field-label" id="request-category-label">Jenis Makanan <span className="request-required">*</span></span>
              <div className="segmented-group" role="group" aria-labelledby="request-category-label" aria-required="true">
                <button
                  type="button"
                  className={requestCategory === "meal" ? "segment active" : "segment"}
                  aria-pressed={requestCategory === "meal"}
                  onClick={() => setRequestCategory("meal")}
                >
                  🍛 Makanan Berat
                </button>
                <button
                  type="button"
                  className={requestCategory === "snack" ? "segment active" : "segment"}
                  aria-pressed={requestCategory === "snack"}
                  onClick={() => setRequestCategory("snack")}
                >
                  🍪 Camilan / Minuman
                </button>
              </div>

              <label className="field-label" htmlFor="request-date">Tanggal Dibutuhkan <span className="request-required">*</span></label>
              <div className="input-shell">
                <input
                  id="request-date"
                  type="date"
                  value={requestDate}
                  min={minimumRequestDate}
                  onChange={(event) => setRequestDate(event.target.value)}
                  required
                />
              </div>

              <label className="field-label" htmlFor="request-menu">Makanan yang Diinginkan <span className="request-required">*</span></label>
              <div className="input-shell large">
                <textarea
                  id="request-menu"
                  value={requestMenu}
                  onChange={(event) => setRequestMenu(event.target.value)}
                  placeholder={requestCategory === "snack" ? "cth. buah potong, jus tanpa gula" : "cth. nasi goreng sayur, tidak pedas, tanpa telur"}
                  minLength={3}
                  maxLength={240}
                  required
                />
              </div>

              <label className="field-label" htmlFor="request-note">Catatan Tambahan <span className="request-optional">(opsional)</span></label>
              <div className="input-shell">
                <textarea
                  id="request-note"
                  value={requestNote}
                  onChange={(event) => setRequestNote(event.target.value)}
                  placeholder="cth. untuk rapat tim jam 2 sore"
                  maxLength={240}
                  rows={2}
                />
              </div>

              <p className="request-form-hint">Pilih jenis, tanggal, dan menu yang diinginkan sebelum mengirim.</p>
              <button type="submit" className="submit-button" disabled={!isRequestFormValid}>
                <CalendarDays size={15} /> Kirim Request
              </button>
            </form>

            <div className="request-help-card">
              <h3>Request Terkirim</h3>
              {extraFoodRequests.length === 0 ? (
                <p className="request-history-empty">Request yang berhasil dikirim akan muncul di sini.</p>
              ) : (
                <ul className="request-history-list">
                  {extraFoodRequests.slice(0, 4).map((request) => (
                    <li key={request.id}>
                      <div className="request-history-heading">
                        <strong>{request.category === "meal" ? "Makanan Berat" : "Camilan / Minuman"}</strong>
                        <span>Menunggu</span>
                      </div>
                      <p>{request.menu}</p>
                      {request.note && <small>Catatan: {request.note}<br /></small>}
                      <small>
                        Dibutuhkan {new Date(`${request.date}T00:00:00`).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </small>
                    </li>
                  ))}
                </ul>
              )}

              <aside className="fibi-dashboard-widget request-fibi-widget" aria-label="Bantuan Fibi AI">
                <div className="fibi-widget-heading">
                  <Image src="/images/fibi-cat-ai.png" alt="Fibi, asisten AI FitBite" width={54} height={54} />
                  <div><h2>Tanya Fibi AI</h2><p>Bingung menentukan menu request?</p></div>
                  <button type="button" aria-label="Fokus ke kolom chat Fibi" onClick={() => aiInputRef.current?.focus()}><ChevronRight size={15} /></button>
                </div>
                <div className="fibi-chat-preview" aria-live="polite" aria-busy={isAiLoading} ref={conversationRef}>
                  {aiMessages.map((message) => (
                    <div className={`fibi-${message.role}-bubble`} key={message.id}>
                      <p>{message.text}</p>
                      {message.recommendations && message.recommendations.length > 0 && (
                        <div className="fibi-message-recommendations">
                          {message.recommendations.map((item) => (
                            <button className="fibi-menu-suggestion" type="button" key={item.id} onClick={() => addToCart(item)}>
                              <Image src={item.image} alt="" width={40} height={40} />
                              <span><strong>{item.name}</strong><small>{item.calories} · {item.protein}</small></span>
                              <Plus size={14} aria-hidden="true" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  {isAiLoading && <p className="fibi-loading-bubble">Fibi sedang menyiapkan jawaban...</p>}
                </div>
                <div className="fibi-quick-questions">
                  {requestQuickPrompts.map(({ label, prompt }) => (
                    <button type="button" key={label} disabled={isAiLoading} onClick={() => void sendAiPrompt(prompt)}>✦ {label}</button>
                  ))}
                </div>
                <form
                  className="fibi-ask-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    sendAiPrompt(aiInput);
                  }}
                >
                  <input
                    ref={aiInputRef}
                    type="text"
                    maxLength={500}
                    value={aiInput}
                    onChange={(event) => setAiInput(event.target.value)}
                    placeholder="Tanyakan ide menu ke Fibi..."
                    aria-label="Tulis pertanyaan untuk Fibi"
                  />
                  <button type="submit" disabled={!aiInput.trim() || isAiLoading} aria-label="Kirim pertanyaan ke Fibi">
                    <ArrowRight size={16} />
                  </button>
                </form>
                <p className="fibi-privacy-note">Pesan, termasuk info alergi yang kamu ketik, dikirim ke Google Gemini. Pada tier gratis, Google dapat memakai input untuk meningkatkan layanan. Hindari nama atau alamat pribadi.</p>
              </aside>
            </div>
          </div>
        );
      case "subscription":
        return (
          <div className="subscription-page">
            <div className="subscription-page-flora" aria-hidden="true">
              <span className="flora-leaf flora-left-one" />
              <span className="flora-leaf flora-left-two" />
              <span className="flora-leaf flora-left-three" />
              <span className="flora-leaf flora-left-four" />
              <span className="flora-leaf flora-right-one" />
              <span className="flora-leaf flora-right-two" />
              <span className="flora-leaf flora-right-three" />
              <span className="flora-leaf flora-right-four" />
            </div>
            <section className="subscription-hero">
              <div className="subscription-hero-flora" aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
              </div>
              <div className="subscription-hero-top">
                <nav className="subscription-breadcrumb" aria-label="Breadcrumb">
                  <span>Langganan</span>
                  <ChevronRight size={14} />
                  <strong>Paket Langganan</strong>
                </nav>
                <div className="subscription-hero-actions">
                  <button
                    type="button"
                    className="action-icon cart-trigger"
                    onClick={() => setIsCartOpen(true)}
                    aria-label={`Buka keranjang, ${cartCount} item`}
                    aria-expanded={isCartOpen}
                  >
                    <ShoppingCart size={17} />
                    {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
                  </button>
                  <button
                    type="button"
                    className="user-pill"
                    onClick={() => setActiveTab("profile")}
                    aria-label="Buka pengaturan profil gizi dan kesehatan"
                  >
                    <div className="user-avatar">
                      {profilePhoto ? (
                        <Image
                          src={profilePhoto}
                          alt={`Foto profil ${nutritionProfile.fullName}`}
                          width={30}
                          height={30}
                          unoptimized
                        />
                      ) : (
                        nutritionProfile.fullName.trim().charAt(0).toUpperCase() || "?"
                      )}
                    </div>
                    <span className="user-pill-copy">
                      <span className="user-name">{nutritionProfile.fullName || "Profil Karyawan"}</span>
                      <span className="user-division">{nutritionProfile.division}</span>
                    </span>
                  </button>
                </div>
              </div>
              <div className="subscription-hero-body">
                <div className="subscription-hero-copy">
                  <h2>Paket Langganan FitBite</h2>
                  <p>Atur paket langganan sesuai kebutuhan si kecil,<br />dengan menu sehat dan bergizi setiap hari!</p>
                  <div className="subscription-highlights">
                    <span><ShieldCheck size={17} /> Bahan Berkualitas</span>
                    <span><Leaf size={17} /> Menu Sehat &amp; Bergizi</span>
                    <span><Heart size={17} /> Fleksibel &amp; Mudah</span>
                  </div>
                </div>
                <div className="subscription-hero-art">
                  <Image
                    src="/images/subscription-chef-cat.png"
                    alt="Fibi si kucing membawa hidangan sehat"
                    width={220}
                    height={220}
                    priority
                  />
                  <div className="subscription-cat-message">
                    Pilih menu favoritmu,<br />selalu sehat setiap hari! <Heart size={12} />
                  </div>
                </div>
              </div>
            </section>

            <div className="subscription-layout">
              <div className="subscription-builder">
                <section className="subscription-builder-card" id="subscription-setup">
                  <div className="subscription-card-title">
                    <span className="subscription-step-number">1</span>
                    <div>
                      <h3>Pilih Paket Langganan</h3>
                      <p>Kamu bisa memilih paket preset atau membuat paket sendiri sesuai kebutuhan!</p>
                    </div>
                  </div>

                  <div className="subscription-mode-tabs" role="tablist" aria-label="Jenis paket">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={subscriptionMode === "preset"}
                      className={subscriptionMode === "preset" ? "active" : ""}
                      onClick={() => setSubscriptionMode("preset")}
                    >
                      <Star size={13} fill="currentColor" /> Paket Preset
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={subscriptionMode === "custom"}
                      className={subscriptionMode === "custom" ? "active" : ""}
                      onClick={() => setSubscriptionMode("custom")}
                    >
                      <Sparkles size={13} /> Paket Kustom
                    </button>
                  </div>

                  {subscriptionMode === "preset" ? (
                    <div className="subscription-preset-grid">
                      {subscriptionPlans.map((plan) => {
                        const selected = selectedSubscriptionPlanId === plan.id;
                        return (
                          <article
                            key={plan.id}
                            className={`subscription-plan-option${selected ? " selected" : ""}`}
                          >
                            {plan.badge && <span className="subscription-plan-popular">{plan.badge}</span>}
                            <h4 className="subscription-plan-name">{plan.name}</h4>
                            <span className="subscription-plan-days">{plan.workDays}</span>
                            <span className="subscription-plan-image">
                              <Image src={plan.image} alt={`Menu ${plan.name}`} fill sizes="(max-width: 760px) 140px, 220px" />
                            </span>
                            <strong className="subscription-plan-price">{plan.price}<small>/bulan</small></strong>
                            <ul className="subscription-plan-benefits">
                              {plan.benefits.map((benefit) => (
                                <li key={benefit}><CheckCircle2 size={16} /> {benefit}</li>
                              ))}
                            </ul>
                            <button
                              type="button"
                              className={`subscription-plan-select${selected ? " selected" : ""}`}
                              aria-pressed={selected}
                              onClick={() => {
                                setSelectedSubscriptionPlanId(plan.id);
                                setSubscriptionDays(plan.id === "premium" ? subscriptionWeekdays : subscriptionWeekdays.slice(0, 5));
                              }}
                            >
                              {selected && <CheckCircle2 size={14} />} Pilih Paket
                            </button>
                          </article>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="subscription-custom-fields">
                      <div className="subscription-custom-intro">
                        <div className="subscription-custom-icon"><Sparkles size={18} /></div>
                        <div>
                          <strong>Atur jadwal makanmu sendiri</strong>
                          <span>Pilih hari pengantaran dan lama berlangganan.</span>
                        </div>
                      </div>
                      <div className="subscription-field-heading">
                        <strong>Hari pengantaran</strong>
                        <span>{subscriptionDays.length} hari dipilih</span>
                      </div>
                      <div className="subscription-day-options">
                        {subscriptionWeekdays.map((day) => {
                          const selected = subscriptionDays.includes(day);
                          return (
                            <button
                              type="button"
                              key={day}
                              className={selected ? "selected" : ""}
                              aria-pressed={selected}
                              onClick={() => setSubscriptionDays((current) => (
                                selected
                                  ? current.filter((value) => value !== day)
                                  : subscriptionWeekdays.filter((value) => current.includes(value) || value === day)
                              ))}
                            >
                              {selected && <Check size={13} />}
                              {day.slice(0, 3)}
                            </button>
                          );
                        })}
                      </div>
                      <label className="subscription-duration-field">
                        <span>Durasi langganan</span>
                        <select value={subscriptionDuration} onChange={(event) => setSubscriptionDuration(event.target.value)}>
                          <option value="1">1 bulan</option>
                          <option value="2">2 bulan</option>
                          <option value="3">3 bulan</option>
                        </select>
                      </label>
                    </div>
                  )}
                </section>

                <section className="subscription-builder-card subscription-menu-picker" id="subscription-menus">
                  <div className="subscription-menu-step-header">
                    <div className="subscription-card-title">
                      <span className="subscription-step-number">2</span>
                      <div>
                        <h3>Atur Menu Favoritmu</h3>
                        <p>Pilih menu yang ingin kamu terima dalam paket langganan ini.</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="subscription-select-all"
                      aria-pressed={allVisibleSubscriptionMenusSelected}
                      onClick={() => setSubscriptionMenuIds((current) => (
                        allVisibleSubscriptionMenusSelected
                          ? current.filter((id) => !subscriptionMenuOptions.some((item) => item.id === id))
                          : [...new Set([...current, ...subscriptionMenuOptions.map((item) => item.id)])]
                      ))}
                    >
                      Pilih Semua <span>{allVisibleSubscriptionMenusSelected && <Check size={11} />}</span>
                    </button>
                  </div>
                  <div className="subscription-menu-grid">
                    {subscriptionMenuOptions.map((item) => {
                      const selected = subscriptionMenuIds.includes(item.id);
                      return (
                        <button
                          type="button"
                          className={`subscription-menu-choice${selected ? " selected" : ""}`}
                          key={item.id}
                          aria-pressed={selected}
                          onClick={() => setSubscriptionMenuIds((current) => (
                            selected ? current.filter((id) => id !== item.id) : [...current, item.id]
                          ))}
                        >
                          <span className="subscription-menu-photo">
                            <Image src={item.image} alt="" fill sizes="(max-width: 680px) 42vw, 150px" />
                            <span className="subscription-menu-check"><Check size={13} /></span>
                          </span>
                          <span className="subscription-menu-name">{item.name}</span>
                          <span className="subscription-menu-price">{item.price}</span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      className="subscription-add-menu"
                      onClick={() => setShowAllSubscriptionMenus((current) => !current)}
                    >
                      <span><Plus size={20} /></span>
                      {showAllSubscriptionMenus ? "Tampilkan lebih sedikit" : "Tambah Menu Lainnya"}
                    </button>
                  </div>
                </section>
              </div>

              <aside className="subscription-summary-card" aria-label="Ringkasan paket">
                <div className="subscription-summary-heading">
                  <span className="subscription-summary-icon"><ClipboardList size={19} /></span>
                  <h3>Ringkasan Paket</h3>
                </div>

                <div className="subscription-summary-plan">
                  <span className="subscription-summary-plan-icon"><CalendarDays size={25} /></span>
                  <div>
                    <strong>{selectedSubscriptionPlan.name}</strong>
                    <small>
                      {subscriptionMode === "custom"
                        ? "Pilih menu dan atur jadwal sesuai kebutuhan"
                        : selectedSubscriptionPlan.workDays}
                    </small>
                  </div>
                  <button type="button" onClick={() => {
                    setSubscriptionMode(subscriptionMode === "custom" ? "preset" : "custom");
                    document.getElementById("subscription-setup")?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}>Ubah</button>
                </div>

                <div className="subscription-summary-section">
                  <strong className="subscription-summary-menu-heading">
                    Menu yang Dipilih ({selectedSubscriptionMenus.length})
                  </strong>
                  {selectedSubscriptionMenus.length ? (
                    <div className="subscription-summary-menu-tiles">
                      {selectedSubscriptionMenus.slice(0, 3).map((item) => (
                        <div className="subscription-summary-menu-tile" key={item.id}>
                          <span className="subscription-summary-menu-photo">
                            <Image src={item.image} alt="" fill sizes="38px" />
                          </span>
                          <span className="subscription-summary-menu-name">{item.name}</span>
                        </div>
                      ))}
                      {selectedSubscriptionMenus.length > 3 && (
                        <div className="subscription-summary-menu-more">+{selectedSubscriptionMenus.length - 3} menu</div>
                      )}
                      <button
                        type="button"
                        className="subscription-summary-add-menu"
                        onClick={() => {
                          setShowAllSubscriptionMenus(true);
                          document.getElementById("subscription-menus")?.scrollIntoView({ behavior: "smooth", block: "start" });
                        }}
                      >
                        <span><Plus size={19} /></span>
                        Tambah<br />Menu
                      </button>
                    </div>
                  ) : (
                    <div className="subscription-summary-menu-tiles">
                      <p className="subscription-summary-empty">Pilih menu favoritmu.</p>
                      <button
                        type="button"
                        className="subscription-summary-add-menu"
                        onClick={() => {
                          setShowAllSubscriptionMenus(true);
                          document.getElementById("subscription-menus")?.scrollIntoView({ behavior: "smooth", block: "start" });
                        }}
                      >
                        <span><Plus size={19} /></span>
                        Tambah<br />Menu
                      </button>
                    </div>
                  )}
                </div>

                <div className="subscription-summary-detail">
                  <span className="subscription-summary-detail-icon"><CalendarDays size={18} /></span>
                  <span className="subscription-summary-detail-copy">
                    <span>Jadwal Pengiriman</span>
                    <strong>
                      {subscriptionDays.length === 5 && subscriptionDays.every((day, index) => day === subscriptionWeekdays[index])
                        ? "Senin - Jumat"
                        : subscriptionDays.length
                          ? subscriptionDays.join(", ")
                          : "Belum dipilih"}
                    </strong>
                  </span>
                  <button type="button" onClick={() => {
                    setSubscriptionMode("custom");
                    document.getElementById("subscription-setup")?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}>Ubah</button>
                </div>
                <div className="subscription-summary-detail">
                  <span className="subscription-summary-detail-icon"><Clock3 size={18} /></span>
                  <span className="subscription-summary-detail-copy">
                    <span>Durasi Langganan</span>
                    <strong>{subscriptionDuration} Bulan</strong>
                  </span>
                  <button type="button" onClick={() => {
                    setSubscriptionMode("custom");
                    document.getElementById("subscription-setup")?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}>Ubah</button>
                </div>

                <div className="subscription-summary-total">
                  <span>Total Harga</span>
                  <strong>
                    {selectedSubscriptionPlan.price}
                    <small>{subscriptionMode === "custom" ? "total" : "/bulan"}</small>
                  </strong>
                </div>
                <button
                  type="button"
                  className="subscription-order-button"
                  disabled={!selectedSubscriptionPlan.id || !subscriptionDays.length || !subscriptionMenuIds.length || isSubscriptionSubmitting}
                  onClick={openSubscriptionPaymentModal}
                >
                  Langganan Sekarang <ArrowRight size={16} />
                </button>
                {activeSubscription && (
                  <p className="subscription-active-note"><CheckCircle2 size={14} /> {activeSubscription.plan.name} aktif sejak {activeSubscription.activatedAt}</p>
                )}
              </aside>
            </div>

            <section className="subscription-delivery-bar" aria-label="Informasi pengantaran">
              <div><Truck size={18} /><strong>Pengiriman Tepat Waktu</strong></div>
              <div><ShieldCheck size={18} /><strong>Bisa Berhenti Kapan Saja</strong></div>
              <div><Headset size={18} /><strong>Tim Kami Siap Membantu</strong></div>
            </section>

            <div className="subscription-history-footer">
              {subscriptionHistory.length > 0 && (
                <details open={subscriptionHistory.some((record) =>
                  record.paymentStatus === "Menunggu Pembayaran"
                  || record.paymentStatus === "Menunggu Verifikasi"
                  || record.paymentStatus === "Ditolak"
                )}>
                  <summary>Riwayat langganan ({subscriptionHistory.length})</summary>
                  <ul>
                    {subscriptionHistory.map((record) => (
                      <li key={record.id}>
                        <span>
                          <strong>{record.plan.name}</strong>
                          <small>{record.activatedAt} · Total {record.totalPrice}</small>
                          <small>
                            {record.paymentMethod === "cash" ? "Tunai" : "Transfer bank"}
                            {record.paymentMethod === "bank_transfer" ? " · Minta rekening ke operator" : ""}
                          </small>
                        </span>
                        <span className="subscription-history-payment">
                          <strong>{record.paymentStatus}</strong>
                          {record.paymentStatus === "Menunggu Pembayaran" || record.paymentStatus === "Ditolak" ? (
                            <>
                              {record.paymentStatus === "Ditolak" && record.paymentReviewNote && (
                                <small>Catatan operator: {record.paymentReviewNote}</small>
                              )}
                              <label className="subscription-proof-upload">
                                {uploadingPaymentProofId === record.id
                                  ? "Mengunggah..."
                                  : record.paymentMethod === "cash" ? "Unggah foto struk/bukti" : "Unggah bukti transfer"}
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp"
                                  disabled={uploadingPaymentProofId === record.id}
                                  onChange={(event) => void uploadSubscriptionPaymentProof(record, event)}
                                />
                              </label>
                            </>
                          ) : record.paymentStatus === "Menunggu Verifikasi" ? (
                            <small>Menunggu persetujuan operator</small>
                          ) : (
                            <small>Langganan {record.status}</small>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          </div>
        );
      case "orders":
        return (
          <div className="orders-list">
            {orderHistory.map((order) => {
              const submittedReview = submittedReviews.find((review) => review.orderCode === order.code);
              const isReviewOpen = activeReviewOrderCode === order.code;
              const reviewMessageId = `review-message-${order.code.slice(1)}`;

              return (
                <div className="order-card" key={order.code}>
                  <div className="order-main">
                    <div className="order-meta-left">
                      <div className="order-title">Pesanan <strong>{order.code}</strong></div>
                      <span className="status-badge neutral">{order.status}</span>
                    </div>
                    <div className="order-date">{order.date}</div>
                  </div>

                  <div className="order-items">
                    {order.items.map((item) => (
                      <div className="order-item-row" key={`${order.code}-${item.label}`}>
                        <span>{item.label}</span>
                        <strong>{item.price}</strong>
                      </div>
                    ))}
                  </div>

                  <div className="order-footer">
                    <div className="total-price">{order.total}</div>
                    <div className="state-steps">
                      {getOrderStepStates(order.status).map((state, index) => (
                        <span key={`${state.name}-${index}`} className={state.active ? "state active" : "state"}>
                          {state.active ? <Check size={12} /> : <Clock3 size={12} />} {state.name}
                        </span>
                      ))}
                    </div>
                    {order.status === "Selesai" && (
                      <div className="order-actions">
                        {!submittedReview && (
                          <button
                            type="button"
                            className="review-order-button"
                            aria-expanded={isReviewOpen}
                            aria-controls={reviewMessageId}
                            onClick={() => {
                              if (isReviewOpen) {
                                setActiveReviewOrderCode(null);
                              } else {
                                setActiveReviewOrderCode(order.code);
                              }
                              resetReviewDraft();
                            }}
                          >
                            <Star size={14} /> {isReviewOpen ? "Tutup Ulasan" : "Beri Ulasan"}
                          </button>
                        )}
                        <button
                          type="button"
                          className="reorder-button"
                          onClick={() => reorderOrder(order)}
                          aria-label={`Pesan lagi pesanan ${order.code}`}
                        >
                          <ShoppingBasket size={14} /> Pesan Lagi
                        </button>
                      </div>
                    )}
                  </div>

                  {submittedReview && (
                    <article className="review-item order-review-submission">
                      <div className="review-item-head">
                        <span className="review-tag">Ulasan Pesanan</span>
                        <div className="review-stars" aria-label={`Penilaian ${submittedReview.rating} dari 5`}>
                          {"★".repeat(submittedReview.rating)}
                        </div>
                        <span className="review-date">{submittedReview.sentAt}</span>
                      </div>
                      <p className="review-order-items">Menu: {submittedReview.items.join(", ")}</p>
                      <p>{submittedReview.message}</p>
                      {submittedReview.reply && (
                        <div className="review-kitchen-reply">
                          <strong>Balasan dari Dapur</strong>
                          <p>{submittedReview.reply}</p>
                        </div>
                      )}
                      {submittedReview.photoUrl && (
                        <Image
                          className="review-submitted-photo"
                          src={submittedReview.photoUrl}
                          alt={`Foto makanan pesanan ${submittedReview.orderCode}`}
                          width={240}
                          height={180}
                          unoptimized
                        />
                      )}
                    </article>
                  )}

                  {isReviewOpen && !submittedReview && (
                    <form
                      id={reviewMessageId}
                      className="review-form-card order-review-form"
                      onSubmit={(event) => submitOrderReview(event, order)}
                    >
                      <div className="review-card-header">
                        <div className="review-label-wrap">
                          <span className="review-icon">✦</span>
                          <h3>Ulasan Pesanan {order.code}</h3>
                        </div>
                        <p className="review-header-note">
                          Menu: {order.items.map((item) => item.label).join(", ")}
                        </p>
                      </div>

                      <div className="field-block">
                        <label>Penilaian makanan</label>
                        <div className="star-row" role="group" aria-label="Pilih penilaian bintang">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              type="button"
                              key={star}
                              className={star <= reviewRating ? "star filled" : "star"}
                              aria-label={`Beri ${star} dari 5 bintang`}
                              aria-pressed={reviewRating === star}
                              onClick={() => setReviewRating(star)}
                            >
                              ★
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="field-block">
                        <label htmlFor={`${reviewMessageId}-text`}>
                          Ceritakan pengalamanmu <span className="review-required">*</span>
                        </label>
                        <textarea
                          id={`${reviewMessageId}-text`}
                          value={reviewText}
                          onChange={(event) => setReviewText(event.target.value)}
                          placeholder="Bagaimana rasa dan kualitas makanan dari pesanan ini?"
                          minLength={3}
                          maxLength={1000}
                          required
                        />
                      </div>

                      <div className="field-block">
                        <span className="review-photo-label">Foto makanan <span>(opsional)</span></span>
                        <input
                          ref={reviewPhotoInputRef}
                          className="review-file-input"
                          type="file"
                          accept="image/*"
                          aria-label={`Pilih foto makanan pesanan ${order.code}`}
                          onChange={handleReviewPhotoChange}
                        />
                        <button
                          type="button"
                          className="review-upload-button"
                          onClick={() => reviewPhotoInputRef.current?.click()}
                        >
                          <ImagePlus size={16} /> Tambah foto
                        </button>
                        <span className="review-photo-hint">Format gambar apa pun, maksimal 5 MB.</span>

                        {reviewPhoto && (
                          <div className="review-photo-preview">
                            <Image
                              src={reviewPhoto.previewUrl}
                              alt="Pratinjau foto makanan yang dilampirkan"
                              width={144}
                              height={108}
                              unoptimized
                            />
                            <div className="review-photo-info">
                              <strong>{reviewPhoto.file.name}</strong>
                              <span>{Math.max(1, Math.round(reviewPhoto.file.size / 1024))} KB</span>
                            </div>
                            <button
                              type="button"
                              className="review-photo-remove"
                              aria-label="Hapus foto terlampir"
                              onClick={removeReviewPhoto}
                            >
                              <X size={16} />
                            </button>
                          </div>
                        )}
                      </div>

                      {reviewRating === 0 && (
                        <p className="review-form-hint">Pilih bintang untuk mengirim ulasan.</p>
                      )}
                      <div className="order-review-form-actions">
                        <button
                          type="button"
                          className="review-cancel-button"
                          onClick={() => {
                            setActiveReviewOrderCode(null);
                            resetReviewDraft();
                          }}
                        >
                          Batal
                        </button>
                        <button type="submit" className="submit-button review-submit" disabled={!isReviewFormValid}>
                          <Send size={15} /> Kirim Ulasan
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        );
      case "profile":
        return (
          <div className="profile-settings-layout">
            <div className="profile-settings-panel">
              <div className="profile-settings-heading">
                <span className="profile-settings-heading-icon"><UserRound size={21} aria-hidden="true" /></span>
                <div>
                  <h2>Informasi Profil</h2>
                  <p>Perbarui data diri dan preferensi makanmu agar rekomendasi Fibi lebih sesuai.</p>
                </div>
              </div>

              <div className="profile-grid two-col">
              <div className="input-group">
                <label htmlFor="profile-name">Nama Lengkap</label>
                <input
                  id="profile-name"
                  type="text"
                  value={nutritionProfile.fullName}
                  onChange={(event) => setNutritionProfile((profile) => ({ ...profile, fullName: event.target.value }))}
                />
                </div>

              <div className="input-group">
                <label htmlFor="profile-division">Divisi Perusahaan</label>
                <div className="select-box">
                  <select
                    id="profile-division"
                    value={nutritionProfile.division}
                    onChange={(event) => setNutritionProfile((profile) => ({ ...profile, division: event.target.value }))}
                  >
                    <option value="Software Engineering">Software Engineering</option>
                    <option value="product">Product</option>
                    <option value="marketing">Marketing</option>
                    <option value="operations">Operations</option>
                    <option value="other">Lainnya</option>
                  </select>
                </div>
              </div>
            </div>

              <div className="input-group full-width">
              <label htmlFor="profile-location">Lokasi Meja Kantor (Pengiriman Catering)</label>
              <input
                id="profile-location"
                type="text"
                value={nutritionProfile.deliveryLocation}
                onChange={(event) => setNutritionProfile((profile) => ({ ...profile, deliveryLocation: event.target.value }))}
              />
              </div>

              <div className="section-block">
              <h3>Target Diet Utama <span className="profile-optional">(opsional, pilih satu atau kosongkan)</span></h3>
              <div className="chip-grid three-col">
                {dietTargets.map((target) => (
                  <button
                    key={target}
                    type="button"
                    className={nutritionProfile.dietTarget === target ? "choice-pill active" : "choice-pill"}
                    aria-pressed={nutritionProfile.dietTarget === target}
                    onClick={() => toggleDietTarget(target)}
                  >
                    {nutritionProfile.dietTarget === target ? "✓ " : "+ "}{target}
                  </button>
                ))}
                </div>
            </div>

              <div className="section-block">
              <h3>Daftar Alergi Makanan <span className="profile-optional">(opsional, Fibi akan menyaring alergen yang tercatat)</span></h3>
              <div className="chip-grid allergy-grid">
                {commonAllergies.map((allergy) => {
                  const isSelected = nutritionProfile.allergies.some((item) => item.toLowerCase() === allergy.toLowerCase());
                  return (
                    <button
                      key={allergy}
                      type="button"
                      className={`choice-pill danger${isSelected ? " active" : ""}`}
                      aria-pressed={isSelected}
                      onClick={() => toggleProfileValue("allergies", allergy)}
                    >
                      {isSelected ? "✓ " : "+ "}{allergy}
                    </button>
                  );
                })}
                {nutritionProfile.allergies
                  .filter((allergy) => !commonAllergies.some((common) => common.toLowerCase() === allergy.toLowerCase()))
                  .map((allergy) => (
                    <button
                      key={allergy}
                      type="button"
                      className="choice-pill danger active"
                      aria-pressed="true"
                      onClick={() => toggleProfileValue("allergies", allergy)}
                    >
                      ✓ {allergy}
                    </button>
                  ))}
                </div>
              <div className="profile-add-row">
                <input
                  aria-label="Alergi lainnya"
                  placeholder="Tulis alergi lainnya"
                  value={newAllergy}
                  onChange={(event) => setNewAllergy(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addProfileValue("allergies", newAllergy);
                    }
                  }}
                  maxLength={60}
                />
                <button type="button" onClick={() => addProfileValue("allergies", newAllergy)} disabled={!newAllergy.trim()}>
                  <Plus size={15} /> Tambah Alergi
                </button>
              </div>
            </div>

              <div className="section-block">
              <h3>Kondisi Kesehatan / Riwayat Medis <span className="profile-optional">(opsional)</span></h3>
              <div className="chip-grid health-grid">
                {commonHealthConditions.map((condition) => {
                  const isSelected = nutritionProfile.healthConditions.some((item) => item.toLowerCase() === condition.toLowerCase());
                  return (
                    <button
                      key={condition}
                      type="button"
                      className={`choice-pill warning${isSelected ? " active" : ""}`}
                      aria-pressed={isSelected}
                      onClick={() => toggleProfileValue("healthConditions", condition)}
                    >
                      {isSelected ? "✓ " : "+ "}{condition}
                    </button>
                  );
                })}
                {nutritionProfile.healthConditions
                  .filter((condition) => !commonHealthConditions.some((common) => common.toLowerCase() === condition.toLowerCase()))
                  .map((condition) => (
                    <button
                      key={condition}
                      type="button"
                      className="choice-pill warning active"
                      aria-pressed="true"
                      onClick={() => toggleProfileValue("healthConditions", condition)}
                    >
                      ✓ {condition}
                    </button>
                  ))}
                </div>
              <div className="profile-add-row">
                <input
                  aria-label="Riwayat medis lainnya"
                  placeholder="Tulis kondisi atau riwayat medis lainnya"
                  value={newHealthCondition}
                  onChange={(event) => setNewHealthCondition(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addProfileValue("healthConditions", newHealthCondition);
                    }
                  }}
                  maxLength={60}
                />
                <button
                  type="button"
                  onClick={() => addProfileValue("healthConditions", newHealthCondition)}
                  disabled={!newHealthCondition.trim()}
                >
                  <Plus size={15} /> Tambah Kondisi
                </button>
              </div>
            </div>

              <p className="profile-ai-note">
                Fibi menyaring berdasarkan alergen dan informasi gizi menu yang tersedia. Rekomendasi ini bukan pengganti saran tenaga kesehatan.
              </p>
              <button type="button" className="save-profile-button" onClick={saveNutritionProfile}>
                Simpan &amp; Lihat Rekomendasi Fibi AI
              </button>
            </div>

            <aside className="profile-photo-card">
              <div className="profile-photo-preview">
                {profilePhoto ? (
                  <Image
                    src={profilePhoto}
                    alt={`Foto profil ${nutritionProfile.fullName}`}
                    width={160}
                    height={160}
                    unoptimized
                  />
                ) : (
                  <Image
                    className="profile-fibi-avatar"
                    src="/images/fibi-cat-ai.png"
                    alt="Fibi sebagai foto profil contoh"
                    width={160}
                    height={160}
                  />
                )}
                <label className="profile-photo-edit" htmlFor="profile-photo-input" aria-label="Ubah foto profil">
                  <ImagePlus size={14} />
                </label>
              </div>
              <div className="profile-photo-copy">
                <h3>Foto Profil</h3>
                <p>Unggah foto untuk ditampilkan pada avatar profilmu.</p>
                <input
                  ref={profilePhotoInputRef}
                  id="profile-photo-input"
                  className="profile-photo-input"
                  type="file"
                  accept="image/*"
                  aria-label="Pilih foto profil"
                  onChange={handleProfilePhotoChange}
                />
                <label className="profile-photo-upload" htmlFor="profile-photo-input">
                  <ImagePlus size={16} /> Unggah Foto
                </label>
                {profilePhoto && (
                  <button type="button" className="profile-photo-remove" onClick={removeProfilePhoto}>
                    Hapus Foto
                  </button>
                )}
                <span className="profile-photo-hint">Format gambar, maksimal 2 MB. Klik Simpan Profil untuk menerapkan.</span>
              </div>
            </aside>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <main className={activeTab === "subscription" ? "fitbite-dashboard-page subscription-dashboard" : activeTab === "nutrition" ? "fitbite-dashboard-page nutrition-report-dashboard" : activeTab === "profile" ? "fitbite-dashboard-page profile-dashboard" : activeTab === "orders" ? "fitbite-dashboard-page orders-dashboard" : activeTab === "request" ? "fitbite-dashboard-page request-dashboard" : activeTab === "menu" ? "fitbite-dashboard-page menu-dashboard" : activeTab === "beranda" ? "fitbite-dashboard-page home-dashboard" : "fitbite-dashboard-page"}>
      <aside className="dashboard-sidebar">
        <div className="sidebar-brand">
          <Image src="/images/fitbite-green-leaf-logo-new.png" alt="FitBite" width={2048} height={768} priority />
        </div>

        <div className="sidebar-label">PORTAL KARYAWAN</div>

        <nav className="sidebar-nav" aria-label="Menu portal karyawan">
          {navItems.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              className={activeTab === id ? "nav-item active" : "nav-item"}
              onClick={() => setActiveTab(id)}
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-health-tip">
          <strong>Sehat hari ini,<br />Produktif esok!</strong>
          <Leaf size={38} aria-hidden="true" />
        </div>

        <button type="button" className="logout-button" onClick={logOut}>
          <LogOut size={18} />
          <span>Keluar</span>
        </button>
      </aside>

      <section className="dashboard-content">
        <header className={activeTab === "beranda" ? "dashboard-header dashboard-home-header" : activeTab === "subscription" ? "dashboard-header subscription-dashboard-header" : activeTab === "orders" ? "dashboard-header orders-dashboard-header" : activeTab === "nutrition" ? "dashboard-header nutrition-report-header" : "dashboard-header"}>
          {activeTab === "beranda" ? (
            <>
              <div className="employee-welcome">
                <div className="employee-welcome-avatar">
                  {profilePhoto ? (
                    <Image
                      src={profilePhoto}
                      alt={`Foto profil ${nutritionProfile.fullName}`}
                      width={48}
                      height={48}
                      unoptimized
                    />
                  ) : (
                    nutritionProfile.fullName.trim().charAt(0).toUpperCase() || "?"
                  )}
                </div>
                <div>
                  <h1>Halo, {nutritionProfile.fullName}! <span aria-hidden="true">👋</span></h1>
                  <p>Semoga harimu sehat dan penuh energi! 💚</p>
                </div>
              </div>
              <div className="dashboard-home-actions">
                <button type="button" className="action-icon cart-trigger" onClick={() => setIsCartOpen(true)} aria-label={`Buka keranjang, ${cartCount} item`} aria-expanded={isCartOpen}>
                  <ShoppingCart size={17} />
                  {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
                </button>
                <div className="employee-date-pill"><CalendarDays size={15} /> {todayLabel || "Hari ini"} <ChevronRight size={13} /></div>
              </div>
            </>
          ) : (
            <>
              <div className={activeTab === "orders" ? "orders-header-title" : undefined}>
                <div>
                  <h1>{currentTitle}</h1>
                  <p>
                    {activeTab === "menu" && "Pilih menu dan masukkan ke keranjang"}
                    {activeTab === "request" && "Ajukan permintaan menu spesial"}
                    {activeTab === "subscription" && "Pilih paket makan sehat sesuai rutinitas kerjamu"}
                    {activeTab === "orders" && "Pantau status pesanan aktif dan riwayat"}
                    {activeTab === "nutrition" && "Pantau asupan harian dari menu yang kamu pesan"}
                    {activeTab === "profile" && "Kelola profil dan preferensi makan"}
                  </p>
                </div>
                {activeTab === "orders" && (
                  <Image
                    className="orders-header-mascot"
                    src="/images/evaluation-chef-cat-star.png"
                    alt="Kucing chef FitBite merayakan pesananmu"
                    width={220}
                    height={150}
                  />
                )}
              </div>

              <div className="header-actions">
                <button
                  type="button"
                  className="action-icon cart-trigger"
                  onClick={() => setIsCartOpen(true)}
                  aria-label={`Buka keranjang, ${cartCount} item`}
                  aria-expanded={isCartOpen}
                >
                  <ShoppingCart size={18} />
                  {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
                </button>
                <button
                  type="button"
                  className="user-pill"
                  onClick={() => setActiveTab("profile")}
                  aria-label="Buka pengaturan profil gizi dan kesehatan"
                >
                  <div className="user-avatar">
                    {profilePhoto ? (
                      <Image
                        src={profilePhoto}
                        alt={`Foto profil ${nutritionProfile.fullName}`}
                        width={30}
                        height={30}
                        unoptimized
                      />
                    ) : (
                      nutritionProfile.fullName.trim().charAt(0).toUpperCase() || "?"
                    )}
                  </div>
                  <span className="user-pill-copy">
                    <span className="user-name">{nutritionProfile.fullName || "Profil Karyawan"}</span>
                    <span className="user-division">{nutritionProfile.division}</span>
                  </span>
                </button>
              </div>
            </>
          )}
        </header>

        <div className={activeTab === "beranda" ? "content-panel dashboard-home-content" : "content-panel"}>
          {renderContent()}
        </div>
      </section>

      {notification && (
        <div className="cart-toast" role="status" aria-live="polite">
          <CheckCircle2 size={18} />
          <span>{notification}</span>
          <ShoppingCart size={16} />
        </div>
      )}

      {isSubscriptionPaymentModalOpen && (
        <div className="subscription-payment-modal-layer">
          <button
            type="button"
            className="subscription-payment-modal-backdrop"
            aria-label="Tutup pembayaran langganan"
            onClick={() => {
              setIsSubscriptionPaymentModalOpen(false);
              setCheckoutSubscriptionId(null);
            }}
          />
          <section
            className="subscription-payment-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="subscription-payment-modal-title"
          >
            <button
              type="button"
              className="subscription-payment-modal-close"
              aria-label="Tutup pembayaran langganan"
              onClick={() => {
                setIsSubscriptionPaymentModalOpen(false);
                setCheckoutSubscriptionId(null);
              }}
            >
              <X size={20} />
            </button>
            <div className="subscription-payment-modal-main">
              <div className="subscription-payment-modal-heading">
                <div>
                  <Image src="/images/logo-fitbite-leaf1.png" alt="FitBite" width={170} height={54} />
                  <h2 id="subscription-payment-modal-title">Pembayaran Langganan</h2>
                  <p>Selesaikan pembayaran untuk mengaktifkan paket sehatmu.</p>
                </div>
                <Image
                  className="subscription-payment-mascot"
                  src="/images/fitbite-payment-cat.png"
                  alt="Maskot FitBite membawa kartu pembayaran"
                  width={230}
                  height={205}
                />
              </div>

              <section className="subscription-payment-order-summary" aria-label="Ringkasan pesanan">
                <h3><ClipboardList size={19} /> Ringkasan Pesanan</h3>
                <div><span>Paket Langganan</span><strong>{selectedSubscriptionPlan.name}</strong></div>
                <div><span>Durasi</span><strong>{subscriptionDuration} Bulan</strong></div>
                <div><span>Menu Dipilih</span><strong>{subscriptionMenuIds.length} Menu</strong></div>
                <div className="subscription-payment-total">
                  <span>Total Pembayaran</span>
                  <strong>{formatPrice(subscriptionTotalPrice)}</strong>
                </div>
              </section>

              <fieldset className="subscription-payment-method">
                <legend><ShoppingBasket size={17} /> Pilih Metode Pembayaran</legend>
                {checkoutSubscription && (
                  <p className="subscription-payment-lock-note">
                    {checkoutSubscription.paymentStatus === "Menunggu Verifikasi"
                      ? "Bukti sudah terkirim. Metode terkunci sampai operator menyelesaikan verifikasi."
                      : "Permintaan sudah dibuat. Metode pembayaran untuk transaksi ini terkunci."}
                  </p>
                )}
                <label className={`${subscriptionPaymentMethod === "cash" ? "selected" : ""}${checkoutSubscription ? " locked" : ""}`}>
                  <input
                    type="radio"
                    name="subscription-payment-method"
                    value="cash"
                    checked={subscriptionPaymentMethod === "cash"}
                    disabled={Boolean(checkoutSubscription)}
                    onChange={() => setSubscriptionPaymentMethod("cash")}
                  />
                  <span><strong>Tunai (Cash)</strong><small>Bayar ke petugas FitBite dan unggah foto struk.</small></span>
                </label>
                <label className={`${subscriptionPaymentMethod === "bank_transfer" ? "selected" : ""}${checkoutSubscription ? " locked" : ""}`}>
                  <input
                    type="radio"
                    name="subscription-payment-method"
                    value="bank_transfer"
                    checked={subscriptionPaymentMethod === "bank_transfer"}
                    disabled={Boolean(checkoutSubscription)}
                    onChange={() => setSubscriptionPaymentMethod("bank_transfer")}
                  />
                  <span><strong>Transfer Bank</strong><small>Minta detail rekening resmi ke operator.</small></span>
                </label>
                {subscriptionPaymentMethod === "bank_transfer" && (
                  <div className="subscription-bank-options">
                    <strong>Pilihan bank transfer</strong>
                    <div aria-label="BCA, BNI, Mandiri, BRI, dan BSI">
                      <button
                        type="button"
                        className={`subscription-bank-bca${selectedTransferBank === "BCA" ? " selected" : ""}`}
                        aria-pressed={selectedTransferBank === "BCA"}
                        disabled={Boolean(checkoutSubscription)}
                        onClick={() => setSelectedTransferBank("BCA")}
                      >BCA</button>
                      <button
                        type="button"
                        className={`subscription-bank-bni${selectedTransferBank === "BNI" ? " selected" : ""}`}
                        aria-pressed={selectedTransferBank === "BNI"}
                        disabled={Boolean(checkoutSubscription)}
                        onClick={() => setSelectedTransferBank("BNI")}
                      >BNI</button>
                      <button
                        type="button"
                        className={`subscription-bank-mandiri${selectedTransferBank === "Mandiri" ? " selected" : ""}`}
                        aria-pressed={selectedTransferBank === "Mandiri"}
                        disabled={Boolean(checkoutSubscription)}
                        onClick={() => setSelectedTransferBank("Mandiri")}
                      >mandiri</button>
                      <button
                        type="button"
                        className={`subscription-bank-bri${selectedTransferBank === "BRI" ? " selected" : ""}`}
                        aria-pressed={selectedTransferBank === "BRI"}
                        disabled={Boolean(checkoutSubscription)}
                        onClick={() => setSelectedTransferBank("BRI")}
                      >BRI</button>
                      <button
                        type="button"
                        className={`subscription-bank-bsi${selectedTransferBank === "BSI" ? " selected" : ""}`}
                        aria-pressed={selectedTransferBank === "BSI"}
                        disabled={Boolean(checkoutSubscription)}
                        onClick={() => setSelectedTransferBank("BSI")}
                      >BSI</button>
                    </div>
                    <small>
                      {selectedTransferBank
                        ? `${selectedTransferBank} dipilih. Minta rekening tujuan resmi ke operator.`
                        : "Pilih bank yang akan kamu gunakan, lalu minta rekening tujuan resmi ke operator."}
                    </small>
                  </div>
                )}
                <div className="subscription-wallet-option" aria-disabled="true">
                  <div>
                    <strong>E-Wallet &amp; QRIS</strong>
                    <span>Belum aktif</span>
                  </div>
                  <div className="subscription-wallet-brands" aria-label="DANA, OVO, GoPay, ShopeePay, QRIS">
                    <span>DANA</span><span>OVO</span><span>GoPay</span><span>ShopeePay</span><span>QRIS</span>
                  </div>
                  <small>Metode ini aktif setelah payment gateway dikonfigurasi.</small>
                </div>
              </fieldset>

              {!checkoutSubscription && (
                <button
                  type="button"
                  className="subscription-order-button"
                  disabled={!selectedSubscriptionPlan.id || !subscriptionDays.length || !subscriptionMenuIds.length || isSubscriptionSubmitting}
                  onClick={() => void activateSubscription(selectedSubscriptionPlan)}
                >
                  {isSubscriptionSubmitting ? "Menyimpan..." : "Buat Permintaan Langganan"} <ArrowRight size={17} />
                </button>
              )}
            </div>

            <aside className="subscription-payment-modal-instructions">
              <div className="subscription-payment-instruction-heading">
                <ShieldCheck size={22} />
                <div>
                  <h3>{subscriptionPaymentMethod === "cash" ? "Instruksi Pembayaran Tunai" : "Instruksi Transfer Bank"}</h3>
                  <p>Langganan aktif setelah bukti disetujui operator.</p>
                </div>
              </div>
              {subscriptionPaymentMethod === "cash" ? (
                <ol>
                  <li><span>1</span>Bayar langsung kepada petugas FitBite.</li>
                  <li><span>2</span>Minta dan simpan foto struk pembayaran.</li>
                  <li><span>3</span>Unggah foto struk untuk diverifikasi operator.</li>
                </ol>
              ) : (
                <ol>
                  <li>
                    <span>1</span>
                    <div>
                      Hubungi operator untuk meminta rekening resmi FitBite
                      {selectedTransferBank ? ` melalui ${selectedTransferBank}` : ""}.
                    </div>
                  </li>
                  <li><span>2</span><div>Transfer sesuai total pembayaran: <strong>{formatPrice(subscriptionTotalPrice)}</strong>.</div></li>
                  <li><span>3</span>Simpan bukti transfer lalu unggah untuk diverifikasi.</li>
                </ol>
              )}
              {!checkoutSubscription ? (
                <p className="subscription-payment-modal-note">
                  Permintaan langganan belum mengaktifkan paket. Jangan transfer ke rekening sebelum mendapat detail resmi dari operator.
                </p>
              ) : (
                <div className="subscription-payment-upload">
                  <h3><ImagePlus size={19} /> Unggah Bukti Pembayaran</h3>
                  {checkoutSubscription.paymentStatus === "Menunggu Verifikasi" ? (
                    <p className="subscription-payment-upload-status">Bukti terkirim. Menunggu verifikasi operator.</p>
                  ) : checkoutSubscription.paymentStatus === "Lunas" ? (
                    <p className="subscription-payment-upload-status">Pembayaran lunas. Langgananmu sudah aktif.</p>
                  ) : (
                    <>
                      {checkoutSubscription.paymentStatus === "Ditolak" && checkoutSubscription.paymentReviewNote && (
                        <p className="subscription-payment-rejection-note">Catatan operator: {checkoutSubscription.paymentReviewNote}</p>
                      )}
                      <label className="subscription-payment-upload-dropzone">
                        <ImagePlus size={30} />
                        <strong>{uploadingPaymentProofId === checkoutSubscription.id ? "Mengunggah..." : "Pilih foto struk / bukti transfer"}</strong>
                        <small>JPG, PNG, atau WebP · Maksimal 5 MB</small>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          disabled={uploadingPaymentProofId === checkoutSubscription.id}
                          onChange={(event) => void uploadSubscriptionPaymentProof(checkoutSubscription, event)}
                        />
                      </label>
                    </>
                  )}
                  <p className="subscription-payment-modal-note">Pastikan bukti terlihat jelas agar mudah diverifikasi oleh tim kami.</p>
                </div>
              )}
              <div className="subscription-payment-coming-soon">
                <button type="button" disabled aria-disabled="true">
                  Lakukan Pembayaran
                </button>
                <span>Coming Soon</span>
              </div>
            </aside>
          </section>
        </div>
      )}

      {isCartOpen && (
        <div className="cart-layer">
          <button
            type="button"
            className="cart-backdrop"
            aria-label="Tutup keranjang"
            onClick={() => setIsCartOpen(false)}
          />
          <aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title">
            <header className="cart-drawer-header">
              <h2 id="cart-title"><ShoppingCart size={22} /> Keranjang &amp; Konfirmasi</h2>
              <button type="button" className="cart-close" aria-label="Tutup keranjang" onClick={() => setIsCartOpen(false)}>
                <X size={20} />
              </button>
            </header>

            {cart.length === 0 ? (
              <div className="empty-cart">
                <ShoppingBasket size={34} />
                <h3>Keranjangmu masih kosong</h3>
                <p>Pilih menu favoritmu untuk mulai memesan.</p>
                <button type="button" className="add-button" onClick={() => { setIsCartOpen(false); setActiveTab("menu"); }}>
                  Lihat Menu
                </button>
              </div>
            ) : (
              <>
                <div className="cart-items">
                  {cart.map(({ item, quantity }) => (
                    <article className="cart-item" key={item.id}>
                      <div className="cart-item-image">
                        <Image src={item.image} alt={item.name} fill sizes="72px" />
                      </div>
                      <div className="cart-item-details">
                        <h3>{item.name}</h3>
                        <p>{item.price} × {quantity} = <strong>{formatPrice(getPriceValue(item.price) * quantity)}</strong></p>
                        <div className="quantity-controls" aria-label={`Jumlah ${item.name}`}>
                          <button type="button" aria-label={`Kurangi ${item.name}`} onClick={() => updateCartQuantity(item.id, -1)}>
                            <Minus size={14} />
                          </button>
                          <span>{quantity}</span>
                          <button type="button" aria-label={`Tambah ${item.name}`} onClick={() => updateCartQuantity(item.id, 1)}>
                            <Plus size={14} />
                          </button>
                        </div>
                      </div>
                      <button type="button" className="remove-cart-item" aria-label={`Hapus ${item.name}`} onClick={() => removeFromCart(item.id)}>
                        <Trash2 size={17} />
                      </button>
                    </article>
                  ))}
                </div>

                <label className="cart-note-label" htmlFor="kitchen-note">Catatan untuk dapur <span>(opsional)</span></label>
                <textarea
                  id="kitchen-note"
                  className="cart-note"
                  placeholder="cth. tanpa pedas, antar jam 12"
                  value={kitchenNote}
                  onChange={(event) => setKitchenNote(event.target.value)}
                />

                <div className="cart-total-card">
                  <div className="cart-total-row"><span>Total item</span><span>{cartCount} porsi</span></div>
                  <div className="cart-total-row grand-total"><strong>Total Bayar</strong><strong>{formatPrice(cartTotal)}</strong></div>
                  <button type="button" className="confirm-order-button" onClick={confirmOrder} disabled={isOrderSubmitting}>
                    <Check size={18} /> {isOrderSubmitting ? "Mengirim Pesanan..." : "Konfirmasi Pesanan"}
                  </button>
                </div>
                <p className="cart-footnote">Pesanan akan tersimpan di sistem dapur. Pembayaran online belum dikonfigurasi.</p>
              </>
            )}
          </aside>
        </div>
      )}

      {isEmployeeOnboardingOpen && employeeOnboardingProfile && (
        <EmployeeProfileOnboarding
          profile={employeeOnboardingProfile}
          onDismiss={() => {
            employeeOnboardingDismissedRef.current = true;
            setIsEmployeeOnboardingOpen(false);
            setNotification("Profil bisa dilengkapi nanti, tetapi wajib sebelum checkout.");
          }}
          onCompleted={(savedProfile) => {
            employeeOnboardingDismissedRef.current = false;
            setEmployeeOnboardingProfile(null);
            setIsEmployeeOnboardingOpen(false);
            setIsEmployeeProfileReady(true);
            setNutritionProfile((currentProfile) => ({
              ...currentProfile,
              fullName: savedProfile.fullName,
              division: savedProfile.department,
              deliveryLocation: savedProfile.deliveryLocation,
            }));
            setNotification("Profil berhasil disimpan.");
          }}
        />
      )}
    </main>
  );
}
