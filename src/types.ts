export type PersonRole =
  | "wholesaler"
  | "karigar"
  | "customer"
  | "expense"
  | "custom"
  | (string & {});

export type AssetType = "cash" | "gold";
export type Direction = "in" | "out";
export type EntrySource = "rojmel" | "trade";
export type OrderStatus = "URGENT" | "In Progress" | "Delivered" | "Latest Order";

export type Person = {
  id: string;
  name: string;
  role: PersonRole;
  createdAt: string;
};

export type Profile = {
  id: string;
  username: string;
  email: string;
  createdAt: string;
};

export type TransactionCategory = {
  id: string;
  name: string;
  code: string;
  createdAt: string;
};

export type LedgerEntry = {
  id: string;
  entryDate: string;
  source: EntrySource;
  assetType: AssetType;
  direction: Direction;
  amount?: number;
  grams?: number;
  purityLabel?: string;
  purityValue?: number;
  fineWeight995?: number;
  note: string;
  personId?: string;
  personRole?: PersonRole;
  categoryId?: string;
  categoryName: string;
  categoryCode: string;
  displayName?: string;
  affectsTradeBalance: boolean;
  createdAt: string;
};

export type AppData = {
  people: Person[];
  categories: TransactionCategory[];
  ledgerEntries: LedgerEntry[];
  orders: Order[];
  oldGoldTransactions: OldGoldTransaction[];
};

export type Order = {
  id: string;
  customerPersonId: string;
  assignedPersonId?: string;
  phoneNumber: string;
  address: string;
  ringSize: string;
  purity: string;
  weightFrom: string;
  weightTo: string;
  bangleSize: string;
  chainLengthInches: string;
  padar: string;
  advanceTaken: string;
  dueDate?: string;
  labels: string[];
  notes: string;
  imageDataUrl?: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
};

export type OldGoldTransaction = {
  id: string;
  entryDate: string;
  customerName: string;
  phoneNumber: string;
  address: string;
  weight: number;
  purity: string;
  amountGiven: number;
  linkedLedgerEntryId: string;
  createdAt: string;
};
