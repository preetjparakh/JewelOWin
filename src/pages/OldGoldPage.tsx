import { FormEvent, useEffect, useMemo, useState } from "react";
import { formatDate, formatNumber, todayString } from "../lib/format";
import { dataStore } from "../lib/storage";
import type { LedgerEntry, OldGoldTransaction } from "../types";

type OldGoldFormState = {
  entryDate: string;
  customerName: string;
  phoneNumber: string;
  address: string;
  weight: string;
  purity: string;
  amountGiven: string;
};

function createId() {
  return crypto.randomUUID();
}

function initialForm(): OldGoldFormState {
  return {
    entryDate: todayString(),
    customerName: "",
    phoneNumber: "",
    address: "",
    weight: "",
    purity: "",
    amountGiven: "",
  };
}

export function OldGoldPage() {
  const [transactions, setTransactions] = useState<OldGoldTransaction[]>([]);
  const [selectedDate, setSelectedDate] = useState(todayString());
  const [form, setForm] = useState<OldGoldFormState>(initialForm);

  useEffect(() => {
    dataStore.getAppData().then((data) => {
      setTransactions(data.oldGoldTransactions);
    });
  }, []);

  const selectedDateTransactions = useMemo(
    () => transactions.filter((transaction) => transaction.entryDate === selectedDate),
    [selectedDate, transactions],
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const customerName = form.customerName.trim();
    const weight = Number(form.weight || 0);
    const amountGiven = Number(form.amountGiven || 0);

    if (!customerName || !weight || !amountGiven) {
      return;
    }

    const ledgerEntryId = createId();
    const transaction: OldGoldTransaction = {
      id: createId(),
      entryDate: form.entryDate,
      customerName,
      phoneNumber: form.phoneNumber.trim(),
      address: form.address.trim(),
      weight,
      purity: form.purity.trim(),
      amountGiven,
      linkedLedgerEntryId: ledgerEntryId,
      createdAt: new Date().toISOString(),
    };

    const ledgerEntry: LedgerEntry = {
      id: ledgerEntryId,
      entryDate: form.entryDate,
      source: "rojmel",
      assetType: "cash",
      direction: "out",
      amount: amountGiven,
      note: `Old gold purchased from ${customerName}`,
      categoryName: "Old Gold",
      categoryCode: "og",
      displayName: "OLD GOLD",
      affectsTradeBalance: false,
      createdAt: new Date().toISOString(),
    };

    await dataStore.addOldGoldTransaction(transaction, ledgerEntry);
    setTransactions((current) => [transaction, ...current]);
    setSelectedDate(form.entryDate);
    setForm({
      ...initialForm(),
      entryDate: form.entryDate,
    });
  }

  async function handleDelete(transaction: OldGoldTransaction) {
    await dataStore.removeLedgerEntry(transaction.linkedLedgerEntryId);
    setTransactions((current) => current.filter((item) => item.id !== transaction.id));
  }

  return (
    <section className="page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Old Gold</p>
          <h2>Old gold purchases</h2>
        </div>
        <label className="date-filter">
          <span className="muted">Chosen date</span>
          <input
            type="date"
            value={selectedDate}
            onChange={(event) => setSelectedDate(event.target.value)}
          />
        </label>
      </div>

      <div className="grid ledger-layout">
        <div className="card">
          <h3>Add old gold transaction</h3>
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
                <span>Name of customer</span>
                <input
                  value={form.customerName}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, customerName: event.target.value }))
                  }
                />
              </label>
            </div>

            <div className="form-grid">
              <label>
                <span>Phone number</span>
                <input
                  value={form.phoneNumber}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, phoneNumber: event.target.value }))
                  }
                />
              </label>

              <label>
                <span>Address</span>
                <input
                  value={form.address}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, address: event.target.value }))
                  }
                />
              </label>
            </div>

            <div className="form-grid">
              <label>
                <span>Weight of old gold</span>
                <input
                  type="number"
                  min="0"
                  step="0.001"
                  value={form.weight}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, weight: event.target.value }))
                  }
                />
              </label>

              <label>
                <span>Purity of gold</span>
                <input
                  value={form.purity}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, purity: event.target.value }))
                  }
                />
              </label>
            </div>

            <label>
              <span>Amount given</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.amountGiven}
                onChange={(event) =>
                  setForm((current) => ({ ...current, amountGiven: event.target.value }))
                }
              />
            </label>

            <button className="primary-button" type="submit">
              Save old gold transaction
            </button>
          </form>
        </div>

        <div className="card">
          <h3>Saved old gold transactions</h3>
          <div className="list-stack">
            {selectedDateTransactions.length === 0 ? (
              <div className="empty-state">No old gold transactions for this date.</div>
            ) : (
              selectedDateTransactions.map((transaction) => (
                <div className="order-card" key={transaction.id}>
                  <div className="section-header">
                    <div>
                      <strong>{transaction.customerName}</strong>
                      <p className="muted">{formatDate(transaction.entryDate)}</p>
                    </div>
                    <strong>{formatNumber(transaction.amountGiven)}</strong>
                  </div>
                  <div className="order-meta-grid">
                    <span>Phone: {transaction.phoneNumber || "-"}</span>
                    <span>Address: {transaction.address || "-"}</span>
                    <span>Weight: {formatNumber(transaction.weight)} g</span>
                    <span>Purity: {transaction.purity || "-"}</span>
                  </div>
                  <button
                    className="ghost-button danger-button"
                    type="button"
                    onClick={() => void handleDelete(transaction)}
                  >
                    Delete old gold entry
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
