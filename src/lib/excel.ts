import { METHOD_LABEL, STATUS_LABEL, fullDate, phonePretty } from "./format";
import type { DB } from "./types";

// Blueprint section 9: stops a member called "=HYPERLINK(...)" running as a formula
export const safe = (v: unknown) => {
  const s = v == null ? "" : String(v);
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
};

export async function exportExcel(db: DB, type: "members" | "payments", ids?: Set<string>) {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(type === "members" ? "Members" : "Payments");
  const planName = (id: string | null) => db.plans.find((p) => p.id === id)?.name ?? "";

  if (type === "members") {
    ws.columns = [
      { header: "Name", key: "name", width: 24 }, { header: "Phone", key: "phone", width: 18 }, { header: "Email", key: "email", width: 30 },
      { header: "Plan", key: "plan", width: 14 }, { header: "Joined", key: "start", width: 14 }, { header: "Valid until", key: "end", width: 14 },
      { header: "Active", key: "active", width: 10 },
    ];
    for (const m of db.members)
      if (!ids || ids.has(m.id))
        ws.addRow({ name: safe(m.name), phone: phonePretty(m.phone), email: safe(m.email), plan: safe(planName(m.planId)), start: fullDate(m.startDate), end: fullDate(m.endDate), active: m.active ? "Yes" : "No" });
  } else {
    ws.columns = [
      { header: "Member", key: "name", width: 24 }, { header: "Phone", key: "phone", width: 18 }, { header: "Amount (₹)", key: "amt", width: 12 },
      { header: "Status", key: "status", width: 12 }, { header: "Method", key: "method", width: 14 }, { header: "Due", key: "due", width: 14 },
      { header: "Paid on", key: "paid", width: 14 },
    ];
    for (const p of db.payments) {
      if (ids && !ids.has(p.id)) continue;
      const m = db.members.find((x) => x.id === p.memberId);
      ws.addRow({ name: safe(m?.name), phone: phonePretty(m?.phone ?? ""), amt: p.amountPaise / 100, status: STATUS_LABEL[p.status], method: p.method ? METHOD_LABEL[p.method] : "", due: fullDate(p.dueDate), paid: p.paidAt ? fullDate(p.paidAt) : "" });
    }
  }
  ws.getRow(1).font = { bold: true };
  ws.views = [{ state: "frozen", ySplit: 1 }];
  const buf = await wb.xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${type}-${new Date().toISOString().slice(0, 10)}.xlsx`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
