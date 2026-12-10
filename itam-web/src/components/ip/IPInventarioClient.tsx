"use client";

import { useState, useMemo, useEffect } from "react";
import { Plus, Search, Pencil, Unlock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Pagination, usePagination } from "@/components/ui/Pagination";
import { ComboInput } from "@/components/ui/ComboInput";

const MARCAS_OPTS = ["HP", "Dell", "Lenovo", "Acer", "Asus", "Toshiba", "Epson", "Canon", "Brother", "Kyocera", "TP-Link", "Genérico"];

const ESTADO_COLORS: Record<string, string> = {
  LIBRE: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  OCUPADO: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  RESERVADO: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
};

export type IPInventarioItem = {
  id_ip: string;
  subred_tab: string;
  octeto_3: number;
  octeto_4: number;
  ip_completa: string;
  estado: string;
  tipo_dispositivo: string | null;
  fisico_virtual: string | null;
  codigo_patrimonial: string | null;
  ubicacion: string | null;
  marca: string | null;
  nombre_equipo: string | null;
  usuario_windows: string | null;
  anydesk: string | null;
  rustdesk: string | null;
  clave_anydesk: string | null;
  personal_asignado: string | null;
  observacion: string | null;
};

export function IPInventarioClient({ items: initial, usuarios = [] }: { items: IPInventarioItem[]; usuarios?: { id_usuario: string; nombres: string; apellidos: string }[] }) {
  const [items, setItems] = useState(initial);
  const [subred, setSubred] = useState("IP0");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    subred_tab: "IP0", octeto_4: 1, tipo_dispositivo: "", fisico_virtual: "FISICO",
    codigo_patrimonial: "", ubicacion: "", marca: "", nombre_equipo: "", usuario_windows: "",
    anydesk: "", rustdesk: "", clave_anydesk: "", personal_asignado: "", observacion: "",
    estado: "OCUPADO",
  });

  const filtered = useMemo(() => items.filter((i) =>
    i.subred_tab === subred &&
    (!search || i.ip_completa?.includes(search) || i.nombre_equipo?.toLowerCase().includes(search.toLowerCase()) ||
     i.codigo_patrimonial?.includes(search) || i.ubicacion?.toLowerCase().includes(search.toLowerCase()))
  ), [items, subred, search]);

  const { page, setPage, pageSize, setPageSize, totalPages, start, end, paged, total } = usePagination(filtered, 10);

  const marcaOpts = useMemo(() => [...MARCAS_OPTS, ...items.map((i) => i.marca ?? "")], [items]);
  const ubicacionOpts = useMemo(() => items.map((i) => i.ubicacion ?? ""), [items]);
  const equipoOpts = useMemo(() => items.map((i) => i.nombre_equipo ?? ""), [items]);
  const usuarioWindowsOpts = useMemo(() => items.map((i) => i.usuario_windows ?? ""), [items]);
  const personalOpts = useMemo(
    () => Array.from(new Set([
      ...usuarios.map((u) => `${u.nombres} ${u.apellidos}`.trim()),
      ...items.map((i) => i.personal_asignado ?? ""),
    ].filter(Boolean))).sort((a, b) => a.localeCompare(b, "es")),
    [usuarios, items]
  );

  useEffect(() => {
    setPage(1);
  }, [subred, search, setPage]);

  const ipCompleta = `172.16.${form.subred_tab.replace("IP", "")}.${form.octeto_4}`;

  function nextAvailableOctet(network: string) {
    const free = items.find((item) => item.subred_tab === network && item.estado === "LIBRE");
    if (free) return free.octeto_4;
    const used = new Set(items.filter((item) => item.subred_tab === network).map((item) => item.octeto_4));
    for (let octet = 1; octet <= 254; octet++) {
      if (!used.has(octet)) return octet;
    }
    return null;
  }

  async function save() {
    if (!Number.isInteger(form.octeto_4) || form.octeto_4 < 1 || form.octeto_4 > 254) {
      setSaveError("El último octeto debe estar entre 1 y 254.");
      return;
    }

    setSaving(true);
    setSaveError("");
    try {
      const oct3 = Number(form.subred_tab.replace("IP", ""));
      const payload = {
        subred_tab: form.subred_tab,
        octeto_1: 172,
        octeto_2: 16,
        octeto_3: oct3,
        octeto_4: form.octeto_4,
        ip_completa: ipCompleta,
        estado: form.estado,
        tipo_dispositivo: form.tipo_dispositivo || null,
        fisico_virtual: form.fisico_virtual,
        codigo_patrimonial: form.codigo_patrimonial || null,
        ubicacion: form.ubicacion || null,
        marca: form.marca || null,
        nombre_equipo: form.nombre_equipo || null,
        usuario_windows: form.usuario_windows || null,
        anydesk: form.anydesk || null,
        rustdesk: form.rustdesk || null,
        clave_anydesk: form.clave_anydesk || null,
        personal_asignado: form.personal_asignado || null,
        observacion: form.observacion || null,
      };
      const existing = items.find((item) => item.octeto_3 === oct3 && item.octeto_4 === form.octeto_4);
      if (!editingId && existing && existing.estado !== "LIBRE") {
        throw new Error("Esta dirección IP ya está asignada. Selecciona una dirección libre.");
      }

      const sb = createClient();
      const query = editingId
        ? sb.from("ip_inventario").update(payload).eq("id_ip", editingId)
        : existing
          ? sb.from("ip_inventario").update(payload).eq("id_ip", existing.id_ip).eq("estado", "LIBRE")
          : sb.from("ip_inventario").insert(payload);
      const { data, error } = await query.select().single();
      if (error) throw error;
      if (!data) throw new Error("La IP dejó de estar libre o no se pudo recuperar el registro.");

      setItems((prev) => {
        const idx = prev.findIndex((item) => item.id_ip === data.id_ip);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = data;
          return next;
        }
        return [data, ...prev];
      });
      setModalOpen(false);
      setEditingId(null);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "No se pudo guardar la asignación IP.");
    } finally {
      setSaving(false);
    }
  }

  function openNew() {
    const octet = nextAvailableOctet(subred);
    if (octet === null) {
      setNotice("No hay direcciones IP disponibles en esta subred.");
      return;
    }
    setNotice("");
    setEditingId(null);
    setSaveError("");
    setForm({
      subred_tab: subred,
      octeto_4: octet,
      tipo_dispositivo: "",
      fisico_virtual: "FISICO",
      codigo_patrimonial: "",
      ubicacion: "",
      marca: "",
      nombre_equipo: "",
      usuario_windows: "",
      anydesk: "",
      rustdesk: "",
      clave_anydesk: "",
      personal_asignado: "",
      observacion: "",
      estado: "OCUPADO",
    });
    setModalOpen(true);
  }

  function openEdit(item: (typeof items)[number]) {
    setEditingId(item.id_ip);
    setSaveError("");
    setForm({
      subred_tab: item.subred_tab,
      octeto_4: item.octeto_4,
      tipo_dispositivo: item.tipo_dispositivo ?? "",
      fisico_virtual: item.fisico_virtual ?? "FISICO",
      codigo_patrimonial: item.codigo_patrimonial ?? "",
      ubicacion: item.ubicacion ?? "",
      marca: item.marca ?? "",
      nombre_equipo: item.nombre_equipo ?? "",
      usuario_windows: item.usuario_windows ?? "",
      anydesk: item.anydesk ?? "",
      rustdesk: item.rustdesk ?? "",
      clave_anydesk: item.clave_anydesk ?? "",
      personal_asignado: item.personal_asignado ?? "",
      observacion: item.observacion ?? "",
      estado: item.estado,
    });
    setModalOpen(true);
  }

  async function liberar(item: IPInventarioItem) {
    const sb = createClient();
    await sb.from("ip_inventario").update({
      estado: "LIBRE", tipo_dispositivo: null, fisico_virtual: null, codigo_patrimonial: null,
      ubicacion: null, marca: null, nombre_equipo: null, usuario_windows: null,
      anydesk: null, rustdesk: null, clave_anydesk: null, personal_asignado: null, observacion: null,
    }).eq("id_ip", item.id_ip);
    setItems((prev) => prev.map((i) => i.id_ip === item.id_ip ? { ...i, estado: "LIBRE", tipo_dispositivo: null, nombre_equipo: null, ubicacion: null, anydesk: null, rustdesk: null } : i));
  }

  function copyText(text: string) {
    navigator.clipboard.writeText(text);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Inventario IP — Subredes LAN</h1>
        <button onClick={openNew} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-medium">
          <Plus size={16} /> Asignar IP
        </button>
      </div>
      {notice && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">{notice}</p>}

      {/* Subred tabs */}
      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800">
        {["IP0", "IP1", "IP2", "IP3"].map((s) => (
          <button key={s} onClick={() => setSubred(s)} className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${subred === s ? "border-indigo-600 text-indigo-600 dark:text-indigo-400" : "border-transparent text-slate-500 dark:text-slate-400"}`}>
            {s} (172.16.{s.replace("IP", "")}.x)
          </button>
        ))}
      </div>

      <div className="glass-card rounded-xl p-4 flex flex-wrap gap-3">
        <div className="flex items-center gap-2 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 flex-1 min-w-[200px]">
          <Search size={16} className="text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar IP, equipo, ubicación..." className="flex-1 outline-none text-sm bg-transparent dark:text-slate-100" />
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 self-center">
          {filtered.filter((i) => i.estado === "OCUPADO").length} ocupadas / {filtered.filter((i) => i.estado === "LIBRE").length} libres
        </div>
      </div>

      <div className="glass-card rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/80 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="text-left px-3 py-2.5 w-14">#</th>
                <th className="text-left px-3 py-2.5">IP</th>
                <th className="text-left px-3 py-2.5">Estado</th>
                <th className="text-left px-3 py-2.5">Tipo</th>
                <th className="text-left px-3 py-2.5">F/V</th>
                <th className="text-left px-3 py-2.5">C.P.</th>
                <th className="text-left px-3 py-2.5">Ubicación</th>
                <th className="text-left px-3 py-2.5">Marca</th>
                <th className="text-left px-3 py-2.5">Nombre Equipo</th>
                <th className="text-left px-3 py-2.5">Usuario</th>
                <th className="text-left px-3 py-2.5">AnyDesk</th>
                <th className="text-left px-3 py-2.5">RustDesk</th>
                <th className="text-left px-3 py-2.5">Personal</th>
                <th className="text-left px-3 py-2.5">Observación</th>
                <th className="text-right px-3 py-2.5">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((item, idx) => (
                <tr key={item.id_ip} className="border-t border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="px-3 py-2 text-xs text-slate-400 dark:text-slate-500" title={`ID: ${item.id_ip}`}>{start + idx + 1}</td>
                  <td className="px-3 py-2 font-mono text-xs text-slate-700 dark:text-slate-300">{item.ip_completa}</td>
                  <td className="px-3 py-2">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium border ${ESTADO_COLORS[item.estado] ?? "bg-slate-100 text-slate-600"}`}>
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                      {item.estado}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-slate-600 dark:text-slate-400 text-xs">{item.tipo_dispositivo ?? "—"}</td>
                  <td className="px-3 py-2 text-slate-600 dark:text-slate-400 text-xs">{item.fisico_virtual ?? "—"}</td>
                  <td className="px-3 py-2 font-mono text-xs text-slate-700 dark:text-slate-300">{item.codigo_patrimonial ?? "—"}</td>
                  <td className="px-3 py-2 text-slate-600 dark:text-slate-400 text-xs truncate max-w-[120px]">{item.ubicacion ?? "—"}</td>
                  <td className="px-3 py-2 text-slate-600 dark:text-slate-400 text-xs">{item.marca ?? "—"}</td>
                  <td className="px-3 py-2 text-slate-600 dark:text-slate-400 text-xs">{item.nombre_equipo ?? "—"}</td>
                  <td className="px-3 py-2 text-slate-600 dark:text-slate-400 text-xs">{item.usuario_windows ?? "—"}</td>
                  <td className="px-3 py-2 font-mono text-xs text-slate-600 dark:text-slate-400">
                    {item.anydesk ? <button onClick={() => copyText(String(item.anydesk))} className="hover:text-indigo-600 dark:hover:text-indigo-400" title="Copiar">{item.anydesk}</button> : "—"}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs text-slate-600 dark:text-slate-400">{item.rustdesk ?? "—"}</td>
                  <td className="px-3 py-2 text-slate-600 dark:text-slate-400 text-xs truncate max-w-[100px]">{item.personal_asignado ?? "—"}</td>
                  <td className="px-3 py-2 text-slate-500 dark:text-slate-400 text-xs truncate max-w-[120px]">{item.observacion ?? "—"}</td>
                  <td className="px-3 py-2 text-right">
                    <div className="inline-flex gap-0.5">
                      <button onClick={() => openEdit(item)} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-indigo-600 dark:text-indigo-400" title="Editar">
                        <Pencil size={14} />
                      </button>
                      {item.estado !== "LIBRE" && (
                        <button onClick={() => liberar(item)} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-amber-600 dark:text-amber-400" title="Liberar IP">
                          <Unlock size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {paged.length === 0 && <tr><td colSpan={15} className="text-center py-8 text-slate-400">Sin registros en esta subred</td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination
          page={page}
          pageSize={pageSize}
          total={total}
          totalPages={totalPages}
          start={start}
          end={end}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-2xl p-6 space-y-3">
            <h2 className="font-bold text-lg text-slate-800 dark:text-slate-100">Asignar IP — {ipCompleta}</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Subred</label>
                <select value={form.subred_tab} onChange={(e) => setForm({ ...form, subred_tab: e.target.value, octeto_4: nextAvailableOctet(e.target.value) ?? form.octeto_4 })} className="w-full border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm">
                  {["IP0","IP1","IP2","IP3"].map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">IP Fija (1-254)</label>
                <input type="number" min={1} max={254} value={form.octeto_4} onChange={(e) => setForm({ ...form, octeto_4: Number(e.target.value) })} className="w-full border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Estado</label>
                <select value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value })} className="w-full border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm">
                  {["LIBRE","OCUPADO","RESERVADO"].map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Tipo Dispositivo</label>
                <select value={form.tipo_dispositivo} onChange={(e) => setForm({ ...form, tipo_dispositivo: e.target.value })} className="w-full border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm">
                  <option value="">—</option>
                  {["CPU","IMPRESORA","SERVIDOR","SWITCH","RELOJ BIOMETRICO","OTRO"].map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Físico/Virtual</label>
                <select value={form.fisico_virtual} onChange={(e) => setForm({ ...form, fisico_virtual: e.target.value })} className="w-full border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm">
                  {["FISICO","VIRTUAL"].map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Código Patrimonial</label>
                <input value={form.codigo_patrimonial} onChange={(e) => setForm({ ...form, codigo_patrimonial: e.target.value })} className="w-full border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Ubicación</label>
                <ComboInput value={form.ubicacion} onChange={(v) => setForm({ ...form, ubicacion: v })} options={ubicacionOpts} className="w-full border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Marca</label>
                <ComboInput value={form.marca} onChange={(v) => setForm({ ...form, marca: v })} options={marcaOpts} className="w-full border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Nombre Equipo</label>
                <ComboInput value={form.nombre_equipo} onChange={(v) => setForm({ ...form, nombre_equipo: v })} options={equipoOpts} className="w-full border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Usuario Windows</label>
                <ComboInput value={form.usuario_windows} onChange={(v) => setForm({ ...form, usuario_windows: v })} options={usuarioWindowsOpts} className="w-full border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">AnyDesk</label>
                <input value={form.anydesk} onChange={(e) => setForm({ ...form, anydesk: e.target.value })} className="w-full border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">RustDesk</label>
                <input value={form.rustdesk} onChange={(e) => setForm({ ...form, rustdesk: e.target.value })} className="w-full border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Clave AnyDesk</label>
                <input value={form.clave_anydesk} onChange={(e) => setForm({ ...form, clave_anydesk: e.target.value })} className="w-full border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Personal Asignado</label>
                <select value={form.personal_asignado} onChange={(e) => setForm({ ...form, personal_asignado: e.target.value })} className="w-full border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm">
                  <option value="">Sin asignar</option>
                  {personalOpts.map((p) => <option key={p} value={p}>{p}</option>)}
                  {form.personal_asignado && !personalOpts.includes(form.personal_asignado) && <option value={form.personal_asignado}>{form.personal_asignado}</option>}
                </select>
              </div>
              <div className="col-span-2">
                <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Observación</label>
                <textarea value={form.observacion} onChange={(e) => setForm({ ...form, observacion: e.target.value })} className="w-full border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm" rows={2} />
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              {saveError && <p role="alert" className="mr-auto text-sm text-red-600 dark:text-red-400">{saveError}</p>}
              <button onClick={() => setModalOpen(false)} disabled={saving} className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-700 dark:text-slate-300 disabled:opacity-60">Cancelar</button>
              <button onClick={save} disabled={saving} className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm disabled:opacity-60">{saving ? "Guardando..." : "Guardar"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}