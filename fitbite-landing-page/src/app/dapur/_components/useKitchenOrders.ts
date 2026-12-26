"use client";

import { useEffect, useRef, useState } from "react";
import { reportBackendError } from "@/lib/backend-errors";
import { supabase } from "@/lib/supabase";
import type { KitchenOrder, KitchenOrderStatus } from "./orders-data";

function getLocalDateTime(isoDate: string) {
  const date = new Date(isoDate);
  return {
    date: new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(date),
    time: `${new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZone: "Asia/Jakarta",
    }).format(date)} WIB`,
  };
}

export function useKitchenOrders() {
  const [orders, setOrders] = useState<KitchenOrder[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const previousStatuses = useRef(new Map<string, KitchenOrderStatus>());
  const writeQueue = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;

    async function loadOrders() {
      const { data, error } = await supabase
        .from("orders")
        .select("id, customer_name, menu_label, quantity, total, method, status, ordered_at")
        .order("ordered_at", { ascending: false });

      if (error) {
        reportBackendError("Pesanan dapur gagal dimuat", error);
        return;
      }
      if (!active) return;

      const rows = data ?? [];
      previousStatuses.current = new Map(rows.map((row) => [row.id, row.status]));
      setOrders(rows.map((row) => ({
        id: row.id,
        customer: row.customer_name,
        menu: row.menu_label,
        quantity: row.quantity,
        total: Number(row.total),
        method: row.method,
        status: row.status,
        ...getLocalDateTime(row.ordered_at),
      })));
      setIsLoaded(true);
    }

    void loadOrders();
    const channel = supabase
      .channel("kitchen-orders")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        void loadOrders();
      })
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          reportBackendError("Koneksi realtime pesanan gagal", new Error(status));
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
      const changes = orders.filter((order) => previousStatuses.current.get(order.id) !== order.status);
      for (const order of changes) {
        const { error } = await supabase
          .from("orders")
          .update({ status: order.status })
          .eq("id", order.id);
        if (error) throw error;
        previousStatuses.current.set(order.id, order.status);
      }
    }).catch((error: unknown) => {
      reportBackendError("Status pesanan gagal disimpan", error);
    });
  }, [isLoaded, orders]);

  return [orders, setOrders] as const;
}
