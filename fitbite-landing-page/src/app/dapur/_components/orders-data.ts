export type KitchenOrderStatus = "Baru" | "Diproses" | "Dalam Proses" | "Siap Diantar" | "Selesai";
export type KitchenOrderMethod = "FitBite" | "GoFood" | "GrabFood";

export type KitchenOrder = {
  id: string;
  customer: string;
  menu: string;
  quantity: number;
  total: number;
  method: KitchenOrderMethod;
  status: KitchenOrderStatus;
  date: string;
  time: string;
};

const orderDate = "2026-11-19";

const firstOrders: KitchenOrder[] = [
  { id: "FBD-001", customer: "Siti Nurhaliza", menu: "Nasi Ayam Geprek + Es Teh", quantity: 1, total: 25000, method: "GoFood", status: "Baru", date: orderDate, time: "10:15 WIB" },
  { id: "FBD-002", customer: "Budi Santoso", menu: "Ayam Bakar Madu + Nasi", quantity: 2, total: 60000, method: "GrabFood", status: "Diproses", date: orderDate, time: "10:20 WIB" },
  { id: "FBD-003", customer: "Dewi Lestari", menu: "Bowl Tempe Tahu + Es Jeruk", quantity: 1, total: 22000, method: "GoFood", status: "Siap Diantar", date: orderDate, time: "10:25 WIB" },
  { id: "FBD-004", customer: "Ahmad Fauzi", menu: "Nasi Goreng Sehat + Es Teh", quantity: 1, total: 28000, method: "GrabFood", status: "Dalam Proses", date: orderDate, time: "10:30 WIB" },
  { id: "FBD-005", customer: "Rina Anggraini", menu: "Sup Sayur + Nasi", quantity: 1, total: 20000, method: "GoFood", status: "Selesai", date: orderDate, time: "10:35 WIB" },
];

const additionalOrderDetails: Omit<KitchenOrder, "id" | "date" | "time">[] = [
  { customer: "Andi Pratama", menu: "Salad Ayam Segar", quantity: 1, total: 32000, method: "GrabFood", status: "Diproses" },
  { customer: "Maya Putri", menu: "Nasi Merah Ayam Kari", quantity: 2, total: 52000, method: "GoFood", status: "Dalam Proses" },
  { customer: "Fajar Hidayat", menu: "Oatmeal Pisang Madu", quantity: 1, total: 18000, method: "GrabFood", status: "Baru" },
  { customer: "Nadia Permata", menu: "Salmon Panggang + Nasi", quantity: 1, total: 48000, method: "GoFood", status: "Dalam Proses" },
  { customer: "Rizky Maulana", menu: "Bowl Tempe Tahu", quantity: 2, total: 36000, method: "GrabFood", status: "Diproses" },
  { customer: "Intan Sari", menu: "Nasi Ayam Geprek", quantity: 1, total: 22000, method: "GoFood", status: "Siap Diantar" },
  { customer: "Dimas Saputra", menu: "Ayam Bakar Madu + Nasi", quantity: 1, total: 30000, method: "GrabFood", status: "Siap Diantar" },
  { customer: "Laras Wati", menu: "Sup Sayur + Nasi", quantity: 2, total: 40000, method: "GoFood", status: "Siap Diantar" },
  { customer: "Yoga Prasetyo", menu: "Nasi Goreng Sehat", quantity: 1, total: 24000, method: "GrabFood", status: "Siap Diantar" },
  { customer: "Ayu Safitri", menu: "Salad Ayam Segar", quantity: 1, total: 32000, method: "GoFood", status: "Siap Diantar" },
  { customer: "Reza Kurniawan", menu: "Nasi Merah Ayam Kari", quantity: 1, total: 26000, method: "GrabFood", status: "Siap Diantar" },
  { customer: "Dina Maharani", menu: "Bowl Tempe Tahu + Es Jeruk", quantity: 1, total: 28000, method: "GoFood", status: "Siap Diantar" },
  { customer: "Eko Nugroho", menu: "Ayam Bakar Madu + Nasi", quantity: 1, total: 30000, method: "GrabFood", status: "Siap Diantar" },
  { customer: "Vina Oktavia", menu: "Sup Sayur + Nasi", quantity: 1, total: 20000, method: "GoFood", status: "Siap Diantar" },
  { customer: "Taufik Akbar", menu: "Nasi Ayam Geprek + Es Teh", quantity: 1, total: 25000, method: "GrabFood", status: "Siap Diantar" },
  { customer: "Putri Amelia", menu: "Oatmeal Pisang Madu", quantity: 2, total: 36000, method: "GoFood", status: "Siap Diantar" },
  { customer: "Nina Kartika", menu: "Nasi Goreng Sehat + Es Teh", quantity: 1, total: 28000, method: "GoFood", status: "Selesai" },
  { customer: "Gilang Ramadhan", menu: "Bowl Tempe Tahu", quantity: 1, total: 18000, method: "GrabFood", status: "Selesai" },
  { customer: "Citra Puspita", menu: "Ayam Bakar Madu + Nasi", quantity: 1, total: 30000, method: "GoFood", status: "Selesai" },
];

const additionalTimes = [
  "10:40 WIB", "10:45 WIB", "10:50 WIB", "10:55 WIB", "11:00 WIB",
  "11:05 WIB", "11:10 WIB", "11:15 WIB", "11:20 WIB", "11:25 WIB",
  "11:30 WIB", "11:35 WIB", "11:40 WIB", "11:45 WIB", "11:50 WIB",
  "11:55 WIB", "12:00 WIB", "12:05 WIB", "12:10 WIB",
];

export const initialKitchenOrders: KitchenOrder[] = [
  ...firstOrders,
  ...additionalOrderDetails.map((order, index) => ({
    ...order,
    id: `FBD-${String(index + 6).padStart(3, "0")}`,
    date: orderDate,
    time: additionalTimes[index],
  })),
];

export function isKitchenOrder(value: unknown): value is KitchenOrder {
  return (
    typeof value === "object"
    && value !== null
    && "id" in value && typeof value.id === "string"
    && "customer" in value && typeof value.customer === "string"
    && "menu" in value && typeof value.menu === "string"
    && "quantity" in value && typeof value.quantity === "number" && Number.isFinite(value.quantity) && value.quantity > 0
    && "total" in value && typeof value.total === "number" && Number.isFinite(value.total) && value.total >= 0
    && "method" in value && (value.method === "FitBite" || value.method === "GoFood" || value.method === "GrabFood")
    && "status" in value && (value.status === "Baru" || value.status === "Diproses" || value.status === "Dalam Proses" || value.status === "Siap Diantar" || value.status === "Selesai")
    && "date" in value && typeof value.date === "string"
    && "time" in value && typeof value.time === "string"
  );
}
