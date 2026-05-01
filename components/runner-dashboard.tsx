import Link from "next/link";

import {
  acceptErrandAction,
  advanceErrandStatusAction,
  declineErrandAction,
  toggleErrandItemCompletionAction,
} from "@/app/actions/errands";
import { RoutePreview } from "@/components/route-preview";
import { updateRunnerStatusAction } from "@/app/actions/profile";
import type { ErrandRecord, ProfileRecord, RunnerProfileRecord } from "@/lib/domain";
import {
  errandStatusMeta,
  formatMoney,
  formatRelativeEta,
  getErrandDropoffLabel,
  getErrandPickupLabel,
  getErrandSummary,
  getErrandValueLabel,
} from "@/lib/domain";

export function RunnerDashboard({
  profile,
  runnerProfile,
  availableErrands,
  activeErrands,
  message,
}: {
  profile: ProfileRecord;
  runnerProfile: RunnerProfileRecord | null;
  availableErrands: ErrandRecord[];
  activeErrands: ErrandRecord[];
  message?: string;
}) {
  if (profile.role !== "runner") {
    return (
      <main className="auth-shell">
        <section className="card auth-card">
          <p className="kicker">Runner access</p>
          <h1>Switch your account to runner mode to accept errands.</h1>
          <p className="lede">
            Your account is signed in, but it is still marked as a customer account. Update your
            role in setup and come right back.
          </p>
          <Link className="primary-button" href="/setup">
            Finish runner setup
          </Link>
        </section>
      </main>
    );
  }

  const runnerStatus = runnerProfile?.status ?? "offline";
  const isOnline = runnerStatus === "online";
  const todayKey = new Date().toISOString().slice(0, 10);
  const completedErrands = activeErrands.filter((errand) => errand.status === "completed");
  const activeAssignments = activeErrands.filter((errand) => errand.status !== "completed");
  const completedToday = completedErrands.filter((errand) => errand.updated_at.slice(0, 10) === todayKey);
  const dailyEarnings = completedToday.reduce((total, errand) => total + Number(errand.estimated_total), 0);
  const pendingEarnings = activeAssignments.reduce((total, errand) => total + Number(errand.estimated_total), 0);
  const nextJob = availableErrands[0];

  return (
    <main className="app-shell">
      <section className="panel driver-panel">
        <div className="panel-header">
          <div>
            <p className="section-label">Driver operations</p>
            <h3>Manage prepaid pickups, customer deliveries, and handoffs</h3>
          </div>
          <span className={`status-pill ${isOnline ? "online" : "offline"}`}>
            {isOnline ? "Online" : "Offline"}
          </span>
        </div>

        {message ? <p className="auth-message inline-message">{message}</p> : null}

        <div className="driver-ops-grid">
          <section className="card availability-card">
            <div className="mini-heading">
              <span>Availability</span>
              <span className={isOnline ? "badge success" : "badge muted-badge"}>
                {isOnline ? "Accepting jobs" : "Paused"}
              </span>
            </div>
            <div className="availability-status">
              <strong>{isOnline ? "You are visible to dispatch." : "You are hidden from dispatch."}</strong>
              <p>
                {isOnline
                  ? "Incoming customer requests appear in your queue as soon as they are posted."
                  : "Go online when you are ready to receive nearby errands."}
              </p>
            </div>
            <div className="availability-actions" aria-label="Driver availability controls">
              <form action={updateRunnerStatusAction}>
                <input type="hidden" name="status" value="online" />
                <button className={isOnline ? "primary-button" : "ghost-button"} type="submit">
                  Go online
                </button>
              </form>
              <form action={updateRunnerStatusAction}>
                <input type="hidden" name="status" value="offline" />
                <button className={!isOnline ? "primary-button" : "ghost-button"} type="submit">
                  Go offline
                </button>
              </form>
            </div>
          </section>

          <section className="card earnings-card">
            <div className="mini-heading">
              <span>Daily earnings</span>
              <span className="badge success">Today</span>
            </div>
            <div className="earnings-total">
              <strong>{formatMoney(dailyEarnings)}</strong>
              <p>
                {completedToday.length} completed deliveries today. {formatMoney(pendingEarnings)} in active assignments.
              </p>
            </div>
            <div className="earnings-breakdown">
              <article>
                <span>Completed</span>
                <strong>{completedToday.length}</strong>
              </article>
              <article>
                <span>Lifetime</span>
                <strong>{formatMoney(runnerProfile?.lifetime_earnings ?? 0)}</strong>
              </article>
              <article>
                <span>Rating</span>
                <strong>{runnerProfile?.rating?.toFixed(1) ?? "5.0"}</strong>
              </article>
            </div>
          </section>

          <section className="card incoming-card">
            <div className="mini-heading">
              <span>Incoming jobs</span>
              <span className="badge">{availableErrands.length} waiting</span>
            </div>
            {nextJob ? (
              <div className="dispatch-preview">
                <div>
                  <span>Next request</span>
                  <strong>{nextJob.title}</strong>
                  <p>{getErrandSummary(nextJob)}</p>
                </div>
                <strong>{formatRelativeEta(nextJob.estimated_eta_minutes)}</strong>
              </div>
            ) : null}
            <div className="task-list">
              {availableErrands.length > 0 ? (
                availableErrands.map((errand) => (
                  <article key={errand.id} className="task-card">
                    <header>
                      <div>
                        <strong>{errand.title}</strong>
                        <p>{getErrandSummary(errand)}</p>
                      </div>
                      <div>
                        <strong>{formatRelativeEta(errand.estimated_eta_minutes)}</strong>
                        <p>pickup ETA</p>
                      </div>
                    </header>
                    <div className="task-row">
                      <span>{errand.dropoff_address}</span>
                      <strong className="price">{formatMoney(errand.estimated_total)}</strong>
                    </div>
                    <p className="task-subcopy">
                      {getErrandValueLabel(errand)} {formatMoney(errand.item_subtotal ?? 0)} • {errand.errand_items?.length ?? 0} handoff steps
                    </p>
                    <RoutePreview
                      pickupAddress={errand.pickup_address}
                      dropoffAddress={errand.dropoff_address}
                      pickupLat={errand.pickup_lat}
                      pickupLng={errand.pickup_lng}
                      dropoffLat={errand.dropoff_lat}
                      dropoffLng={errand.dropoff_lng}
                      pickupLabel={getErrandPickupLabel(errand)}
                      dropoffLabel={getErrandDropoffLabel()}
                      storeName={errand.store_name}
                      etaMinutes={errand.estimated_eta_minutes}
                      distanceMiles={errand.distance_miles}
                      compact
                    />
                    {errand.note ? (
                      <div className="instruction-card">
                        <span className="section-label">Instructions</span>
                        <p className="detail-copy">{errand.note}</p>
                      </div>
                    ) : null}
                    <footer>
                      <span className={errand.runner_id === profile.id ? "badge success" : "badge"}>
                        {errand.runner_id === profile.id ? "Offered to you" : "Open request"}
                      </span>
                      <div className="task-actions compact-actions">
                        <form action={declineErrandAction}>
                          <input type="hidden" name="errand_id" value={errand.id} />
                          <input type="hidden" name="pickup_address" value={errand.pickup_address} />
                          <button className="ghost-button" type="submit" disabled={!isOnline}>
                            Decline
                          </button>
                        </form>
                        <form action={acceptErrandAction}>
                          <input type="hidden" name="errand_id" value={errand.id} />
                          <button className="ghost-button" type="submit" disabled={!isOnline}>
                            {isOnline ? "Accept" : "Go online first"}
                          </button>
                        </form>
                      </div>
                    </footer>
                  </article>
                ))
              ) : (
                <p className="empty-copy">No incoming jobs right now. New customer bookings will appear here.</p>
              )}
            </div>
          </section>

          <section className="card active-errands-card">
            <div className="mini-heading">
              <span>Active errands</span>
              <span className="badge success">{activeAssignments.length} in progress</span>
            </div>
            <div className="task-list">
              {activeAssignments.length > 0 ? (
                activeAssignments.map((errand) => (
                  <article key={errand.id} className="task-card">
                    <header>
                      <div>
                        <strong>{errand.title}</strong>
                        <p>{getErrandSummary(errand)}</p>
                      </div>
                      <span className="badge">{errandStatusMeta[errand.status].label}</span>
                    </header>
                    <div className="task-row">
                      <span>{errand.dropoff_address}</span>
                      <strong>{formatMoney(errand.estimated_total)}</strong>
                    </div>
                    <p className="task-subcopy">
                      {getErrandValueLabel(errand)} {formatMoney(errand.item_subtotal ?? 0)} • {formatRelativeEta(errand.estimated_eta_minutes)}
                    </p>
                    <RoutePreview
                      pickupAddress={errand.pickup_address}
                      dropoffAddress={errand.dropoff_address}
                      pickupLat={errand.pickup_lat}
                      pickupLng={errand.pickup_lng}
                      dropoffLat={errand.dropoff_lat}
                      dropoffLng={errand.dropoff_lng}
                      pickupLabel={getErrandPickupLabel(errand)}
                      dropoffLabel={getErrandDropoffLabel()}
                      storeName={errand.store_name}
                      etaMinutes={errand.estimated_eta_minutes}
                      distanceMiles={errand.distance_miles}
                      compact
                    />
                    {errand.note ? (
                      <div className="instruction-card">
                        <span className="section-label">Instructions</span>
                        <p className="detail-copy">{errand.note}</p>
                      </div>
                    ) : null}
                    <div className="checklist">
                      {(errand.errand_items ?? []).map((item) => (
                        <form key={item.id} action={toggleErrandItemCompletionAction}>
                          <input type="hidden" name="item_id" value={item.id} />
                          <input type="hidden" name="errand_id" value={errand.id} />
                          <input type="hidden" name="item_label" value={item.label} />
                          <input type="hidden" name="completed" value={item.completed ? "false" : "true"} />
                          <input type="hidden" name="status" value={errand.status} />
                          <button
                            className={`checklist-item checklist-button ${item.completed ? "checked" : ""}`}
                            type="submit"
                          >
                            <span className="checkmark-box" aria-hidden="true">
                              {item.completed ? "✓" : ""}
                            </span>
                            <span>
                              {item.quantity > 1 ? `${item.quantity}x ` : ""}
                              {item.label}
                              {item.line_total ? ` • ${formatMoney(item.line_total)}` : ""}
                            </span>
                          </button>
                        </form>
                      ))}
                    </div>
                    {errandStatusMeta[errand.status].next ? (
                      <form action={advanceErrandStatusAction} className="task-actions">
                        <input type="hidden" name="errand_id" value={errand.id} />
                        <input type="hidden" name="current_status" value={errand.status} />
                        <button className="primary-button" type="submit">
                          Move to {errandStatusMeta[errandStatusMeta[errand.status].next!].label}
                        </button>
                      </form>
                    ) : null}
                  </article>
                ))
              ) : (
                <p className="empty-copy">Accepted deliveries will show up here with pickup and handoff actions.</p>
              )}
            </div>
          </section>

          <section className="card completed-errands-card">
            <div className="mini-heading">
              <span>Completed errands</span>
              <span className="badge">{completedErrands.length} finished</span>
            </div>
            <div className="completed-list">
              {completedErrands.length > 0 ? (
                completedErrands.map((errand) => (
                  <article key={errand.id} className="completed-row">
                    <div>
                      <strong>{errand.title}</strong>
                      <p>
                        {new Date(errand.updated_at).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}{" "}
                        - {errand.dropoff_address}
                      </p>
                    </div>
                    <strong>{formatMoney(errand.estimated_total)}</strong>
                  </article>
                ))
              ) : (
                <p className="empty-copy">Completed deliveries and payout totals will collect here during the day.</p>
              )}
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
