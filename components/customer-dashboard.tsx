import { CustomerBookingForm } from "@/components/customer-booking-form";
import { RoutePreview } from "@/components/route-preview";
import type { ErrandRecord, ProfileRecord, StoreRecord } from "@/lib/domain";
import {
  customerTimelineStatuses,
  errandStatusMeta,
  formatMoney,
  formatRelativeEta,
  getErrandDropoffLabel,
  getErrandPickupLabel,
  getErrandSummary,
  getErrandValueLabel,
  normalizeTimelineStatus,
} from "@/lib/domain";

export function CustomerDashboard({
  profile,
  errands,
  stores,
  message,
}: {
  profile: ProfileRecord;
  errands: ErrandRecord[];
  stores: StoreRecord[];
  message?: string;
}) {
  const latestErrand = errands[0];

  return (
    <main className="app-shell">
      <section className="panel customer-panel">
        <div className="panel-header">
          <div>
            <p className="section-label">Customer</p>
            <h3>Book prepaid pickups and customer-to-customer deliveries</h3>
          </div>
          <span className="status-pill online">Authenticated</span>
        </div>

        {message ? <p className="auth-message inline-message">{message}</p> : null}

        <div className="panel-grid customer-grid customer-grid-auth">
          <section className="customer-booking">
            <div className="card">
              <div className="mini-heading">
                <span>Create a new delivery request</span>
                <span className="badge">Pickup and handoff only</span>
              </div>
              <CustomerBookingForm profile={profile} stores={stores} />
            </div>
          </section>

          <section className="customer-tracker">
            <div className="card">
              <div className="mini-heading">
                <span>Latest request</span>
                <span className="badge success">
                  {latestErrand ? errandStatusMeta[latestErrand.status].label : "No orders yet"}
                </span>
              </div>
              {latestErrand ? (
                <div className="timeline-card">
                  <strong>{latestErrand.title}</strong>
                  <p>
                    {latestErrand.pickup_address} to {latestErrand.dropoff_address}
                  </p>
                  <div className="estimate-card">
                    <div>
                      <p className="muted">ETA</p>
                      <strong>{formatRelativeEta(latestErrand.estimated_eta_minutes)}</strong>
                    </div>
                    <div>
                      <p className="muted">{getErrandValueLabel(latestErrand)}</p>
                      <strong>{formatMoney(latestErrand.item_subtotal ?? 0)}</strong>
                    </div>
                    <div>
                      <p className="muted">Delivery fee</p>
                      <strong>{formatMoney(latestErrand.estimated_total)}</strong>
                    </div>
                  </div>
                  <RoutePreview
                    pickupAddress={latestErrand.pickup_address}
                    dropoffAddress={latestErrand.dropoff_address}
                    pickupLat={latestErrand.pickup_lat}
                    pickupLng={latestErrand.pickup_lng}
                    dropoffLat={latestErrand.dropoff_lat}
                    dropoffLng={latestErrand.dropoff_lng}
                    pickupLabel={getErrandPickupLabel(latestErrand)}
                    dropoffLabel={getErrandDropoffLabel()}
                    storeName={latestErrand.store_name}
                    etaMinutes={latestErrand.estimated_eta_minutes}
                    distanceMiles={latestErrand.distance_miles}
                    compact
                  />
                  <p className="empty-copy">
                    {latestErrand.status === "requested" && latestErrand.runner_id
                      ? `Offer sent to ${latestErrand.assigned_runner?.full_name ?? "a nearby runner"}.`
                      : latestErrand.status === "requested"
                        ? "Searching nearby available runners."
                        : latestErrand.runner_id
                          ? `${latestErrand.assigned_runner?.full_name ?? "Your runner"} accepted this request.`
                          : "Dispatch is preparing this request."}
                  </p>
                  <p className="store-note">
                    {getErrandSummary(latestErrand)} with route coordinates saved for dispatch and tracking.
                  </p>
                  {latestErrand.note ? (
                    <div className="instruction-card">
                      <span className="section-label">Instructions</span>
                      <p className="detail-copy">{latestErrand.note}</p>
                    </div>
                  ) : null}
                  <ol className="timeline-list">
                    {customerTimelineStatuses.map((status) => {
                      const meta = errandStatusMeta[status];
                      const currentIndex = customerTimelineStatuses.indexOf(normalizeTimelineStatus(latestErrand.status));
                      const index = customerTimelineStatuses.indexOf(status);
                      const className = index < currentIndex ? "done" : index === currentIndex ? "active" : "";

                      return (
                        <li key={status} className={className}>
                          <strong>{meta.label}</strong>
                          <p>{index <= currentIndex ? "Updated in your live order feed." : "Pending"}</p>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              ) : (
                <p className="empty-copy">Your first delivery request will appear here with live status updates.</p>
              )}
            </div>

            <div className="card">
              <div className="mini-heading">
                <span>Recent requests</span>
                <span>{errands.length}</span>
              </div>
              <div className="task-list">
                {errands.length > 0 ? (
                  errands.map((errand) => (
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
                        <strong className="price">{formatMoney(errand.estimated_total)}</strong>
                      </div>
                      <p className="task-subcopy">
                        {getErrandValueLabel(errand)} {formatMoney(errand.item_subtotal ?? 0)} • {errand.errand_items?.length ?? 0} handoff steps
                      </p>
                    </article>
                  ))
                ) : (
                  <p className="empty-copy">No delivery requests yet. Create one to dispatch it into the runner queue.</p>
                )}
              </div>
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
