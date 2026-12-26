"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ChevronDown, Users } from "lucide-react";
import { reportBackendError } from "@/lib/backend-errors";
import { supabase } from "@/lib/supabase";

type OperatorIdentityBadgeProps = {
  className?: string;
  copyClassName?: string;
};

function getInitials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] ?? "").join("").toUpperCase() || "OP";
}

export default function OperatorIdentityBadge({ className = "", copyClassName = "" }: OperatorIdentityBadgeProps) {
  const [name, setName] = useState("Operator");
  const [avatarUrl, setAvatarUrl] = useState("");

  useEffect(() => {
    let active = true;
    let channel: ReturnType<typeof supabase.channel> | undefined;

    async function loadIdentity() {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      const user = authData.user;
      if (authError) {
        reportBackendError("Identitas operator gagal dimuat", authError);
        return;
      }
      if (!user) {
        reportBackendError("Identitas operator gagal dimuat", new Error("Sesi operator tidak tersedia."));
        return;
      }
      const authenticatedUser = user;

      async function loadProfile() {
        const { data, error } = await supabase
          .from("profiles")
          .select("full_name, avatar_path")
          .eq("id", authenticatedUser.id)
          .maybeSingle();

        if (error) {
          reportBackendError("Profil operator gagal dimuat", error);
          return;
        }
        if (!active) return;

        const metadataName = authenticatedUser.user_metadata?.full_name ?? authenticatedUser.user_metadata?.name;
        setName(data?.full_name?.trim() || (typeof metadataName === "string" ? metadataName : "") || authenticatedUser.email?.split("@")[0] || "Operator");
        setAvatarUrl(data?.avatar_path
          ? supabase.storage.from("fitbite-avatars").getPublicUrl(data.avatar_path).data.publicUrl
          : "");
      }

      await loadProfile();
      if (!active) return;

      channel = supabase
        .channel(`operator-identity-${authenticatedUser.id}`)
        .on("postgres_changes", {
          event: "*",
          schema: "public",
          table: "profiles",
          filter: `id=eq.${authenticatedUser.id}`,
        }, () => {
          void loadProfile();
        })
        .subscribe((status) => {
          if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            reportBackendError("Koneksi realtime profil operator gagal", new Error(status));
          }
        });
    }

    void loadIdentity();
    return () => {
      active = false;
      if (channel) void supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div className={`operator-user-pill ${className}`.trim()}>
      <span className="operator-user-avatar">
        {avatarUrl
          ? <Image src={avatarUrl} alt="" width={28} height={28} unoptimized />
          : <Users size={17} />}
      </span>
      <span className={copyClassName || undefined}><strong>{name}</strong><small>Operator</small></span>
      <ChevronDown size={15} />
    </div>
  );
}
