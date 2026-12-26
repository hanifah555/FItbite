"use client";

import { useEffect, useRef, useState } from "react";
import { reportBackendError } from "@/lib/backend-errors";
import { supabase } from "@/lib/supabase";
import type { KitchenMenuItem } from "./menu-data";

export function useKitchenMenus() {
  const [menuItems, setMenuItems] = useState<KitchenMenuItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const knownItems = useRef(new Map<string, KitchenMenuItem>());
  const writeQueue = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;

    async function loadMenus() {
      const { data, error } = await supabase
        .from("menu_items")
        .select("*")
        .order("name");

      if (error) {
        reportBackendError("Menu dapur gagal dimuat", error);
        return;
      }

      if (!active) return;
      const rows = data ?? [];
      const loadedItems = rows.map((row) => ({
        id: row.id,
        name: row.name,
        category: row.category,
        description: row.description,
        image: row.image_url,
        price: Number(row.price),
        stock: row.stock,
        calories: Number(row.calories),
        protein: Number(row.protein),
        fat: Number(row.fat),
        carbs: Number(row.carbs),
        allergens: row.allergens,
        available: row.available,
        showToday: row.show_today,
      }));
      knownItems.current = new Map(loadedItems.map((item) => [item.id, item]));
      setMenuItems(loadedItems);
      setIsLoaded(true);
    }

    void loadMenus();
    const channel = supabase
      .channel("kitchen-menu-items")
      .on("postgres_changes", { event: "*", schema: "public", table: "menu_items" }, () => {
        void loadMenus();
      })
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          reportBackendError("Koneksi realtime menu gagal", new Error(status));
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
      const currentItems = new Map(menuItems.map((item) => [item.id, item]));
      const changedItems = menuItems.filter((item) =>
        JSON.stringify(knownItems.current.get(item.id)) !== JSON.stringify(item),
      );
      const removedIds = Array.from(knownItems.current.keys()).filter((id) => !currentItems.has(id));

      if (changedItems.length > 0) {
        const { error } = await supabase.from("menu_items").upsert(changedItems.map((item) => ({
          id: item.id,
          name: item.name,
          category: item.category,
          description: item.description,
          image_url: item.image,
          price: item.price,
          stock: item.stock,
          calories: item.calories,
          protein: item.protein,
          fat: item.fat,
          carbs: item.carbs,
          allergens: item.allergens,
          available: item.available ?? true,
          show_today: item.showToday ?? true,
        })));
        if (error) throw error;
      }

      if (removedIds.length > 0) {
        const { error } = await supabase.from("menu_items").delete().in("id", removedIds);
        if (error) throw error;
      }
      knownItems.current = currentItems;
    }).catch((error: unknown) => {
      reportBackendError("Perubahan menu gagal disimpan", error);
    });
  }, [isLoaded, menuItems]);

  return [menuItems, setMenuItems] as const;
}
