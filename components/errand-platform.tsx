"use client";

import { startTransition, useDeferredValue, useState } from "react";

import { categories, statusStages } from "@/lib/mock-data";
import {
  createMarketplaceTask,
  estimateErrandPrice,
  matchNearbyDrivers,
  type DriverCandidate,
} from "@/lib/marketplace";
import type { AppState, Category, Task } from "@/lib/types";

type PlatformView = "overview" | "customer" | "runner";
type FlowStep = "signup" | "request" | "accept" | "work" | "complete";

interface LocalCustomerProfile {
  name: string;
  phone: string;
  address: string;
  signedUp: boolean;
}

interface ErrandPlatformProps {
  initialState: AppState;
  view?: PlatformView;
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
}

function getCategoryById(id: string) {
  return categories.find((entry) => entry.id === id) ?? categories[0];
}

function getDefaultItems(category: Category["id"]) {
  if (category === "returns") {
    return ["Return package", "Confirm label attached", "Drop off at carrier"];
  }

  if (category === "pharmacy") {
    return ["Prescription pickup", "Vitamin C", "Sparkling water"];
  }

  return ["Bananas - 2 lbs", "Turkey breast - 1 lb", "Sourdough bread - 1 loaf", "Greek yogurt - 1 tub"];
}

const demoDrivers: DriverCandidate[] = [
  {
    id: "runner-marcus",
    name: "Marcus",
    status: "online",
    rating: 4.9,
    lat: 37.781,
    lng: -122.412,
    serviceRadiusMiles: 8,
    activeErrands: 0,
  },
  {
    id: "runner-ina",
    name: "Ina",
    status: "online",
    rating: 4.8,
    lat: 37.764,
    lng: -122.431,
    serviceRadiusMiles: 6,
    activeErrands: 1,
  },
  {
    id: "runner-dev",
    name: "Dev",
    status: "online",
    rating: 4.7,
    lat: 37.793,
    lng: -122.397,
    serviceRadiusMiles: 9,
    activeErrands: 0,
  },
];

export function ErrandPlatform({ initialState, view = "overview" }: ErrandPlatformProps) {
  const [appState, setAppState] = useState(initialState);
  const [categoryId, setCategoryId] = useState(initialState.activeCategory);
  const [customerProfile, setCustomerProfile] = useState<LocalCustomerProfile>({
    name: initialState.customerName,
    phone: "",
    address: "123 Oak Street",
    signedUp: false,
  });
  const [flowStep, setFlowStep] = useState<FlowStep>("signup");
  const [lastUpdate, setLastUpdate] = useState("Create a local customer account to begin.");
  const deferredTasks = useDeferredValue(appState.availableTasks);
  const category = getCategoryById(categoryId);
  const previewEstimate = estimateErrandPrice({
    category: category.id === "other" ? "general" : category.id,
    pickupAddress: customerProfile.address,
    dropoffAddress: "456 Pine Street",
    itemCount: getDefaultItems(category.id).length,
  });
  const currentStage = statusStages[appState.currentOrder.statusIndex];
  const averageEta = deferredTasks.length
    ? Math.round(deferredTasks.reduce((total, task) => total + task.eta, 0) / deferredTasks.length)
    : 0;

  const showCustomer = view === "overview" || view === "customer";
  const showRunner = view === "overview" || view === "runner";
  const currentOrderComplete = currentStage.key === "complete";
  const canCreateRequest = customerProfile.signedUp;
  const hasActiveOrder = flowStep === "accept" || flowStep === "work" || flowStep === "complete";

  function submitSignup(formData: FormData) {
    const name = String(formData.get("name") ?? "").trim() || "Avery";
    const phone = String(formData.get("phone") ?? "").trim();
    const address = String(formData.get("address") ?? "").trim() || "123 Oak Street";

    startTransition(() => {
      setCustomerProfile({
        name,
        phone,
        address,
        signedUp: true,
      });
      setAppState((current) => ({
        ...current,
        customerName: name,
        currentOrder: {
          ...current.currentOrder,
          pickup: address,
        },
      }));
      setFlowStep("request");
      setLastUpdate(`${name} is signed up. Create an errand request next.`);
    });
  }

  function submitBooking(formData: FormData) {
    if (!canCreateRequest) {
      setLastUpdate("Sign up first so the request has a customer profile.");
      return;
    }

    const selectedCategory = getCategoryById(String(formData.get("category")));
    const pickup = String(formData.get("pickup"));
    const dropoff = String(formData.get("dropoff"));
    const itemCount = String(formData.get("items"))
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean).length;
    const matches = matchNearbyDrivers(pickup, demoDrivers);
    const selectedMatch = matches[0] ?? null;
    const newTask: Task = {
      ...createMarketplaceTask(
        Date.now(),
        {
          category: selectedCategory.id === "other" ? "general" : selectedCategory.id,
          pickupAddress: pickup,
          dropoffAddress: dropoff,
          itemCount,
        },
        selectedMatch,
      ),
    };

    startTransition(() => {
      setAppState((current) => ({
        ...current,
          activeCategory: selectedCategory.id,
          availableTasks: [newTask, ...current.availableTasks],
          currentOrder: {
            ...current.currentOrder,
            title: newTask.title,
            pickup: newTask.pickup,
            dropoff: newTask.dropoff,
            payout: newTask.payout,
            eta: newTask.eta,
            distance: newTask.distance ?? Number((newTask.eta / 4.2).toFixed(1)),
            statusIndex: 0,
          items: String(formData.get("items"))
            .split(",")
            .map((entry) => entry.trim())
            .filter(Boolean),
          note: String(formData.get("note")),
        },
      }));
      setCategoryId(selectedCategory.id);
      setFlowStep("accept");
      setLastUpdate(
        selectedMatch
          ? `Request priced at ${formatMoney(newTask.total ?? selectedCategory.price)} and offered to ${selectedMatch.name}, ${selectedMatch.distanceMiles} miles from pickup.`
          : "Request priced and opened to the driver queue because no nearby runner matched.",
      );
    });
  }

  function acceptTask(taskId: number) {
    const task = appState.availableTasks.find((entry) => entry.id === taskId);

    if (!task) {
      return;
    }

    if (task.assignedDriverId && task.assignedDriverId !== appState.driverId) {
      setLastUpdate(`${task.assignedDriverName} has first chance at this offer. Declines reopen it.`);
      return;
    }

    startTransition(() => {
      setAppState((current) => ({
        ...current,
        currentOrder: {
          ...current.currentOrder,
          title: task.title,
          pickup: task.pickup,
          dropoff: task.dropoff,
          payout: task.payout,
          eta: task.eta + 10,
          distance: Number((task.eta / 3.8).toFixed(1)),
          statusIndex: 1,
          items: getDefaultItems(task.category),
          note: "Customer prefers text updates at pickup and drop-off.",
        },
        availableTasks: current.availableTasks.filter((entry) => entry.id !== taskId),
      }));
      setCategoryId(task.category);
      setFlowStep("work");
      setLastUpdate(`${appState.driverName} accepted the job and is heading to pickup.`);
    });
  }

  function declineTask(taskId: number) {
    const task = appState.availableTasks.find((entry) => entry.id === taskId);

    if (!task) {
      return;
    }

    const declinedDriverIds = [...(task.declinedDriverIds ?? []), appState.driverId];
    const nextMatch = matchNearbyDrivers(task.pickup, demoDrivers, declinedDriverIds)[0] ?? null;

    startTransition(() => {
      setAppState((current) => ({
        ...current,
        availableTasks: current.availableTasks.map((entry) =>
          entry.id === taskId
            ? {
                ...entry,
                assignedDriverId: nextMatch?.id ?? null,
                assignedDriverName: nextMatch?.name ?? null,
                declinedDriverIds,
                eta: nextMatch?.etaMinutes ?? entry.eta,
                tip: nextMatch ? `Reassigned to ${nextMatch.name}` : "Open request",
              }
            : entry,
        ),
      }));
      setFlowStep("accept");
      setLastUpdate(
        nextMatch
          ? `${appState.driverName} declined. Offer reassigned to ${nextMatch.name}.`
          : `${appState.driverName} declined. No nearby runner is free, so the request is open to the queue.`,
      );
    });
  }

  function advanceStatus() {
    startTransition(() => {
      setAppState((current) => {
        if (current.currentOrder.statusIndex >= statusStages.length - 1) {
          return current;
        }

        return {
          ...current,
          currentOrder: {
            ...current.currentOrder,
            statusIndex: current.currentOrder.statusIndex + 1,
            eta: Math.max(4, current.currentOrder.eta - 4),
          },
        };
      });
      setFlowStep("work");
      setLastUpdate("Live job status advanced for both customer and driver.");
    });
  }

  function completeErrand() {
    startTransition(() => {
      setAppState((current) => ({
        ...current,
        driverEarnings: current.driverEarnings + current.currentOrder.payout,
        completedTasks: current.completedTasks + 1,
        currentOrder: {
          ...current.currentOrder,
          statusIndex: statusStages.length - 1,
          eta: 0,
        },
      }));
      setFlowStep("complete");
      setLastUpdate("Errand completed. Customer sees the receipt and completion state.");
    });
  }

  return (
    <div className="app-shell">
      {view === "overview" ? (
        <header className="hero">
          <nav className="topbar">
            <div className="brand">
              <div className="brand-mark" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <div>
                <p className="eyebrow">Errands on demand</p>
                <h1>RunIt</h1>
              </div>
            </div>
            <div className="topbar-actions">
              <a className="ghost-button" href="/customer">
                Customer app
              </a>
              <a className="ghost-button" href="/runner">
                Runner app
              </a>
            </div>
          </nav>

          <section className="hero-copy">
            <div className="copy-block">
              <p className="kicker">Customer + Driver Experience</p>
              <h2>Uber-style errand running built for everyday life.</h2>
              <p className="lede">
                Book groceries, pharmacy pickups, returns, and local tasks in minutes. Track your
                runner live while drivers manage offers, routes, payouts, and task checklists.
              </p>
              <div className="hero-actions">
              <a className="primary-button" href="#customer-panel">
                  Start customer signup
                </a>
                <a className="secondary-button" href="#runner-panel">
                  Open driver queue
                </a>
              </div>
            </div>

            <div className="hero-stats">
              <article>
                <span>Live requests</span>
                <strong>{deferredTasks.length}</strong>
              </article>
              <article>
                <span>Average ETA</span>
                <strong>{averageEta} min</strong>
              </article>
              <article>
                <span>Runner earnings</span>
                <strong>{formatMoney(appState.driverEarnings)}</strong>
              </article>
            </div>

            <div className="flow-strip" aria-label="MVP flow progress">
              {[
                ["signup", "Customer signup"],
                ["request", "Request"],
                ["accept", "Driver accepts"],
                ["work", "Live status"],
                ["complete", "Complete"],
              ].map(([step, label]) => (
                <span key={step} className={flowStep === step ? "active" : ""}>
                  {label}
                </span>
              ))}
            </div>
          </section>
        </header>
      ) : null}

      <main className="dashboard">
        {showCustomer ? (
          <section className="panel customer-panel" id="customer-panel">
            <div className="panel-header">
              <div>
                <p className="section-label">Customer</p>
                <h3>Sign up, request, and track</h3>
              </div>
              <span className="status-pill online">{customerProfile.signedUp ? "Customer active" : "Signup needed"}</span>
            </div>

            <div className="panel-grid customer-grid">
              <article className="phone-frame">
                <div className="phone-header">
                  <span>9:41</span>
                  <span className="dots" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                </div>
                <div className="phone-body">
                  <div>
                    <p className="muted">Good morning,</p>
                    <h4>{appState.customerName}</h4>
                  </div>
                  <article className="signup-summary">
                    <span>{customerProfile.signedUp ? "Signed in locally" : "Local signup"}</span>
                    <strong>{customerProfile.signedUp ? customerProfile.phone || "No phone added" : "Create a profile"}</strong>
                    <p>{customerProfile.address}</p>
                  </article>
                  <div className="category-list">
                    {categories.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        className={`category-item ${categoryId === entry.id ? "selected" : ""}`}
                        style={{
                          background: `linear-gradient(135deg, ${entry.accent}, rgba(255,255,255,0.92))`,
                        }}
                        onClick={() => setCategoryId(entry.id)}
                      >
                        <span className="category-icon" style={{ background: entry.accent }}>
                          {entry.icon}
                        </span>
                        <span>
                          <strong>{entry.label}</strong>
                          <small className="muted">{entry.eta} min average</small>
                        </span>
                      </button>
                    ))}
                  </div>
                  <article className="current-order-card">
                    <div className="mini-heading">
                      <span>My current order</span>
                      <a className="link-button" href="#timeline-card">
                        View
                      </a>
                    </div>
                    <strong>
                      {hasActiveOrder
                        ? currentOrderComplete
                          ? "Errand delivered"
                          : currentStage.label
                        : "No active errand yet"}
                    </strong>
                    <p>
                      {hasActiveOrder
                        ? currentOrderComplete
                          ? "Thanks for using RunIt"
                          : `Arriving in ${appState.currentOrder.eta} min`
                        : customerProfile.signedUp
                          ? "Create a request to dispatch a runner."
                          : "Sign up to start your first request."}
                    </p>
                    <div className="progress-track">
                      {statusStages.slice(0, 4).map((entry, index) => (
                        <span
                          key={entry.key}
                          className={
                            hasActiveOrder && index <= Math.min(appState.currentOrder.statusIndex, 3) ? "active" : ""
                          }
                        />
                      ))}
                    </div>
                  </article>
                </div>
              </article>

              <section className="customer-booking">
                <div className="card signup-card">
                  <div className="mini-heading">
                    <span>Customer signup</span>
                    <span className={`badge ${customerProfile.signedUp ? "success" : ""}`}>
                      {customerProfile.signedUp ? "Ready" : "Step 1"}
                    </span>
                  </div>
                  <form
                    className="booking-form"
                    action={(formData) => {
                      submitSignup(formData);
                    }}
                  >
                    <label>
                      Full name
                      <input name="name" type="text" defaultValue={customerProfile.name} required />
                    </label>
                    <label>
                      Phone
                      <input name="phone" type="tel" defaultValue={customerProfile.phone} placeholder="(555) 123-0199" />
                    </label>
                    <label>
                      Home address
                      <input name="address" type="text" defaultValue={customerProfile.address} required />
                    </label>
                    <button className="secondary-button" type="submit">
                      {customerProfile.signedUp ? "Update profile" : "Create local account"}
                    </button>
                  </form>
                </div>
                <div className="card">
                  <div className="mini-heading">
                    <span>Create a new errand</span>
                    <span className="badge">Step 2</span>
                  </div>
                  <form
                    className="booking-form"
                    action={(formData) => {
                      submitBooking(formData);
                    }}
                  >
                    <label>
                      Category
                      <select
                        name="category"
                        value={categoryId}
                        onChange={(event) => setCategoryId(event.target.value as Category["id"])}
                      >
                        {categories.map((entry) => (
                          <option key={entry.id} value={entry.id}>
                            {entry.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Pickup
                      <input name="pickup" type="text" defaultValue={customerProfile.address} required />
                    </label>
                    <label>
                      Drop-off
                      <input name="dropoff" type="text" defaultValue="456 Pine Street" required />
                    </label>
                    <label>
                      Shopping list or errand details
                      <textarea
                        name="items"
                        rows={4}
                        defaultValue="Milk, bananas, sourdough bread"
                      />
                    </label>
                    <label>
                      Helpful note
                      <input
                        name="note"
                        type="text"
                        defaultValue="Gate code 1942. Please text on arrival."
                      />
                    </label>
                    <div className="estimate-card">
                      <div>
                        <p className="muted">Estimated total</p>
                        <strong>{formatMoney(previewEstimate.total)}</strong>
                      </div>
                      <div>
                        <p className="muted">ETA</p>
                        <strong>{previewEstimate.etaMinutes} min</strong>
                      </div>
                    </div>
                    <p className="empty-copy">
                      Includes {formatMoney(previewEstimate.runnerPayout)} runner payout before tip.
                    </p>
                    <button className="primary-button" type="submit">
                      {canCreateRequest ? "Create request" : "Sign up to request"}
                    </button>
                  </form>
                </div>
              </section>

              <section className="customer-tracker">
                <div className="card map-card">
                  <div className="mini-heading">
                    <span>Live route</span>
                    <span className={`badge ${hasActiveOrder ? "success" : ""}`}>
                      {hasActiveOrder ? currentStage.label : "Waiting"}
                    </span>
                  </div>
                  <div className="map-surface">
                    <div className="route-line" />
                    <div className="map-pin pickup-pin" />
                    <div className="map-pin dropoff-pin" />
                    <div className="runner-chip">
                      <div className="avatar">{appState.driverName[0]}</div>
                      <div>
                        <strong>{appState.driverName}</strong>
                        <p>4.9 • Top rated runner</p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="card timeline-card" id="timeline-card">
                  <div className="mini-heading">
                    <span>Order timeline</span>
                    <span>
                      {hasActiveOrder
                        ? currentOrderComplete
                          ? "Delivered"
                          : `ETA ${appState.currentOrder.eta} min`
                        : "Not started"}
                    </span>
                  </div>
                  <ol className="timeline-list">
                    {statusStages.map((entry, index) => {
                      const className =
                        !hasActiveOrder
                          ? ""
                          : index < appState.currentOrder.statusIndex
                          ? "done"
                          : index === appState.currentOrder.statusIndex
                            ? "active"
                            : "";

                      return (
                        <li key={entry.key} className={className}>
                          <strong>{entry.label}</strong>
                          <p>
                            {hasActiveOrder && index <= appState.currentOrder.statusIndex
                              ? "Updated now"
                              : "Waiting for next step"}
                          </p>
                        </li>
                      );
                    })}
                  </ol>
                </div>
                {currentOrderComplete ? (
                  <div className="card completion-card">
                    <div className="mini-heading">
                      <span>Completion</span>
                      <span className="badge success">Done</span>
                    </div>
                    <strong>{appState.currentOrder.title} completed</strong>
                    <p>{appState.driverName} delivered to {appState.currentOrder.dropoff}.</p>
                    <div className="estimate-card">
                      <div>
                        <p className="muted">Paid</p>
                        <strong>{formatMoney(appState.currentOrder.payout)}</strong>
                      </div>
                      <div>
                        <p className="muted">Status</p>
                        <strong>Complete</strong>
                      </div>
                    </div>
                  </div>
                ) : null}
              </section>
            </div>
          </section>
        ) : null}

        {showRunner ? (
          <section className="panel driver-panel" id="runner-panel">
            <div className="panel-header">
              <div>
                <p className="section-label">Runner</p>
                <h3>Accept, update, and complete</h3>
              </div>
              <span className="status-pill">Online</span>
            </div>

            <div className="panel-grid driver-grid">
              <aside className="runner-rail">
                <div className="rail-brand">
                  <div className="brand-mark" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </div>
                  <strong>RunIt</strong>
                </div>
                <ul className="rail-nav">
                  <li className="active">Tasks</li>
                  <li>Earnings</li>
                  <li>Performance</li>
                  <li>Rewards</li>
                  <li>Settings</li>
                </ul>
                <button className="secondary-button wide-button" type="button">
                  Go offline
                </button>
              </aside>

              <section className="runner-overview">
                <div className="runner-welcome">
                  <div>
                    <p className="muted">Good morning,</p>
                    <h4>{appState.driverName}</h4>
                  </div>
                  <div className="status-pill online">Available now</div>
                </div>

                <div className="stats-row">
                  <article className="driver-stat accent">
                    <span>Today&apos;s earnings</span>
                    <strong>{formatMoney(appState.driverEarnings)}</strong>
                    <p>{appState.completedTasks} tasks completed</p>
                  </article>
                  <article className="driver-stat">
                    <span>Rating</span>
                    <strong>4.9</strong>
                    <p>Top rated runner</p>
                  </article>
                  <article className="driver-stat">
                    <span>Bonus</span>
                    <strong>$18</strong>
                    <p>Two more tasks to unlock</p>
                  </article>
                </div>

                <div className="runner-content">
                  <section className="card available-card">
                    <div className="mini-heading">
                      <span>Available errands</span>
                      <span className="badge">Step 3 • {deferredTasks.length} waiting</span>
                    </div>
                    <div className="task-list">
                      {deferredTasks.map((task) => (
                        <article key={task.id} className="task-card">
                          <header>
                            <div>
                              <strong>{task.title}</strong>
                              <p>{task.pickup}</p>
                            </div>
                            <div>
                              <strong>{task.eta} min</strong>
                              <p>{task.distance?.toFixed(1) ?? "--"} mi route</p>
                            </div>
                          </header>
                          <div className="task-row">
                            <span>{task.dropoff}</span>
                            <strong className="price">{formatMoney(task.payout)}</strong>
                          </div>
                          <footer>
                            <span className={task.assignedDriverId === appState.driverId ? "badge success" : "badge"}>
                              {task.tip}
                            </span>
                            <div className="task-actions compact-actions">
                              <button
                                className="ghost-button"
                                type="button"
                                onClick={() => declineTask(task.id)}
                              >
                                Decline
                              </button>
                              <button
                                className="ghost-button"
                                type="button"
                                onClick={() => acceptTask(task.id)}
                              >
                                Accept
                              </button>
                            </div>
                          </footer>
                        </article>
                      ))}
                    </div>
                  </section>

                  <section className="card route-preview-card">
                    <div className="mini-heading">
                      <span>Current route</span>
                      <span>{appState.currentOrder.distance.toFixed(1)} mi</span>
                    </div>
                    <div className="mini-map">
                      <div className="route-line" />
                      <div className="map-pin pickup-pin" />
                      <div className="map-pin dropoff-pin" />
                    </div>
                    <div className="route-metadata">
                      <strong>{appState.currentOrder.title}</strong>
                      <p>
                        {appState.currentOrder.pickup} to {appState.currentOrder.dropoff}
                      </p>
                    </div>
                  </section>

                  <section className="card current-task-card">
                    <div className="mini-heading">
                      <span>Current task checklist</span>
                      <span className="badge success">{currentStage.label}</span>
                    </div>
                    <p className="empty-copy">{lastUpdate}</p>
                    <div>
                      <strong>{appState.currentOrder.title}</strong>
                      <p>{appState.currentOrder.pickup}</p>
                      <p>{appState.currentOrder.dropoff}</p>
                      <p>{appState.currentOrder.note}</p>
                    </div>
                    <div className="checklist">
                      {appState.currentOrder.items.map((item, index) => (
                        <label key={`${item}-${index}`} className="checklist-item">
                          <input type="checkbox" checked={index < appState.currentOrder.statusIndex - 1} readOnly />
                          <span>{item}</span>
                        </label>
                      ))}
                    </div>
                    <div className="task-actions">
                      <button className="secondary-button" type="button" onClick={advanceStatus}>
                        Advance status
                      </button>
                      <button className="primary-button" type="button" onClick={completeErrand}>
                        Complete errand
                      </button>
                    </div>
                  </section>
                </div>
              </section>
            </div>
          </section>
        ) : null}
      </main>
    </div>
  );
}
