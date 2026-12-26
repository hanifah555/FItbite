export type KitchenRequestStatus = "Menunggu Konfirmasi" | "Diproses" | "Selesai";

export type KitchenRequest = {
  id: string;
  customer: string;
  item: string;
  quantity: number;
  unit: string;
  note: string;
  status: KitchenRequestStatus;
  date: string;
  time: string;
  image: string;
};

const requestDate = "2026-11-19";

export const initialKitchenRequests: KitchenRequest[] = [
  {
    id: "REQ-001",
    customer: "Siti Nurhaliza",
    item: "Nasi Putih Tambahan",
    quantity: 1,
    unit: "porsi",
    note: "Mohon tambahan nasi ya, terima kasih!",
    status: "Menunggu Konfirmasi",
    date: requestDate,
    time: "12:30",
    image: "/images/menu-oatmeal.jpg",
  },
  {
    id: "REQ-002",
    customer: "Budi Santoso",
    item: "Sup Ayam Tambahan",
    quantity: 1,
    unit: "mangkuk",
    note: "Bisa tambah sup ayam?",
    status: "Menunggu Konfirmasi",
    date: requestDate,
    time: "13:15",
    image: "/images/menu-ayam-kari.jpg",
  },
  {
    id: "REQ-003",
    customer: "Dewi Lestari",
    item: "Sayur Bayam Tambahan",
    quantity: 1,
    unit: "porsi",
    note: "Mohon tambahan sayur, ya.",
    status: "Menunggu Konfirmasi",
    date: requestDate,
    time: "14:00",
    image: "/images/menu-salad.jpg",
  },
  {
    id: "REQ-004",
    customer: "Ahmad Fauzi",
    item: "Buah Potong",
    quantity: 1,
    unit: "cup",
    note: "Kalau masih ada, saya ingin buah tambahan.",
    status: "Diproses",
    date: requestDate,
    time: "14:10",
    image: "/images/menu-buah.jpg",
  },
  {
    id: "REQ-005",
    customer: "Rina Anggraini",
    item: "Tempe Tambahan",
    quantity: 1,
    unit: "porsi",
    note: "Boleh tambah tempe satu porsi?",
    status: "Selesai",
    date: requestDate,
    time: "11:45",
    image: "/images/menu-tempe.jpg",
  },
  {
    id: "REQ-006",
    customer: "Andi Pratama",
    item: "Telur Rebus",
    quantity: 1,
    unit: "butir",
    note: "Mohon tambahan telur rebus.",
    status: "Selesai",
    date: requestDate,
    time: "11:30",
    image: "/images/menu-ayam-panggang.jpg",
  },
  {
    id: "REQ-007",
    customer: "Maya Putri",
    item: "Yogurt Buah",
    quantity: 1,
    unit: "cup",
    note: "Tambahkan yogurt buah untuk pencuci mulut.",
    status: "Selesai",
    date: requestDate,
    time: "11:20",
    image: "/images/menu-yougurt.jpg",
  },
  {
    id: "REQ-008",
    customer: "Fajar Hidayat",
    item: "Salad Sayur",
    quantity: 1,
    unit: "porsi",
    note: "Salad tanpa saus pedas, ya.",
    status: "Selesai",
    date: requestDate,
    time: "11:05",
    image: "/images/menu-salad.jpg",
  },
  {
    id: "REQ-009",
    customer: "Nadia Permata",
    item: "Nasi Merah Tambahan",
    quantity: 1,
    unit: "porsi",
    note: "Mohon nasi merah tambahan.",
    status: "Selesai",
    date: requestDate,
    time: "10:50",
    image: "/images/menu-oatmeal.jpg",
  },
];

export function isKitchenRequest(value: unknown): value is KitchenRequest {
  return (
    typeof value === "object"
    && value !== null
    && "id" in value && typeof value.id === "string"
    && "customer" in value && typeof value.customer === "string"
    && "item" in value && typeof value.item === "string"
    && "quantity" in value && typeof value.quantity === "number" && Number.isFinite(value.quantity) && value.quantity > 0
    && "unit" in value && typeof value.unit === "string"
    && "note" in value && typeof value.note === "string"
    && "status" in value && (value.status === "Menunggu Konfirmasi" || value.status === "Diproses" || value.status === "Selesai")
    && "date" in value && typeof value.date === "string"
    && "time" in value && typeof value.time === "string"
    && "image" in value && typeof value.image === "string"
  );
}
