"use client";

import { ModuloTable } from "@/components/modulos/ModuloTable";
import { Plus } from "lucide-react";

export default function IPPronatelPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-200">IP PRONATEL</h1>
        <button onClick={() => alert("Función: abrir formulario para nuevo registro PRONATEL")} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-medium">
          <Plus size={16} /> Nuevo PRONATEL
        </button>
      </div>
      <ModuloTable modulo="ip-pronatel" />
    </div>
  );
}
