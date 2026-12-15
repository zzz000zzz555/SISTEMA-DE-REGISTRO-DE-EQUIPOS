import Image from "next/image";

export function BeruLogo({ size = "md", inverse = false }: { size?: "sm" | "md" | "lg"; inverse?: boolean }) {
  const dims = size === "sm" ? "w-8 h-8" : size === "lg" ? "w-14 h-14" : "w-9 h-9";
  const text = size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-xl";
  return (
    <div className="flex items-center gap-2.5">
      <div className={`${dims} relative flex items-center justify-center`}>
        <img src="/SISTEMA-DE-REGISTRO-DE-EQUIPOS/beru-logo.png" alt="BERU" className="w-full h-full object-contain" />
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className={`${text} font-extrabold tracking-tight ${inverse ? "text-white" : "text-slate-900 dark:text-slate-100"}`}>BERU</span>
      </div>
    </div>
  );
}
