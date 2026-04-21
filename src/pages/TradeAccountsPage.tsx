import { FormEvent, useEffect, useMemo, useState } from "react";
import { balanceRoles, defaultCategories, purityOptions } from "../lib/constants";
import { buildPersonBalancePdf, shareOrDownloadPdf } from "../lib/dashboardPdf";
import { formatNumber, todayString } from "../lib/format";
import { dataStore } from "../lib/storage";
import type {
  AssetType,
  Direction,
  LedgerEntry,
  Person,
  TransactionCategory,
} from "../types";

type BalanceFormState = {
  entryDate: string;
  personId: string;
  assetType: AssetType;
  direction: Direction;
  amount: string;
  grams: string;
  purityChoice: string;
  customPurity: string;
  categoryId: string;
  note: string;
};

function createId() {
  return crypto.randomUUID();
}

function initialForm(): BalanceFormState {
  return {
    entryDate: todayString(),
    personId: "",
    assetType: "gold",
    direction: "out",
    amount: "",
    grams: "",
    purityChoice: "995",
    customPurity: "",
    categoryId: "purchase",
    note: "",
  };
}

function normalizePurityValue(rawValue: string) {
  const parsed = Number(rawValue);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return null;
  }

  if (parsed <= 100) {
    return parsed;
  }

  return parsed / 10;
}

function computeFineWeight995(grams: number, purityValue: number) {
  return Number(((grams * purityValue) / 99.5).toFixed(3));
}

export function TradeAccountsPage() {
  const [people, setPeople] = useState<Person[]>([]);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [categories, setCategories] = useState<TransactionCategory[]>(defaultCategories);
  const [selectedPersonId, setSelectedPersonId] = useState("");
  const [form, setForm] = useState<BalanceFormState>(initialForm);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    dataStore.getAppData().then((data) => {
      setPeople(data.people);
      setEntries(data.ledgerEntries);
      setCategories(data.categories);
    });
  }, []);

  const balancePeople = useMemo(
    () => people.filter((person) => balanceRoles.includes(person.role)),
    [people],
  );

  const balanceEntries = useMemo(
    () =>
      entries.filter(
        (entry) =>
          entry.affectsTradeBalance &&
          entry.personRole !== undefined &&
          balanceRoles.includes(entry.personRole),
      ),
    [entries],
  );

  const summaryRows = useMemo(() => {
    return balancePeople.map((person) => {
      const personEntries = balanceEntries.filter((entry) => entry.personId === person.id);

      const summary = personEntries.reduce(
        (acc, entry) => {
          if (entry.assetType === "cash") {
            if (entry.direction === "out") {
              acc.cashGiven += entry.amount ?? 0;
            } else {
              acc.cashReceived += entry.amount ?? 0;
            }
          }

          if (entry.assetType === "gold") {
            if (entry.direction === "out") {
              acc.goldGivenFine += entry.fineWeight995 ?? 0;
            } else {
              acc.goldReceivedFine += entry.fineWeight995 ?? 0;
            }
          }

          return acc;
        },
        {
          cashGiven: 0,
          cashReceived: 0,
          goldGivenFine: 0,
          goldReceivedFine: 0,
        },
      );

      const cashPending = Number((summary.cashGiven - summary.cashReceived).toFixed(2));
      const goldPending = Number(
        (summary.goldGivenFine - summary.goldReceivedFine).toFixed(3),
      );

      return {
        person,
        entries: personEntries,
        cashPending,
        goldPending,
      };
    });
  }, [balanceEntries, balancePeople]);

  const selectedSummary =
    summaryRows.find((row) => row.person.id === selectedPersonId) ?? summaryRows[0];

  useEffect(() => {
    if (!selectedPersonId && summaryRows[0]) {
      setSelectedPersonId(summaryRows[0].person.id);
    }
  }, [selectedPersonId, summaryRows]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const selectedPerson = balancePeople.find((person) => person.id === form.personId);
    const category = categories.find((item) => item.id === form.categoryId);
    const isBuiltInCategory = defaultCategories.some((item) => item.id === form.categoryId);

    if (!selectedPerson || !category) {
      return;
    }

    const purityRaw = form.purityChoice === "custom" ? form.customPurity : form.purityChoice;
    const purityValue =
      form.assetType === "gold" ? normalizePurityValue(purityRaw.trim()) : undefined;
    const grams = form.assetType === "gold" ? Number(form.grams || 0) : undefined;
    const safePurityValue = purityValue ?? undefined;

    if (form.assetType === "gold" && (!grams || !safePurityValue)) {
      return;
    }

    const entry: LedgerEntry = {
      id: createId(),
      entryDate: form.entryDate,
      source: "trade",
      assetType: form.assetType,
      direction: form.direction,
      amount: form.assetType === "cash" ? Number(form.amount || 0) : undefined,
      grams,
      purityLabel:
        form.assetType === "gold"
          ? form.purityChoice === "custom"
            ? form.customPurity
            : form.purityChoice
          : undefined,
      purityValue: safePurityValue,
      fineWeight995:
        form.assetType === "gold" && grams && safePurityValue
          ? computeFineWeight995(grams, safePurityValue)
          : undefined,
      note: form.note.trim(),
      personId: selectedPerson.id,
      personRole: selectedPerson.role,
      categoryId: isBuiltInCategory ? undefined : category.id,
      categoryName: category.name,
      categoryCode: category.code,
      affectsTradeBalance: true,
      createdAt: new Date().toISOString(),
    };

    await dataStore.addLedgerEntry(entry);
    setEntries((current) => [entry, ...current]);
    setSelectedPersonId(selectedPerson.id);
    setForm({
      ...initialForm(),
      entryDate: form.entryDate,
      personId: selectedPerson.id,
      assetType: form.assetType,
      direction: form.direction,
    });
  }

  async function handleDelete(entryId: string) {
    await dataStore.removeLedgerEntry(entryId);
    setEntries((current) => current.filter((entry) => entry.id !== entryId));
  }

  async function handleExportPdf() {
    if (!selectedSummary) {
      return;
    }

    try {
      setIsExporting(true);
      const { blob, filename } = await buildPersonBalancePdf({
        person: selectedSummary.person,
        entries: selectedSummary.entries,
        cashPending: selectedSummary.cashPending,
        goldPending: selectedSummary.goldPending,
      });

      await shareOrDownloadPdf({
        blob,
        filename,
        title: `${selectedSummary.person.name} Balance Report`,
      });
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <section className="page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Balances</p>
          <h2>Wholesaler, karigar and customer balances</h2>
        </div>
        <p className="muted">
          Ledger entries for customers, wholesalers, and karigars now update this page
          automatically.
        </p>
      </div>

      <div className="grid ledger-layout">
        <div className="card">
          <h3>Add balance transaction</h3>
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

              <label>
                <span>Name</span>
                <select
                  value={form.personId}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, personId: event.target.value }))
                  }
                >
                  <option value="">Choose account</option>
                  {balancePeople.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name} ({person.role})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="form-grid">
              <div className="control-group">
                <span>Asset</span>
                <div className="segmented-grid">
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
                </div>
              </div>

              <div className="control-group">
                <span>Direction</span>
                <div className="segmented-grid">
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
                    Given out
                  </button>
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
                    Received in
                  </button>
                </div>
              </div>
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
                    placeholder="Enter cash amount"
                  />
                </label>
              ) : (
                <label>
                  <span>Weight (grams)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.001"
                    value={form.grams}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, grams: event.target.value }))
                    }
                    placeholder="Enter gold weight"
                  />
                </label>
              )}
            </div>

            {form.assetType === "gold" ? (
              <div className="form-grid">
                <label>
                  <span>Purity</span>
                  <select
                    value={form.purityChoice}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, purityChoice: event.target.value }))
                    }
                  >
                    {purityOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                    <option value="custom">Custom</option>
                  </select>
                </label>

                {form.purityChoice === "custom" ? (
                  <label>
                    <span>Custom purity</span>
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={form.customPurity}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          customPurity: event.target.value,
                        }))
                      }
                      placeholder="Example: 91 or 99.5"
                    />
                  </label>
                ) : (
                  <div className="helper-card">
                    Pending fine is automatically converted into 995 equivalent.
                  </div>
                )}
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
                placeholder="Optional product or transaction notes"
              />
            </label>

            <button className="primary-button" type="submit">
              Save balance transaction
            </button>
          </form>
        </div>

        <div className="stack">
          <div className="card">
            <div className="section-header">
              <h3>Pending balances</h3>
              <div className="header-actions">
                <select
                  value={selectedSummary?.person.id ?? ""}
                  onChange={(event) => setSelectedPersonId(event.target.value)}
                >
                  {summaryRows.length === 0 ? (
                    <option value="">No business accounts yet</option>
                  ) : (
                    summaryRows.map((row) => (
                      <option key={row.person.id} value={row.person.id}>
                        {row.person.name}
                      </option>
                    ))
                  )}
                </select>
                <button
                  className="primary-button"
                  type="button"
                  onClick={() => void handleExportPdf()}
                  disabled={!selectedSummary || isExporting}
                >
                  {isExporting ? "Preparing PDF..." : "Export PDF"}
                </button>
              </div>
            </div>

            {selectedSummary ? (
              <div className="stats-grid">
                <div className="stat-card out-tone">
                  <span>Cash pending</span>
                  <strong>{formatNumber(Math.abs(selectedSummary.cashPending))}</strong>
                  <small>{selectedSummary.cashPending >= 0 ? "To receive" : "To pay"}</small>
                </div>
                <div className="stat-card out-tone">
                  <span>Metal pending (995)</span>
                  <strong>{formatNumber(Math.abs(selectedSummary.goldPending))} g</strong>
                  <small>{selectedSummary.goldPending >= 0 ? "To receive" : "To give"}</small>
                </div>
              </div>
            ) : (
              <div className="empty-state">
                Add people with role wholesaler, karigar, or customer to start balance
                tracking.
              </div>
            )}
          </div>

          <div className="card">
            <h3>Account summaries</h3>
            <div className="list-stack">
              {summaryRows.length === 0 ? (
                <div className="empty-state">No business accounts available yet.</div>
              ) : (
                summaryRows.map((row) => (
                  <button
                    className="summary-row"
                    key={row.person.id}
                    type="button"
                    onClick={() => setSelectedPersonId(row.person.id)}
                  >
                    <div>
                      <strong>{row.person.name}</strong>
                      <p className="muted capitalize">{row.person.role}</p>
                    </div>
                    <div className="summary-values">
                      <span>Cash: {formatNumber(Math.abs(row.cashPending))}</span>
                      <span>Metal: {formatNumber(Math.abs(row.goldPending))} g</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="card">
            <h3>Selected account history</h3>
            <div className="list-stack">
              {!selectedSummary || selectedSummary.entries.length === 0 ? (
                <div className="empty-state">No balance transactions for this account yet.</div>
              ) : (
                selectedSummary.entries
                  .slice()
                  .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                  .map((entry) => (
                    <details className="entry-card" key={entry.id}>
                      <summary>
                        <div>
                          <span className="entry-key">{entry.categoryCode}</span>
                          <strong>
                            {entry.assetType === "cash"
                              ? formatNumber(entry.amount ?? 0)
                              : `${formatNumber(entry.grams ?? 0)} g`}
                          </strong>
                        </div>
                        <p className="muted">
                          {entry.direction} - {entry.entryDate}
                        </p>
                      </summary>
                      <div className="entry-details">
                        <p>
                          <strong>Category:</strong> {entry.categoryName}
                        </p>
                        {entry.assetType === "gold" ? (
                          <>
                            <p>
                              <strong>Purity:</strong> {entry.purityLabel}
                            </p>
                            <p>
                              <strong>Fine 995:</strong> {formatNumber(entry.fineWeight995 ?? 0)} g
                            </p>
                          </>
                        ) : null}
                        <p>
                          <strong>Notes:</strong> {entry.note || "No notes"}
                        </p>
                        <button
                          className="ghost-button danger-button"
                          type="button"
                          onClick={() => handleDelete(entry.id)}
                        >
                          Delete entry
                        </button>
                      </div>
                    </details>
                  ))
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
