"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { ModuloTable } from "@/components/modulos/ModuloTable";

export default function IPInventarioPage() {
  const [modalOpen, setModalOpen] = useState(false);
  
  const handleNavigate = () => {
    window.location.href = "/dashboard/equipos";
  };
  
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-200">Matriz IP / Subredes</h1>
        <button onClick={handleNavigate} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-medium">
          <Plus size={16} /> Nueva Subred
        </button>
      </div>
      <ModuloTable modulo="ip-inventario" />
    </div>
  );
}