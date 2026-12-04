"use client";

import { useMemo, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { SlidersHorizontal, Search, X } from "lucide-react";

type Props = {
  total: number;
  equipos: any[];
  mantenimientos: any[];
};

const COLORS = ["#6366f1", "#22c55e", "#f59e0b", "#ef4444", "#06b6d4", "#a855f7", "#ec4899"];

function inDateRange(value: unknown, from: string, to: string) {
  if (!from && !to) return true;
  const s = String(value ?? "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  if (from && s < from) return false;
  if (to && s > to) return false;
  return true;
}

export function DashboardClient({ total, equipos, mantenimientos }: Props) {
  const [search, setSearch] = useState("");
  const [sede, setSede] = useState("");
  const [area, setArea] = useState("");
  const [categoria, setCategoria] = useState("");
  const [tipoEquipo, setTipoEquipo] = useState("");
  const [estado, setEstado] = useState("");
  const [marca, setMarca] = useState("");
  const [usuario, setUsuario] = useState("");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");

  const sedes = useMemo(() => [...new Set(equipos.map((e) => e.sede).filter(Boolean))].sort(), [equipos]);
  const areas = useMemo(() => [...new Set(equipos.map((e) => e.area_departamento).filter(Boolean))].sort(), [equipos]);
  const categorias = useMemo(() => [...new Set(equipos.map((e) => e.categoria).filter(Boolean))].sort(), [equipos]);
  const tipos = useMemo(() => [...new Set(equipos.map((e) => e.tipo_equipo).filter(Boolean))].sort(), [equipos]);
  const estados = useMemo(() => [...new Set(equipos.map((e) => e.estado).filter(Boolean))].sort(), [equipos]);
  const marcas = useMemo(() => [...new Set(equipos.map((e) => e.marca).filter(Boolean))].sort(), [equipos]);
  const usuarios = useMemo(() => [...new Set(equipos.map((e) => e.usuario_asignado).filter(Boolean))].sort(), [equipos]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return equipos.filter((e) => {
      if (sede && e.sede !== sede) return false;
      if (area && e.area_departamento !== area) return false;
      if (categoria && e.categoria !== categoria) return false;
      if (tipoEquipo && e.tipo_equipo !== tipoEquipo) return false;
      if (estado && e.estado !== estado) return false;
      if (marca && e.marca !== marca) return false;
      if (usuario && e.usuario_asignado !== usuario) return false;
      if ((desde || hasta) && !inDateRange(e.fecha_adquisicion ?? e.fecha_registro ?? e.created_at, desde, hasta)) return false;
      if (q) {
        const hay = [e.codigo_patrimonial, e.numero_serie, e.usuario_asignado, e.sede, e.area_departamento, e.categoria, e.tipo_equipo, e.marca, e.modelo, e.estado, e.direccion_ip]
          .some((v) => String(v ?? "").toLowerCase().includes(q));
        if (!hay) return false;
      }
      return true;
    });
  }, [equipos, search, sede, area, categoria, tipoEquipo, estado, marca, usuario, desde, hasta]);

  const filteredMant = useMemo(() => {
    if (!desde && !hasta) return mantenimientos;
    return mantenimientos.filter((m: any) => inDateRange(m.fecha_registro, desde, hasta));
  }, [mantenimientos, desde, hasta]);

  const kpis = useMemo(() => {
    const porEstado: Record<string, number> = {};
    let perifericosVinculados = 0;
    let perifericosSueltos = 0;
    for (const e of filtered) {
      const est = e.estado ?? "Otros";
      porEstado[est] = (porEstado[est] ?? 0) + 1;
      if (e.id_equipo_padre) perifericosVinculados += 1;
      else if (e.categoria !== "PC/Workstation") perifericosSueltos += 1;
    }
    const operativos = porEstado["Operativo"] ?? 0;
    const enMant = porEstado["En Mantenimiento"] ?? 0;
    const pctOper = filtered.length ? Math.round((operativos / filtered.length) * 100) : 0;
    return { totalEquipos: filtered.length, pctOperativos: pctOper, enMantenimiento: enMant, perifericosVinculados, perifericosSueltos };
  }, [filtered]);

  const porCategoria = useMemo(() => {
    const r: Record<string, number> = {};
    for (const e of filtered) { const k = e.categoria ?? "Otros"; r[k] = (r[k] ?? 0) + 1; }
    return Object.entries(r).map(([name, count]) => ({ name, count }));
  }, [filtered]);

  const porMarca = useMemo(() => {
    const r: Record<string, number> = {};
    for (const e of filtered) { const k = e.marca ?? "Sin marca"; r[k] = (r[k] ?? 0) + 1; }
    return Object.entries(r).map(([name, value]) => ({ name, value }));
  }, [filtered]);

  const porEstado = useMemo(() => {
    const r: Record<string, number> = {};
    for (const e of filtered) { const k = e.estado ?? "Otros"; r[k] = (r[k] ?? 0) + 1; }
    return Object.entries(r).map(([name, value]) => ({ name, value }));
  }, [filtered]);

  const porArea = useMemo(() => {
    const r: Record<string, number> = {};
    for (const e of filtered) { const k = e.area_departamento ?? "Otros"; r[k] = (r[k] ?? 0) + 1; }
    return Object.entries(r).map(([name, value]) => ({ name, value }));
  }, [filtered]);

  const selectCls = "border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm";
  const activeFilters = [search, sede, area, categoria, tipoEquipo, estado, marca, usuario, desde, hasta].filter(Boolean).length;

  function clear() {
    setSearch(""); setSede(""); setArea(""); setCategoria(""); setTipoEquipo(""); setEstado(""); setMarca(""); setUsuario(""); setDesde(""); setHasta("");
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Dashboard Ejecutivo BI - BERU</h1>
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <SlidersHorizontal size={14} /> Filtros globales {activeFilters > 0 && <span className="bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 px-2 py-0.5 rounded-full">{activeFilters}</span>}
        </div>
      </div>

      <div className="glass-card rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">Filtros del dashboard</div>
          {activeFilters > 0 && <button onClick={clear} className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-1"><X size={14} /> Limpiar filtros</button>}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 xl:col-span-2">
            <Search size={16} className="text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por código, usuario, serie, IP, marca..." className="flex-1 bg-transparent text-sm outline-none dark:text-slate-100" />
          </div>
          <select value={sede} onChange={(e) => setSede(e.target.value)} className={selectCls}>
            <option value="">Todas las sedes</option>
            {sedes.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={area} onChange={(e) => setArea(e.target.value)} className={selectCls}>
            <option value="">Todas las áreas</option>
            {areas.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className={selectCls}>
            <option value="">Todas las categorías</option>
            {categorias.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={tipoEquipo} onChange={(e) => setTipoEquipo(e.target.value)} className={selectCls}>
            <option value="">Todos los tipos (sistema/teclado/etc.)</option>
            {tipos.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select value={estado} onChange={(e) => setEstado(e.target.value)} className={selectCls}>
            <option value="">Todos los estados</option>
            {estados.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={marca} onChange={(e) => setMarca(e.target.value)} className={selectCls}>
            <option value="">Todas las marcas</option>
            {marcas.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <select value={usuario} onChange={(e) => setUsuario(e.target.value)} className={selectCls}>
            <option value="">Todos los usuarios</option>
            {usuarios.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
          <label className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
            <span>Desde (fecha)</span>
            <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className={selectCls + " w-full"} />
          </label>
          <label className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
            <span>Hasta (fecha)</span>
            <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} className={selectCls + " w-full"} />
          </label>
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400">Mostrando <strong>{filtered.length}</strong> de {equipos.length} equipos</div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Total Activos" value={kpis.totalEquipos} sub="Inventario filtrado" color="indigo" />
        <KpiCard title="% Operativos" value={`${kpis.pctOperativos}%`} sub={`En mant.: ${kpis.enMantenimiento}`} color="green" />
        <KpiCard title="Periféricos Vinculados" value={kpis.perifericosVinculados} sub={`Sueltos: ${kpis.perifericosSueltos}`} color="amber" />
        <KpiCard title="Mantenimientos" value={filteredMant.length} sub="Registros (por fecha)" color="red" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-800">
          <h3 className="font-semibold text-slate-700 dark:text-slate-200 mb-3">Activos por Categoría</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={porCategoria}>
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#6366f1" name="Cantidad" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-800">
          <h3 className="font-semibold text-slate-700 dark:text-slate-200 mb-3">Distribución por Estado</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={porEstado} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
                {porEstado.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-800">
          <h3 className="font-semibold text-slate-700 dark:text-slate-200 mb-3">Equipos por Área/Departamento</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={porArea} layout="vertical">
              <XAxis type="number" />
              <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="value" fill="#22c55e" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-800">
          <h3 className="font-semibold text-slate-700 dark:text-slate-200 mb-3">Equipos por Marca</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={porMarca} layout="vertical">
              <XAxis type="number" />
              <YAxis dataKey="name" type="category" width={110} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="value" fill="#f59e0b" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function KpiCard({ title, value, sub, color }: { title: string; value: string | number; sub: string; color: string }) {
  const map: Record<string, string> = {
    indigo: "from-indigo-500 to-indigo-600",
    green: "from-emerald-500 to-emerald-600",
    amber: "from-amber-500 to-amber-600",
    red: "from-rose-500 to-rose-600",
  };
  return (
    <div className={`bg-gradient-to-br ${map[color]} text-white rounded-xl p-4 shadow`}>
      <div className="text-xs opacity-80">{title}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
      <div className="text-xs opacity-80 mt-1">{sub}</div>
    </div>
  );
}
