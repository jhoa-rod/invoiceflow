import { useEffect, useMemo, useState } from "react";
import { EmailLogin } from "./components/invoices/EmailLogin";
import { InvoiceArchive } from "./components/invoices/InvoiceArchive";
import { InvoiceDashboard } from "./components/invoices/InvoiceDashboard";
import { InvoiceForm, type InvoiceErrors } from "./components/invoices/InvoiceForm";
import { InvoicePreview } from "./components/invoices/InvoicePreview";
import { THEME_STORAGE_KEY, ThemeSelector, type ThemeId } from "./components/invoices/ThemeSelector";
import type { Invoice } from "./types/invoice";
import { downloadInvoicePdf, exportArchiveCsv, exportInvoiceCsv } from "./utils/invoiceExport";
import { isValidAmount } from "./utils/invoiceMath";
import { buildShareUrl, copyText, readSharedInvoiceFromHash } from "./utils/invoiceShare";
import {
  clearCurrentUserEmail,
  cloneInvoice,
  createEmptyInvoice,
  loadCurrentUserEmail,
  loadInvoices,
  saveCurrentUserEmail,
  saveInvoices,
} from "./utils/invoiceStorage";

type AppView = "dashboard" | "form" | "archive" | "preview";

const navItems: Array<{ view: AppView; label: string }> = [
  { view: "dashboard", label: "Dashboard" },
  { view: "form", label: "Crear factura" },
  { view: "archive", label: "Archivo" },
  { view: "preview", label: "Vista previa" },
];

const getInitialTheme = (): ThemeId => {
  const storedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  return storedTheme === "lavanda" || storedTheme === "mar" || storedTheme === "calma" ? storedTheme : "calma";
};

const validateInvoice = (invoice: Invoice, invoices: Invoice[]): InvoiceErrors => {
  const errors: InvoiceErrors = {};

  if (!invoice.invoiceNumber.trim()) {
    errors.invoiceNumber = "El número de factura es obligatorio.";
  } else {
    const duplicate = invoices.some(
      (item) =>
        item.id !== invoice.id &&
        item.invoiceNumber.trim().toLowerCase() === invoice.invoiceNumber.trim().toLowerCase(),
    );
    if (duplicate) errors.invoiceNumber = "Ya existe una factura con este número.";
  }

  if (!invoice.date) errors.date = "La fecha es obligatoria.";
  if (!invoice.client.name.trim()) errors.clientName = "El cliente es obligatorio.";
  if (!Number.isFinite(invoice.irpfRate) || invoice.irpfRate < 0 || invoice.irpfRate > 100) {
    errors.irpfRate = "Introduce un porcentaje entre 0 y 100.";
  }

  if (invoice.lines.length === 0) {
    errors.lines = "Añade al menos una línea de servicio.";
  }

  invoice.lines.forEach((line) => {
    if (!isValidAmount(line.amount)) {
      errors[`line.${line.id}.amount`] = "Importe no válido.";
    }
  });

  const hasValidLine = invoice.lines.some((line) => line.description.trim() && isValidAmount(line.amount));
  if (!hasValidLine) {
    errors.lines = "Añade al menos una línea con descripción e importe válido.";
  }

  return errors;
};

const cleanInvoiceForSave = (invoice: Invoice): Invoice => {
  const now = new Date().toISOString();
  return {
    ...invoice,
    invoiceNumber: invoice.invoiceNumber.trim(),
    irpfRate: Number(invoice.irpfRate),
    issuer: {
      ...invoice.issuer,
      name: invoice.issuer.name.trim(),
      taxId: invoice.issuer.taxId.trim(),
      address: invoice.issuer.address.trim(),
      cityPostal: invoice.issuer.cityPostal.trim(),
      email: invoice.issuer.email?.trim(),
      iban: invoice.issuer.iban?.trim(),
    },
    client: {
      ...invoice.client,
      name: invoice.client.name.trim(),
      taxId: invoice.client.taxId.trim(),
      address: invoice.client.address.trim(),
      cityPostal: invoice.client.cityPostal.trim(),
    },
    lines: invoice.lines.map((line) => ({
      ...line,
      description: line.description.trim(),
      dates: line.dates.trim(),
      hours: line.hours?.trim(),
      amount: Number(line.amount),
    })),
    updatedAt: now,
  };
};

function App() {
  const [hash, setHash] = useState(() => window.location.hash);
  const sharedInvoice = useMemo(() => readSharedInvoiceFromHash(hash), [hash]);
  const [currentEmail, setCurrentEmail] = useState(() => loadCurrentUserEmail());
  const [invoices, setInvoices] = useState<Invoice[]>(() => (currentEmail ? loadInvoices(currentEmail) : []));
  const [activeView, setActiveView] = useState<AppView>("dashboard");
  const [draft, setDraft] = useState<Invoice>(() => createEmptyInvoice());
  const [errors, setErrors] = useState<InvoiceErrors>({});
  const [selectedInvoiceId, setSelectedInvoiceId] = useState("");
  const [toast, setToast] = useState("");
  const [lastShareLink, setLastShareLink] = useState("");
  const [storageReady, setStorageReady] = useState(Boolean(currentEmail));
  const [selectedTheme, setSelectedTheme] = useState<ThemeId>(() => getInitialTheme());

  useEffect(() => {
    const handleHashChange = () => setHash(window.location.hash);
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = selectedTheme;
    localStorage.setItem(THEME_STORAGE_KEY, selectedTheme);
  }, [selectedTheme]);

  useEffect(() => {
    if (!currentEmail) {
      setInvoices([]);
      setSelectedInvoiceId("");
      setStorageReady(false);
      return;
    }

    setStorageReady(false);
    const nextInvoices = loadInvoices(currentEmail);
    setInvoices(nextInvoices);
    setSelectedInvoiceId(nextInvoices[0]?.id ?? "");
    setActiveView("dashboard");
    setLastShareLink("");
    setErrors({});
    setStorageReady(true);
  }, [currentEmail]);

  useEffect(() => {
    if (!storageReady || !currentEmail) return;
    saveInvoices(invoices, currentEmail);
  }, [currentEmail, invoices, storageReady]);

  useEffect(() => {
    if (!selectedInvoiceId && invoices[0]) setSelectedInvoiceId(invoices[0].id);
  }, [invoices, selectedInvoiceId]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 2800);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const selectedInvoice = invoices.find((invoice) => invoice.id === selectedInvoiceId) ?? invoices[0] ?? null;

  const showToast = (message: string) => setToast(message);

  const handleLogin = (email: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    saveCurrentUserEmail(normalizedEmail);
    setCurrentEmail(normalizedEmail);
    showToast("Sesión iniciada.");
  };

  const handleLogout = () => {
    clearCurrentUserEmail();
    setCurrentEmail("");
    showToast("Sesión cerrada.");
  };

  const startCreate = () => {
    const latestIssuer = invoices[0]?.issuer;
    setDraft(createEmptyInvoice(latestIssuer));
    setErrors({});
    setActiveView("form");
  };

  const startEdit = (invoice: Invoice) => {
    setDraft(cloneInvoice(invoice));
    setErrors({});
    setSelectedInvoiceId(invoice.id);
    setActiveView("form");
  };

  const openPreview = (invoice: Invoice) => {
    setSelectedInvoiceId(invoice.id);
    setActiveView("preview");
  };

  const saveInvoice = (invoice: Invoice) => {
    const validationErrors = validateInvoice(invoice, invoices);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      showToast("Revisa los campos obligatorios.");
      return;
    }

    const cleanedInvoice = cleanInvoiceForSave(invoice);
    const exists = invoices.some((item) => item.id === cleanedInvoice.id);
    const nextInvoices = exists
      ? invoices.map((item) => (item.id === cleanedInvoice.id ? cleanedInvoice : item))
      : [{ ...cleanedInvoice, createdAt: cleanedInvoice.createdAt || new Date().toISOString() }, ...invoices];

    setInvoices(nextInvoices);
    setSelectedInvoiceId(cleanedInvoice.id);
    setActiveView("preview");
    setLastShareLink("");
    showToast("Factura guardada.");
  };

  const deleteInvoice = (invoice: Invoice) => {
    if (!window.confirm(`¿Eliminar la factura ${invoice.invoiceNumber}?`)) return;
    setInvoices((current) => current.filter((item) => item.id !== invoice.id));
    if (selectedInvoiceId === invoice.id) setSelectedInvoiceId("");
    showToast("Factura eliminada.");
  };

  const shareInvoice = async (invoice: Invoice) => {
    const link = buildShareUrl(invoice);
    try {
      await copyText(link);
      setLastShareLink(link);
      showToast("Enlace copiado al portapapeles.");
    } catch {
      setLastShareLink(link);
      showToast("Enlace generado.");
    }
  };

  if (sharedInvoice) {
    return (
      <div className="min-h-screen bg-app-bg text-app-text">
        <header className="no-print border-b border-app-border bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
            <div>
              <p className="text-xs font-bold uppercase text-app-muted">Vista pública</p>
              <h1 className="text-xl font-black text-app-text">Factura {sharedInvoice.invoiceNumber}</h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ThemeSelector selectedTheme={selectedTheme} onChange={setSelectedTheme} />
              <button
                type="button"
                onClick={() => exportInvoiceCsv(sharedInvoice)}
                className="min-h-10 rounded-md border border-app-border bg-white px-4 py-2 text-sm font-semibold text-app-text hover:border-app-accent hover:bg-app-bg"
              >
                CSV
              </button>
              <button
                type="button"
                onClick={() => downloadInvoicePdf(sharedInvoice)}
                className="min-h-10 rounded-md bg-app-accent px-4 py-2 text-sm font-semibold text-white hover:bg-app-accentStrong"
              >
                PDF
              </button>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <InvoicePreview invoice={sharedInvoice} readOnly />
        </main>
      </div>
    );
  }

  if (!currentEmail) {
    return <EmailLogin selectedTheme={selectedTheme} onThemeChange={setSelectedTheme} onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-app-bg text-app-text">
      <header className="border-b border-app-border bg-white/95 shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-app-border-subtle pb-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleLogout}
                className="min-h-10 rounded-md border border-app-border bg-app-bg px-4 py-2 text-sm font-semibold text-app-text transition hover:border-app-accent hover:bg-app-soft"
              >
                Cerrar sesión
              </button>
              <ThemeSelector selectedTheme={selectedTheme} onChange={setSelectedTheme} />
            </div>
            <p className="text-sm font-semibold text-app-muted">Sesión: {currentEmail}</p>
          </div>
          <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="text-xs font-bold uppercase text-app-muted">Gestión documental</p>
              <h1 className="text-3xl font-black text-app-text">Gestión de facturas</h1>
            </div>
            <div className="grid gap-2">
              <nav className="flex flex-wrap gap-2" aria-label="Secciones">
                {navItems.map((item) => {
                  const isActive = activeView === item.view;
                  const handleClick = () => {
                    if (item.view === "form") {
                      startCreate();
                      return;
                    }
                    setActiveView(item.view);
                  };
                  return (
                    <button
                      key={item.view}
                      type="button"
                      onClick={handleClick}
                    className={
                      isActive
                        ? "min-h-10 rounded-md bg-app-accent px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-app-accentStrong"
                        : "min-h-10 rounded-md border border-app-border bg-white px-4 py-2 text-sm font-semibold text-app-text hover:border-app-accent hover:bg-app-bg"
                    }
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:px-8">
        {lastShareLink ? (
          <section className="rounded-lg border border-app-border bg-app-soft p-4">
            <label className="grid gap-2 text-sm font-semibold text-app-text">
              Link compartible
              <input
                className="min-h-10 w-full rounded-md border border-app-border bg-white px-3 py-2 text-sm text-app-text"
                value={lastShareLink}
                readOnly
                onFocus={(event) => event.currentTarget.select()}
              />
            </label>
          </section>
        ) : null}

        {activeView === "dashboard" ? (
          <InvoiceDashboard invoices={invoices} onCreate={startCreate} onOpenArchive={() => setActiveView("archive")} onPreview={openPreview} />
        ) : null}

        {activeView === "form" ? (
          <InvoiceForm
            invoice={draft}
            errors={errors}
            mode={invoices.some((invoice) => invoice.id === draft.id) ? "edit" : "create"}
            onChange={setDraft}
            onSubmit={saveInvoice}
            onCancel={() => setActiveView(selectedInvoice ? "preview" : "dashboard")}
          />
        ) : null}

        {activeView === "archive" ? (
          <InvoiceArchive
            invoices={invoices}
            onCreate={startCreate}
            onPreview={openPreview}
            onEdit={startEdit}
            onDelete={deleteInvoice}
            onShare={shareInvoice}
            onDownloadPdf={downloadInvoicePdf}
            onDownloadCsv={exportInvoiceCsv}
            onExportArchiveCsv={() => exportArchiveCsv(invoices)}
          />
        ) : null}

        {activeView === "preview" ? (
          selectedInvoice ? (
            <InvoicePreview
              invoice={selectedInvoice}
              onEdit={startEdit}
              onShare={shareInvoice}
              onDownloadPdf={downloadInvoicePdf}
              onDownloadCsv={exportInvoiceCsv}
            />
          ) : (
            <section className="rounded-lg border border-app-border-subtle bg-white p-8 text-center shadow-sm">
              <p className="text-sm font-semibold text-app-muted">No hay ninguna factura seleccionada.</p>
              <button
                type="button"
                onClick={startCreate}
                className="mt-4 min-h-10 rounded-md bg-app-accent px-4 py-2 text-sm font-semibold text-white hover:bg-app-accentStrong"
              >
                Crear factura
              </button>
            </section>
          )
        ) : null}
      </main>

      {toast ? (
        <div className="fixed bottom-4 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-md bg-app-strong px-4 py-3 text-center text-sm font-semibold text-white shadow-lg">
          {toast}
        </div>
      ) : null}
    </div>
  );
}

export default App;
