"use client";

import Image from "next/image";
import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  Check,
  ChefHat,
  ChevronDown,
  Droplets,
  FileDown,
  Leaf,
  Printer,
  ShoppingBasket,
  TrendingUp,
  UserRoundPlus,
  Users,
  Wallet,
  X,
} from "lucide-react";
import OperatorSidebar from "../_components/OperatorSidebar";
import OperatorIdentityBadge from "../_components/OperatorIdentityBadge";
import { reportBackendError } from "@/lib/backend-errors";
import { supabase } from "@/lib/supabase";
import "../operator.scss";
import "./laporan.scss";

type MonthKey = string;
type ReportPage = "pendapatan" | "keuangan-dapur" | "perkembangan";
type ExpenseCategory = "food" | "drinks" | "operations";

type ProfileRow = { id: string; full_name: string; role: string; created_at: string };
type SubscriptionRow = {
  id: string;
  customer_id: string;
  plan_name: string;
  category: string;
  total_price: number;
  status: string;
  created_at: string;
};
type OrderRow = {
  id: string;
  customer_id: string | null;
  customer_name: string;
  menu_label: string;
  total: number;
  status: string;
  ordered_at: string;
};
type ExpenseRow = { id: string; expense_date: string; category: ExpenseCategory; amount: number; note: string };
type InventoryRow = { id: string; name: string; quantity: number; unit: string; min_quantity: number; emoji: string };
type ReportsData = {
  profiles: ProfileRow[];
  subscriptions: SubscriptionRow[];
  orders: OrderRow[];
  expenses: ExpenseRow[];
  stock: InventoryRow[];
};
type ReportSnapshot = {
  revenue: { revenue: number; growth: number; transactions: number; customers: number; weeklyRevenue: number[]; previousWeeklyRevenue: number[] };
  recentRevenueTransactions: { id: string; date: string; customer: string; packageName: string; amount: number }[];
  revenueSources: { label: string; share: number; amount: number }[];
  growthData: { month: string; totalUsers: number; employees: number; kitchenTeam: number }[];
  subscriptionGrowth: { month: string; total: number }[];
  kitchenExpenses: { id: string; date: string; category: string; amount: number; note: string }[];
  kitchenStock: { name: string; quantity: string; level: string; status: string; icon: string }[];
  kitchenExpenseMetrics: { label: string; value: string; change: number; trendValues: number[]; Icon: typeof Wallet }[];
  monthlyKitchenExpenses: { month: string; ingredients: number; drinks: number; operations: number }[];
  expenseBreakdown: { label: string; percentage: string; share: number; color: string }[];
  userGrowthMetrics: { label: string; value: string; change: number; trendValues: number[]; Icon: typeof Users }[];
  userActivities: { id: string; description: string; time: string; category: string; Icon: typeof Users }[];
  distribution: { total: number; employees: number; kitchenTeam: number; operators: number };
};

const emptyReportsData: ReportsData = { profiles: [], subscriptions: [], orders: [], expenses: [], stock: [] };
const reportPageLabels: Record<ReportPage, string> = {
  pendapatan: "Laporan Pendapatan",
  "keuangan-dapur": "Laporan Keuangan Dapur",
  perkembangan: "Laporan Perkembangan",
};
const reportPageDescriptions: Record<ReportPage, string> = {
  pendapatan: "Pantau ringkasan pendapatan dan transaksi FitBite.",
  "keuangan-dapur": "Pantau pengeluaran, transaksi, dan stok bahan dapur.",
  perkembangan: "Pantau pertumbuhan dan perkembangan sistem FitBite secara keseluruhan.",
};
const expenseCategoryLabels: Record<ExpenseCategory, string> = {
  food: "Bahan Makanan",
  drinks: "Bahan Minuman",
  operations: "Operasional",
};

function isExpenseCategory(value: unknown): value is ExpenseCategory {
  return value === "food" || value === "drinks" || value === "operations";
}

function getMonthKey(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", timeZone: "Asia/Jakarta" }).formatToParts(date);
  return `${parts.find((part) => part.type === "year")?.value}-${parts.find((part) => part.type === "month")?.value}`;
}

function shiftMonth(month: MonthKey, offset: number) {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1 + offset, 1, 12));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function formatMonthLabel(month: MonthKey, options: Intl.DateTimeFormatOptions = { month: "long", year: "numeric" }) {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", { ...options, timeZone: "Asia/Jakarta" })
    .format(new Date(Date.UTC(year, monthNumber - 1, 15, 12)));
}

function formatMonthPeriod(month: MonthKey) {
  const [year, monthNumber] = month.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, monthNumber, 0, 12)).getUTCDate();
  return `1–${lastDay} ${formatMonthLabel(month)}`;
}

function monthStartIso(month: MonthKey) {
  return new Date(`${month}-01T00:00:00+07:00`).toISOString();
}

function monthEndIso(month: MonthKey) {
  return new Date(`${shiftMonth(month, 1)}-01T00:00:00+07:00`).toISOString();
}

function monthOfDate(value: string) {
  return getMonthKey(new Date(value));
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Jakarta" })
    .format(new Date(value));
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" })
    .format(new Date(value));
}

function percentageChange(current: number, previous: number) {
  if (previous === 0) return current > 0 ? 100 : 0;
  return ((current - previous) / previous) * 100;
}

function getCountScaleMaximum(value: number) {
  const step = value >= 1_000 ? 1_000 : value >= 100 ? 100 : value >= 10 ? 10 : 1;
  return Math.max(step, Math.ceil(value / step) * step);
}

async function fetchAllPages<T>(
  loadPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string; code?: string } | null }>,
) {
  const rows: T[] = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await loadPage(from, from + pageSize - 1);
    if (error) return { data: null, error };
    const page = data ?? [];
    rows.push(...page);
    if (page.length < pageSize) break;
  }
  return { data: rows, error: null };
}

function buildReportSnapshot(data: ReportsData, month: MonthKey): ReportSnapshot {
  const revenueRows = [
    ...data.subscriptions
      .filter((row) => row.status === "Aktif" || row.status === "Segera Berakhir")
      .map((row) => ({
        id: `subscription-${row.id}`,
        date: row.created_at,
        customerId: row.customer_id,
        customer: data.profiles.find((profile) => profile.id === row.customer_id)?.full_name || "Pengguna FitBite",
        packageName: row.plan_name,
        source: `Paket ${row.category}`,
        amount: Number(row.total_price),
      })),
    ...data.orders
      .filter((row) => row.status === "Selesai")
      .map((row) => ({
        id: `order-${row.id}`,
        date: row.ordered_at,
        customerId: row.customer_id || row.customer_name,
        customer: row.customer_name || data.profiles.find((profile) => profile.id === row.customer_id)?.full_name || "Pengguna FitBite",
        packageName: row.menu_label || "Pesanan",
        source: "Pesanan Langsung",
        amount: Number(row.total),
      })),
  ];
  const transactionsForMonth = (monthKey: MonthKey) => revenueRows.filter((row) => monthOfDate(row.date) === monthKey);
  const monthRevenue = (monthKey: MonthKey) => {
    const transactions = transactionsForMonth(monthKey);
    const weeklyRevenue = [0, 0, 0, 0];
    for (const transaction of transactions) {
      const day = Number(new Intl.DateTimeFormat("en", { day: "2-digit", timeZone: "Asia/Jakarta" }).format(new Date(transaction.date)));
      weeklyRevenue[Math.min(3, Math.floor((day - 1) / 7))] += transaction.amount;
    }
    return {
      amount: transactions.reduce((sum, transaction) => sum + transaction.amount, 0),
      count: transactions.length,
      customers: new Set(transactions.map((transaction) => transaction.customerId)).size,
      weeklyRevenue,
    };
  };
  const currentRevenue = monthRevenue(month);
  const previousRevenue = monthRevenue(shiftMonth(month, -1));
  const revenue = {
    revenue: currentRevenue.amount,
    growth: percentageChange(currentRevenue.amount, previousRevenue.amount),
    transactions: currentRevenue.count,
    customers: currentRevenue.customers,
    weeklyRevenue: currentRevenue.weeklyRevenue,
    previousWeeklyRevenue: previousRevenue.weeklyRevenue,
  };
  const sourceAmounts = new Map<string, number>();
  for (const transaction of transactionsForMonth(month)) {
    sourceAmounts.set(transaction.source, (sourceAmounts.get(transaction.source) || 0) + transaction.amount);
  }
  const revenueSources = Array.from(sourceAmounts, ([label, amount]) => ({
    label,
    amount,
    share: currentRevenue.amount > 0 ? (amount / currentRevenue.amount) * 100 : 0,
  })).sort((left, right) => right.amount - left.amount);

  const reportingMonths = Array.from({ length: 5 }, (_, index) => shiftMonth(month, index - 4));
  const growthData = reportingMonths.map((monthKey) => {
    const users = data.profiles.filter((profile) => monthOfDate(profile.created_at) <= monthKey);
    return {
      month: formatMonthLabel(monthKey, { month: "short" }),
      totalUsers: users.length,
      employees: users.filter((profile) => profile.role === "employee").length,
      kitchenTeam: users.filter((profile) => profile.role === "admin" || profile.role === "kitchen").length,
    };
  });
  const subscriptionGrowth = reportingMonths.map((monthKey) => ({
    month: formatMonthLabel(monthKey, { month: "short" }),
    total: data.subscriptions.filter((subscription) => monthOfDate(subscription.created_at) === monthKey).length,
  }));
  const selectedProfiles = data.profiles.filter((profile) => monthOfDate(profile.created_at) <= month);
  const previousProfiles = data.profiles.filter((profile) => monthOfDate(profile.created_at) <= shiftMonth(month, -1));
  const employeeCount = selectedProfiles.filter((profile) => profile.role === "employee").length;
  const kitchenCount = selectedProfiles.filter((profile) => profile.role === "admin" || profile.role === "kitchen").length;
  const operatorCount = selectedProfiles.filter((profile) => profile.role === "operator").length;
  const newUsers = data.profiles.filter((profile) => monthOfDate(profile.created_at) === month).length;
  const previousNewUsers = data.profiles.filter((profile) => monthOfDate(profile.created_at) === shiftMonth(month, -1)).length;
  const distribution = { total: selectedProfiles.length, employees: employeeCount, kitchenTeam: kitchenCount, operators: operatorCount };
  const userGrowthMetrics = [
    { label: "Total Pengguna", value: selectedProfiles.length.toLocaleString("id-ID"), change: percentageChange(selectedProfiles.length, previousProfiles.length), trendValues: growthData.map((item) => item.totalUsers), Icon: Users },
    { label: "Karyawan", value: employeeCount.toLocaleString("id-ID"), change: percentageChange(employeeCount, previousProfiles.filter((profile) => profile.role === "employee").length), trendValues: growthData.map((item) => item.employees), Icon: Wallet },
    { label: "Admin Dapur", value: kitchenCount.toLocaleString("id-ID"), change: percentageChange(kitchenCount, previousProfiles.filter((profile) => profile.role === "admin" || profile.role === "kitchen").length), trendValues: growthData.map((item) => item.kitchenTeam), Icon: ChefHat },
    { label: "Pengguna Baru", value: newUsers.toLocaleString("id-ID"), change: percentageChange(newUsers, previousNewUsers), trendValues: reportingMonths.map((monthKey) => data.profiles.filter((profile) => monthOfDate(profile.created_at) === monthKey).length), Icon: UserRoundPlus },
  ];

  const expensesForMonth = (monthKey: MonthKey) => data.expenses.filter((expense) => monthOfDate(expense.expense_date) === monthKey);
  const selectedExpenses = expensesForMonth(month);
  const previousExpenses = expensesForMonth(shiftMonth(month, -1));
  const sumExpenses = (expenses: ExpenseRow[], category?: ExpenseCategory) => expenses
    .filter((expense) => !category || expense.category === category)
    .reduce((sum, expense) => sum + Number(expense.amount), 0);
  const ingredientTotal = sumExpenses(selectedExpenses, "food");
  const drinkTotal = sumExpenses(selectedExpenses, "drinks");
  const operationsTotal = sumExpenses(selectedExpenses, "operations");
  const expenseTotal = ingredientTotal + drinkTotal + operationsTotal;
  const previousIngredientTotal = sumExpenses(previousExpenses, "food");
  const previousDrinkTotal = sumExpenses(previousExpenses, "drinks");
  const previousOperationsTotal = sumExpenses(previousExpenses, "operations");
  const previousExpenseTotal = previousIngredientTotal + previousDrinkTotal + previousOperationsTotal;
  const monthlyKitchenExpenses = reportingMonths.map((monthKey) => {
    const expenses = expensesForMonth(monthKey);
    return {
      month: formatMonthLabel(monthKey, { month: "short" }),
      ingredients: sumExpenses(expenses, "food"),
      drinks: sumExpenses(expenses, "drinks"),
      operations: sumExpenses(expenses, "operations"),
    };
  });
  const kitchenExpenseMetrics = [
    { label: "Total Pengeluaran Dapur", value: formatCurrency(expenseTotal), change: percentageChange(expenseTotal, previousExpenseTotal), trendValues: monthlyKitchenExpenses.map((item) => item.ingredients + item.drinks + item.operations), Icon: Wallet },
    { label: "Pembelian Bahan", value: formatCurrency(ingredientTotal), change: percentageChange(ingredientTotal, previousIngredientTotal), trendValues: monthlyKitchenExpenses.map((item) => item.ingredients), Icon: ShoppingBasket },
    { label: "Pembelian Minuman", value: formatCurrency(drinkTotal), change: percentageChange(drinkTotal, previousDrinkTotal), trendValues: monthlyKitchenExpenses.map((item) => item.drinks), Icon: Droplets },
    { label: "Biaya Operasional", value: formatCurrency(operationsTotal), change: percentageChange(operationsTotal, previousOperationsTotal), trendValues: monthlyKitchenExpenses.map((item) => item.operations), Icon: ChefHat },
  ];
  const expenseBreakdown = [
    { label: "Bahan Makanan", amount: ingredientTotal, color: "food" },
    { label: "Bahan Minuman", amount: drinkTotal, color: "drinks" },
    { label: "Operasional", amount: operationsTotal, color: "operations" },
  ].map(({ label, amount, color }) => ({
    label,
    color,
    share: expenseTotal > 0 ? (amount / expenseTotal) * 100 : 0,
    percentage: `${expenseTotal > 0 ? ((amount / expenseTotal) * 100).toLocaleString("id-ID", { maximumFractionDigits: 1 }) : "0"}%`,
  }));
  const kitchenStock = data.stock.map((item) => {
    const quantity = Number(item.quantity);
    const minimum = Number(item.min_quantity);
    const level = minimum > 0 ? Math.min(100, (quantity / (minimum * 2)) * 100) : 100;
    return {
      name: item.name,
      quantity: `${quantity.toLocaleString("id-ID")} ${item.unit}`,
      level: `${level}%`,
      status: quantity <= minimum ? "Perlu Restok" : "Aman",
      icon: item.emoji,
    };
  });
  const recentRevenueTransactions = transactionsForMonth(month)
    .sort((left, right) => right.date.localeCompare(left.date))
    .slice(0, 6)
    .map(({ id, date, customer, packageName, amount }) => ({ id, date, customer, packageName, amount }));
  const kitchenExpenses = selectedExpenses
    .sort((left, right) => right.expense_date.localeCompare(left.expense_date))
    .map((expense) => ({
      id: expense.id,
      date: formatDate(expense.expense_date),
      category: expenseCategoryLabels[expense.category],
      amount: Number(expense.amount),
      note: expense.note,
    }));
  const userActivities = [
    ...data.profiles
      .filter((profile) => monthOfDate(profile.created_at) === month)
      .map((profile) => ({
        id: `profile-${profile.id}`,
        description: `${profile.full_name || "Pengguna baru"} terdaftar${profile.role === "admin" || profile.role === "kitchen" ? " sebagai admin dapur" : profile.role === "operator" ? " sebagai operator" : " sebagai karyawan"}`,
        date: profile.created_at,
        category: profile.role === "admin" || profile.role === "kitchen" ? "Admin Dapur" : profile.role === "operator" ? "Operator" : "Karyawan",
        Icon: profile.role === "admin" || profile.role === "kitchen" ? ChefHat : Users,
      })),
    ...data.subscriptions
      .filter((subscription) => monthOfDate(subscription.created_at) === month)
      .map((subscription) => ({
        id: `subscription-${subscription.id}`,
        description: `Langganan ${subscription.plan_name} dibuat`,
        date: subscription.created_at,
        category: "Langganan",
        Icon: UserRoundPlus,
      })),
  ].sort((left, right) => right.date.localeCompare(left.date)).slice(0, 4)
    .map(({ id, description, date, category, Icon }) => ({
      id,
      description,
      time: formatDateTime(date),
      category,
      Icon,
    }));

  return {
    revenue,
    recentRevenueTransactions,
    revenueSources,
    growthData,
    subscriptionGrowth,
    kitchenExpenses,
    kitchenStock,
    kitchenExpenseMetrics,
    monthlyKitchenExpenses,
    expenseBreakdown,
    userGrowthMetrics,
    userActivities,
    distribution,
  };
}

function formatCurrency(value: number) {
  return `Rp ${new Intl.NumberFormat("id-ID").format(value)}`;
}

function formatCompactCurrency(value: number) {
  if (value >= 1_000_000) return `Rp ${(value / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 2 })} jt`;
  if (value >= 1_000) return `Rp ${(value / 1_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} rb`;
  return formatCurrency(value);
}

function formatChange(value: number) {
  return `${value > 0 ? "+" : ""}${value.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`;
}

function localDateInputValue() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Jakarta",
  }).formatToParts(new Date());
  return `${parts.find((part) => part.type === "year")?.value}-${parts.find((part) => part.type === "month")?.value}-${parts.find((part) => part.type === "day")?.value}`;
}

function getPolylineX(index: number, count: number) {
  return ((index + 0.5) * 400) / count;
}

function getPolylinePoints(values: number[], maximum: number) {
  return values.map((value, index) => {
    const x = getPolylineX(index, values.length);
    const y = 100 - (value / maximum) * 100;
    return `${x},${y}`;
  }).join(" ");
}

function getSparklinePoints(values: number[]) {
  const maximum = Math.max(...values);
  const minimum = Math.min(...values);
  const spread = maximum - minimum;
  return values.map((value, index) => {
    const x = values.length > 1 ? (index / (values.length - 1)) * 100 : 50;
    const y = spread > 0 ? 28 - ((value - minimum) / spread) * 22 : 17;
    return `${x},${y}`;
  }).join(" ");
}

function isReportPage(value: string): value is ReportPage {
  return value === "pendapatan" || value === "keuangan-dapur" || value === "perkembangan";
}

export default function OperatorReportsPage() {
  const currentMonth = getMonthKey(new Date());
  const [month, setMonth] = useState<MonthKey>(currentMonth);
  const [activeReport, setActiveReport] = useState<ReportPage>("pendapatan");
  const [activeGrowthTab, setActiveGrowthTab] = useState("growth-users");
  const [showNotifications, setShowNotifications] = useState(false);
  const [data, setData] = useState<ReportsData>(emptyReportsData);
  const [isLoading, setIsLoading] = useState(true);
  const [dataError, setDataError] = useState("");
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [expenseDraft, setExpenseDraft] = useState({
    date: localDateInputValue(),
    category: "food" as ExpenseCategory,
    amount: "",
    note: "",
  });
  const [expenseFeedback, setExpenseFeedback] = useState("");
  const [isSavingExpense, setIsSavingExpense] = useState(false);
  const monthOptions = useMemo(() => Array.from({ length: 12 }, (_, index) => shiftMonth(currentMonth, -index)), [currentMonth]);
  const snapshot = useMemo(() => buildReportSnapshot(data, month), [data, month]);
  const report = snapshot.revenue;
  const averageTransaction = report.transactions > 0 ? Math.round(report.revenue / report.transactions) : 0;
  const recentRevenueTransactions = snapshot.recentRevenueTransactions;
  const reportLabel = formatMonthLabel(month);
  const reportPeriod = formatMonthPeriod(month);
  const revenueChartMaximum = Math.max(1_000_000, Math.ceil(Math.max(...report.weeklyRevenue, ...report.previousWeeklyRevenue, 0) / 1_000_000) * 1_000_000);
  const expenseChartMaximum = Math.max(1_000_000, Math.ceil(Math.max(...snapshot.monthlyKitchenExpenses.map((item) => item.ingredients + item.drinks + item.operations), 0) / 1_000_000) * 1_000_000);
  const subscriptionChartMaximum = Math.max(1, ...snapshot.subscriptionGrowth.map((item) => item.total));
  const growthChartMaximum = getCountScaleMaximum(Math.max(...snapshot.growthData.map((item) => item.totalUsers), 0));
  const currentSubscriptionCount = snapshot.subscriptionGrowth.at(-1)?.total ?? 0;
  const previousSubscriptionCount = snapshot.subscriptionGrowth.at(-2)?.total ?? 0;
  const subscriptionGrowthChange = percentageChange(currentSubscriptionCount, previousSubscriptionCount);
  const totalExpenseAmount = data.expenses
    .filter((expense) => monthOfDate(expense.expense_date) === month)
    .reduce((sum, expense) => sum + Number(expense.amount), 0);
  const foodExpensePercent = snapshot.expenseBreakdown[0]?.share ?? 0;
  const drinksExpensePercent = snapshot.expenseBreakdown[1]?.share ?? 0;
  const employeePercent = snapshot.distribution.total > 0
    ? (snapshot.distribution.employees / snapshot.distribution.total) * 100
    : 0;
  const kitchenPercent = snapshot.distribution.total > 0
    ? (snapshot.distribution.kitchenTeam / snapshot.distribution.total) * 100
    : 0;
  const generatedAt = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  useEffect(() => {
    let active = true;

    async function loadReports() {
      setIsLoading(true);
      setDataError("");
      const firstMonth = shiftMonth(currentMonth, -15);
      const rangeStart = monthStartIso(firstMonth);
      const rangeEnd = monthEndIso(currentMonth);
      const [profiles, subscriptions, orders, expenses, stock] = await Promise.all([
        fetchAllPages<ProfileRow>((from, to) => supabase.from("profiles")
          .select("id, full_name, role, created_at").order("created_at", { ascending: true }).range(from, to)),
        fetchAllPages<SubscriptionRow>((from, to) => supabase.from("subscriptions")
          .select("id, customer_id, plan_name, category, total_price, status, created_at")
          .gte("created_at", rangeStart).lt("created_at", rangeEnd).order("created_at", { ascending: true }).range(from, to)),
        fetchAllPages<OrderRow>((from, to) => supabase.from("orders")
          .select("id, customer_id, customer_name, menu_label, total, status, ordered_at")
          .gte("ordered_at", rangeStart).lt("ordered_at", rangeEnd).order("ordered_at", { ascending: true }).range(from, to)),
        fetchAllPages<ExpenseRow>((from, to) => supabase.from("kitchen_expenses")
          .select("id, expense_date, category, amount, note")
          .gte("expense_date", firstMonth + "-01").lt("expense_date", shiftMonth(currentMonth, 1) + "-01")
          .order("expense_date", { ascending: true }).range(from, to)),
        fetchAllPages<InventoryRow>((from, to) => supabase.from("inventory_items")
          .select("id, name, quantity, unit, min_quantity, emoji").order("name").range(from, to)),
      ]);
      const failedSource = [
        { table: "profiles", error: profiles.error },
        { table: "subscriptions", error: subscriptions.error },
        { table: "orders", error: orders.error },
        { table: "kitchen_expenses", error: expenses.error },
        { table: "inventory_items", error: stock.error },
      ].find((result) => result.error);
      if (failedSource?.error) {
        const missingExpensesTable = failedSource.table === "kitchen_expenses"
          && (failedSource.error.code === "42P01" || failedSource.error.code === "PGRST205");
        reportBackendError(`Laporan operator gagal dimuat dari tabel ${failedSource.table}`, failedSource.error);
        if (active) {
          setDataError(missingExpensesTable
            ? "Tabel kitchen_expenses belum tersedia. Jalankan supabase/migrations/202612040001_live_operator_reports.sql di Supabase SQL Editor, lalu muat ulang halaman."
            : `Data laporan dari tabel ${failedSource.table} tidak dapat dimuat. Periksa koneksi, hak akses, dan skema database.`);
          setIsLoading(false);
        }
        return;
      }
      if (!active) return;
      setData({
        profiles: profiles.data ?? [],
        subscriptions: subscriptions.data ?? [],
        orders: orders.data ?? [],
        expenses: expenses.data ?? [],
        stock: stock.data ?? [],
      });
      setIsLoading(false);
    }

    void loadReports();
    const channel = supabase
      .channel("operator-live-reports")
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () => { void loadReports(); })
      .on("postgres_changes", { event: "*", schema: "public", table: "subscriptions" }, () => { void loadReports(); })
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => { void loadReports(); })
      .on("postgres_changes", { event: "*", schema: "public", table: "kitchen_expenses" }, () => { void loadReports(); })
      .on("postgres_changes", { event: "*", schema: "public", table: "inventory_items" }, () => { void loadReports(); })
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          reportBackendError("Koneksi realtime laporan gagal", new Error(status));
          if (active) setDataError("Koneksi realtime terputus. Muat ulang halaman untuk memperbarui laporan.");
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    function syncReportFromHash() {
      const hash = window.location.hash.slice(1);
      if (isReportPage(hash)) {
        setActiveReport(hash);
      } else if (!hash) {
        setActiveReport("pendapatan");
      }
    }

    syncReportFromHash();
    window.addEventListener("hashchange", syncReportFromHash);
    return () => window.removeEventListener("hashchange", syncReportFromHash);
  }, []);

  async function saveExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = Number(expenseDraft.amount);
    if (!Number.isFinite(amount) || amount <= 0 || !expenseDraft.date || !expenseDraft.note.trim()) {
      setExpenseFeedback("Tanggal, kategori, nominal, dan keterangan wajib diisi dengan benar.");
      return;
    }

    setIsSavingExpense(true);
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      reportBackendError("Sesi operator tidak valid saat mencatat pengeluaran", authError);
      setExpenseFeedback("Sesi operator tidak valid. Silakan masuk kembali.");
      setIsSavingExpense(false);
      return;
    }

    const { data: savedExpense, error } = await supabase.from("kitchen_expenses")
      .insert({
        expense_date: expenseDraft.date,
        category: expenseDraft.category,
        amount,
        note: expenseDraft.note.trim(),
        created_by: authData.user.id,
      })
      .select("id, expense_date, category, amount, note")
      .single();
    if (error) {
      reportBackendError("Pengeluaran dapur gagal disimpan", error);
      setExpenseFeedback("Pengeluaran gagal disimpan. Pastikan migrasi laporan sudah diterapkan.");
      setIsSavingExpense(false);
      return;
    }

    if (!savedExpense || !isExpenseCategory(savedExpense.category)) {
      reportBackendError("Format pengeluaran yang tersimpan tidak valid", new Error("Respons server tidak berisi data pengeluaran yang valid."));
      setExpenseFeedback("Pengeluaran tersimpan, tetapi respons server tidak valid. Muat ulang halaman untuk memastikan laporan terbaru.");
      setIsSavingExpense(false);
      return;
    }

    const expense: ExpenseRow = {
      id: savedExpense.id,
      expense_date: savedExpense.expense_date,
      category: savedExpense.category,
      amount: Number(savedExpense.amount),
      note: savedExpense.note,
    };
    setData((current) => ({ ...current, expenses: [...current.expenses, expense] }));
    setExpenseDraft({ date: localDateInputValue(), category: "food", amount: "", note: "" });
    setExpenseFeedback("Pengeluaran tersimpan dan laporan diperbarui.");
    setIsSavingExpense(false);
    setShowExpenseForm(false);
  }

  function printReport() {
    window.print();
  }

  return (
    <main className={`operator-page operator-reports-page operator-report-${activeReport}`}>
      <OperatorSidebar active="reports" activeReport={activeReport} onReportSelect={setActiveReport} />
      <section className="operator-main operator-reports-main">
        <header className="operator-header operator-reports-header">
          <div className="operator-welcome">
            <h1>{reportPageLabels[activeReport]}</h1>
            <p>{reportPageDescriptions[activeReport]}</p>
          </div>
          <div className="operator-header-actions">
            <label className="operator-report-month">
              <CalendarDays size={17} />
              <span className="operator-report-visually-hidden">Periode laporan</span>
              <select value={month} onChange={(event) => setMonth(event.target.value as MonthKey)}>
                {monthOptions.map((option) => <option key={option} value={option}>{formatMonthPeriod(option)}</option>)}
              </select>
              <ChevronDown size={14} />
            </label>
            <div className="operator-notification-wrap">
              <button type="button" className="operator-icon-button" aria-label="Notifikasi" aria-expanded={showNotifications} onClick={() => setShowNotifications(!showNotifications)}>
                <Bell size={20} /><span className="operator-notification-count">3</span>
              </button>
              {showNotifications && <div className="operator-notification-popover" role="status"><strong>Notifikasi laporan</strong><span>Laporan bulanan siap ditinjau.</span></div>}
            </div>
            <OperatorIdentityBadge className="operator-reports-profile" copyClassName="operator-reports-profile-copy" />
          </div>
        </header>

        <div className="operator-reports-content">
          {dataError && <p className="operator-report-data-message error" role="alert">{dataError}</p>}
          {!dataError && isLoading && <p className="operator-report-data-message" role="status">Memuat data laporan dari database...</p>}
          {expenseFeedback && <p className="operator-report-data-message" role="status">{expenseFeedback}<button type="button" aria-label="Tutup pesan" onClick={() => setExpenseFeedback("")}><X size={14} /></button></p>}
          <header className="operator-report-print-heading">
            <div className="operator-report-print-brand"><strong>FitBite</strong><span>Portal Operator</span></div>
            <div className="operator-report-print-title">
              <span>Laporan Operasional</span>
              <h1>{reportPageLabels[activeReport]}</h1>
              <p>{reportPageDescriptions[activeReport]}</p>
            </div>
            <dl className="operator-report-print-meta">
              <div><dt>Periode laporan</dt><dd>{reportPeriod}</dd></div>
              <div><dt>Tanggal dicetak</dt><dd>{generatedAt}</dd></div>
              <div><dt>Disiapkan oleh</dt><dd>Operator FitBite</dd></div>
            </dl>
          </header>
          {activeReport === "pendapatan" && (
            <section className="operator-report-print-revenue">
              <header className="operator-financial-report-header">
                <div className="operator-financial-report-brand">
                  <strong>FitBite</strong>
                  <span>Portal Operator</span>
                </div>
                <dl>
                  <div><dt>Periode laporan</dt><dd>{reportPeriod}</dd></div>
                  <div><dt>Tanggal dicetak</dt><dd>{generatedAt}</dd></div>
                </dl>
              </header>
              <div className="operator-financial-report-title">
                <span>LAPORAN KEUANGAN</span>
                <h1>Laporan Pendapatan</h1>
                <p>Ringkasan pendapatan dan transaksi FitBite</p>
              </div>
              <section className="operator-financial-report-section">
                <h2>Ringkasan Keuangan</h2>
                <table className="operator-financial-report-summary">
                  <tbody>
                    <tr><th scope="row">Total pendapatan</th><td>{formatCurrency(report.revenue)}</td><th scope="row">Perubahan dari periode sebelumnya</th><td>{formatChange(report.growth)}</td></tr>
                    <tr><th scope="row">Jumlah transaksi</th><td>{report.transactions.toLocaleString("id-ID")}</td><th scope="row">Pelanggan aktif</th><td>{report.customers.toLocaleString("id-ID")}</td></tr>
                    <tr><th scope="row">Rata-rata nilai transaksi</th><td colSpan={3}>{formatCurrency(averageTransaction)} per transaksi</td></tr>
                  </tbody>
                </table>
              </section>
              <section className="operator-financial-report-section">
                <h2>Rincian Pendapatan per Paket</h2>
                <table className="operator-financial-report-table">
                  <thead><tr><th>No.</th><th>Jenis paket</th><th>Proporsi</th><th>Jumlah pendapatan</th></tr></thead>
                  <tbody>
                    {snapshot.revenueSources.map((source, index) => (
                      <tr key={source.label}><td>{index + 1}</td><td>{source.label}</td><td>{source.share.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%</td><td>{formatCurrency(source.amount)}</td></tr>
                    ))}
                  </tbody>
                  <tfoot><tr><th colSpan={2}>Total pendapatan</th><td>{report.revenue > 0 ? "100%" : "0%"}</td><td>{formatCurrency(report.revenue)}</td></tr></tfoot>
                </table>
              </section>
              <section className="operator-financial-report-section">
                <h2>Daftar Transaksi Terbaru</h2>
                <table className="operator-financial-report-table operator-financial-report-transactions">
                  <thead><tr><th>No.</th><th>Tanggal</th><th>Nama pelanggan</th><th>Paket</th><th>Jumlah</th></tr></thead>
                  <tbody>
                    {recentRevenueTransactions.map((transaction, index) => (
                      <tr key={transaction.id}><td>{index + 1}</td><td>{formatDate(transaction.date)}</td><td>{transaction.customer}</td><td>{transaction.packageName}</td><td>{formatCurrency(transaction.amount)}</td></tr>
                    ))}
                    {recentRevenueTransactions.length === 0 && <tr><td colSpan={5}>Belum ada transaksi pada periode ini.</td></tr>}
                  </tbody>
                </table>
              </section>
              <p className="operator-financial-report-note"><strong>Catatan:</strong> Laporan dihitung dari transaksi dan langganan yang tercatat di FitBite.</p>
              <footer className="operator-financial-report-footer">
                <p>Dokumen dibuat melalui Portal Operator FitBite.</p>
                <div>
                  <span>Disiapkan oleh,</span>
                  <strong>Operator FitBite</strong>
                  <span>Operator FitBite</span>
                </div>
              </footer>
            </section>
          )}
          <div className={`operator-report-toolbar${activeReport === "perkembangan" ? " operator-report-toolbar-growth" : ""}`}>
            <nav className="operator-report-tabs" aria-label="Bagian laporan">
              <a className={activeReport === "pendapatan" ? "active" : ""} href="#pendapatan" onClick={() => setActiveReport("pendapatan")}><ChartNoAxesColumnIncreasing size={17} />Laporan Pendapatan</a>
              <a className={activeReport === "keuangan-dapur" ? "active" : ""} href="#keuangan-dapur" onClick={() => setActiveReport("keuangan-dapur")}><ChefHat size={17} />Laporan Keuangan Dapur</a>
              <a className={activeReport === "perkembangan" ? "active" : ""} href="#perkembangan" onClick={() => setActiveReport("perkembangan")}><TrendingUp size={17} />Laporan Perkembangan</a>
            </nav>
            <div className="operator-report-actions">
              {activeReport === "keuangan-dapur" && <button type="button" onClick={() => setShowExpenseForm(true)}><Wallet size={16} /> Catat Pengeluaran</button>}
              <button type="button" onClick={printReport}><FileDown size={16} /> Export PDF</button>
              <button type="button" onClick={printReport}><Printer size={16} /> Print Laporan</button>
            </div>
          </div>

          {activeReport === "pendapatan" && (
            <section className="operator-report-grid operator-revenue-page-grid" id="pendapatan">
              <article className="operator-report-card operator-revenue-summary">
                <h2><Wallet size={20} /> Ringkasan Pendapatan</h2>
                <div className="operator-revenue-total">
                  <strong>{formatCurrency(report.revenue)}</strong>
                  <span><ArrowUpRight size={17} />{formatChange(report.growth)}</span>
                </div>
                <p className="operator-revenue-caption">dibanding bulan sebelumnya</p>
                <div className="operator-revenue-metrics">
                  <div><span className="operator-report-metric-icon"><Wallet size={18} /></span><small>Total Transaksi</small><strong>{report.transactions.toLocaleString("id-ID")}</strong><em>Transaksi</em></div>
                  <div><span className="operator-report-metric-icon"><Users size={18} /></span><small>Pelanggan Aktif</small><strong>{report.customers.toLocaleString("id-ID")}</strong><em>Pelanggan</em></div>
                  <div><span className="operator-report-metric-icon"><Wallet size={18} /></span><small>Rata-rata Transaksi</small><strong>{formatCurrency(averageTransaction)}</strong><em>/ Transaksi</em></div>
                </div>
              </article>

              <article className="operator-report-card operator-revenue-chart-card">
                <div className="operator-report-card-heading">
                  <h2><TrendingUp size={20} /> Grafik Pendapatan</h2>
                  <div className="operator-report-legend">
                    <span><i className="current" />{reportLabel}</span>
                    <span><i className="previous" />Bulan Sebelumnya</span>
                  </div>
                </div>
                <div className="operator-revenue-chart" role="img" aria-label={`Grafik pendapatan mingguan ${reportLabel} dibanding bulan sebelumnya`}>
                  <div className="operator-report-y-axis">
                    {[revenueChartMaximum, revenueChartMaximum * 2 / 3, revenueChartMaximum / 3, 0].map((value) => <span key={value}>{formatCompactCurrency(value)}</span>)}
                  </div>
                  <div className="operator-report-plot">
                    <div className="operator-report-gridlines"><i /><i /><i /><i /></div>
                    <svg className="operator-revenue-line" viewBox="0 0 400 110" preserveAspectRatio="none" aria-hidden="true">
                      <polyline points={getPolylinePoints(report.previousWeeklyRevenue, revenueChartMaximum)} />
                      <polyline className="current-line" points={getPolylinePoints(report.weeklyRevenue, revenueChartMaximum)} />
                      {report.weeklyRevenue.map((value, index) => (
                        <circle key={index} cx={getPolylineX(index, report.weeklyRevenue.length)} cy={100 - (value / revenueChartMaximum) * 100} r="4" />
                      ))}
                    </svg>
                    <div className="operator-revenue-bars">
                      {report.weeklyRevenue.map((value, index) => (
                        <div className="operator-revenue-bar-group" key={index}>
                          <div className="operator-revenue-bar-pair">
                            <i className="current-bar" style={{ height: `${(value / revenueChartMaximum) * 100}%` }} />
                            <i className="previous-bar" style={{ height: `${(report.previousWeeklyRevenue[index] / revenueChartMaximum) * 100}%` }} />
                          </div>
                          <span>Minggu {index + 1}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </article>

              <article className="operator-report-card operator-revenue-sources">
                <div className="operator-report-card-heading"><h2><ChartNoAxesColumnIncreasing size={19} /> Pendapatan per Paket</h2></div>
                <div className="operator-revenue-source-list">
                  {snapshot.revenueSources.map((source) => (
                    <div className="operator-revenue-source" key={source.label}>
                      <div><span>{source.label}</span><strong>{formatCurrency(source.amount)}</strong></div>
                      <div className="operator-revenue-source-track"><i style={{ width: `${source.share}%` }} /></div>
                    </div>
                  ))}
                  {snapshot.revenueSources.length === 0 && <p>Belum ada pendapatan pada periode ini.</p>}
                </div>
              </article>

              <article className="operator-report-card operator-revenue-transactions">
                <div className="operator-report-card-heading"><h2><CalendarDays size={19} /> Transaksi Pendapatan Terbaru</h2></div>
                <div className="operator-expense-history-wrap">
                  <table className="operator-expense-history-table">
                    <thead><tr><th>Tanggal</th><th>Pelanggan</th><th>Paket</th><th>Jumlah</th></tr></thead>
                    <tbody>
                      {recentRevenueTransactions.map((transaction) => (
                        <tr key={transaction.id}><td>{formatDate(transaction.date)}</td><td>{transaction.customer}</td><td>{transaction.packageName}</td><td>{formatCurrency(transaction.amount)}</td></tr>
                      ))}
                      {recentRevenueTransactions.length === 0 && <tr><td colSpan={4}>Belum ada transaksi pada periode ini.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </article>
            </section>
          )}

          {activeReport === "keuangan-dapur" && (
            <div className="operator-kitchen-report" id="keuangan-dapur">
              <section className="operator-kitchen-metrics">
                {snapshot.kitchenExpenseMetrics.map(({ label, value, change, trendValues, Icon }) => (
                  <article className="operator-kitchen-metric" key={label}>
                    <span className="operator-kitchen-metric-icon"><Icon size={20} /></span>
                    <div className="operator-kitchen-metric-copy"><small>{label}</small><strong>{value}</strong></div>
                    <span className="operator-kitchen-metric-change">{change >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{formatChange(change)}</span>
                    <svg className="operator-kitchen-sparkline" viewBox="0 0 100 32" aria-hidden="true"><polyline points={getSparklinePoints(trendValues)} /></svg>
                  </article>
                ))}
              </section>

              <section className="operator-kitchen-analytics">
                <article className="operator-report-card operator-kitchen-chart-card">
                  <div className="operator-report-card-heading">
                    <h2><ChartNoAxesColumnIncreasing size={20} /> Grafik Pengeluaran Dapur</h2>
                    <span className="operator-chart-period">Bulanan</span>
                  </div>
                  <div className="operator-kitchen-chart-legend">
                    <span><i className="ingredients" />Bahan Makanan</span>
                    <span><i className="drinks" />Bahan Minuman</span>
                    <span><i className="operations" />Operasional</span>
                  </div>
                  <div className="operator-kitchen-chart" role="img" aria-label={`Grafik pengeluaran dapur bulanan hingga ${reportLabel}`}>
                    <div className="operator-kitchen-y-axis">
                      {[expenseChartMaximum, expenseChartMaximum * 0.75, expenseChartMaximum * 0.5, expenseChartMaximum * 0.25, 0].map((value) => <span key={value}>{formatCompactCurrency(value)}</span>)}
                    </div>
                    <div className="operator-kitchen-chart-plot">
                      <div className="operator-kitchen-gridlines"><i /><i /><i /><i /><i /></div>
                      <div className="operator-kitchen-chart-bars">
                        {snapshot.monthlyKitchenExpenses.map((item) => (
                          <div className="operator-kitchen-bar-group" key={item.month}>
                            <div className="operator-kitchen-bar">
                              <i className="ingredients" style={{ height: `${(item.ingredients / expenseChartMaximum) * 100}%` }} />
                              <i className="drinks" style={{ height: `${(item.drinks / expenseChartMaximum) * 100}%` }} />
                              <i className="operations" style={{ height: `${(item.operations / expenseChartMaximum) * 100}%` }} />
                            </div>
                            <span>{item.month}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </article>

                <article className="operator-report-card operator-expense-proportion">
                  <div className="operator-report-card-heading"><h2><Leaf size={20} /> Proporsi Pengeluaran</h2></div>
                  <div className="operator-expense-proportion-body">
                    <div
                      className="operator-expense-donut"
                      role="img"
                      aria-label={`Total pengeluaran ${formatCurrency(totalExpenseAmount)}; bahan makanan ${snapshot.expenseBreakdown[0]?.percentage ?? "0%"}, minuman ${snapshot.expenseBreakdown[1]?.percentage ?? "0%"}, operasional ${snapshot.expenseBreakdown[2]?.percentage ?? "0%"}`}
                      style={{
                        background: totalExpenseAmount > 0
                          ? `conic-gradient(#299755 0 ${foodExpensePercent}%, #a5e98d ${foodExpensePercent}% ${foodExpensePercent + drinksExpensePercent}%, #ffd34e ${foodExpensePercent + drinksExpensePercent}% 100%)`
                          : "conic-gradient(#e9f1e8 0 100%)",
                      }}
                    >
                      <div><strong>{formatCompactCurrency(totalExpenseAmount)}</strong><span>Total</span></div>
                    </div>
                    <div className="operator-expense-breakdown">
                      {snapshot.expenseBreakdown.map((item) => (
                        <div key={item.label}><i className={item.color} /><span>{item.label}</span><strong>{item.percentage}</strong></div>
                      ))}
                    </div>
                    <div className="operator-expense-mascot">
                      <Image src="/images/Cheerful%20Kawaii%20Cat%20Chef%20with%20Cloche.png" alt="Kucing chef FitBite menyajikan hidangan" width={230} height={153} />
                    </div>
                  </div>
                </article>
              </section>

              <section className="operator-kitchen-details">
                <article className="operator-report-card operator-expense-history">
                  <div className="operator-report-card-heading">
                    <h2><CalendarDays size={19} /> Riwayat Transaksi Pengeluaran</h2>
                    <span className="operator-kitchen-detail-link">Laporan {reportLabel}</span>
                  </div>
                  <div className="operator-expense-history-wrap">
                    <table className="operator-expense-history-table">
                      <thead><tr><th>Tanggal</th><th>Kategori</th><th>Keterangan</th><th>Jumlah</th></tr></thead>
                      <tbody>
                        {snapshot.kitchenExpenses.map((expense) => <tr key={expense.id}><td>{expense.date}</td><td>{expense.category}</td><td>{expense.note}</td><td>{formatCurrency(expense.amount)}</td></tr>)}
                        {snapshot.kitchenExpenses.length === 0 && <tr><td colSpan={4}>Belum ada pengeluaran yang dicatat.</td></tr>}
                      </tbody>
                      <tfoot><tr><th colSpan={3}>Total Pengeluaran</th><th>{formatCurrency(totalExpenseAmount)}</th></tr></tfoot>
                    </table>
                  </div>
                </article>

                <article className="operator-report-card operator-stock-summary">
                  <div className="operator-report-card-heading">
                    <h2><ChefHat size={19} /> Ringkasan Stok Bahan</h2>
                    <span className="operator-kitchen-detail-link">Stok terkini</span>
                  </div>
                  <div className="operator-stock-list">
                    {snapshot.kitchenStock.map((item) => (
                      <div className="operator-stock-row" key={item.name}>
                        <span className="operator-stock-emoji" aria-hidden="true">{item.icon}</span>
                        <span className="operator-stock-copy"><strong>{item.name}</strong><small>Stok: {item.quantity}</small></span>
                        <span className="operator-stock-level"><i className={item.status === "Aman" ? "safe" : "restock"} style={{ width: item.level }} /></span>
                        <span className={`operator-stock-status${item.status === "Aman" ? " safe" : " restock"}`}>{item.status}</span>
                      </div>
                    ))}
                    {snapshot.kitchenStock.length === 0 && <p>Belum ada data stok di inventaris.</p>}
                  </div>
                </article>
              </section>
            </div>
          )}

          {activeReport === "perkembangan" && (
            <section className="operator-progress-report" id="perkembangan">
              <nav className="operator-growth-tabs" aria-label="Bagian laporan perkembangan">
                <a className={activeGrowthTab === "growth-users" ? "active" : ""} href="#growth-users" onClick={() => setActiveGrowthTab("growth-users")}><Users size={17} />Pertumbuhan Pengguna</a>
                <a className={activeGrowthTab === "service-performance" ? "active" : ""} href="#service-performance" onClick={() => setActiveGrowthTab("service-performance")}><ChartNoAxesColumnIncreasing size={17} />Performa Layanan</a>
                <a className={activeGrowthTab === "system-summary" ? "active" : ""} href="#system-summary" onClick={() => setActiveGrowthTab("system-summary")}><Leaf size={17} />Ringkasan Sistem</a>
              </nav>

              <section className="operator-growth-metrics" id="growth-users">
                {snapshot.userGrowthMetrics.map(({ label, value, change, trendValues, Icon }) => (
                  <article className="operator-growth-metric" key={label}>
                    <span className="operator-growth-metric-icon"><Icon size={20} /></span>
                    <div className="operator-growth-metric-copy"><small>{label}</small><strong>{value}</strong></div>
                    <span className="operator-growth-metric-change">{change >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{formatChange(change)}</span>
                    <svg className="operator-growth-sparkline" viewBox="0 0 100 32" aria-hidden="true"><polyline points={getSparklinePoints(trendValues)} /></svg>
                  </article>
                ))}
              </section>

              <section className="operator-growth-analytics">
                <article className="operator-report-card operator-user-growth-card">
                  <div className="operator-report-card-heading">
                    <h2><ChartNoAxesColumnIncreasing size={20} /> Grafik Pertumbuhan Pengguna</h2>
                    <span className="operator-chart-period">Bulanan <ChevronDown size={13} /></span>
                  </div>
                  <div className="operator-growth-chart-legend">
                    <span><i className="total-users" />Total Pengguna</span>
                    <span><i className="employees" />Karyawan</span>
                    <span><i className="kitchen-team" />Admin Dapur</span>
                  </div>
                  <div className="operator-user-growth-chart" role="img" aria-label={`Grafik pertumbuhan pengguna selama lima bulan hingga ${reportLabel}`}>
                    <div className="operator-user-growth-y-axis">
                      {[growthChartMaximum, growthChartMaximum * 2 / 3, growthChartMaximum / 3, 0].map((value) => <span key={value}>{value >= 1000 ? `${(value / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })}k` : value.toLocaleString("id-ID")}</span>)}
                    </div>
                    <div className="operator-user-growth-plot">
                      <div className="operator-user-growth-gridlines"><i /><i /><i /><i /></div>
                      <div className="operator-user-growth-bars">
                        {snapshot.growthData.map((item) => (
                          <div className="operator-user-growth-group" key={item.month}>
                            <div>
                              <i className="total-users" style={{ height: `${(item.totalUsers / growthChartMaximum) * 100}%` }} />
                              <i className="employees" style={{ height: `${(item.employees / growthChartMaximum) * 100}%` }} />
                              <i className="kitchen-team" style={{ height: `${(item.kitchenTeam / growthChartMaximum) * 100}%` }} />
                            </div>
                            <span>{item.month}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </article>

                <article className="operator-report-card operator-user-distribution">
                  <div className="operator-report-card-heading"><h2><ChartNoAxesColumnIncreasing size={20} /> Distribusi Pengguna</h2></div>
                  <div className="operator-user-distribution-body">
                    <div
                      className="operator-user-donut"
                      role="img"
                      aria-label={`Distribusi dari ${snapshot.distribution.total} pengguna: karyawan ${employeePercent.toLocaleString("id-ID", { maximumFractionDigits: 1 })} persen, tim dapur ${kitchenPercent.toLocaleString("id-ID", { maximumFractionDigits: 1 })} persen, operator ${(100 - employeePercent - kitchenPercent).toLocaleString("id-ID", { maximumFractionDigits: 1 })} persen`}
                      style={{
                        background: snapshot.distribution.total > 0
                          ? `conic-gradient(#299755 0 ${employeePercent}%, #a9e97e ${employeePercent}% ${employeePercent + kitchenPercent}%, #ffd34e ${employeePercent + kitchenPercent}% 100%)`
                          : "conic-gradient(#e9f1e8 0 100%)",
                      }}
                    >
                      <div><strong>{snapshot.distribution.total.toLocaleString("id-ID")}</strong><span>Total User</span></div>
                    </div>
                    <div className="operator-user-distribution-legend">
                      <div><i className="employees" /><span>Karyawan</span><strong>{employeePercent.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%</strong></div>
                      <div><i className="kitchen-team" /><span>Admin Dapur</span><strong>{kitchenPercent.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%</strong></div>
                      <div><i className="customers" /><span>Operator</span><strong>{Math.max(0, 100 - employeePercent - kitchenPercent).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%</strong></div>
                    </div>
                    <div className="operator-growth-mascot">
                      <Image src="/images/operator-cat-mascot.png" alt="Maskot FitBite menyambut pertumbuhan pengguna" width={200} height={200} />
                    </div>
                  </div>
                </article>
              </section>

              <section className="operator-growth-details">
                <article className="operator-report-card operator-subscription-growth-card" id="service-performance">
                  <div className="operator-report-card-heading">
                    <h2><ChartNoAxesColumnIncreasing size={20} /> Pertumbuhan Langganan</h2>
                    <a href="#service-performance">{formatChange(subscriptionGrowthChange)} <ArrowRight size={14} /></a>
                  </div>
                  <div className="operator-subscription-chart" role="img" aria-label={`Jumlah langganan per bulan hingga ${reportLabel}`}>
                    <div className="operator-subscription-y-axis">
                      {[subscriptionChartMaximum, subscriptionChartMaximum * 2 / 3, subscriptionChartMaximum / 3, 0].map((value) => <span key={value}>{Math.round(value).toLocaleString("id-ID")}</span>)}
                    </div>
                    <div className="operator-subscription-plot">
                      <div className="operator-subscription-gridlines"><i /><i /><i /><i /></div>
                      <svg viewBox="0 0 500 150" preserveAspectRatio="none" aria-hidden="true">
                        <polygon points={`0,${145 - ((snapshot.subscriptionGrowth[0]?.total ?? 0) / subscriptionChartMaximum) * 130} ${snapshot.subscriptionGrowth.map((item, index) => `${index * 125},${145 - (item.total / subscriptionChartMaximum) * 130}`).join(" ")} 500,145`} />
                        <polyline points={snapshot.subscriptionGrowth.map((item, index) => `${index * 125},${145 - (item.total / subscriptionChartMaximum) * 130}`).join(" ")} />
                        {snapshot.subscriptionGrowth.map((item, index) => <circle key={item.month} cx={index * 125} cy={145 - (item.total / subscriptionChartMaximum) * 130} r="4" />)}
                      </svg>
                      <div className="operator-subscription-values">{snapshot.subscriptionGrowth.map((item, index) => <span key={item.month} style={{ left: `${index * 25}%`, top: `${(1 - item.total / subscriptionChartMaximum) * 78}%` }}>{item.total.toLocaleString("id-ID")}</span>)}</div>
                      <div className="operator-subscription-labels">{snapshot.subscriptionGrowth.map((item) => <span key={item.month}>{item.month}</span>)}</div>
                    </div>
                  </div>
                </article>

                <article className="operator-report-card operator-user-activity-card" id="system-summary">
                  <div className="operator-report-card-heading"><h2><CalendarDays size={20} /> Aktivitas Pengguna</h2><a href="#system-summary">Lihat Detail <ArrowRight size={14} /></a></div>
                  <div className="operator-user-activity-list">
                    {snapshot.userActivities.map(({ id, description, time, category, Icon }) => (
                      <div className="operator-user-activity" key={id}>
                        <span className="operator-user-activity-icon"><Icon size={19} /></span>
                        <div><strong>{description}</strong><small>{time}</small></div>
                        <span className={`operator-user-activity-category ${category === "Karyawan" ? "employee" : category === "Admin Dapur" ? "kitchen" : "customer"}`}>{category}</span>
                      </div>
                    ))}
                    {snapshot.userActivities.length === 0 && <p>Belum ada aktivitas pada periode ini.</p>}
                  </div>
                </article>
              </section>
            </section>
          )}

          <p className="operator-reports-demo-note">Data laporan disinkronkan dari akun, pesanan, langganan, inventaris, dan pengeluaran FitBite.</p>
          <p className="operator-report-print-footer">Dokumen ini dibuat melalui Portal Operator FitBite.</p>
        </div>
      </section>
      {showExpenseForm && (
        <div className="operator-expense-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setShowExpenseForm(false);
        }}>
          <section className="operator-expense-modal" role="dialog" aria-modal="true" aria-labelledby="operator-expense-modal-title">
            <header>
              <div><h2 id="operator-expense-modal-title">Catat Pengeluaran Dapur</h2><p>Pengeluaran ini langsung masuk ke laporan.</p></div>
              <button type="button" aria-label="Tutup form" onClick={() => setShowExpenseForm(false)}><X size={19} /></button>
            </header>
            <form onSubmit={saveExpense}>
              <label>
                <span>Tanggal</span>
                <input
                  type="date"
                  value={expenseDraft.date}
                  min={`${monthOptions[monthOptions.length - 1]}-01`}
                  max={localDateInputValue()}
                  onChange={(event) => setExpenseDraft((current) => ({ ...current, date: event.target.value }))}
                  required
                />
              </label>
              <label>
                <span>Kategori</span>
                <select
                  value={expenseDraft.category}
                  onChange={(event) => setExpenseDraft((current) => ({ ...current, category: event.target.value as ExpenseCategory }))}
                >
                  {Object.entries(expenseCategoryLabels).map(([category, label]) => <option key={category} value={category}>{label}</option>)}
                </select>
              </label>
              <label>
                <span>Nominal (Rp)</span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={expenseDraft.amount}
                  onChange={(event) => setExpenseDraft((current) => ({ ...current, amount: event.target.value }))}
                  required
                />
              </label>
              <label>
                <span>Keterangan</span>
                <textarea
                  value={expenseDraft.note}
                  onChange={(event) => setExpenseDraft((current) => ({ ...current, note: event.target.value }))}
                  maxLength={240}
                  rows={3}
                  required
                />
              </label>
              {expenseFeedback && <p className="operator-expense-modal-feedback" role="alert">{expenseFeedback}</p>}
              <footer>
                <button type="button" className="secondary" onClick={() => setShowExpenseForm(false)}>Batal</button>
                <button type="submit" disabled={isSavingExpense}><Check size={16} />{isSavingExpense ? "Menyimpan..." : "Simpan Pengeluaran"}</button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
