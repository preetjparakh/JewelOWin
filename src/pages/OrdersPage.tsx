import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import {
  orderLabelOptions,
  orderStatusOptions,
} from "../lib/constants";
import { formatDate } from "../lib/format";
import { dataStore } from "../lib/storage";
import type { Order, OrderStatus, Person } from "../types";

type OrderFormState = {
  customerPersonId: string;
  assignedPersonId: string;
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
  dueDate: string;
  labels: string[];
  notes: string;
  imageDataUrl?: string;
};

function createId() {
  return crypto.randomUUID();
}

function initialForm(): OrderFormState {
  return {
    customerPersonId: "",
    assignedPersonId: "",
    phoneNumber: "",
    address: "",
    ringSize: "",
    purity: "",
    weightFrom: "",
    weightTo: "",
    bangleSize: "",
    chainLengthInches: "",
    padar: "",
    advanceTaken: "",
    dueDate: "",
    labels: [],
    notes: "",
    imageDataUrl: undefined,
  };
}

export function OrdersPage() {
  const [people, setPeople] = useState<Person[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [form, setForm] = useState<OrderFormState>(initialForm);

  useEffect(() => {
    dataStore.getAppData().then((data) => {
      setPeople(data.people);
      setOrders(data.orders);
    });
  }, []);

  const customerPeople = useMemo(
    () => people.filter((person) => person.role === "customer"),
    [people],
  );

  const assignedPeople = useMemo(
    () => people.filter((person) => person.role === "wholesaler" || person.role === "karigar"),
    [people],
  );

  function toggleLabel(label: string) {
    setForm((current) => ({
      ...current,
      labels: current.labels.includes(label)
        ? current.labels.filter((item) => item !== label)
        : [...current.labels, label],
    }));
  }

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setForm((current) => ({
        ...current,
        imageDataUrl: typeof reader.result === "string" ? reader.result : undefined,
      }));
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.customerPersonId) {
      return;
    }

    const now = new Date().toISOString();
    const order: Order = {
      id: createId(),
      customerPersonId: form.customerPersonId,
      assignedPersonId: form.assignedPersonId || undefined,
      phoneNumber: form.phoneNumber.trim(),
      address: form.address.trim(),
      ringSize: form.ringSize.trim(),
      purity: form.purity.trim(),
      weightFrom: form.weightFrom.trim(),
      weightTo: form.weightTo.trim(),
      bangleSize: form.bangleSize.trim(),
      chainLengthInches: form.chainLengthInches.trim(),
      padar: form.padar.trim(),
      advanceTaken: form.advanceTaken.trim(),
      dueDate: form.dueDate || undefined,
      labels: form.labels,
      notes: form.notes.trim(),
      imageDataUrl: form.imageDataUrl,
      status: "Latest Order",
      createdAt: now,
      updatedAt: now,
    };

    await dataStore.saveOrder(order);
    setOrders((current) => [order, ...current]);
    setForm(initialForm());
  }

  async function handleStatusChange(order: Order, status: OrderStatus) {
    const updatedOrder: Order = {
      ...order,
      status,
      updatedAt: new Date().toISOString(),
    };

    await dataStore.saveOrder(updatedOrder);
    setOrders((current) =>
      current.map((item) => (item.id === updatedOrder.id ? updatedOrder : item)),
    );
  }

  async function handleDelete(orderId: string) {
    await dataStore.removeOrder(orderId);
    setOrders((current) => current.filter((order) => order.id !== orderId));
  }

  return (
    <section className="page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Orders</p>
          <h2>Order management</h2>
        </div>
        <p className="muted">
          Save customer orders, assign them to wholesaler or karigar, and track priority.
        </p>
      </div>

      <div className="grid ledger-layout">
        <div className="card">
          <h3>Create order</h3>
          <form className="form-stack" onSubmit={handleSubmit}>
            <div className="form-grid">
              <label>
                <span>Customer name</span>
                <select
                  value={form.customerPersonId}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      customerPersonId: event.target.value,
                    }))
                  }
                >
                  <option value="">Choose customer</option>
                  {customerPeople.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>Assign to</span>
                <select
                  value={form.assignedPersonId}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      assignedPersonId: event.target.value,
                    }))
                  }
                >
                  <option value="">Choose wholesaler / karigar</option>
                  {assignedPeople.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name} ({person.role})
                    </option>
                  ))}
                </select>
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
                <span>Ring size</span>
                <input
                  value={form.ringSize}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, ringSize: event.target.value }))
                  }
                />
              </label>

              <label>
                <span>Purity</span>
                <input
                  value={form.purity}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, purity: event.target.value }))
                  }
                />
              </label>
            </div>

            <div className="form-grid">
              <label>
                <span>Weight from</span>
                <input
                  value={form.weightFrom}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, weightFrom: event.target.value }))
                  }
                />
              </label>

              <label>
                <span>Weight to</span>
                <input
                  value={form.weightTo}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, weightTo: event.target.value }))
                  }
                />
              </label>
            </div>

            <div className="form-grid">
              <label>
                <span>Bangle size</span>
                <input
                  value={form.bangleSize}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, bangleSize: event.target.value }))
                  }
                />
              </label>

              <label>
                <span>Chain length (inches)</span>
                <input
                  value={form.chainLengthInches}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      chainLengthInches: event.target.value,
                    }))
                  }
                />
              </label>
            </div>

            <div className="form-grid">
              <label>
                <span>Padar in mangalsutra</span>
                <input
                  value={form.padar}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, padar: event.target.value }))
                  }
                />
              </label>

              <label>
                <span>Advance taken</span>
                <input
                  value={form.advanceTaken}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, advanceTaken: event.target.value }))
                  }
                />
              </label>
            </div>

            <label>
              <span>Order due date</span>
              <input
                type="date"
                value={form.dueDate}
                onChange={(event) =>
                  setForm((current) => ({ ...current, dueDate: event.target.value }))
                }
              />
            </label>

            <div className="form-stack">
              <span className="muted">Optional labels</span>
              <div className="chip-row">
                {orderLabelOptions.map((label) => (
                  <button
                    key={label}
                    className={
                      form.labels.includes(label) ? "chip-button active" : "chip-button"
                    }
                    type="button"
                    onClick={() => toggleLabel(label)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <label>
              <span>Reference photo</span>
              <input accept="image/*" capture="environment" type="file" onChange={handleImageChange} />
            </label>

            {form.imageDataUrl ? (
              <img
                alt="Order preview"
                className="order-image-preview"
                src={form.imageDataUrl}
              />
            ) : null}

            <label>
              <span>Notes</span>
              <textarea
                rows={4}
                value={form.notes}
                onChange={(event) =>
                  setForm((current) => ({ ...current, notes: event.target.value }))
                }
              />
            </label>

            <button className="primary-button" type="submit">
              Save order
            </button>
          </form>
        </div>

        <div className="card">
          <h3>Saved orders</h3>
          <div className="list-stack">
            {orders.length === 0 ? (
              <div className="empty-state">No orders created yet.</div>
            ) : (
              orders.map((order) => {
                const customer = people.find((person) => person.id === order.customerPersonId);
                const assigned = people.find((person) => person.id === order.assignedPersonId);

                return (
                  <div className="order-card" key={order.id}>
                    <div className="section-header">
                      <div>
                        <strong>{customer?.name ?? "Unknown customer"}</strong>
                        <p className="muted">
                          {assigned ? `Assigned to ${assigned.name}` : "No assignment yet"}
                        </p>
                      </div>
                      <select
                        value={order.status}
                        onChange={(event) =>
                          handleStatusChange(order, event.target.value as OrderStatus)
                        }
                      >
                        {orderStatusOptions.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="order-meta-grid">
                      <span>Phone: {order.phoneNumber || "-"}</span>
                      <span>Due: {order.dueDate ? formatDate(order.dueDate) : "-"}</span>
                      <span>Ring: {order.ringSize || "-"}</span>
                      <span>Purity: {order.purity || "-"}</span>
                      <span>
                        Weight: {order.weightFrom || "-"} to {order.weightTo || "-"}
                      </span>
                      <span>Bangle: {order.bangleSize || "-"}</span>
                      <span>Chain: {order.chainLengthInches || "-"}</span>
                      <span>Padar: {order.padar || "-"}</span>
                      <span>Advance: {order.advanceTaken || "-"}</span>
                    </div>

                    {order.labels.length > 0 ? (
                      <div className="chip-row">
                        {order.labels.map((label) => (
                          <span className="chip-badge" key={label}>
                            {label}
                          </span>
                        ))}
                      </div>
                    ) : null}

                    {order.notes ? <p className="muted">{order.notes}</p> : null}
                    {order.imageDataUrl ? (
                      <img
                        alt="Order reference"
                        className="order-image-preview"
                        src={order.imageDataUrl}
                      />
                    ) : null}
                    <button
                      className="ghost-button danger-button"
                      type="button"
                      onClick={() => handleDelete(order.id)}
                    >
                      Delete order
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
