import { capacityStatus, creditLabel as labelFor, isDefaultBankRate, RATIO_RECOMENDADO, yearlySummary } from "@/lib/mortgage";
import { computeConfig, effectiveInput, toSearchParams } from "@/lib/config";
import { fmtMoney, fmtNum, fmtTrim, periodLabel } from "@/lib/format";
import { SITE } from "@/lib/site";

// Colores de DESIGN.md: tinta de plano, tinta, tinta tenue, línea y las tintas de la cuota.
const PLAN = [31, 58, 51];
const INK = [20, 35, 31];
const SOFT = [83, 103, 95];
const LINE = [180, 195, 186];
const PAPER = [242, 244, 239];
const OVER = [178, 62, 42];
const SEG = {
  int: [217, 165, 33],
  cap: [63, 143, 90],
  fire: [159, 211, 176],
  iusi: [234, 237, 230],
};

const pct = (v) => fmtNum(v, 2) + "%";

function tableStyle(marginX) {
  return {
    theme: "plain",
    styles: { fontSize: 9.5, cellPadding: 5, textColor: INK, lineColor: LINE, lineWidth: { bottom: 0.5 } },
    headStyles: { textColor: PLAN, fontStyle: "bold", lineColor: INK, lineWidth: { bottom: 1 } },
    margin: { left: marginX, right: marginX, top: 48, bottom: 60 },
  };
}

// La primera cuota a escala, como en la página: interés, capital, seguro e IUSI, y el 30% del ingreso si lo hay.
function drawCotaBar(doc, res, money, x, y, width, ingreso) {
  const first = res.schedule.rows[0];
  if (!first) return y;
  const parts = [
    { key: "int", label: "Interés", value: first.interes },
    { key: "cap", label: "Capital", value: first.capital },
    { key: "fire", label: "Seguro de incendio", value: res.seguroIncendioMensual },
    { key: "iusi", label: "IUSI", value: res.iusiMensual },
  ].filter((p) => p.value > 0.005);
  const total = parts.reduce((s, p) => s + p.value, 0);
  const limite = ingreso > 0 ? ingreso * RATIO_RECOMENDADO : null;
  const alta = Math.max(total, res.cuotaMaxima || 0);
  const escala = Math.max(alta, limite || 0);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...INK);
  doc.text("A dónde va cada quetzal de la primera cuota", x, y);
  y += limite != null ? 22 : 8;
  let cx = x;
  doc.setDrawColor(...INK);
  doc.setLineWidth(0.6);
  for (const p of parts) {
    const w = (p.value / escala) * width;
    doc.setFillColor(...SEG[p.key]);
    doc.rect(cx, y, w, 16, "FD");
    cx += w;
  }
  if (alta > total + 0.5) {
    doc.setLineDashPattern([2, 2], 0);
    doc.rect(cx, y, ((alta - total) / escala) * width, 16, "S");
    doc.setLineDashPattern([], 0);
  }
  if (limite != null) {
    const lx = x + (limite / escala) * width;
    const excede = alta > limite + 0.5;
    doc.setDrawColor(...(excede ? OVER : SOFT));
    doc.setLineWidth(1.4);
    doc.setLineDashPattern([3, 2], 0);
    doc.line(lx, y - 10, lx, y + 20);
    doc.setLineDashPattern([], 0);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...(excede ? OVER : SOFT));
    const label = `30% de tu ingreso · ${money(limite)}` + (excede ? ` · te pasas por ${money(alta - limite)}` : "");
    const right = lx > x + width * 0.55;
    doc.text(label, right ? lx - 4 : lx + 4, y - 4, { align: right ? "right" : "left" });
    doc.setDrawColor(...INK);
    doc.setLineWidth(0.6);
  }
  y += 28;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  let lx = x;
  for (const p of parts) {
    doc.setFillColor(...SEG[p.key]);
    doc.rect(lx, y - 7, 8, 8, "FD");
    const label = `${p.label} ${money(p.value, 2)}`;
    doc.setTextColor(...INK);
    doc.text(label, lx + 12, y);
    lx += 12 + doc.getTextWidth(label) + 16;
  }
  return y + 14;
}

function formulaLines(res, money, nivelada, ingreso) {
  const t = res.tramos[0];
  const im = (t?.tasaAnual ?? res.tasaPlena) / 12;
  const lines = [
    ["Tasa anual", `r = interés del banco + prima FHA + desgravamen = ${pct(res.rates.tasaReferencia)} + ${pct(res.rates.primaFHA)} + ${pct(res.rates.seguroDesgravamen)} = ${pct(res.tasaPlena)}`],
  ];
  if (res.lipEnabled) {
    for (const tr of res.tramos.filter((x) => x.descuento > 0)) {
      lines.push([
        periodLabel(tr.desde, tr.hasta, res.nProgramado),
        `r = ${pct(res.tasaPlena)} - ${fmtNum(tr.descuento * 100)}% × ${pct(res.rates.tasaReferencia)} = ${pct(tr.tasaAnual)}`,
      ]);
    }
  }
  if (nivelada) {
    lines.push([
      "Capital + interés",
      `C = P · i / (1 - (1 + i)^-n) = ${money(res.principal, 2)} × ${fmtTrim(im, 4)}% / (1 - ${fmtTrim(1 + im / 100, 6)}^-${t?.mesesRestantes ?? res.nProgramado}) = ${money(res.cuota, 2)}`,
    ]);
  } else {
    lines.push([
      "Capital + interés (mes 1)",
      `C = P / n + P · i = ${money(res.principal, 2)} / ${res.nProgramado} + ${money(res.principal, 2)} × ${fmtTrim(im, 4)}% = ${money(res.cuota, 2)}`,
    ]);
  }
  lines.push(["Seguro de incendio", `monto a financiar × ${pct(res.rates.seguroIncendio)} ÷ 12 = ${money(res.seguroIncendioMensual, 2)}`]);
  if (res.iusiMensual > 0) lines.push(["IUSI", `${money(res.iusiBase)} × ${pct(res.rates.iusi)} ÷ 12 = ${money(res.iusiMensual, 2)}`]);
  lines.push(["Cuota", `${money(res.cuota, 2)} + ${money(res.seguroIncendioMensual, 2)} + ${money(res.iusiMensual, 2)} = ${money(res.cuotaTotal, 2)}`]);
  if (res.ratio != null) {
    lines.push(["Relación cuota / ingreso", `cuota más alta ÷ ingreso = ${money(res.cuotaMaxima, 2)} ÷ ${money(ingreso)} = ${fmtNum(res.ratio * 100, 1)}%`]);
  }
  return lines;
}

export async function downloadScenarioPdf(config, moneda = "GTQ", name = "") {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;

  const res = computeConfig(config);
  const { primera } = effectiveInput(config);
  const ejemplo = !primera && isDefaultBankRate(config.rates);
  const yearly = yearlySummary(res.schedule.rows);
  const m = moneda || config.moneda || "GTQ";
  const money = (v, d = 0) => fmtMoney(v, m, d);
  const creditLabel = labelFor(config);
  const status = capacityStatus(res.ratio);
  const nivelada = res.method !== "sobre-saldos";

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const marginX = 40;
  const contentW = pageW - marginX * 2;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(...PLAN);
  doc.text(SITE.name, marginX, 48);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(...SOFT);
  doc.text("Plan de crédito hipotecario · Guatemala", marginX, 64);

  doc.setFontSize(10);
  const fecha = new Date().toLocaleDateString("es-GT", { year: "numeric", month: "long", day: "numeric" });
  doc.text(fecha, pageW - marginX, 48, { align: "right" });
  doc.setTextColor(...INK);
  doc.setFont("helvetica", "bold");
  doc.text(creditLabel, pageW - marginX, 64, { align: "right" });
  if (name) {
    doc.setTextColor(...SOFT);
    doc.setFont("helvetica", "normal");
    doc.text(name, pageW - marginX, 80, { align: "right" });
  }
  doc.setDrawColor(...INK);
  doc.setLineWidth(1);
  doc.line(marginX, 90, pageW - marginX, 90);

  let y = 106;
  if (ejemplo) {
    const text = `Tasa de ejemplo: el interés del banco es ${pct(res.rates.tasaReferencia)} solo como referencia. No es una cotización; escribe la tasa de tu banco para un cálculo real.`;
    const lines = doc.splitTextToSize(text, contentW - 20);
    const h = lines.length * 12 + 14;
    doc.setFillColor(...PAPER);
    doc.setDrawColor(...INK);
    doc.setLineWidth(0.8);
    doc.rect(marginX, y, contentW, h, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(...INK);
    doc.text(lines, marginX + 10, y + 16);
    y += h + 16;
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...SOFT);
  doc.text(res.tramos.length > 1 || !nivelada ? "Primera cuota" : "Cuota mensual", marginX, y + 4);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(26);
  doc.setTextColor(...PLAN);
  doc.text(money(res.cuotaTotal, 2), marginX, y + 32);
  y += 52;
  y = drawCotaBar(doc, res, money, marginX, y, contentW, config.ingreso);

  const datos = [
    ["Precio de la vivienda (con IVA)", money(res.valor)],
    ["Enganche", money(res.enganche) + "  (" + fmtNum(res.enganchePct, 1) + "%)"],
    ["Monto a financiar", money(res.principal)],
    ["Plazo", (config.plazo || 0) + " años  (" + res.n + " cuotas" + (res.mesesAhorrados > 0 ? ", " + res.nProgramado + " sin abonos" : "") + ")"],
    ["Forma de pago", nivelada ? "Cuota nivelada" : "Cuota sobre saldos"],
    ["Interés del banco", pct(res.rates.tasaReferencia) + (ejemplo ? "  (ejemplo)" : "")],
    ["Prima FHA", pct(res.rates.primaFHA)],
    ["Seguro de desgravamen", pct(res.rates.seguroDesgravamen)],
    ["Tasa anual", pct(res.tasaPlena) + (res.lipEnabled ? "  (con LIP desde " + pct(res.tasaInicial) + ")" : "")],
    ["Ingreso mensual del hogar", config.ingreso > 0 ? money(config.ingreso) : "No indicado"],
  ];
  if (res.ratio != null) {
    datos.push([
      "Relación cuota / ingreso",
      `${fmtNum(res.ratio * 100, 1)}% · ${status.label} (los bancos suelen aceptar hasta ${RATIO_RECOMENDADO * 100}%)`,
    ]);
  }

  autoTable(doc, {
    ...tableStyle(marginX),
    startY: y + 4,
    head: [["Datos del crédito", ""]],
    body: datos,
    columnStyles: { 0: { textColor: SOFT, cellWidth: 190 }, 1: { fontStyle: "bold", halign: "right" } },
  });

  const resultado = [
    ["Capital + interés", money(res.cuota, 2)],
    ["Seguro de incendio", res.seguroIncendioMensual > 0 ? money(res.seguroIncendioMensual, 2) : "No incluido"],
    ["IUSI", res.iusiMensual > 0 ? money(res.iusiMensual, 2) : "No incluido"],
    ["Intereses totales", money(res.totalInteres)],
  ];
  if (res.lipEnabled) resultado.push(["Intereses que paga el Estado (LIP)", money(res.totalSubsidio)]);
  if (res.totalAbonos > 0) {
    resultado.push(["Total en abonos a capital", money(res.totalAbonos)]);
    resultado.push(["Ahorro por abonos", money(res.interesAhorrado) + " y " + res.mesesAhorrados + " meses"]);
  }
  resultado.push(["Total con enganche", money(res.totalConEnganche)]);

  autoTable(doc, {
    ...tableStyle(marginX),
    startY: doc.lastAutoTable.finalY + 16,
    head: [["Resultado", ""]],
    body: resultado,
    columnStyles: { 0: { textColor: SOFT, cellWidth: 260 }, 1: { fontStyle: "bold", halign: "right" } },
  });

  if (res.tramos.length > 1) {
    autoTable(doc, {
      ...tableStyle(marginX),
      startY: doc.lastAutoTable.finalY + 16,
      head: [["Período", "Tasa", "Cuota*"]],
      body: res.tramos.map((t) => [periodLabel(t.desde, t.hasta, res.nProgramado), pct(t.tasaAnual), money(t.cuota + res.cargosMensuales, 2)]),
      columnStyles: { 1: { halign: "center" }, 2: { halign: "right", fontStyle: "bold" } },
    });
    doc.setFontSize(8);
    doc.setTextColor(...SOFT);
    doc.text("* Primera cuota del período, con IUSI y seguro de incendio.", marginX, doc.lastAutoTable.finalY + 12);
  }

  autoTable(doc, {
    ...tableStyle(marginX),
    startY: doc.lastAutoTable.finalY + 24,
    head: [["Cómo se calculó", ""]],
    body: formulaLines(res, money, nivelada, config.ingreso),
    styles: { ...tableStyle(marginX).styles, fontSize: 8.5 },
    columnStyles: { 0: { textColor: SOFT, cellWidth: 130 }, 1: { textColor: INK } },
  });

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

  doc.addPage();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(...PLAN);
  doc.text("Resumen por año", marginX, 48);
  autoTable(doc, {
    ...tableStyle(marginX),
    startY: 60,
    head: [head],
    body,
    styles: { ...tableStyle(marginX).styles, fontSize: 8, cellPadding: 3, halign: "right" },
    headStyles: { ...tableStyle(marginX).headStyles, halign: "right", fontSize: 8 },
    columnStyles: { 0: { halign: "left", fontStyle: "bold" } },
  });

  // Pie en todas las páginas: aviso de estimación, enlace para reabrir el cálculo y número de página.
  const link = SITE.url + "?" + toSearchParams(config).toString() + "#calculadora";
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    const h = doc.internal.pageSize.getHeight();
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.5);
    doc.line(marginX, h - 46, pageW - marginX, h - 46);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...SOFT);
    doc.text("Estimación informativa, no es una oferta de crédito. Las tasas y condiciones reales dependen de cada entidad financiera.", marginX, h - 34, { maxWidth: contentW - 60 });
    doc.text(`Página ${i} de ${pages}`, pageW - marginX, h - 34, { align: "right" });
    if (i === 1) {
      doc.setTextColor(...PLAN);
      doc.textWithLink("Abrir este cálculo en la calculadora", marginX, h - 22, { url: link });
    }
  }

  const slug = fileSlug(name || creditLabel);
  doc.save("cuota-hipotecaria-" + slug + ".pdf");
}

// "Mi cálculo" → "mi-calculo": quita acentos en lugar de cortar la palabra.
export function fileSlug(text) {
  return (
    String(text)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^\w]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase()
      .slice(0, 40) || "calculo"
  );
}
