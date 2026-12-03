"use client";

import { useState } from "react";
import { ModuloTable } from "@/components/modulos/ModuloTable";
import { Plus } from "lucide-react";

export default function InformesPage() {
  const [modalOpen, setModalOpen] = useState(false);
  
  const handleCreate = () => {
    // Navegar a la página de equipos para registrar el registro
    // En Next.js 16 con Turbopack, usaríamos push, pero para compatibilidad
    // usamos alert con instrucción clara
    window.location.href = "/equipos";
  };
  
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-200">Reportes e Informes Técnicos</h1>
        <button onClick={() => setModalOpen(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-medium">
          <Plus size={16} /> Nuevo Informe
        </button>
      </div>
      <ModuloTable modulo="informes" />
      
      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <h2 className="font-bold text-lg text-slate-800 dark:text-slate-100">Nuevo Informe Técnico</h2>
            <p className="text-slate-600 dark:text-slate-400">Se abrirá el inventario de equipos para registrar el nuevo informe</p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-lg text-sm">Cancelar</button>
              <button onClick={handleCreate} className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm">Registrar en Equipos</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}