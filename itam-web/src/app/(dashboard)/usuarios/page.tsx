"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { UsuariosClient } from "@/components/usuarios/UsuariosClient";
import { getSession } from "@/lib/auth-client";

export default function UsuariosPage() {
  const [props, setProps] = useState<any>(null);
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    const s = getSession();
    const roleName = (s?.rol?.nombre_rol ?? "").toUpperCase();
    const nivel = s?.rol?.nivel_jerarquia ?? 99;
    const isAdmin = s?.user?.id_rol === 1 || s?.user?.id_rol === 2 || nivel <= 2 || roleName.includes("ADMIN") || roleName.includes("JEFE") || (s?.permisos ?? []).includes("USUARIOS_ADMIN");
    setAllowed(isAdmin);
    if (!isAdmin) return;

    const sb = createClient();
    Promise.all([
      sb.from("usuarios").select("*").order("id_usuario"),
      sb.from("roles").select("*").order("id_rol"),
      sb.from("sesiones_tokens").select("*").order("fecha_registro", { ascending: false }),
    ]).then(([u, r, ses]) => setProps({ usuarios: u.data ?? [], roles: r.data ?? [], sesiones: ses.data ?? [] }));
  }, []);

  if (allowed === null) return <div className="text-slate-400">Cargando...</div>;
  if (!allowed) {
    return (
      <div className="glass-card rounded-xl p-6">
        <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">Acceso restringido</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">Solo el jefe/administrador puede gestionar usuarios. Si necesitas acceso, solicita permisos al administrador.</p>
      </div>
    );
  }
  if (!props) return <div className="text-slate-400">Cargando...</div>;
  return <UsuariosClient {...props} />;
}
