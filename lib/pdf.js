import { yearlySummary } from "@/lib/mortgage";
import { computeConfig } from "@/lib/config";
import { fmtMoney, fmtNum, periodLabel } from "@/lib/format";
import { SITE } from "@/lib/site";

const CREDIT_LABELS = {
  fha: "FHA",
  lip: "LIP · Ley de Interés Preferencial",
  primera: "Mi Primera Vivienda",
  custom: "Personalizado",
};

const NAVY = [11, 37, 82];
const INK = [15, 27, 45];
const SOFT = [90, 104, 125];

export async function downloadScenarioPdf(config, moneda = "GTQ", name = "") {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;

  const res = computeConfig(config);
  const yearly = yearlySummary(res.schedule.rows);
  const m = moneda || config.moneda || "GTQ";
  const money = (v, d = 0) => fmtMoney(v, m, d);
  const creditLabel = CREDIT_LABELS[config.creditType] || "Personalizado";

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const marginX = 40;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(...INK);
  doc.text(SITE.name, marginX, 48);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(...SOFT);
  doc.text("Reporte de crédito hipotecario · Guatemala", marginX, 66);

  doc.setFontSize(10);
  const fecha = new Date().toLocaleDateString("es-GT", { year: "numeric", month: "long", day: "numeric" });
  doc.text(fecha, pageW - marginX, 48, { align: "right" });
  doc.setTextColor(...NAVY);
  doc.setFont("helvetica", "bold");
  doc.text(creditLabel + (res.lipEnabled ? " · con subsidio" : ""), pageW - marginX, 66, { align: "right" });
  if (name) {
    doc.setTextColor(...SOFT);
    doc.setFont("helvetica", "normal");
    doc.text(name, pageW - marginX, 82, { align: "right" });
  }

  const datos = [
    ["Precio de venta (con IVA)", money(res.valor)],
    ["Precio sin IVA · IVA", money(res.precioSinIVA) + "  ·  " + money(res.iva)],
    ["Enganche", money(res.enganche) + "  (" + res.enganchePct.toFixed(1) + "%)"],
    ["Saldo a financiar", money(res.principal)],
    ["Plazo", (config.plazo || 0) + " años  (" + res.n + " cuotas" + (res.mesesAhorrados > 0 ? ", " + res.nProgramado + " sin abonos" : "") + ")"],
    ["Ingreso mensual del hogar", money(config.ingreso || 0)],
    ["Método de amortización", config.method === "sobre-saldos" ? "Cuota sobre saldos" : "Cuota nivelada"],
    ["Tasa anual", fmtNum(res.tasaPlena, 2) + "%" + (res.lipEnabled ? "  (con LIP desde " + fmtNum(res.tasaInicial, 2) + "%)" : "")],
  ];
  if (res.iusiMensual > 0) datos.push(["IUSI (mensual)", money(res.iusiMensual, 2)]);
  if (res.seguroIncendioMensual > 0) datos.push(["Seguro de incendio (mensual)", money(res.seguroIncendioMensual, 2)]);

  autoTable(doc, {
    startY: 100,
    head: [["Datos", ""]],
    body: datos,
    theme: "striped",
    styles: { fontSize: 9.5, cellPadding: 5 },
    headStyles: { fillColor: NAVY, textColor: 255, fontStyle: "bold" },
    columnStyles: { 0: { textColor: SOFT, cellWidth: 200 }, 1: { fontStyle: "bold", halign: "right" } },
    margin: { left: marginX, right: marginX },
  });

  const resultado = [
    ["Cuota mensual" + (res.tramos.length > 1 || res.method === "sobre-saldos" ? " (primer mes)" : ""), money(res.cuotaTotal, 2)],
    ["  · capital + interés", money(res.cuota, 2)],
  ];
  if (res.iusiMensual > 0) resultado.push(["  · IUSI", money(res.iusiMensual, 2)]);
  if (res.seguroIncendioMensual > 0) resultado.push(["  · seguro de incendio", money(res.seguroIncendioMensual, 2)]);
  resultado.push(["Total intereses", money(res.totalInteres)]);
  if (res.lipEnabled) resultado.push(["Interés cubierto por el subsidio LIP", money(res.totalSubsidio)]);
  if (res.totalAbonos > 0) {
    resultado.push(["Total en abonos a capital", money(res.totalAbonos)]);
    resultado.push(["Ahorro por abonos", money(res.interesAhorrado) + " y " + res.mesesAhorrados + " meses"]);
  }
  resultado.push(["Total a pagar (con enganche)", money(res.totalConEnganche)]);

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 16,
    head: [["Resultado", ""]],
    body: resultado,
    theme: "striped",
    styles: { fontSize: 9.5, cellPadding: 5 },
    headStyles: { fillColor: INK, textColor: 255, fontStyle: "bold" },
    columnStyles: { 0: { textColor: SOFT, cellWidth: 260 }, 1: { fontStyle: "bold", halign: "right" } },
    margin: { left: marginX, right: marginX },
  });

  if (res.tramos.length > 1) {
    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 16,
      head: [["Período", "Tasa", "Cuota*"]],
      body: res.tramos.map((t) => [
        periodLabel(t.desde, t.hasta, res.nProgramado),
        fmtNum(t.tasaAnual, 2) + "%",
        money(t.cuota + res.cargosMensuales, 2),
      ]),
      theme: "grid",
      styles: { fontSize: 9, cellPadding: 4 },
      headStyles: { fillColor: NAVY, textColor: 255 },
      columnStyles: { 1: { halign: "center" }, 2: { halign: "right", fontStyle: "bold" } },
      margin: { left: marginX, right: marginX },
    });
    doc.setFontSize(8);
    doc.setTextColor(...SOFT);
    doc.text("* Primera cuota del tramo, incluye IUSI y seguro de incendio.", marginX, doc.lastAutoTable.finalY + 12);
  }

  const showAbono = res.totalAbonos > 0;
  const iusiA = res.iusiMensual * 12;
  const incA = res.seguroIncendioMensual * 12;

  const head = ["Año", "Cuota", "Intereses", "Capital"];
  if (showAbono) head.push("Abono");
  head.push("IUSI", "Incendio", "Pago total", "Saldo");

  const body = yearly.map((r) => {
    const row = [String(r.anio), money(r.cuota), money(r.interes), money(r.capital)];
    if (showAbono) row.push(r.abono ? money(r.abono) : "—");
    const meses = r.meses / 12;
    row.push(money(iusiA * meses), money(incA * meses), money(r.cuota + r.abono + (iusiA + incA) * meses), money(r.saldo));
    return row;
  });

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 20,
    head: [head],
    body,
    theme: "striped",
    styles: { fontSize: 8, cellPadding: 3, halign: "right" },
    headStyles: { fillColor: INK, textColor: 255, halign: "right", fontSize: 8 },
    columnStyles: { 0: { halign: "left", fontStyle: "bold" } },
    margin: { left: marginX, right: marginX },
    didDrawPage: () => {
      const h = doc.internal.pageSize.getHeight();
      doc.setFontSize(8);
      doc.setTextColor(...SOFT);
      doc.text(
        SITE.name + " · Estimación informativa. Las tasas y condiciones reales dependen de cada entidad financiera.",
        marginX,
        h - 20,
        { maxWidth: pageW - marginX * 2 }
      );
    },
  });

  const slug = (name || creditLabel).replace(/[^\w-]+/g, "-").slice(0, 40);
  doc.save("cuota-hipotecaria-" + slug + ".pdf");
}
