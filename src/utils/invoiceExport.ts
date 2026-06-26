import type { Invoice } from "../types/invoice";
import { calculateTotals, formatCurrency, formatInvoiceDate } from "./invoiceMath";

const csvEscape = (value: string | number) => {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
};

const downloadBlob = (content: string | BlobPart, filename: string, type: string) => {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const invoiceRows = (invoice: Invoice) => {
  const totals = calculateTotals(invoice);
  return invoice.lines.map((line) => [
    invoice.invoiceNumber,
    formatInvoiceDate(invoice.date),
    invoice.client.name,
    invoice.client.taxId,
    line.description,
    line.dates,
    line.hours ?? "",
    line.amount.toFixed(2),
    totals.totalBruto.toFixed(2),
    invoice.irpfRate.toFixed(2),
    totals.irpf.toFixed(2),
    totals.totalNeto.toFixed(2),
    invoice.status,
  ]);
};

export const exportInvoiceCsv = (invoice: Invoice) => {
  const header = [
    "Número de factura",
    "Fecha",
    "Cliente",
    "CIF/NIF",
    "Descripción del servicio",
    "Días o fechas",
    "Horas",
    "Importe",
    "Total bruto",
    "Porcentaje IRPF",
    "Importe IRPF",
    "Total neto",
    "Estado",
  ];
  const csv = [header, ...invoiceRows(invoice)].map((row) => row.map(csvEscape).join(",")).join("\n");
  downloadBlob(csv, `factura-${invoice.invoiceNumber.replace(/[^\w-]+/g, "-") || invoice.id}.csv`, "text/csv;charset=utf-8");
};

export const exportArchiveCsv = (invoices: Invoice[]) => {
  const header = [
    "Número de factura",
    "Fecha",
    "Cliente",
    "CIF/NIF",
    "Descripción del servicio",
    "Días o fechas",
    "Horas",
    "Importe",
    "Total bruto",
    "Porcentaje IRPF",
    "Importe IRPF",
    "Total neto",
    "Estado",
  ];
  const rows = invoices.flatMap(invoiceRows);
  const csv = [header, ...rows].map((row) => row.map(csvEscape).join(",")).join("\n");
  downloadBlob(csv, "archivo-facturas.csv", "text/csv;charset=utf-8");
};

const escapeHtml = (value: string | number) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const invoiceHtml = (invoice: Invoice) => {
  const totals = calculateTotals(invoice);
  const rows = invoice.lines
    .map(
      (line) => `
        <tr>
          <td>${escapeHtml(line.description)}</td>
          <td>${escapeHtml(line.dates)}</td>
          <td>${escapeHtml(line.hours ?? "")}</td>
          <td class="number">${escapeHtml(formatCurrency(line.amount))}</td>
        </tr>
      `,
    )
    .join("");

  return `
    <!doctype html>
    <html lang="es">
      <head>
        <meta charset="utf-8" />
        <title>Factura ${escapeHtml(invoice.invoiceNumber)}</title>
        <style>
          @page { size: A4; margin: 14mm; }
          body { margin: 0; color: #172033; font-family: Arial, Helvetica, sans-serif; background: #fff; }
          .sheet { width: 100%; }
          .top { display: flex; justify-content: space-between; gap: 32px; border-bottom: 2px solid #172033; padding-bottom: 18px; }
          h1 { margin: 0; font-size: 34px; letter-spacing: 0; }
          .meta { text-align: right; font-size: 13px; line-height: 1.6; }
          .party { margin-top: 22px; display: grid; grid-template-columns: 1fr 1fr; gap: 32px; font-size: 13px; line-height: 1.55; }
          .label { color: #667085; font-size: 11px; font-weight: 700; text-transform: uppercase; }
          table { width: 100%; border-collapse: collapse; margin-top: 28px; font-size: 12px; }
          th { background: #edf3fa; color: #172033; text-align: left; }
          th, td { border: 1px solid #b9c7d8; padding: 9px; vertical-align: top; }
          .number { text-align: right; white-space: nowrap; }
          .totals { margin-top: 20px; margin-left: auto; width: 280px; border: 1px solid #b9c7d8; }
          .totals div { display: flex; justify-content: space-between; padding: 9px 12px; border-bottom: 1px solid #d9e2f0; font-size: 13px; }
          .totals div:last-child { border-bottom: 0; background: #172033; color: white; font-weight: 700; }
        </style>
      </head>
      <body>
        <main class="sheet">
          <section class="top">
            <div>
              <h1>FACTURA</h1>
              <p><strong>${escapeHtml(invoice.issuer.name)}</strong><br />
              ${escapeHtml(invoice.issuer.taxId)}<br />
              ${escapeHtml(invoice.issuer.address)}<br />
              ${escapeHtml(invoice.issuer.cityPostal)}<br />
              ${escapeHtml(invoice.issuer.email ?? "")}</p>
            </div>
            <div class="meta">
              <strong>Nº factura:</strong> ${escapeHtml(invoice.invoiceNumber)}<br />
              <strong>Fecha:</strong> ${escapeHtml(formatInvoiceDate(invoice.date))}<br />
              <strong>Estado:</strong> ${escapeHtml(invoice.status)}
            </div>
          </section>
          <section class="party">
            <div>
              <p class="label">Cliente</p>
              <p><strong>${escapeHtml(invoice.client.name)}</strong><br />
              ${escapeHtml(invoice.client.taxId)}<br />
              ${escapeHtml(invoice.client.address)}<br />
              ${escapeHtml(invoice.client.cityPostal)}</p>
            </div>
            <div>
              <p class="label">Cuenta bancaria</p>
              <p>${escapeHtml(invoice.issuer.iban ?? "")}</p>
              <p class="label">Período</p>
              <p>${escapeHtml(invoice.period)}</p>
            </div>
          </section>
          <table>
            <thead>
              <tr>
                <th>Servicio realizado</th>
                <th>Días / fechas</th>
                <th>Horas</th>
                <th class="number">Importe</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
          <section class="totals">
            <div><span>Total bruto</span><strong>${escapeHtml(formatCurrency(totals.totalBruto))}</strong></div>
            <div><span>IRPF ${escapeHtml(invoice.irpfRate)}%</span><strong>${escapeHtml(formatCurrency(totals.irpf))}</strong></div>
            <div><span>Total neto</span><strong>${escapeHtml(formatCurrency(totals.totalNeto))}</strong></div>
          </section>
        </main>
        <script>
          window.addEventListener("load", () => {
            window.focus();
            window.print();
          });
        </script>
      </body>
    </html>
  `;
};

export const downloadInvoicePdf = (invoice: Invoice) => {
  const printWindow = window.open("", "_blank");
  if (!printWindow) return;
  printWindow.document.open();
  printWindow.document.write(invoiceHtml(invoice));
  printWindow.document.close();
};
