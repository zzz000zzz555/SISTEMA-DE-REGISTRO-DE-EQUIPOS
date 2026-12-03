"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { IPInventarioClient } from "@/components/ip/IPInventarioClient";

export default function IPInventarioPage() {
  const [props, setProps] = useState<any>(null);
  useEffect(() => {
    const sb = createClient();
    sb.from("ip_inventario").select("*").order("octeto_3").order("octeto_4")
      .then(({ data }) => setProps({ items: data ?? [] }));
  }, []);
  if (!props) return <div className="text-slate-400">Cargando...</div>;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-200">Matriz IP / Subredes</h1>
        <button onClick={() => alert("Función: abrir formulario para nueva subred IP")} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-medium">
          <Plus size={16} /> Nueva Subred
        </button>
      </div>
      <IPInventarioClient {...props} />
    </div>
  );
}