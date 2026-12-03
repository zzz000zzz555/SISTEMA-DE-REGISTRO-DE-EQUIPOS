"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { IPInventarioClient, type IPInventarioItem } from "@/components/ip/IPInventarioClient";

export default function IPInventarioPage() {
  const [items, setItems] = useState<IPInventarioItem[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const sb = createClient();
    sb.from("ip_inventario").select("*").order("ip_completa").then(({ data, error: queryError }) => {
      if (queryError) {
        setError(queryError.message);
        setItems([]);
        return;
      }
      setItems(data ?? []);
    });
  }, []);

  if (items === null) return <div className="text-slate-400">Cargando inventario IP...</div>;
  if (error) return <div role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">No se pudo cargar el inventario IP: {error}</div>;
  return <IPInventarioClient items={items} />;
}
