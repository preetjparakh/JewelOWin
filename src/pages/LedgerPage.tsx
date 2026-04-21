import { FormEvent, useEffect, useState } from "react";
import { balanceRoles, defaultCategories } from "../lib/constants";
import { formatDate, formatNumber, todayString } from "../lib/format";
import { dataStore } from "../lib/storage";
import type {
  AssetType,
  Direction,
  LedgerEntry,
  Person,
  TransactionCategory,
} from "../types";

function createId() {
  return crypto.randomUUID();
}

type EntryFormState = {
  entryDate: string;
  assetType: AssetType;
  direction: Direction;
  amount: string;
  grams: string;
  note: string;
  personId: string;
  categoryId: string;
  customCategoryName: string;
  customCategoryCode: string;
};

const initialForm = (): EntryFormState => ({
  entryDate: todayString(),
  assetType: "cash",
  direction: "in",
  amount: "",
  grams: "",
  note: "",
  personId: "",
  categoryId: "sale",
  customCategoryName: "",
  customCategoryCode: "",
});

export function LedgerPage() {
  const [people, setPeople] = useState<Person[]>([]);
  const [categories, setCategories] = useState<TransactionCategory[]>([]);
  const [selectedDate, setSelectedDate] = useState(todayString());
  const [form, setForm] = useState<EntryFormState>(initialForm);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const data = await dataStore.getAppData();
    setPeople(data.people);
    setCategories(data.categories);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const isCustomCategory = form.categoryId === "__custom__";
    const resolvedCategory = categories.find((item) => item.id === form.categoryId);
    const isBuiltInCategory = defaultCategories.some((item) => item.id === form.categoryId);
    const categoryName = isCustomCategory
      ? form.customCategoryName.trim()
      : resolvedCategory?.name ?? "";
    const categoryCode = isCustomCategory
      ? form.customCategoryCode.trim().toLowerCase()
      : resolvedCategory?.code ?? "";

    if (!categoryName || !categoryCode) {
      return;
    }

    let categoryId = isBuiltInCategory ? undefined : resolvedCategory?.id;

    if (isCustomCategory) {
      const newCategory: TransactionCategory = {
        id: createId(),
        name: categoryName,
        code: categoryCode,
        createdAt: new Date().toISOString(),
      };

      await dataStore.addCategory(newCategory);
      setCategories((current) => [...current, newCategory]);
      categoryId = newCategory.id;
    }

    const selectedPersonRole = people.find((person) => person.id === form.personId)?.role;
    const affectsTradeBalance = selectedPersonRole
      ? balanceRoles.includes(selectedPersonRole)
      : false;
    const isBalanceGoldEntry = affectsTradeBalance && form.assetType === "gold";

    const entry: LedgerEntry = {
      id: createId(),
      entryDate: form.entryDate,
      source: "rojmel",
      assetType: form.assetType,
      direction: form.direction,
      amount: form.assetType === "cash" ? Number(form.amount || 0) : undefined,
      grams: form.assetType === "gold" ? Number(form.grams || 0) : undefined,
      purityLabel: isBalanceGoldEntry ? "995" : undefined,
      purityValue: isBalanceGoldEntry ? 99.5 : undefined,
      fineWeight995:
        isBalanceGoldEntry && form.grams
          ? Number(Number(form.grams).toFixed(3))
          : undefined,
      note: form.note.trim(),
      personId: form.personId || undefined,
      personRole: selectedPersonRole,
      categoryId,
      categoryName,
      categoryCode,
      affectsTradeBalance,
      createdAt: new Date().toISOString(),
    };

    await dataStore.addLedgerEntry(entry);
    setSelectedDate(form.entryDate);
    setForm({
      ...initialForm(),
      entryDate: form.entryDate,
      assetType: form.assetType,
      direction: form.direction,
    });
  }

  const isCustomCategory = form.categoryId === "__custom__";

  return (
    <section className="page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Entry</p>
          <h2>Add rojmel transactions</h2>
        </div>
        <div className="header-actions">
          <label className="date-filter">
            <span className="muted">Chosen date</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
            />
          </label>
        </div>
      </div>

      <div className="grid ledger-layout">
        <div className="card">
          <h3>Add transaction</h3>
          <form className="form-stack" onSubmit={handleSubmit}>
            <div className="form-grid">
              <label>
                <span>Date</span>
                <input
                  type="date"
                  value={form.entryDate}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, entryDate: event.target.value }))
                  }
                />
              </label>

              <div className="control-group">
                <span>Asset</span>
                <div className="segmented-grid">
                  <button
                    className={form.assetType === "cash" ? "segment-button active" : "segment-button"}
                    type="button"
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        assetType: "cash" as AssetType,
                      }))
                    }
                  >
                    Cash
                  </button>
                  <button
                    className={form.assetType === "gold" ? "segment-button active" : "segment-button"}
                    type="button"
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        assetType: "gold" as AssetType,
                      }))
                    }
                  >
                    Gold
                  </button>
                </div>
              </div>

              <div className="control-group">
                <span>Direction</span>
                <div className="segmented-grid">
                  <button
                    className={form.direction === "in" ? "segment-button active in-segment" : "segment-button"}
                    type="button"
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        direction: "in" as Direction,
                      }))
                    }
                  >
                    In
                  </button>
                  <button
                    className={form.direction === "out" ? "segment-button active out-segment" : "segment-button"}
                    type="button"
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        direction: "out" as Direction,
                      }))
                    }
                  >
                    Out
                  </button>
                </div>
              </div>

              <label>
                <span>Person</span>
                <select
                  value={form.personId}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, personId: event.target.value }))
                  }
                >
                  <option value="">Select person</option>
                  {people.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name} ({person.role})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="form-grid">
              <label>
                <span>Category</span>
                <select
                  value={form.categoryId}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, categoryId: event.target.value }))
                  }
                >
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name} ({category.code})
                    </option>
                  ))}
                  <option value="__custom__">Custom</option>
                </select>
              </label>

              {form.assetType === "cash" ? (
                <label>
                  <span>Amount</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.amount}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, amount: event.target.value }))
                    }
                    placeholder="Enter amount"
                  />
                </label>
              ) : (
                <label>
                  <span>Gold grams</span>
                  <input
                    type="number"
                    min="0"
                    step="0.001"
                    value={form.grams}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, grams: event.target.value }))
                    }
                    placeholder="Enter grams"
                  />
                </label>
              )}
            </div>

            {isCustomCategory ? (
              <div className="form-grid">
                <label>
                  <span>Custom category</span>
                  <input
                    value={form.customCategoryName}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        customCategoryName: event.target.value,
                      }))
                    }
                    placeholder="Example: VC installment"
                  />
                </label>

                <label>
                  <span>Short code</span>
                  <input
                    maxLength={3}
                    value={form.customCategoryCode}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        customCategoryCode: event.target.value,
                      }))
                    }
                    placeholder="Example: vc"
                  />
                </label>
              </div>
            ) : null}

            <label>
              <span>Notes</span>
              <textarea
                rows={3}
                value={form.note}
                onChange={(event) =>
                  setForm((current) => ({ ...current, note: event.target.value }))
                }
                placeholder="Optional notes"
              />
            </label>

            <button className="primary-button" type="submit">
              Save entry
            </button>
          </form>
        </div>

        <div className="stack">
          <div className="card">
            <h3>Quick check</h3>
            <p className="muted">
              If the selected person is a customer, wholesaler, or karigar, this transaction
              will also update that party&apos;s running balance automatically.
            </p>
            <p className="muted">Showing entries for {formatDate(selectedDate)}.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function LedgerEntryCard({
  entry,
  people,
  onDelete,
}: {
  entry: LedgerEntry;
  people: Person[];
  onDelete?: (entryId: string) => Promise<void>;
}) {
  const person = people.find((item) => item.id === entry.personId);
  const displayName = entry.displayName ?? person?.name ?? "No person";
  const value =
    entry.assetType === "cash"
      ? formatNumber(entry.amount ?? 0)
      : `${formatNumber(entry.grams ?? 0)} g`;

  return (
    <details className="entry-card">
      <summary>
        <div>
          <span className="entry-key">{entry.categoryCode}</span>
          <strong>{value}</strong>
        </div>
        <p className="muted">
          {displayName} - {entry.assetType}
        </p>
      </summary>
      <div className="entry-details">
        <p className="entry-tag-line">
          <strong>Tag:</strong> {entry.categoryCode}
        </p>
        <p>
          <strong>Source:</strong> {entry.source === "trade" ? "Trade account" : "Rojmel"}
        </p>
        <p>
          <strong>Category:</strong> {entry.categoryName}
        </p>
        <p>
          <strong>Person:</strong> {displayName}
        </p>
        {entry.assetType === "gold" && entry.purityLabel ? (
          <p>
            <strong>Purity:</strong> {entry.purityLabel}
          </p>
        ) : null}
        <p>
          <strong>Notes:</strong> {entry.note || "No notes"}
        </p>
        {onDelete ? (
          <button
            className="ghost-button danger-button"
            type="button"
            onClick={() => {
              if (window.confirm("Delete this entry? This action cannot be undone.")) {
                void onDelete(entry.id);
              }
            }}
          >
            Delete entry
          </button>
        ) : null}
      </div>
    </details>
  );
}
