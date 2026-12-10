"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import ExcelJS from "exceljs";
import { Download, Eye, FileUp, Plus, Search, X, Filter } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getSession } from "@/lib/auth-client";
import { exportToExcel } from "@/lib/excel";
import { Pagination, usePagination } from "@/components/ui/Pagination";
import { ComboInput } from "@/components/ui/ComboInput";
import { MODULOS, type ModuloConfig } from "@/lib/modulos-config";

const ALIASES: Record<string, string> = {
  CP: "codigo_patrimonial",
  CODPAT: "codigo_patrimonial",
  CODIGOPATRIMONIAL: "codigo_patrimonial",
  N: "numero_item",
  ITEM: "numero_item",
  NUMEROITEM: "numero_item",
  NSERIE: "numero_serie",
  SERIE: "serie",
  NUMEROSERIE: "numero_serie",
  EQUIPO: "nombre_equipo",
  IP: "ip_completa",
  MASCARA: "mascara_completa",
  GATEWAY: "puerta_enlace_completa",
};

function norm(s: unknown) {
  return String(s ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

function label(key: string) {
  return key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function badgeClass(value: string) {
  const v = value.toUpperCase();
  if (/OPERATIV|ACTIV|NUEVO|VERIFICAD|LIBRE|BUENO|FINALIZAD|HH/.test(v))
    return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300";
  if (/MANTENIMIENTO|EN PROCESO|PENDIENTE|PERIFERIE/.test(v))
    return "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300";
  if (/BAJA|IRREPARABLE|MALO|INOPERATIV|ANULAD/.test(v))
    return "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300";
  return "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";
}

function display(value: unknown) {
  if (value === null || value === undefined || value === "") return "-";
  if (typeof value === "boolean") return value ? "Sí" : "NO";
  if (typeof value === "object") return JSON.stringify(value);
  const s = String(value);
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : s;
}

export function ModuloTable({ modulo }: { modulo: keyof typeof MODULOS }) {
  const config: ModuloConfig = MODULOS[modulo];
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [scope, setScope] = useState("TODOS");
  const [status, setStatus] = useState("TODOS");
  const [sede, setSede] = useState("TODOS");
  const [responsable, setResponsable] = useState("TODOS");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [detail, setDetail] = useState<Record<string, unknown> | null>(null);
  const [message, setMessage] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [usuarioNombres, setUsuarioNombres] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const createFields = config.columns.filter((column) => !["numero_item", "item", "numero"].includes(column.key));

  const scopeField = config.columns.some((c) => c.key === "ambito") ? "ambito" : null;
  const statusField = config.columns.find((c) => c.badge && /estado|situacion|conservacion/i.test(c.key))?.key ?? null;
  const sedeField = config.columns.find((c) => /sede|sede_red|sede_origen|sede_destino/i.test(c.key))?.key ?? null;
  const responsableField = config.columns.find((c) => /responsable|usuario|tecnico|responsable_evaluacion|responsable_bien/i.test(c.key))?.key ?? null;
  const dateField = config.columns.find((c) => /fecha_registro|fecha_ingreso|fecha_alta|fecha/i.test(c.key))?.key ?? null;

  async function reload() {
    const sb = createClient();
    const { data, error } = await sb.from(config.table).select("*").order(config.orderBy);
    if (error) setMessage(`Error al cargar: ${error.message}`);
    setItems(data ?? []);
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    const sb = createClient();
    sb.from(config.table).select("*").order(config.orderBy).then(({ data, error }) => {
      if (!active) return;
      if (error) setMessage(`Error al cargar: ${error.message}`);
      setItems(data ?? []);
      setLoading(false);
    });
    return () => { active = false; };
  }, [config.orderBy, config.table]);

  useEffect(() => {
    const sb = createClient();
    sb.from("usuarios").select("nombres, apellidos").order("nombres").then(({ data }) => {
      setUsuarioNombres(
        (data ?? [])
          .map((u: { nombres?: string; apellidos?: string }) => `${u.nombres ?? ""} ${u.apellidos ?? ""}`.trim())
          .filter(Boolean)
      );
    });
  }, []);

  const columnValues = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const c of config.columns) {
      map[c.key] = Array.from(new Set(items.map((i) => String(i[c.key] ?? "").trim()).filter(Boolean))).sort();
    }
    return map;
  }, [items, config.columns]);

  const statusValues = useMemo(
    () => (statusField ? Array.from(new Set(items.map((i) => String(i[statusField] ?? "")).filter(Boolean))).sort() : []),
    [items, statusField]
  );
  const sedeValues = useMemo(
    () => (sedeField ? Array.from(new Set(items.map((i) => String(i[sedeField] ?? "")).filter(Boolean))).sort() : []),
    [items, sedeField]
  );
  const responsableValues = useMemo(
    () => (responsableField ? Array.from(new Set(items.map((i) => String(i[responsableField] ?? "")).filter(Boolean))).sort() : []),
    [items, responsableField]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase();
    return items.filter((row) => {
      if (scopeField && scope !== "TODOS" && String(row[scopeField] ?? "").toUpperCase() !== scope) return false;
      if (statusField && status !== "TODOS" && String(row[statusField] ?? "") !== status) return false;
      if (sedeField && sede !== "TODOS" && String(row[sedeField] ?? "") !== sede) return false;
      if (responsableField && responsable !== "TODOS" && String(row[responsableField] ?? "") !== responsable) return false;
      if (dateField && (desde || hasta)) {
        const d = String(row[dateField] ?? "").slice(0, 10);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
        if (desde && d < desde) return false;
        if (hasta && d > hasta) return false;
      }
      if (!q) return true;
      return Object.values(row).some((v) => String(v ?? "").toLocaleLowerCase().includes(q));
    });
  }, [items, search, scope, status, sede, responsable, desde, hasta, scopeField, statusField, sedeField, responsableField, dateField]);

  const { page, setPage, pageSize, setPageSize, totalPages, start, end, paged, total } = usePagination(filtered, 10);

  useEffect(() => {
    setPage(1);
  }, [search, scope, status, sede, responsable, desde, hasta, modulo, setPage]);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), 6000);
    return () => clearTimeout(t);
  }, [message]);

  function doExport() {
    exportToExcel({
      title: config.title,
      exportedBy: "BERU Enterprise",
      filename: `${config.filename}_${new Date().toISOString().slice(0, 10)}.xlsx`,
      sheets: [{
        name: "Registros",
        title: config.title,
        columns: config.columns.map((c) => ({ header: c.header, key: c.key, width: c.width })),
        rows: filtered,
      }],
    });
  }

  function openCreate() {
    const s = getSession();
    const nombre = s?.user?.nombres ? `${s.user.nombres} ${s.user.apellidos ?? ""}`.trim() : (s?.user?.username ?? "");
    const initial = Object.fromEntries(createFields.map((field) => [field.key, ""]));
    // Prefill usuario/responsable fields with logged-in user
    for (const field of createFields) {
      if (/responsable|usuario|registrad/i.test(field.key) && nombre) {
        initial[field.key] = nombre;
      }
    }
    setDraft(initial);
    setFormError("");
    setCreateOpen(true);
  }

  async function createRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const payload: Record<string, string | number> = {};
      for (const field of createFields) {
        const value = draft[field.key]?.trim() ?? "";
        if (value) {
          payload[field.key] = field.key.startsWith("fecha_")
            ? value
            : field.key === "cantidad_asignada"
              ? Number(value)
              : value;
        }
      }

      const sb = createClient();
      const { data, error } = await sb.from(config.table).insert(payload).select().single();
      if (error) throw error;
      if (!data) throw new Error("La base de datos no devolvió el registro creado.");
      setItems((current) => [data, ...current]);
      setPage(1);
      setCreateOpen(false);
      setMessage("Registro creado correctamente.");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "No se pudo crear el registro.");
    } finally {
      setSaving(false);
    }
  }

  async function doImport(file: File) {
    setMessage("Importando archivo...");
    try {
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(await file.arrayBuffer());
      const ws = wb.worksheets[0];
      if (!ws) throw new Error("El archivo no contiene hojas");

      const wanted = new Map<string, string>();
      for (const c of config.columns) {
        wanted.set(norm(c.header), c.key);
        wanted.set(norm(c.key), c.key);
      }
      for (const [alias, key] of Object.entries(ALIASES)) {
        if (config.columns.some((c) => c.key === key)) wanted.set(alias, key);
      }

      let headerRow = 0;
      const mapping: Record<number, string> = {};
      for (let r = 1; r <= Math.min(ws.rowCount, 12); r++) {
        const found: Record<number, string> = {};
        ws.getRow(r).eachCell({ includeEmpty: false }, (cell, col) => {
          const key = wanted.get(norm(cell.value));
          if (key) found[col] = key;
        });
        if (Object.keys(found).length >= 2) {
          headerRow = r;
          Object.assign(mapping, found);
          break;
        }
      }
      if (!headerRow) throw new Error("No se encontró una fila de cabeceras válida");

      const rows: Record<string, unknown>[] = [];
      for (let r = headerRow + 1; r <= ws.rowCount; r++) {
        const row: Record<string, unknown> = {};
        ws.getRow(r).eachCell({ includeEmpty: false }, (cell, col) => {
          const key = mapping[col];
          if (!key) return;
          const v = cell.value;
          if (v === null || v === undefined || v === "") return;
          if (v instanceof Date) row[key] = v.toISOString().slice(0, 10);
          else if (typeof v === "object" && v !== null && "result" in v) row[key] = String((v as any).result);
          else row[key] = typeof v === "string" ? v.trim() : v;
        });
        if (Object.values(row).some((v) => v !== undefined && v !== "")) rows.push(row);
      }
      if (!rows.length) throw new Error("No hay filas de datos para importar");

      const sb = createClient();
      let ok = 0;
      let lastError = "";
      for (let i = 0; i < rows.length; i += 100) {
        const { error } = await sb.from(config.table).insert(rows.slice(i, i + 100));
        if (error) lastError = error.message;
        else ok += Math.min(100, rows.length - i);
      }
      await reload();
      setMessage(lastError ? `Importados ${ok} de ${rows.length} registros. ${lastError}` : `Importados ${ok} registros correctamente.`);
    } catch (error: unknown) {
      setMessage(`No se pudo importar: ${error instanceof Error ? error.message : String(error)}`);
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  if (loading) return <div className="text-slate-400 py-8">Cargando {config.title.toLowerCase()}...</div>;

  const activeFilters = [scope !== "TODOS", status !== "TODOS", sede !== "TODOS", responsable !== "TODOS", !!desde, !!hasta].filter(Boolean).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">{config.title}</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{config.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={openCreate} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700">
            <Plus size={16} /> Nuevo
          </button>
          <button onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
            <FileUp size={16} /> Importar Excel
          </button>
          <input ref={fileRef} type="file" accept=".xlsx,.xlsm" className="hidden" onChange={(e) => e.target.files?.[0] && doImport(e.target.files[0])} />
          <button onClick={doExport} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700">
            <Download size={16} /> Exportar Excel
          </button>
        </div>
      </div>

      {message && (
        <div className="glass-card flex items-center justify-between rounded-xl px-4 py-2.5 text-sm text-indigo-700 dark:text-indigo-300">
          <span>{message}</span>
          <button onClick={() => setMessage("")} aria-label="Cerrar mensaje"><X size={15} /></button>
        </div>
      )}

      <div className="glass-card rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200"><Filter size={16} /> Filtros {activeFilters > 0 && <span className="text-xs bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 px-2 py-0.5 rounded-full">{activeFilters}</span>}</div>
          {activeFilters > 0 && <button onClick={() => { setScope("TODOS"); setStatus("TODOS"); setSede("TODOS"); setResponsable("TODOS"); setDesde(""); setHasta(""); }} className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-1"><X size={14} /> Limpiar</button>}
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700">
            <Search size={16} className="text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Búsqueda global en todos los campos..." className="flex-1 bg-transparent text-sm outline-none dark:text-slate-100" />
          </div>
          {scopeField && (
            <select value={scope} onChange={(e) => setScope(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <option value="TODOS">Todos los ámbitos</option>
              <option value="HH">HH</option>
              <option value="PERIFERIE">PERIFERIE</option>
            </select>
          )}
          {statusField && (
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="max-w-56 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <option value="TODOS">Todos los estados</option>
              {statusValues.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          )}
          {sedeField && (
            <select value={sede} onChange={(e) => setSede(e.target.value)} className="max-w-56 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <option value="TODOS">Todas las sedes</option>
              {sedeValues.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          )}
          {responsableField && (
            <select value={responsable} onChange={(e) => setResponsable(e.target.value)} className="max-w-56 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <option value="TODOS">Todos los responsables</option>
              {responsableValues.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          )}
          {dateField && (
            <>
              <label className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <span>Desde</span>
                <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200" />
              </label>
              <label className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <span>Hasta</span>
                <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200" />
              </label>
            </>
          )}
          <div className="self-center text-xs text-slate-500 dark:text-slate-400">{total.toLocaleString("es-PE")} registros</div>
        </div>
      </div>

      <div className="glass-card overflow-hidden rounded-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="w-14 px-3 py-2.5 text-left">#</th>
                {config.columns.map((c) => (
                  <th key={c.key} className="whitespace-nowrap px-3 py-2.5 text-left">{c.header}</th>
                ))}
                <th className="px-3 py-2.5 text-right">Detalle</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((row, idx) => {
                const idKey = Object.keys(row).find((k) => /^id_/.test(k));
                return (
                  <tr key={idKey ? String(row[idKey]) : start + idx} className="border-t border-slate-100 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50">
                    <td className="px-3 py-2 text-xs text-slate-400" title={idKey ? `ID: ${row[idKey]}` : undefined}>{start + idx + 1}</td>
                    {config.columns.map((c) => {
                      const value = row[c.key];
                      return (
                        <td key={c.key} className="max-w-60 truncate px-3 py-2 text-slate-600 dark:text-slate-300">
                          {c.badge && value ? (
                            <span className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-medium ${badgeClass(String(value))}`}>
                              {display(value)}
                            </span>
                          ) : display(value)}
                        </td>
                      );
                    })}
                    <td className="px-3 py-2 text-right">
                      <button onClick={() => setDetail(row)} className="rounded p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800" title="Ver detalle">
                        <Eye size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {paged.length === 0 && (
                <tr><td colSpan={config.columns.length + 2} className="py-8 text-center text-slate-400">Sin registros para los filtros seleccionados</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pageSize={pageSize} total={total} totalPages={totalPages} start={start} end={end} onPageChange={setPage} onPageSizeChange={setPageSize} />
      </div>

      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" onClick={() => setDetail(null)}>
          <div className="glass-card max-h-[85vh] w-full max-w-3xl overflow-auto rounded-2xl p-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Detalle del registro</h2>
              <button onClick={() => setDetail(null)} aria-label="Cerrar" className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"><X size={18} /></button>
            </div>
            <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
              {Object.entries(detail).filter(([k]) => !k.startsWith("id_") && !["created_at", "updated_at"].includes(k)).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 border-b border-slate-100 py-1.5 text-xs dark:border-slate-800">
                  <span className="text-slate-500 dark:text-slate-400">{label(k)}</span>
                  <span className="max-w-56 break-words text-right font-medium text-slate-700 dark:text-slate-200">{display(v)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form onSubmit={createRecord} className="glass-card max-h-[90vh] w-full max-w-3xl space-y-4 overflow-auto rounded-2xl p-6">
            <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Nuevo registro - {config.title}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {createFields.map((field) => {
                const required = config.requiredFields?.includes(field.key) ?? false;
                const options = config.selectOptions?.[field.key];
                const userField = /responsable|usuario|tecnico|registrad/i.test(field.key);
                const comboField = /sede|ubicacion|centro_costo|area|tipo|marca|modelo|microred|eess|bloque|denominacion|establecimiento|condicion|insumo/i.test(field.key);
                const comboOptions = userField ? usuarioNombres : comboField ? (columnValues[field.key] ?? []) : [];
                const inputClass = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100";
                return (
                  <label key={field.key} className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                    <span>{field.header}{required ? " *" : ""}</span>
                    {options ? (
                      <select required={required} value={draft[field.key] ?? ""} onChange={(event) => setDraft((current) => ({ ...current, [field.key]: event.target.value }))} className={inputClass}>
                        <option value="">Seleccionar...</option>
                        {options.map((option) => <option key={option} value={option}>{option}</option>)}
                      </select>
                    ) : !field.key.startsWith("fecha_") && !field.key.includes("observacion") && !field.key.includes("detalle") && comboOptions.length > 0 ? (
                      <ComboInput required={required} value={draft[field.key] ?? ""} onChange={(value) => setDraft((current) => ({ ...current, [field.key]: value }))} options={comboOptions} placeholder="Seleccionar o escribir..." className={inputClass} />
                    ) : field.key.includes("observacion") || field.key.includes("detalle") ? (
                      <textarea required={required} value={draft[field.key] ?? ""} onChange={(event) => setDraft((current) => ({ ...current, [field.key]: event.target.value }))} className={inputClass} rows={2} />
                    ) : (
                      <input required={required} type={field.key.startsWith("fecha_") ? "date" : field.key === "cantidad_asignada" ? "number" : "text"} min={field.key === "cantidad_asignada" ? 0 : undefined} value={draft[field.key] ?? ""} onChange={(event) => setDraft((current) => ({ ...current, [field.key]: event.target.value }))} className={inputClass} />
                    )}
                  </label>
                );
              })}
            </div>
            {formError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{formError}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCreateOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 dark:border-slate-700 dark:text-slate-300">Cancelar</button>
              <button type="submit" disabled={saving} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm text-white hover:bg-emerald-700 disabled:opacity-60">{saving ? "Guardando..." : "Guardar"}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
