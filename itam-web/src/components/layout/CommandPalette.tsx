"use client";

import { useEffect, useState } from "react";
import { Command } from "cmdk";
import { Search, Monitor, Wrench, Shield, Users, Boxes, FileText, Home } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getSession } from "@/lib/auth-client";
import { withBase } from "@/lib/utils";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: Home, group: "Módulos", adminOnly: false, perm: null as string | null },
  { href: "/equipos", label: "Equipos Patrimoniales", icon: Monitor, group: "Módulos", adminOnly: false, perm: "EQUIPOS_VER" as string | null },
  { href: "/mantenimientos", label: "Mantenimientos", icon: Wrench, group: "Módulos", adminOnly: false, perm: null as string | null },
  { href: "/catalogos", label: "Catálogos", icon: Boxes, group: "Módulos", adminOnly: false, perm: null as string | null },
  { href: "/roles", label: "Roles y Permisos", icon: Shield, group: "Módulos", adminOnly: true, perm: null as string | null },
  { href: "/modulos", label: "Gestión de Módulos", icon: Boxes, group: "Módulos", adminOnly: true, perm: null as string | null },
  { href: "/usuarios", label: "Usuarios y Sesiones", icon: Users, group: "Módulos", adminOnly: true, perm: "USUARIOS_ADMIN" as string | null },
  { href: "/auditoria", label: "Auditoría Forense", icon: FileText, group: "Módulos", adminOnly: true, perm: "AUDITORIA_VER" as string | null },
];

function isAdminSession() {
  const s = getSession();
  const roleName = (s?.rol?.nombre_rol ?? "").toUpperCase();
  const nivel = s?.rol?.nivel_jerarquia ?? 99;
  return s?.user?.id_rol === 1 || s?.user?.id_rol === 2 || nivel <= 2 || roleName.includes("ADMIN") || roleName.includes("JEFE");
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [equipos, setEquipos] = useState<{ id_equipo: string; codigo_patrimonial: string; codigo_barras: string; numero_serie: string | null }[]>([]);
  const [loadedEquipos, setLoadedEquipos] = useState(false);
  const [loadingEquipos, setLoadingEquipos] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [permisos, setPermisos] = useState<string[]>([]);

  useEffect(() => {
    setAdmin(isAdminSession());
    setPermisos(getSession()?.permisos ?? []);
  }, []);

  const visibleNav = nav.filter((n) => (!n.adminOnly || admin) && (!n.perm || admin || permisos.includes(n.perm)));

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    setAdmin(isAdminSession());
    setPermisos(getSession()?.permisos ?? []);
  }, [open]);

  // Cargar equipos solo cuando el usuario busca (evita demora al abrir)
  useEffect(() => {
    if (!open || loadedEquipos || query.trim().length < 2) return;
    let active = true;
    setLoadingEquipos(true);
    const sb = createClient();
    void (async () => {
      try {
        const { data, error } = await sb
          .from("equipos")
          .select("id_equipo,codigo_patrimonial,codigo_barras,numero_serie")
          .limit(200);
        if (!active) return;
        if (!error) {
          setEquipos(data ?? []);
          setLoadedEquipos(true);
        }
      } finally {
        if (active) setLoadingEquipos(false);
      }
    })();
    return () => { active = false; };
  }, [open, query, loadedEquipos]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const filteredEquipos = q.length < 2
    ? []
    : equipos.filter((e) =>
        e.codigo_patrimonial.toLowerCase().includes(q) ||
        (e.codigo_barras ?? "").toLowerCase().includes(q) ||
        (e.numero_serie ?? "").toLowerCase().includes(q)
      );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 bg-black/40 backdrop-blur-sm" onClick={() => setOpen(false)}>
      <div className="w-full max-w-xl" onClick={(e) => e.stopPropagation()}>
        <Command className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border overflow-hidden" shouldFilter={false}>
          <div className="flex items-center gap-2 px-4 border-b">
            <Search size={16} className="text-slate-400" />
            <Command.Input
              value={query}
              onValueChange={setQuery}
              placeholder="Buscar módulo o equipo (código/serie)..."
              className="flex-1 py-3 outline-none text-sm bg-transparent"
            />
            <kbd className="text-xs text-slate-400 border rounded px-1.5 py-0.5">Esc</kbd>
          </div>
          <Command.List className="max-h-80 overflow-y-auto p-2">
            <Command.Empty className="py-6 text-center text-sm text-slate-400">
              {loadingEquipos ? "Buscando..." : "Sin resultados"}
            </Command.Empty>
            <Command.Group heading="Módulos" className="text-xs text-slate-400 px-2 py-1">
              {visibleNav.filter((n) => !q || n.label.toLowerCase().includes(q)).map((n) => (
                <Command.Item
                  key={n.href}
                  value={n.label}
                  onSelect={() => { window.location.href = withBase(`${n.href}/`); setOpen(false); }}
                  className="flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 text-sm text-slate-700 dark:text-slate-200"
                >
                  <n.icon size={14} /> {n.label}
                </Command.Item>
              ))}
            </Command.Group>
            {(q.length >= 2) && (
              <Command.Group heading={loadingEquipos ? "Equipos (cargando...)" : "Equipos"} className="text-xs text-slate-400 px-2 py-1">
                {filteredEquipos.map((e) => (
                  <Command.Item
                    key={e.id_equipo}
                    value={`${e.codigo_patrimonial} ${e.codigo_barras ?? ""} ${e.numero_serie ?? ""}`}
                    onSelect={() => { window.location.href = withBase(`/equipos/?eq=${encodeURIComponent(e.id_equipo)}`); setOpen(false); }}
                    className="flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-mono text-slate-700 dark:text-slate-200"
                  >
                    <Monitor size={14} /> {e.codigo_patrimonial} <span className="text-slate-400 text-xs">{e.codigo_barras}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </Command.List>
          <div className="border-t px-3 py-2 text-[10px] text-slate-400">
            Tip: escribe 2+ letras para buscar equipos por código, barras o serie.
          </div>
        </Command>
      </div>
    </div>
  );
}
