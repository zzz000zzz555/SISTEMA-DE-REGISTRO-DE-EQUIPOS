"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { RolesClient } from "@/components/roles/RolesClient";
import { getSession } from "@/lib/auth-client";

export default function RolesPage() {
  const [props, setProps] = useState<any>(null);
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    const s = getSession();
    const roleName = (s?.rol?.nombre_rol ?? "").toUpperCase();
    const nivel = s?.rol?.nivel_jerarquia ?? 99;
    const isAdmin = s?.user?.id_rol === 1 || s?.user?.id_rol === 2 || nivel <= 2 || roleName.includes("ADMIN") || roleName.includes("JEFE");
    setAllowed(isAdmin);
    if (!isAdmin) return;
    const sb = createClient();
    Promise.all([
      sb.from("roles").select("*").order("id_rol"),
      sb.from("modulos_sistema").select("*").order("orden_visual"),
      sb.from("permisos").select("*").order("id_permiso"),
      sb.from("roles_permisos").select("*"),
    ]).then(([r, m, p, rp]) => {
      setProps({ roles: r.data ?? [], modulos: m.data ?? [], permisos: p.data ?? [], rolePermisos: rp.data ?? [] });
    });
  }, []);

  if (allowed === null) return <div className="text-slate-400">Cargando...</div>;
  if (!allowed) return <div className="glass-card rounded-xl p-6"><h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">Acceso restringido</h1><p className="text-sm text-slate-500 dark:text-slate-400 mt-2">Solo el jefe/administrador puede gestionar roles y permisos.</p></div>;
  if (!props) return <div className="text-slate-400">Cargando...</div>;
  return <RolesClient {...props} />;
}
