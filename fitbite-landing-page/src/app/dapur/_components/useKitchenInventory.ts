"use client";

import { useEffect, useRef, useState } from "react";
import { reportBackendError } from "@/lib/backend-errors";
import { supabase } from "@/lib/supabase";
import type { KitchenInventoryItem } from "./inventory-data";

export function useKitchenInventory() {
  const [inventory, setInventory] = useState<KitchenInventoryItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const knownItems = useRef(new Map<string, KitchenInventoryItem>());
  const writeQueue = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;

    async function loadInventory() {
      const { data, error } = await supabase
        .from("inventory_items")
        .select("*")
        .order("name");

      if (error) {
        reportBackendError("Data stok gagal dimuat", error);
        return;
      }
      if (!active) return;
      const rows = data ?? [];
      const loadedItems = rows.map((row) => ({
        id: row.id,
        name: row.name,
        category: row.category,
        quantity: Number(row.quantity),
        unit: row.unit,
        minQuantity: Number(row.min_quantity),
        emoji: row.emoji,
      }));
      knownItems.current = new Map(loadedItems.map((item) => [item.id, item]));
      setInventory(loadedItems);
      setIsLoaded(true);
    }

    void loadInventory();
    const channel = supabase
      .channel("kitchen-inventory-items")
      .on("postgres_changes", { event: "*", schema: "public", table: "inventory_items" }, () => {
        void loadInventory();
      })
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          reportBackendError("Koneksi realtime stok gagal", new Error(status));
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (!isLoaded) return;

    writeQueue.current = writeQueue.current.then(async () => {
      const currentItems = new Map(inventory.map((item) => [item.id, item]));
      const changedItems = inventory.filter((item) =>
        JSON.stringify(knownItems.current.get(item.id)) !== JSON.stringify(item),
      );
      const removedIds = Array.from(knownItems.current.keys()).filter((id) => !currentItems.has(id));

      if (changedItems.length > 0) {
        const { error } = await supabase.from("inventory_items").upsert(changedItems.map((item) => ({
          id: item.id,
          name: item.name,
          category: item.category,
          quantity: item.quantity,
          unit: item.unit,
          min_quantity: item.minQuantity,
          emoji: item.emoji,
        })));
        if (error) throw error;
      }

      if (removedIds.length > 0) {
        const { error } = await supabase.from("inventory_items").delete().in("id", removedIds);
        if (error) throw error;
      }
      knownItems.current = currentItems;
    }).catch((error: unknown) => {
      reportBackendError("Perubahan stok gagal disimpan", error);
    });
  }, [inventory, isLoaded]);

  return [inventory, setInventory] as const;
}
