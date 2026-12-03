export function mostrarToast(msg: string, tipo: "ok" | "error" | "info" = "ok"): void {
  const c = document.getElementById("toast-container");
  if (!c) return;
  const t = document.createElement("div");
  const color =
    tipo === "error"
      ? "border-rose-500/50 text-rose-100"
      : tipo === "info"
        ? "border-blue-500/40 text-slate-100"
        : "border-emerald-500/40 text-slate-100";
  t.className = `px-3.5 py-2 rounded-lg text-xs bg-slate-900 border ${color} shadow-xl pointer-events-auto`;
  t.textContent = msg;
  c.appendChild(t);
  setTimeout(() => t.remove(), 3800);
}
