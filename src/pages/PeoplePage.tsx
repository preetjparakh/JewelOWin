import { FormEvent, useEffect, useMemo, useState } from "react";
import { balanceRoles, roleOptions } from "../lib/constants";
import { formatNumber } from "../lib/format";
import { dataStore } from "../lib/storage";
import type { LedgerEntry, Person, PersonRole } from "../types";

function createId() {
  return crypto.randomUUID();
}

export function PeoplePage() {
  const [people, setPeople] = useState<Person[]>([]);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [name, setName] = useState("");
  const [role, setRole] = useState<PersonRole>("wholesaler");
  const [customRoleName, setCustomRoleName] = useState("");

  useEffect(() => {
    dataStore.getAppData().then((data) => {
      setPeople(data.people);
      setEntries(data.ledgerEntries);
    });
  }, []);

  const balanceSummary = useMemo(() => {
    const businessEntries = entries.filter(
      (entry) =>
        entry.affectsTradeBalance &&
        entry.personId &&
        entry.personRole &&
        balanceRoles.includes(entry.personRole),
    );

    return people.reduce<Record<string, { cashPending: number; goldPending: number }>>(
      (acc, person) => {
        const personEntries = businessEntries.filter((entry) => entry.personId === person.id);
        const totals = personEntries.reduce(
          (summary, entry) => {
            if (entry.assetType === "cash") {
              if (entry.direction === "out") {
                summary.cashPending += entry.amount ?? 0;
              } else {
                summary.cashPending -= entry.amount ?? 0;
              }
            }

            if (entry.assetType === "gold") {
              if (entry.direction === "out") {
                summary.goldPending += entry.fineWeight995 ?? 0;
              } else {
                summary.goldPending -= entry.fineWeight995 ?? 0;
              }
            }

            return summary;
          },
          { cashPending: 0, goldPending: 0 },
        );

        acc[person.id] = {
          cashPending: Number(totals.cashPending.toFixed(2)),
          goldPending: Number(totals.goldPending.toFixed(3)),
        };

        return acc;
      },
      {},
    );
  }, [entries, people]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    const resolvedRole = role === "custom" ? customRoleName.trim() : role;

    if (!trimmedName || !resolvedRole) {
      return;
    }

    const person: Person = {
      id: createId(),
      name: trimmedName,
      role: resolvedRole,
      createdAt: new Date().toISOString(),
    };

    await dataStore.addPerson(person);
    setPeople((current) => [person, ...current]);
    setName("");
    setRole("wholesaler");
    setCustomRoleName("");
  }

  async function handleDelete(personId: string) {
    await dataStore.removePerson(personId);
    setPeople((current) => current.filter((person) => person.id !== personId));
    setEntries((current) => current.filter((entry) => entry.personId !== personId));
  }

  return (
    <section className="page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">People</p>
          <h2>People and account roles</h2>
        </div>
        <p className="muted">
          Customers, wholesalers, and karigars also show their current due here.
        </p>
      </div>

      <div className="grid two-col">
        <div className="card">
          <h3>Add person</h3>
          <form className="form-stack" onSubmit={handleSubmit}>
            <label>
              <span>Name</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Enter name"
              />
            </label>

            <label>
              <span>Role</span>
              <select
                value={role}
                onChange={(event) => setRole(event.target.value as PersonRole)}
              >
                {roleOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            {role === "custom" ? (
              <label>
                <span>Custom person type</span>
                <input
                  value={customRoleName}
                  onChange={(event) => setCustomRoleName(event.target.value)}
                  placeholder="Example: bank or staff"
                />
              </label>
            ) : null}

            <button className="primary-button" type="submit">
              Save person
            </button>
          </form>
        </div>

        <div className="card">
          <h3>Saved people</h3>
          <div className="list-stack">
            {people.length === 0 ? (
              <div className="empty-state">No people added yet.</div>
            ) : (
              people.map((person) => {
                const due = balanceSummary[person.id];
                const showDue = balanceRoles.includes(person.role);

                return (
                  <div className="list-row list-row-stacked" key={person.id}>
                    <div>
                      <strong>{person.name}</strong>
                      <p className="muted capitalize">{person.role}</p>
                      {showDue ? (
                        <div className="inline-due">
                          <span>
                            Cash due: {formatNumber(Math.abs(due?.cashPending ?? 0))}
                          </span>
                          <span>
                            {due && due.cashPending >= 0 ? "To receive" : "To pay"}
                          </span>
                          <span>
                            Metal due: {formatNumber(Math.abs(due?.goldPending ?? 0))} g
                          </span>
                          <span>
                            {due && due.goldPending >= 0 ? "To receive" : "To give"}
                          </span>
                        </div>
                      ) : null}
                    </div>
                    <button
                      className="ghost-button"
                      type="button"
                      onClick={() => handleDelete(person.id)}
                    >
                      Delete
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
