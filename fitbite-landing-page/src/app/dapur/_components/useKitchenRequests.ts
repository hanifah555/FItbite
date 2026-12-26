"use client";

import { useEffect, useRef, useState } from "react";
import { reportBackendError } from "@/lib/backend-errors";
import { supabase } from "@/lib/supabase";
import type { KitchenRequest, KitchenRequestStatus } from "./requests-data";

function getRequestTime(isoDate: string) {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Asia/Jakarta",
  }).format(new Date(isoDate));
}

export function useKitchenRequests() {
  const [requests, setRequests] = useState<KitchenRequest[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const previousStatuses = useRef(new Map<string, KitchenRequestStatus>());
  const writeQueue = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;

    async function loadRequests() {
      const { data, error } = await supabase
        .from("additional_requests")
        .select("id, customer_name, item, quantity, unit, note, status, image_url, requested_for, created_at")
        .order("created_at", { ascending: false });

      if (error) {
        reportBackendError("Request tambahan gagal dimuat", error);
        return;
      }
      if (!active) return;

      const rows = data ?? [];
      previousStatuses.current = new Map(rows.map((row) => [row.id, row.status]));
      setRequests(rows.map((row) => ({
        id: row.id,
        customer: row.customer_name,
        item: row.item,
        quantity: Number(row.quantity),
        unit: row.unit,
        note: row.note,
        status: row.status,
        date: row.requested_for,
        time: getRequestTime(row.created_at),
        image: row.image_url,
      })));
      setIsLoaded(true);
    }

    void loadRequests();
    const channel = supabase
      .channel("kitchen-additional-requests")
      .on("postgres_changes", { event: "*", schema: "public", table: "additional_requests" }, () => {
        void loadRequests();
      })
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          reportBackendError("Koneksi realtime request tambahan gagal", new Error(status));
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
      const changes = requests.filter((request) =>
        previousStatuses.current.get(request.id) !== request.status,
      );
      for (const request of changes) {
        const { error } = await supabase
          .from("additional_requests")
          .update({ status: request.status })
          .eq("id", request.id);
        if (error) throw error;
        previousStatuses.current.set(request.id, request.status);
      }
    }).catch((error: unknown) => {
      reportBackendError("Status request gagal disimpan", error);
    });
  }, [isLoaded, requests]);

  return [requests, setRequests] as const;
}
