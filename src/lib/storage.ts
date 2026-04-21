import type {
  AppData,
  LedgerEntry,
  OldGoldTransaction,
  Order,
  Person,
  TransactionCategory,
} from "../types";
import { defaultCategories } from "./constants";
import { isSupabaseConfigured, supabase } from "./supabase";

const STORAGE_KEY = "rojmel-ledger-store";

const emptyData = (): AppData => ({
  people: [],
  categories: defaultCategories,
  ledgerEntries: [],
  orders: [],
  oldGoldTransactions: [],
});

const normalize = (data: Partial<AppData> | null): AppData => ({
  people: data?.people ?? [],
  categories:
    data?.categories && data.categories.length > 0
      ? data.categories
      : defaultCategories,
  ledgerEntries: data?.ledgerEntries ?? [],
  orders: data?.orders ?? [],
  oldGoldTransactions: data?.oldGoldTransactions ?? [],
});

function loadLocal(): AppData {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const initial = emptyData();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }

  try {
    return normalize(JSON.parse(raw) as Partial<AppData>);
  } catch {
    const initial = emptyData();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }
}

function saveLocal(data: AppData) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

async function requireUserId() {
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("You must be logged in.");
  }

  return user.id;
}

function assertNoError(error: { message: string } | null) {
  if (error) {
    throw new Error(error.message);
  }
}

function seedDemoData(): AppData {
  const now = new Date().toISOString();
  const today = new Date().toISOString().slice(0, 10);

  const people: Person[] = [
    {
      id: "demo-wholesaler-1",
      name: "Mahavir Bullion",
      role: "wholesaler",
      createdAt: now,
    },
    {
      id: "demo-karigar-1",
      name: "Ramesh Karigar",
      role: "karigar",
      createdAt: now,
    },
    {
      id: "demo-customer-2",
      name: "Priya Customer",
      role: "customer",
      createdAt: now,
    },
    {
      id: "demo-customer-1",
      name: "Anita Customer",
      role: "customer",
      createdAt: now,
    },
    {
      id: "demo-expense-1",
      name: "Tea Account",
      role: "expense",
      createdAt: now,
    },
  ];

  const ledgerEntries: LedgerEntry[] = [
    {
      id: "demo-entry-1",
      entryDate: today,
      source: "rojmel",
      assetType: "cash",
      direction: "in",
      amount: 125000,
      note: "Cash received against sale",
      personId: "demo-customer-2",
      personRole: "customer",
      categoryId: "sale",
      categoryName: "Sale",
      categoryCode: "s",
      affectsTradeBalance: false,
      createdAt: now,
    },
    {
      id: "demo-entry-2",
      entryDate: today,
      source: "trade",
      assetType: "gold",
      direction: "out",
      grams: 22.45,
      purityLabel: "995",
      purityValue: 99.5,
      fineWeight995: 22.45,
      note: "Gold sent to karigar for bangles",
      personId: "demo-karigar-1",
      personRole: "karigar",
      categoryId: "purchase",
      categoryName: "Purchase",
      categoryCode: "p",
      affectsTradeBalance: true,
      createdAt: now,
    },
    {
      id: "demo-entry-3",
      entryDate: today,
      source: "rojmel",
      assetType: "cash",
      direction: "out",
      amount: 1500,
      note: "Tea and snacks",
      personId: "demo-expense-1",
      personRole: "expense",
      categoryId: "expense",
      categoryName: "Expense",
      categoryCode: "e",
      affectsTradeBalance: false,
      createdAt: now,
    },
    {
      id: "demo-entry-4",
      entryDate: today,
      source: "trade",
      assetType: "gold",
      direction: "in",
      grams: 10.2,
      purityLabel: "999",
      purityValue: 99.9,
      fineWeight995: Number(((10.2 * 99.9) / 99.5).toFixed(3)),
      note: "Gold received back after repair work",
      personId: "demo-karigar-1",
      personRole: "karigar",
      categoryId: "repairing",
      categoryName: "Repairing",
      categoryCode: "r",
      affectsTradeBalance: true,
      createdAt: now,
    },
    {
      id: "demo-entry-5",
      entryDate: today,
      source: "trade",
      assetType: "cash",
      direction: "out",
      amount: 5000,
      note: "Customer advance adjusted on credit",
      personId: "demo-customer-1",
      personRole: "customer",
      categoryId: "credit",
      categoryName: "Credit",
      categoryCode: "c",
      affectsTradeBalance: true,
      createdAt: now,
    },
  ];

  return {
    people,
    categories: defaultCategories,
    ledgerEntries,
    orders: [],
    oldGoldTransactions: [],
  };
}

async function loadRemote(): Promise<AppData> {
  if (!supabase) {
    return loadLocal();
  }

  const userId = await requireUserId();

  const [peopleResult, categoryResult, ledgerResult, ordersResult, oldGoldResult] =
    await Promise.all([
      supabase
        .from("people")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      supabase
        .from("transaction_categories")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: true }),
      supabase
        .from("ledger_entries")
        .select("*")
        .eq("user_id", userId)
        .order("entry_date", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("orders")
        .select("*")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false }),
      supabase
        .from("old_gold_transactions")
        .select("*")
        .eq("user_id", userId)
        .order("entry_date", { ascending: false })
        .order("created_at", { ascending: false }),
    ]);

  if (
    peopleResult.error ||
    categoryResult.error ||
    ledgerResult.error ||
    ordersResult.error ||
    oldGoldResult.error
  ) {
    console.error("Supabase load error", {
      people: peopleResult.error,
      categories: categoryResult.error,
      ledger: ledgerResult.error,
      orders: ordersResult.error,
      oldGold: oldGoldResult.error,
    });
    return loadLocal();
  }

  return {
    people:
      peopleResult.data?.map(
        (item): Person => ({
          id: item.id,
          name: item.name,
          role: item.role,
          createdAt: item.created_at,
        }),
      ) ?? [],
    categories:
      [...defaultCategories, ...(categoryResult.data?.map(
        (item): TransactionCategory => ({
          id: item.id,
          name: item.name,
          code: item.code,
          createdAt: item.created_at,
        }),
      ) ?? [])],
    ledgerEntries:
      ledgerResult.data?.map(
        (item): LedgerEntry => ({
          id: item.id,
          entryDate: item.entry_date,
          source: item.source ?? "rojmel",
          assetType: item.asset_type,
          direction: item.direction,
          amount: item.amount === null ? undefined : Number(item.amount),
          grams: item.grams === null ? undefined : Number(item.grams),
          purityLabel: item.purity_label ?? undefined,
          purityValue: item.purity_value === null ? undefined : Number(item.purity_value),
          fineWeight995:
            item.fine_weight_995 === null ? undefined : Number(item.fine_weight_995),
          note: item.note ?? "",
          personId: item.person_id ?? undefined,
          personRole: item.person_role ?? undefined,
          categoryId: item.category_id ?? undefined,
          categoryName: item.category_name,
          categoryCode: item.category_code,
          displayName: item.display_name ?? undefined,
          affectsTradeBalance: Boolean(item.affects_trade_balance),
          createdAt: item.created_at,
        }),
      ) ?? [],
    orders:
      ordersResult.data?.map(
        (item): Order => ({
          id: item.id,
          customerPersonId: item.customer_person_id,
          assignedPersonId: item.assigned_person_id ?? undefined,
          phoneNumber: item.phone_number ?? "",
          address: item.address ?? "",
          ringSize: item.ring_size ?? "",
          purity: item.purity ?? "",
          weightFrom: item.weight_from ?? "",
          weightTo: item.weight_to ?? "",
          bangleSize: item.bangle_size ?? "",
          chainLengthInches: item.chain_length_inches ?? "",
          padar: item.padar ?? "",
          advanceTaken: item.advance_taken ?? "",
          dueDate: item.due_date ?? undefined,
          labels: item.labels ?? [],
          notes: item.notes ?? "",
          imageDataUrl: item.image_data_url ?? undefined,
          status: item.status,
          createdAt: item.created_at,
          updatedAt: item.updated_at,
        }),
      ) ?? [],
    oldGoldTransactions:
      oldGoldResult.data?.map(
        (item): OldGoldTransaction => ({
          id: item.id,
          entryDate: item.entry_date,
          customerName: item.customer_name,
          phoneNumber: item.phone_number ?? "",
          address: item.address ?? "",
          weight: Number(item.weight),
          purity: item.purity,
          amountGiven: Number(item.amount_given),
          linkedLedgerEntryId: item.linked_ledger_entry_id,
          createdAt: item.created_at,
        }),
      ) ?? [],
  };
}

async function insertPerson(person: Person) {
  if (!supabase) {
    return;
  }

  const userId = await requireUserId();

  const { error } = await supabase.from("people").insert({
    id: person.id,
    user_id: userId,
    name: person.name,
    role: person.role,
    created_at: person.createdAt,
  });
  assertNoError(error);
}

async function deletePersonRemote(personId: string) {
  if (!supabase) {
    return;
  }

  const userId = await requireUserId();
  const { error } = await supabase
    .from("people")
    .delete()
    .eq("id", personId)
    .eq("user_id", userId);
  assertNoError(error);
}

async function insertCategory(category: TransactionCategory) {
  if (!supabase) {
    return;
  }

  const userId = await requireUserId();

  const { error } = await supabase.from("transaction_categories").insert({
    id: category.id,
    user_id: userId,
    name: category.name,
    code: category.code,
    created_at: category.createdAt,
  });
  assertNoError(error);
}

async function upsertOrder(order: Order) {
  if (!supabase) {
    return;
  }

  const userId = await requireUserId();

  const { error } = await supabase.from("orders").upsert({
    id: order.id,
    user_id: userId,
    customer_person_id: order.customerPersonId,
    assigned_person_id: order.assignedPersonId ?? null,
    phone_number: order.phoneNumber,
    address: order.address,
    ring_size: order.ringSize,
    purity: order.purity,
    weight_from: order.weightFrom,
    weight_to: order.weightTo,
    bangle_size: order.bangleSize,
    chain_length_inches: order.chainLengthInches,
    padar: order.padar,
    advance_taken: order.advanceTaken,
    due_date: order.dueDate ?? null,
    labels: order.labels,
    notes: order.notes,
    image_data_url: order.imageDataUrl ?? null,
    status: order.status,
    created_at: order.createdAt,
    updated_at: order.updatedAt,
  });
  assertNoError(error);
}

async function deleteOrderRemote(orderId: string) {
  if (!supabase) {
    return;
  }

  const userId = await requireUserId();
  const { error } = await supabase.from("orders").delete().eq("id", orderId).eq("user_id", userId);
  assertNoError(error);
}

async function insertLedgerEntry(entry: LedgerEntry) {
  if (!supabase) {
    return;
  }

  const userId = await requireUserId();

  const { error } = await supabase.from("ledger_entries").insert({
    id: entry.id,
    user_id: userId,
    entry_date: entry.entryDate,
    source: entry.source,
    asset_type: entry.assetType,
    direction: entry.direction,
    amount: entry.amount ?? null,
    grams: entry.grams ?? null,
    purity_label: entry.purityLabel ?? null,
    purity_value: entry.purityValue ?? null,
    fine_weight_995: entry.fineWeight995 ?? null,
    note: entry.note,
    person_id: entry.personId ?? null,
    person_role: entry.personRole ?? null,
    category_id: entry.categoryId ?? null,
    category_name: entry.categoryName,
    category_code: entry.categoryCode,
    display_name: entry.displayName ?? null,
    affects_trade_balance: entry.affectsTradeBalance,
    created_at: entry.createdAt,
  });
  assertNoError(error);
}

async function deleteLedgerEntryRemote(entryId: string) {
  if (!supabase) {
    return;
  }

  const userId = await requireUserId();
  const { error } = await supabase
    .from("ledger_entries")
    .delete()
    .eq("id", entryId)
    .eq("user_id", userId);
  assertNoError(error);
}

async function insertOldGoldTransaction(transaction: OldGoldTransaction) {
  if (!supabase) {
    return;
  }

  const userId = await requireUserId();

  const { error } = await supabase.from("old_gold_transactions").insert({
    id: transaction.id,
    user_id: userId,
    entry_date: transaction.entryDate,
    customer_name: transaction.customerName,
    phone_number: transaction.phoneNumber,
    address: transaction.address,
    weight: transaction.weight,
    purity: transaction.purity,
    amount_given: transaction.amountGiven,
    linked_ledger_entry_id: transaction.linkedLedgerEntryId,
    created_at: transaction.createdAt,
  });
  assertNoError(error);
}

export const dataStore = {
  async getAppData() {
    return isSupabaseConfigured ? loadRemote() : loadLocal();
  },
  async loadDemoData() {
    const demoData = seedDemoData();
    saveLocal(demoData);
    return demoData;
  },
  async clearLocalData() {
    const initial = emptyData();
    saveLocal(initial);
    return initial;
  },
  async addPerson(person: Person) {
    if (isSupabaseConfigured) {
      await insertPerson(person);
      return;
    }

    const data = loadLocal();
    saveLocal({
      ...data,
      people: [person, ...data.people],
    });
  },
  async removePerson(personId: string) {
    if (isSupabaseConfigured) {
      await deletePersonRemote(personId);
      return;
    }

    const data = loadLocal();
    saveLocal({
      ...data,
      people: data.people.filter((person) => person.id !== personId),
      ledgerEntries: data.ledgerEntries.filter((entry) => entry.personId !== personId),
      orders: data.orders.filter(
        (order) => order.customerPersonId !== personId && order.assignedPersonId !== personId,
      ),
    });
  },
  async addCategory(category: TransactionCategory) {
    if (isSupabaseConfigured) {
      await insertCategory(category);
      return;
    }

    const data = loadLocal();
    saveLocal({
      ...data,
      categories: [...data.categories, category],
    });
  },
  async addLedgerEntry(entry: LedgerEntry) {
    if (isSupabaseConfigured) {
      await insertLedgerEntry(entry);
      return;
    }

    const data = loadLocal();
    saveLocal({
      ...data,
      ledgerEntries: [entry, ...data.ledgerEntries],
    });
  },
  async saveOrder(order: Order) {
    if (isSupabaseConfigured) {
      await upsertOrder(order);
      return;
    }

    const data = loadLocal();
    const existingIndex = data.orders.findIndex((item) => item.id === order.id);
    const nextOrders =
      existingIndex >= 0
        ? data.orders.map((item, index) => (index === existingIndex ? order : item))
        : [order, ...data.orders];

    saveLocal({
      ...data,
      orders: nextOrders,
    });
  },
  async removeOrder(orderId: string) {
    if (isSupabaseConfigured) {
      await deleteOrderRemote(orderId);
      return;
    }

    const data = loadLocal();
    saveLocal({
      ...data,
      orders: data.orders.filter((order) => order.id !== orderId),
    });
  },
  async removeLedgerEntry(entryId: string) {
    if (isSupabaseConfigured) {
      await deleteLedgerEntryRemote(entryId);
      return;
    }

    const data = loadLocal();
    saveLocal({
      ...data,
      ledgerEntries: data.ledgerEntries.filter((entry) => entry.id !== entryId),
      oldGoldTransactions: data.oldGoldTransactions.filter(
        (transaction) => transaction.linkedLedgerEntryId !== entryId,
      ),
    });
  },
  async addOldGoldTransaction(transaction: OldGoldTransaction, ledgerEntry: LedgerEntry) {
    if (isSupabaseConfigured) {
      await insertLedgerEntry(ledgerEntry);
      await insertOldGoldTransaction(transaction);
      return;
    }

    const data = loadLocal();
    saveLocal({
      ...data,
      oldGoldTransactions: [transaction, ...data.oldGoldTransactions],
      ledgerEntries: [ledgerEntry, ...data.ledgerEntries],
    });
  },
};
