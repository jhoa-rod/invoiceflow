import { sampleInvoices } from "../data/sampleInvoices";
import type { Invoice, InvoiceParty, ServiceLine } from "../types/invoice";

const STORAGE_KEY = "invoice-manager.invoices.v1";
const CURRENT_USER_KEY = "invoice-manager.current-user-email.v1";

const normalizeEmail = (email: string) => email.trim().toLowerCase();

const invoicesKeyForEmail = (email?: string) =>
  email ? `${STORAGE_KEY}.${encodeURIComponent(normalizeEmail(email))}` : STORAGE_KEY;

export const generateId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

export const createEmptyLine = (): ServiceLine => ({
  id: generateId(),
  description: "",
  dates: "",
  hours: "",
  amount: Number.NaN,
});

const emptyParty: InvoiceParty = {
  name: "",
  taxId: "",
  address: "",
  cityPostal: "",
  email: "",
  iban: "",
};

export const createEmptyInvoice = (issuer?: InvoiceParty): Invoice => {
  const now = new Date().toISOString();
  return {
    id: generateId(),
    shareId: generateId(),
    invoiceNumber: "",
    date: now.slice(0, 10),
    period: "",
    irpfRate: 15,
    status: "borrador",
    issuer: issuer ? { ...issuer } : { ...emptyParty },
    client: { ...emptyParty },
    lines: [createEmptyLine()],
    createdAt: now,
    updatedAt: now,
  };
};

export const cloneInvoice = (invoice: Invoice): Invoice => JSON.parse(JSON.stringify(invoice)) as Invoice;

const normalizeInvoice = (invoice: Invoice): Invoice => ({
  ...invoice,
  shareId: invoice.shareId || generateId(),
  irpfRate: Number.isFinite(invoice.irpfRate) ? invoice.irpfRate : 15,
  lines: invoice.lines?.length ? invoice.lines.map((line) => ({ ...line, amount: Number(line.amount) })) : [createEmptyLine()],
});

export const loadCurrentUserEmail = () => localStorage.getItem(CURRENT_USER_KEY) ?? "";

export const saveCurrentUserEmail = (email: string) => {
  localStorage.setItem(CURRENT_USER_KEY, normalizeEmail(email));
};

export const clearCurrentUserEmail = () => {
  localStorage.removeItem(CURRENT_USER_KEY);
};

export const loadInvoices = (email?: string): Invoice[] => {
  try {
    const storageKey = invoicesKeyForEmail(email);
    const stored = localStorage.getItem(storageKey) ?? (email ? localStorage.getItem(STORAGE_KEY) : null);
    if (!stored) return sampleInvoices.map(cloneInvoice);
    const parsed = JSON.parse(stored) as Invoice[];
    if (!Array.isArray(parsed) || parsed.length === 0) return sampleInvoices.map(cloneInvoice);
    return parsed.map(normalizeInvoice);
  } catch {
    return sampleInvoices.map(cloneInvoice);
  }
};

export const saveInvoices = (invoices: Invoice[], email?: string) => {
  localStorage.setItem(invoicesKeyForEmail(email), JSON.stringify(invoices));
};
