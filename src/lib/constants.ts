import type { OrderStatus, PersonRole, TransactionCategory } from "../types";

const now = new Date().toISOString();

export const defaultCategories: TransactionCategory[] = [
  { id: "sale", name: "Sale", code: "s", createdAt: now },
  { id: "purchase", name: "Purchase", code: "p", createdAt: now },
  { id: "interest", name: "Interest", code: "i", createdAt: now },
  { id: "credit", name: "Credit", code: "c", createdAt: now },
  { id: "expense", name: "Expense", code: "e", createdAt: now },
  { id: "repairing", name: "Repairing", code: "r", createdAt: now },
];

export const roleOptions = [
  { value: "wholesaler", label: "Wholesaler" },
  { value: "karigar", label: "Karigar" },
  { value: "customer", label: "Customer" },
  { value: "expense", label: "Expense" },
  { value: "custom", label: "Custom" },
] as const;

export const purityOptions = [
  ...Array.from({ length: 24 }, (_, index) => String(76 + index)),
  "995",
  "999",
];

export const balanceRoles: PersonRole[] = ["wholesaler", "karigar", "customer"];

export const orderStatusOptions: OrderStatus[] = [
  "URGENT",
  "In Progress",
  "Delivered",
  "Latest Order",
];

export const orderLabelOptions = [
  "+/- 1 grams is okay",
  "complete in 7 days",
  "Matte Polish",
  "18K order",
  "Diamonds order",
  "Advance is OLD GOLD",
  "Rose Gold Order",
  "2 DAYS URGENT",
  "Antique Designer",
];
