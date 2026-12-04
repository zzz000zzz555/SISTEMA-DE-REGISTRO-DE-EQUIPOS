"use client";

import { useMemo, useState, useEffect } from "react";
import { Download, FileSpreadsheet, Filter, Search, X } from "lucide-react";
import { exportToExcel } from "@/lib/excel";
import { getSession } from "@/lib/auth-client";

const CAT_COLS = [
  { header: "Código Patrimonial", key: "codigo_patrimonial", width: 18 },
  { header: "Código Barras", key: "codigo_barras", width: 16 },
  { header: "N° Serie", key: "numero_serie", width: 16 },
  { header: "Categoría", key: "categoria", width: 16 },
  { header: "Tipo", key: "tipo_equipo", width: 16 },
  { header: "Sede", key: "sede", width: 14 },
  { header: "Área", key: "area_departamento", width: 18 },
  { header: "Ubicación Física", key: "piso_oficina", width: 14 },
  { header: "Marca", key: "marca", width: 12 },
  { header: "Modelo", key: "modelo", width: 18 },
  { header: "Color", key: "color", width: 10 },
  { header: "Estado", key: "estado", width: 14 },
  { header: "Usuario Asignado", key: "usuario_asignado", width: 18 },
  { header: "Equipo Padre", key: "equipo_padre_codigo_patrimonial", width: 16 },
  { header: "Tipo Conexión", key: "tipo_conexion", width: 16 },
  { header: "Dirección IP", key: "direccion_ip", width: 16 },
  { header: "Dirección MAC", key: "direccion_mac", width: 18 },
  { header: "Fecha Adquisición", key: "fecha_adquisicion", width: 16 },
  { header: "Garantía Hasta", key: "garantia_hasta", width: 16 },
  { header: "Observaciones", key: "observaciones", width: 30 },
];

const MANT_COLS = [
  { header: "C.P.", key: "equipo", width: 16 },
  { header: "Sede", key: "sede", width: 16 },
  { header: "Denominación", key: "denominacion", width: 22 },
  { header: "Tipo Mantenimiento", key: "tipo_mantenimiento", width: 18 },
  { header: "Descripción Falla", key: "descripcion_falla", width: 40 },
  { header: "Trabajo Realizado", key: "trabajo_realizado", width: 40 },
  { header: "Técnico / Responsable", key: "tecnico", width: 18 },
  { header: "Estado Servicio", key: "estado_servicio", width: 16 },
  { header: "Fecha Inicio", key: "fecha_registro", width: 18 },
  { header: "Fecha Fin", key: "fecha_finalizacion", width: 18 },
];

const HIST_COLS = [
  { header: "Equipo", key: "equipo", width: 16 },
  { header: "Tipo Acción", key: "tipo_accion", width: 20 },
  { header: "Ubicación Origen", key: "ubicacion_origen", width: 18 },
  { header: "Ubicación Destino", key: "ubicacion_destino", width: 18 },
  { header: "Usuario Anterior", key: "usuario_anterior", width: 16 },
  { header: "Usuario Nuevo", key: "usuario_nuevo", width: 16 },
  { header: "Estado Anterior", key: "estado_anterior", width: 14 },
  { header: "Estado Nuevo", key: "estado_nuevo", width: 14 },
  { header: "Autoriza", key: "autoriza", width: 16 },
  { header: "Motivo", key: "motivo", width: 40 },
  { header: "Fecha", key: "fecha_registro", width: 18 },
];

type AnyRow = Record<string, unknown>;

function norm(v: unknown) {
  return String(v ?? "").trim().toLowerCase();
}

function inDateRange(value: unknown, from: string, to: string) {
  if (!from && !to) return true;
  const s = String(value ?? "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  if (from && s < from) return false;
  if (to && s > to) return false;
  return true;
}

export function ReportesClient({ inventario, mantenimientos, historial, equipos, usuarios }: any) {
  const [msg, setMsg] = useState("");
  const [search, setSearch] = useState("");
  const [sede, setSede] = useState("TODOS");
  const [area, setArea] = useState("TODOS");
  const [categoria, setCategoria] = useState("TODOS");
  const [estado, setEstado] = useState("TODOS");
  const [usuario, setUsuario] = useState("TODOS");
  const [tipoMant, setTipoMant] = useState("TODOS");
  const [estadoMant, setEstadoMant] = useState("TODOS");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [vista, setVista] = useState<"inventario" | "mantenimientos" | "movimientos" | "ip">("inventario");
  const [isAdmin, setIsAdmin] = useState(false);
  const [miNombre, setMiNombre] = useState("");

  useEffect(() => {
    const s = getSession();
    const roleName = (s?.rol?.nombre_rol ?? "").toUpperCase();
    const nivel = s?.rol?.nivel_jerarquia ?? 99;
    const admin = s?.user?.id_rol === 1 || s?.user?.id_rol === 2 || nivel <= 2 || roleName.includes("ADMIN") || roleName.includes("JEFE") || (s?.permisos ?? []).includes("REPORTES_VER_TODO");
    setIsAdmin(admin);
    const nombre = s?.user?.nombres ? `${s.user.nombres} ${s.user.apellidos ?? ""}`.trim() : (s?.user?.username ?? "");
    setMiNombre(nombre);
    if (!admin && nombre) {
      setUsuario(nombre);
    }
  }, []);

  function userLabel(id: string | null) {
    if (!id) return "-";
    const u = usuarios.find((x: any) => x.id_usuario === id);
    return u ? (u.nombres ? `${u.nombres} ${u.apellidos ?? ""}`.trim() : u.username) : String(id);
  }

  function equipoLabel(id: string | null) {
    if (!id) return "-";
    const e = equipos.find((x: any) => x.id_equipo === id);
    return e ? e.codigo_patrimonial : String(id);
  }

  const sedes = useMemo(() => ["TODOS", ...Array.from(new Set(inventario.map((i: any) => i.sede).filter(Boolean))).sort() as string[]], [inventario]);
  const areas = useMemo(() => ["TODOS", ...Array.from(new Set(inventario.map((i: any) => i.area_departamento).filter(Boolean))).sort() as string[]], [inventario]);
  const categorias = useMemo(() => ["TODOS", ...Array.from(new Set(inventario.map((i: any) => i.categoria).filter(Boolean))).sort() as string[]], [inventario]);
  const estados = useMemo(() => ["TODOS", ...Array.from(new Set(inventario.map((i: any) => i.estado).filter(Boolean))).sort() as string[]], [inventario]);
  const usuariosOpts = useMemo(() => {
    const names = new Set<string>();
    inventario.forEach((i: any) => { if (i.usuario_asignado) names.add(String(i.usuario_asignado)); });
    mantenimientos.forEach((m: any) => { const n = m.responsable_bien ?? userLabel(m.id_tecnico_responsable); if (n && n !== "-") names.add(String(n)); });
    historial.forEach((h: any) => { [h.id_usuario_autoriza, h.id_usuario_nuevo, h.id_usuario_anterior].forEach((id) => { const n = userLabel(id); if (n && n !== "-") names.add(String(n)); }); });
    return ["TODOS", ...Array.from(names).sort()];
  }, [inventario, mantenimientos, historial, usuarios]);
  const tiposMant = useMemo(() => ["TODOS", ...Array.from(new Set(mantenimientos.map((m: any) => m.tipo_mantenimiento).filter(Boolean))).sort() as string[]], [mantenimientos]);
  const estadosMant = useMemo(() => ["TODOS", ...Array.from(new Set(mantenimientos.map((m: any) => m.estado_servicio).filter(Boolean))).sort() as string[]], [mantenimientos]);

  const filteredInventario = useMemo(() => {
    const q = norm(search);
    return inventario.filter((e: any) => {
      if (sede !== "TODOS" && String(e.sede ?? "") !== sede) return false;
      if (area !== "TODOS" && String(e.area_departamento ?? "") !== area) return false;
      if (categoria !== "TODOS" && String(e.categoria ?? "") !== categoria) return false;
      if (estado !== "TODOS" && String(e.estado ?? "") !== estado) return false;
      if (usuario !== "TODOS" && String(e.usuario_asignado ?? "") !== usuario) return false;
      if ((desde || hasta) && !inDateRange(e.fecha_adquisicion ?? e.fecha_registro ?? e.created_at, desde, hasta)) return false;
      if (q) {
        const hay = [e.codigo_patrimonial, e.numero_serie, e.categoria, e.marca, e.modelo, e.sede, e.area_departamento, e.usuario_asignado, e.direccion_ip, e.estado].some(v => norm(v).includes(q));
        if (!hay) return false;
      }
      return true;
    });
  }, [inventario, search, sede, area, categoria, estado, usuario, desde, hasta]);

  const filteredMantenimientos = useMemo(() => {
    const q = norm(search);
    return mantenimientos.filter((m: any) => {
      const tecnico = m.responsable_bien ?? userLabel(m.id_tecnico_responsable);
      if (sede !== "TODOS" && String(m.sede ?? "") !== sede) return false;
      if (estadoMant !== "TODOS" && String(m.estado_servicio ?? "") !== estadoMant) return false;
      if (tipoMant !== "TODOS" && String(m.tipo_mantenimiento ?? "") !== tipoMant) return false;
      if (usuario !== "TODOS" && String(tecnico ?? "") !== usuario) return false;
      if ((desde || hasta) && !inDateRange(m.fecha_registro, desde, hasta)) return false;
      if (q) {
        const equipo = m.codigo_patrimonial ?? equipoLabel(m.id_equipo);
        const hay = [equipo, m.sede, m.denominacion, m.descripcion_falla, m.trabajo_realizado, tecnico, m.estado_servicio, m.tipo_mantenimiento].some(v => norm(v).includes(q));
        if (!hay) return false;
      }
      return true;
    }).map((m: any) => ({
      ...m,
      equipo: m.codigo_patrimonial ?? equipoLabel(m.id_equipo),
      tecnico: m.responsable_bien ?? userLabel(m.id_tecnico_responsable),
    }));
  }, [mantenimientos, search, sede, estadoMant, tipoMant, usuario, desde, hasta, equipos, usuarios]);

  const filteredHistorial = useMemo(() => {
    const q = norm(search);
    return historial.filter((h: any) => {
      const autoriza = userLabel(h.id_usuario_autoriza);
      const uNuevo = userLabel(h.id_usuario_nuevo);
      const uAnt = userLabel(h.id_usuario_anterior);
      if (usuario !== "TODOS" && ![autoriza, uNuevo, uAnt].includes(usuario)) return false;
      if ((desde || hasta) && !inDateRange(h.fecha_registro, desde, hasta)) return false;
      if (q) {
        const equipo = equipoLabel(h.id_equipo);
        const hay = [equipo, h.tipo_accion, h.ubicacion_origen, h.ubicacion_destino, autoriza, uNuevo, uAnt, h.motivo, h.estado_nuevo].some(v => norm(v).includes(q));
        if (!hay) return false;
      }
      return true;
    }).map((h: any) => ({
      ...h,
      equipo: equipoLabel(h.id_equipo),
      autoriza: userLabel(h.id_usuario_autoriza),
      usuario_anterior: userLabel(h.id_usuario_anterior),
      usuario_nuevo: userLabel(h.id_usuario_nuevo),
    }));
  }, [historial, search, usuario, desde, hasta, equipos, usuarios]);

  const filteredIP = useMemo(() => filteredInventario.filter((e: any) => e.direccion_ip || e.direccion_mac), [filteredInventario]);

  function clearFilters() {
    setSearch(""); setSede("TODOS"); setArea("TODOS"); setCategoria("TODOS"); setEstado("TODOS");
    setUsuario(isAdmin ? "TODOS" : (miNombre || "TODOS")); setTipoMant("TODOS"); setEstadoMant("TODOS"); setDesde(""); setHasta("");
  }

  const activeFilters = [search, sede !== "TODOS", area !== "TODOS", categoria !== "TODOS", estado !== "TODOS", usuario !== "TODOS", tipoMant !== "TODOS", estadoMant !== "TODOS", desde, hasta].filter(Boolean).length;

  function exportInventario() {
    const cats: string[] = [...new Set(filteredInventario.map((e: any) => e.categoria ?? "Otros"))] as string[];
    const sheets = cats.map((cat: string) => ({
      name: String(cat).slice(0, 31),
      title: "Inventario - " + cat,
      columns: CAT_COLS,
      rows: filteredInventario.filter((e: any) => (e.categoria ?? "Otros") === cat).map((e: any) => ({ ...e })),
      summary: [{ label: "Total registros", value: filteredInventario.filter((e: any) => (e.categoria ?? "Otros") === cat).length }],
    }));
    sheets.unshift({
      name: "Consolidado",
      title: "Inventario Consolidado - Todos los Equipos",
      columns: CAT_COLS,
      rows: filteredInventario.map((e: any) => ({ ...e })),
      summary: [
        { label: "Total registros", value: filteredInventario.length },
        { label: "Sede", value: sede },
        { label: "Área", value: area },
        { label: "Categoría", value: categoria },
        { label: "Estado", value: estado },
        { label: "Usuario", value: usuario },
        { label: "Desde", value: desde || "-" },
        { label: "Hasta", value: hasta || "-" },
      ],
    });
    exportToExcel({ title: "BERU - Reporte de Inventario de Equipos", exportedBy: "admin", sheets, filename: "BERU_Reporte_Inventario_" + new Date().toISOString().slice(0, 10) + ".xlsx" });
    setMsg(`Reporte de Inventario generado (${filteredInventario.length} registros).`);
  }

  function exportMantenimientos() {
    exportToExcel({
      title: "BERU - Reporte de Mantenimientos",
      exportedBy: "admin",
      sheets: [{ name: "Mantenimientos", title: "Historial de Mantenimientos", columns: MANT_COLS, rows: filteredMantenimientos as any, summary: [
        { label: "Total mantenimientos", value: filteredMantenimientos.length },
        { label: "Sede", value: sede },
        { label: "Técnico/Usuario", value: usuario },
        { label: "Tipo", value: tipoMant },
        { label: "Estado", value: estadoMant },
        { label: "Desde", value: desde || "-" },
        { label: "Hasta", value: hasta || "-" },
      ] }],
      filename: "BERU_Reporte_Mantenimientos_" + new Date().toISOString().slice(0, 10) + ".xlsx",
    });
    setMsg(`Reporte de Mantenimientos generado (${filteredMantenimientos.length} registros).`);
  }

  function exportMovimientos() {
    exportToExcel({
      title: "BERU - Reporte de Movimientos",
      exportedBy: "admin",
      sheets: [{ name: "Movimientos", title: "Historial de Movimientos y Asignaciones", columns: HIST_COLS, rows: filteredHistorial as any, summary: [
        { label: "Total movimientos", value: filteredHistorial.length },
        { label: "Usuario", value: usuario },
        { label: "Desde", value: desde || "-" },
        { label: "Hasta", value: hasta || "-" },
      ] }],
      filename: "BERU_Reporte_Movimientos_" + new Date().toISOString().slice(0, 10) + ".xlsx",
    });
    setMsg(`Reporte de Movimientos generado (${filteredHistorial.length} registros).`);
  }

  function exportInventarioIP() {
    exportToExcel({
      title: "BERU - Inventario IP y Red",
      exportedBy: "admin",
      sheets: [{ name: "Inventario IP", title: "Equipos con Dirección IP y MAC", columns: [
        { header: "Código Patrimonial", key: "codigo_patrimonial", width: 18 },
        { header: "Categoría", key: "categoria", width: 16 },
        { header: "Marca", key: "marca", width: 12 },
        { header: "Modelo", key: "modelo", width: 18 },
        { header: "Estado", key: "estado", width: 14 },
        { header: "Área", key: "area_departamento", width: 18 },
        { header: "Dirección IP", key: "direccion_ip", width: 16 },
        { header: "Dirección MAC", key: "direccion_mac", width: 18 },
        { header: "Tipo Conexión", key: "tipo_conexion", width: 16 },
        { header: "Usuario Asignado", key: "usuario_asignado", width: 18 },
      ], rows: filteredIP as unknown as Record<string, unknown>[], summary: [{ label: "Total con IP/MAC", value: filteredIP.length }] }],
      filename: "BERU_Reporte_Inventario_IP_" + new Date().toISOString().slice(0, 10) + ".xlsx",
    });
    setMsg(`Reporte de Inventario IP generado (${filteredIP.length} registros).`);
  }

  const btnCls = "bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white px-5 py-3 rounded-xl flex items-center gap-2 text-sm font-medium transition shadow-sm";

  const previewRows = (vista === "inventario" ? filteredInventario : vista === "mantenimientos" ? filteredMantenimientos : vista === "movimientos" ? filteredHistorial : filteredIP).slice(0, 8) as AnyRow[];
  const previewCols = vista === "inventario" ? ["codigo_patrimonial", "categoria", "sede", "area_departamento", "estado", "usuario_asignado"]
    : vista === "mantenimientos" ? ["equipo", "sede", "tipo_mantenimiento", "tecnico", "estado_servicio", "fecha_registro"]
      : vista === "movimientos" ? ["equipo", "tipo_accion", "usuario_nuevo", "autoriza", "fecha_registro"]
        : ["codigo_patrimonial", "categoria", "area_departamento", "direccion_ip", "direccion_mac", "usuario_asignado"];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Reportes Profesionales BERU</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Filtra por usuario, fecha, sede, área y más. Luego genera el reporte en Excel con los datos filtrados.</p>
      </div>

      {msg && <div className="text-sm bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 p-3 rounded-xl">{msg}</div>}

      <div className="glass-card rounded-xl p-4 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200 font-semibold">
            <Filter size={18} /> Filtros generales
            {activeFilters > 0 && <span className="text-xs bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 px-2 py-0.5 rounded-full">{activeFilters} activos</span>}
          </div>
          {activeFilters > 0 && (
            <button onClick={clearFilters} className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-1"><X size={14} /> Limpiar filtros</button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 xl:col-span-2">
            <Search size={16} className="text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por equipo, usuario, serie, IP, falla..." className="flex-1 bg-transparent text-sm outline-none dark:text-slate-100" />
          </div>
          <label className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
            <span>Sede</span>
            <select value={sede} onChange={(e) => setSede(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {sedes.map(s => <option key={s} value={s}>{s === "TODOS" ? "Todas las sedes" : s}</option>)}
            </select>
          </label>
          <label className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
            <span>Área / Departamento</span>
            <select value={area} onChange={(e) => setArea(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {areas.map(s => <option key={s} value={s}>{s === "TODOS" ? "Todas las áreas" : s}</option>)}
            </select>
          </label>
          <label className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
            <span>Categoría</span>
            <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {categorias.map(s => <option key={s} value={s}>{s === "TODOS" ? "Todas las categorías" : s}</option>)}
            </select>
          </label>
          <label className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
            <span>Estado (inventario)</span>
            <select value={estado} onChange={(e) => setEstado(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {estados.map(s => <option key={s} value={s}>{s === "TODOS" ? "Todos los estados" : s}</option>)}
            </select>
          </label>
          <label className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
            <span>Usuario / Técnico / Responsable</span>
            <select value={usuario} onChange={(e) => { if (isAdmin) setUsuario(e.target.value); }} disabled={!isAdmin} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 disabled:opacity-70 disabled:cursor-not-allowed">
              {isAdmin ? usuariosOpts.map(s => <option key={s} value={s}>{s === "TODOS" ? "Todos los usuarios" : s}</option>) : <option value={usuario}>{usuario || miNombre || "Mi usuario"}</option>}
            </select>
            {!isAdmin && <span className="text-[10px] text-amber-600 dark:text-amber-400">Solo puedes ver tus propios reportes.</span>}
          </label>
          <label className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
            <span>Tipo mantenimiento</span>
            <select value={tipoMant} onChange={(e) => setTipoMant(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {tiposMant.map(s => <option key={s} value={s}>{s === "TODOS" ? "Todos los tipos" : s}</option>)}
            </select>
          </label>
          <label className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
            <span>Estado mantenimiento</span>
            <select value={estadoMant} onChange={(e) => setEstadoMant(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {estadosMant.map(s => <option key={s} value={s}>{s === "TODOS" ? "Todos" : s}</option>)}
            </select>
          </label>
          <label className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
            <span>Desde (fecha)</span>
            <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200" />
          </label>
          <label className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
            <span>Hasta (fecha)</span>
            <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200" />
          </label>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <span className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">Inventario: <strong>{filteredInventario.length}</strong></span>
          <span className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">Mantenimientos: <strong>{filteredMantenimientos.length}</strong></span>
          <span className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">Movimientos: <strong>{filteredHistorial.length}</strong></span>
          <span className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">IP/Red: <strong>{filteredIP.length}</strong></span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="glass-card rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-3">
            <FileSpreadsheet size={24} className="text-indigo-600 dark:text-indigo-400" />
            <div>
              <h3 className="font-semibold text-slate-800 dark:text-slate-100">Inventario de Equipos</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Multi-hoja por categoría + consolidado. Usa los filtros de arriba.</p>
            </div>
          </div>
          <button onClick={exportInventario} className={btnCls}><Download size={16} /> Generar Reporte ({filteredInventario.length})</button>
        </div>

        <div className="glass-card rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-3">
            <FileSpreadsheet size={24} className="text-amber-600 dark:text-amber-400" />
            <div>
              <h3 className="font-semibold text-slate-800 dark:text-slate-100">Mantenimientos</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Filtra por técnico, tipo, estado, sede y rango de fechas.</p>
            </div>
          </div>
          <button onClick={exportMantenimientos} className={btnCls}><Download size={16} /> Generar Reporte ({filteredMantenimientos.length})</button>
        </div>

        <div className="glass-card rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-3">
            <FileSpreadsheet size={24} className="text-emerald-600 dark:text-emerald-400" />
            <div>
              <h3 className="font-semibold text-slate-800 dark:text-slate-100">Movimientos</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Historial de traslados y asignaciones (filtra por usuario/fecha).</p>
            </div>
          </div>
          <button onClick={exportMovimientos} className={btnCls}><Download size={16} /> Generar Reporte ({filteredHistorial.length})</button>
        </div>

        <div className="glass-card rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-3">
            <FileSpreadsheet size={24} className="text-cyan-600 dark:text-cyan-400" />
            <div>
              <h3 className="font-semibold text-slate-800 dark:text-slate-100">Inventario IP y Red</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Equipos con IP, MAC y datos de red (según filtros aplicados).</p>
            </div>
          </div>
          <button onClick={exportInventarioIP} className={btnCls}><Download size={16} /> Generar Reporte ({filteredIP.length})</button>
        </div>
      </div>

      <div className="glass-card rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold text-slate-800 dark:text-slate-100">Vista previa (según filtros)</h3>
          <div className="flex gap-2 flex-wrap">
            {(["inventario", "mantenimientos", "movimientos", "ip"] as const).map(v => (
              <button key={v} onClick={() => setVista(v)} className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${vista === v ? "bg-slate-800 text-white border-slate-800 dark:bg-slate-200 dark:text-slate-900" : "border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300"}`}>
                {v === "inventario" ? "Inventario" : v === "mantenimientos" ? "Mantenimientos" : v === "movimientos" ? "Movimientos" : "IP/Red"}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400">
              <tr>{previewCols.map(c => <th key={c} className="text-left px-3 py-2 whitespace-nowrap">{c.replace(/_/g, " ")}</th>)}</tr>
            </thead>
            <tbody>
              {previewRows.map((r, i) => (
                <tr key={i} className="border-t border-slate-100 dark:border-slate-800">
                  {previewCols.map(c => <td key={c} className="px-3 py-2 text-slate-600 dark:text-slate-300 whitespace-nowrap">{String(r[c] ?? "-")}</td>)}
                </tr>
              ))}
              {previewRows.length === 0 && <tr><td colSpan={previewCols.length} className="px-3 py-6 text-center text-slate-400">Sin resultados para los filtros seleccionados</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-400">Mostrando hasta 8 filas de vista previa. El Excel exporta todos los registros filtrados.</p>
      </div>
    </div>
  );
}
