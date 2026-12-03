"use client";

import { ModuloTable } from "@/components/modulos/ModuloTable";
import { Plus } from "lucide-react";

export default function InformesPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-200">Reportes e Informes Técnicos</h1>
        <button onClick={() => alert("Función: abrir formulario para nuevo informe técnico")} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-medium">
          <Plus size={16} /> Nuevo Informe
        </button>
      </div>
      <ModuloTable modulo="informes" />
    </div>
  );
}
