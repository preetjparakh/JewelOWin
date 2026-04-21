import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { LedgerEntry, Person } from "../types";
import { formatDate, formatNumber } from "./format";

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

function getEntryName(entry: LedgerEntry, people: Person[]) {
  const person = people.find((item) => item.id === entry.personId);
  return entry.displayName ?? person?.name ?? "No person";
}

function getEntryValue(entry: LedgerEntry) {
  if (entry.assetType === "cash") {
    return `${formatNumber(entry.amount ?? 0)} cash`;
  }

  const gross = `${formatNumber(entry.grams ?? 0)} g`;
  const fine = `${formatNumber(resolveFineWeight(entry))} g fine`;
  return `${gross} / ${fine}`;
}

function getEntryDetails(entry: LedgerEntry) {
  const details: string[] = [];

  if (entry.assetType === "gold" && entry.purityLabel) {
    details.push(`Purity: ${entry.purityLabel}`);
  }

  if (entry.note) {
    details.push(`Notes: ${entry.note}`);
  }

  details.push(`Type: ${entry.assetType}`);
  return details.join(" | ");
}

export async function buildDashboardPdf({
  selectedDate,
  entries,
  people,
  oldGoldIn,
}: {
  selectedDate: string;
  entries: LedgerEntry[];
  people: Person[];
  oldGoldIn: number;
}) {
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4",
  });

  const groupedEntries = {
    in: entries.filter((entry) => entry.direction === "in"),
    out: entries.filter((entry) => entry.direction === "out"),
  };

  const totals = entries.reduce(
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

  pdf.setFontSize(18);
  pdf.text("Rojmel Dashboard", 40, 42);
  pdf.setFontSize(11);
  pdf.text(`Date: ${formatDate(selectedDate)}`, 40, 62);

  autoTable(pdf, {
    startY: 78,
    theme: "grid",
    head: [["Cash In", "Cash Out", "Gold In", "Gold Out", "Old Gold In"]],
    body: [
      [
        formatNumber(totals.cashIn),
        formatNumber(totals.cashOut),
        `${formatNumber(totals.goldIn)} g`,
        `${formatNumber(totals.goldOut)} g`,
        `${formatNumber(oldGoldIn)} g`,
      ],
    ],
    styles: {
      fontSize: 10,
      cellPadding: 8,
    },
  });

  autoTable(pdf, {
    startY: (pdf as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY
      ? ((pdf as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 110) +
        18
      : 110,
    theme: "striped",
    head: [["In", "Account", "Category", "Amount", "Details"]],
    body:
      groupedEntries.in.length > 0
        ? groupedEntries.in.map((entry) => [
            formatDate(entry.entryDate),
            getEntryName(entry, people),
            entry.categoryCode.toUpperCase(),
            getEntryValue(entry),
            getEntryDetails(entry),
          ])
        : [["-", "-", "-", "-", "No inward entries"]],
    styles: {
      fontSize: 9,
      cellPadding: 7,
      overflow: "linebreak",
      valign: "top",
    },
    headStyles: {
      fillColor: [97, 173, 126],
    },
  });

  autoTable(pdf, {
    startY: ((pdf as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ??
      280) + 18,
    theme: "striped",
    head: [["Out", "Account", "Category", "Amount", "Details"]],
    body:
      groupedEntries.out.length > 0
        ? groupedEntries.out.map((entry) => [
            formatDate(entry.entryDate),
            getEntryName(entry, people),
            entry.categoryCode.toUpperCase(),
            getEntryValue(entry),
            getEntryDetails(entry),
          ])
        : [["-", "-", "-", "-", "No outward entries"]],
    styles: {
      fontSize: 9,
      cellPadding: 7,
      overflow: "linebreak",
      valign: "top",
    },
    headStyles: {
      fillColor: [189, 112, 83],
    },
  });

  const blob = pdf.output("blob");
  const filename = `dashboard-${selectedDate}.pdf`;
  return { blob, filename };
}

export async function buildPersonBalancePdf({
  person,
  entries,
  cashPending,
  goldPending,
}: {
  person: Person;
  entries: LedgerEntry[];
  cashPending: number;
  goldPending: number;
}) {
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4",
  });

  const groupedEntries = {
    in: entries.filter((entry) => entry.direction === "in"),
    out: entries.filter((entry) => entry.direction === "out"),
  };

  pdf.setFontSize(18);
  pdf.text(`${person.name} Balance Report`, 40, 42);
  pdf.setFontSize(11);
  pdf.text(`Role: ${person.role}`, 40, 62);

  autoTable(pdf, {
    startY: 78,
    theme: "grid",
    head: [["Cash Pending", "Status", "Metal Pending (995)", "Status"]],
    body: [
      [
        formatNumber(Math.abs(cashPending)),
        cashPending >= 0 ? "To receive" : "To pay",
        `${formatNumber(Math.abs(goldPending))} g`,
        goldPending >= 0 ? "To receive" : "To give",
      ],
    ],
    styles: {
      fontSize: 10,
      cellPadding: 8,
    },
  });

  autoTable(pdf, {
    startY: (pdf as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY
      ? ((pdf as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 110) +
        18
      : 110,
    theme: "striped",
    head: [["In", "Date", "Category", "Amount", "Details"]],
    body:
      groupedEntries.in.length > 0
        ? groupedEntries.in.map((entry) => [
            entry.categoryCode.toUpperCase(),
            formatDate(entry.entryDate),
            entry.categoryName,
            getEntryValue(entry),
            getEntryDetails(entry),
          ])
        : [["-", "-", "-", "-", "No inward entries"]],
    styles: {
      fontSize: 9,
      cellPadding: 7,
      overflow: "linebreak",
      valign: "top",
    },
    headStyles: {
      fillColor: [97, 173, 126],
    },
  });

  autoTable(pdf, {
    startY: ((pdf as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ??
      280) + 18,
    theme: "striped",
    head: [["Out", "Date", "Category", "Amount", "Details"]],
    body:
      groupedEntries.out.length > 0
        ? groupedEntries.out.map((entry) => [
            entry.categoryCode.toUpperCase(),
            formatDate(entry.entryDate),
            entry.categoryName,
            getEntryValue(entry),
            getEntryDetails(entry),
          ])
        : [["-", "-", "-", "-", "No outward entries"]],
    styles: {
      fontSize: 9,
      cellPadding: 7,
      overflow: "linebreak",
      valign: "top",
    },
    headStyles: {
      fillColor: [189, 112, 83],
    },
  });

  const blob = pdf.output("blob");
  const safeName = person.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  const filename = `${safeName}-balance-report.pdf`;
  return { blob, filename };
}

export async function shareOrDownloadPdf({
  blob,
  filename,
  title,
}: {
  blob: Blob;
  filename: string;
  title: string;
}) {
  const file = new File([blob], filename, { type: "application/pdf" });
  const canShareFile =
    typeof navigator !== "undefined" &&
    "share" in navigator &&
    "canShare" in navigator &&
    navigator.canShare({ files: [file] });

  if (canShareFile) {
    await navigator.share({
      title,
      files: [file],
    });
    return;
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
