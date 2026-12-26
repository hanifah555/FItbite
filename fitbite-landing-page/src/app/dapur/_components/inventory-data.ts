export type KitchenInventoryCategory =
  | "Karbohidrat"
  | "Protein"
  | "Sayuran"
  | "Buah"
  | "Bumbu"
  | "Dairy";

export type KitchenInventoryItem = {
  id: string;
  name: string;
  category: KitchenInventoryCategory;
  quantity: number;
  unit: string;
  minQuantity: number;
  emoji: string;
};

export type KitchenInventoryStatus = "Aman" | "Menipis" | "Habis";

export const inventoryCategories: KitchenInventoryCategory[] = [
  "Karbohidrat",
  "Protein",
  "Sayuran",
  "Buah",
  "Bumbu",
  "Dairy",
];

function isKitchenInventoryCategory(value: unknown): value is KitchenInventoryCategory {
  return inventoryCategories.some((category) => category === value);
}

export const initialKitchenInventory: KitchenInventoryItem[] = [
  { id: "beras", name: "Beras", category: "Karbohidrat", quantity: 25, unit: "Kg", minQuantity: 10, emoji: "🍚" },
  { id: "ayam", name: "Ayam", category: "Protein", quantity: 3, unit: "Kg", minQuantity: 5, emoji: "🍗" },
  { id: "telur", name: "Telur", category: "Protein", quantity: 0, unit: "Butir", minQuantity: 10, emoji: "🥚" },
  { id: "wortel", name: "Wortel", category: "Sayuran", quantity: 5, unit: "Kg", minQuantity: 4, emoji: "🥕" },
  { id: "tomat", name: "Tomat", category: "Sayuran", quantity: 2, unit: "Kg", minQuantity: 5, emoji: "🍅" },
  { id: "bayam", name: "Bayam", category: "Sayuran", quantity: 10, unit: "Ikat", minQuantity: 3, emoji: "🥬" },
  { id: "tahu", name: "Tahu", category: "Protein", quantity: 20, unit: "Papan", minQuantity: 5, emoji: "🧈" },
  { id: "tempe", name: "Tempe", category: "Protein", quantity: 15, unit: "Papan", minQuantity: 5, emoji: "🫘" },
  { id: "ikan", name: "Ikan", category: "Protein", quantity: 12, unit: "Kg", minQuantity: 4, emoji: "🐟" },
  { id: "daging-sapi", name: "Daging Sapi", category: "Protein", quantity: 7, unit: "Kg", minQuantity: 3, emoji: "🥩" },
  { id: "sosis", name: "Sosis", category: "Protein", quantity: 10, unit: "Pack", minQuantity: 3, emoji: "🌭" },
  { id: "udang", name: "Udang", category: "Protein", quantity: 8, unit: "Kg", minQuantity: 3, emoji: "🍤" },
  { id: "kentang", name: "Kentang", category: "Karbohidrat", quantity: 20, unit: "Kg", minQuantity: 7, emoji: "🥔" },
  { id: "nasi-merah", name: "Beras Merah", category: "Karbohidrat", quantity: 18, unit: "Kg", minQuantity: 6, emoji: "🍚" },
  { id: "oatmeal", name: "Oatmeal", category: "Karbohidrat", quantity: 12, unit: "Kg", minQuantity: 3, emoji: "🥣" },
  { id: "jagung", name: "Jagung", category: "Karbohidrat", quantity: 15, unit: "Kg", minQuantity: 5, emoji: "🌽" },
  { id: "brokoli", name: "Brokoli", category: "Sayuran", quantity: 8, unit: "Kg", minQuantity: 3, emoji: "🥦" },
  { id: "timun", name: "Timun", category: "Sayuran", quantity: 9, unit: "Kg", minQuantity: 3, emoji: "🥒" },
  { id: "selada", name: "Selada", category: "Sayuran", quantity: 6, unit: "Kg", minQuantity: 2, emoji: "🥬" },
  { id: "bawang-merah", name: "Bawang Merah", category: "Bumbu", quantity: 14, unit: "Kg", minQuantity: 4, emoji: "🧅" },
  { id: "bawang-putih", name: "Bawang Putih", category: "Bumbu", quantity: 11, unit: "Kg", minQuantity: 3, emoji: "🧄" },
  { id: "cabai", name: "Cabai Merah", category: "Bumbu", quantity: 7, unit: "Kg", minQuantity: 2, emoji: "🌶️" },
  { id: "jahe", name: "Jahe", category: "Bumbu", quantity: 5, unit: "Kg", minQuantity: 2, emoji: "🫚" },
  { id: "santan", name: "Santan", category: "Bumbu", quantity: 9, unit: "Liter", minQuantity: 3, emoji: "🥥" },
  { id: "susu", name: "Susu", category: "Dairy", quantity: 1, unit: "Liter", minQuantity: 3, emoji: "🥛" },
  { id: "yogurt", name: "Yogurt", category: "Dairy", quantity: 12, unit: "Cup", minQuantity: 4, emoji: "🥣" },
  { id: "keju", name: "Keju", category: "Dairy", quantity: 10, unit: "Pack", minQuantity: 3, emoji: "🧀" },
  { id: "minyak", name: "Minyak Goreng", category: "Bumbu", quantity: 13, unit: "Liter", minQuantity: 4, emoji: "🫒" },
];

export function getKitchenInventoryStatus(item: KitchenInventoryItem): KitchenInventoryStatus {
  if (item.quantity <= 0) return "Habis";
  if (item.quantity <= item.minQuantity) return "Menipis";
  return "Aman";
}

export function isKitchenInventoryItem(value: unknown): value is KitchenInventoryItem {
  return (
    typeof value === "object"
    && value !== null
    && "id" in value && typeof value.id === "string"
    && "name" in value && typeof value.name === "string"
    && "category" in value && isKitchenInventoryCategory(value.category)
    && "quantity" in value && typeof value.quantity === "number" && Number.isFinite(value.quantity) && value.quantity >= 0
    && "unit" in value && typeof value.unit === "string"
    && "minQuantity" in value && typeof value.minQuantity === "number" && Number.isFinite(value.minQuantity) && value.minQuantity >= 0
    && "emoji" in value && typeof value.emoji === "string"
  );
}
