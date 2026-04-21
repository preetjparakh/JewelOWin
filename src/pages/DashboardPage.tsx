import { useEffect, useMemo, useState } from "react";
import { formatDate, formatNumber, todayString } from "../lib/format";
import { buildDashboardPdf, shareOrDownloadPdf } from "../lib/dashboardPdf";
import { dataStore } from "../lib/storage";
import { LedgerEntryCard } from "./LedgerPage";
import type { LedgerEntry, OldGoldTransaction, Person } from "../types";

function resolveFineWeight(entry: LedgerEntry) {
  if (entry.assetType !== "gold") {
    return 0;
  }

  if (entry.fineWeight995 !== undefined) {
    return entry.fineWeight995;
  }

  if (entry.grams === undefined) {
    return 0;
  }

  if (entry.purityValue !== undefined) {
    return Number(((entry.grams * entry.purityValue) / 99.5).toFixed(3));
  }

  return Number(entry.grams.toFixed(3));
}

export function DashboardPage() {
  const [people, setPeople] = useState<Person[]>([]);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [oldGoldTransactions, setOldGoldTransactions] = useState<OldGoldTransaction[]>([]);
  const [selectedDate, setSelectedDate] = useState(todayString());
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    dataStore.getAppData().then((data) => {
      setPeople(data.people);
      setEntries(data.ledgerEntries);
      setOldGoldTransactions(data.oldGoldTransactions);
    });
  }, []);

  const selectedDayEntries = useMemo(
    () => entries.filter((entry) => entry.entryDate === selectedDate),
    [entries, selectedDate],
  );

  const groupedEntries = useMemo(
    () => ({
      in: selectedDayEntries.filter((entry) => entry.direction === "in"),
      out: selectedDayEntries.filter((entry) => entry.direction === "out"),
    }),
    [selectedDayEntries],
  );

  const totals = useMemo(() => {
    return selectedDayEntries.reduce(
      (acc, entry) => {
        if (entry.assetType === "cash") {
          if (entry.direction === "in") {
            acc.cashIn += entry.amount ?? 0;
          } else {
            acc.cashOut += entry.amount ?? 0;
          }
        }

        if (entry.assetType === "gold") {
          if (entry.direction === "in") {
            acc.goldIn += resolveFineWeight(entry);
          } else {
            acc.goldOut += resolveFineWeight(entry);
          }
        }

        return acc;
      },
      {
        cashIn: 0,
        cashOut: 0,
        goldIn: 0,
        goldOut: 0,
      },
    );
  }, [selectedDayEntries]);

  const oldGoldIn = useMemo(
    () =>
      selectedDate === ""
        ? 0
        : oldGoldTransactions
            .filter((transaction) => transaction.entryDate === selectedDate)
            .reduce((sum, transaction) => sum + transaction.weight, 0),
    [oldGoldTransactions, selectedDate],
  );

  async function handleDelete(entryId: string) {
    await dataStore.removeLedgerEntry(entryId);
    setEntries((current) => current.filter((entry) => entry.id !== entryId));
    setOldGoldTransactions((current) =>
      current.filter((transaction) => transaction.linkedLedgerEntryId !== entryId),
    );
  }

  async function handleExportPdf() {
    try {
      setIsExporting(true);
      const { blob, filename } = await buildDashboardPdf({
        selectedDate,
        entries: selectedDayEntries,
        people,
        oldGoldIn,
      });
      await shareOrDownloadPdf({
        blob,
        filename,
        title: `Dashboard ${formatDate(selectedDate)}`,
      });
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <section className="page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Dashboard</p>
          <h2>Daily overview</h2>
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
          <button className="primary-button" type="button" onClick={() => void handleExportPdf()}>
            {isExporting ? "Preparing PDF..." : "Export PDF"}
          </button>
        </div>
      </div>

      <div className="card">
        <h3>Overview</h3>
        <div className="stats-grid">
          <div className="stat-card in-tone">
            <span>Cash in</span>
            <strong>{formatNumber(totals.cashIn)}</strong>
          </div>
          <div className="stat-card out-tone">
            <span>Cash out</span>
            <strong>{formatNumber(totals.cashOut)}</strong>
          </div>
          <div className="stat-card in-tone">
            <span>Gold in</span>
            <strong>{formatNumber(totals.goldIn)} g</strong>
          </div>
          <div className="stat-card out-tone">
            <span>Gold out</span>
            <strong>{formatNumber(totals.goldOut)} g</strong>
          </div>
          <div className="stat-card in-tone">
            <span>Old Gold in</span>
            <strong>{formatNumber(oldGoldIn)} g</strong>
          </div>
        </div>
      </div>

      <div className="card">
        <h3>{formatDate(selectedDate)}</h3>
        <div className="ledger-columns">
          <div className="ledger-column">
            <div className="column-title in-tone">In</div>
            <div className="list-stack">
              {groupedEntries.in.length === 0 ? (
                <div className="empty-state">No inward entries for this date.</div>
              ) : (
                groupedEntries.in.map((entry) => (
                  <LedgerEntryCard
                    entry={entry}
                    key={entry.id}
                    people={people}
                    onDelete={handleDelete}
                  />
                ))
              )}
            </div>
          </div>

          <div className="ledger-column">
            <div className="column-title out-tone">Out</div>
            <div className="list-stack">
              {groupedEntries.out.length === 0 ? (
                <div className="empty-state">No outward entries for this date.</div>
              ) : (
                groupedEntries.out.map((entry) => (
                  <LedgerEntryCard
                    entry={entry}
                    key={entry.id}
                    people={people}
                    onDelete={handleDelete}
                  />
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
