import { approximateCoordinates } from "@/lib/marketplace";

function clampPercent(value: number) {
  return Math.max(12, Math.min(88, value));
}

function buildPoint(
  address: string,
  lat?: number | null,
  lng?: number | null,
) {
  if (lat !== null && lat !== undefined && lng !== null && lng !== undefined) {
    return { lat, lng };
  }

  return approximateCoordinates(address);
}

export function RoutePreview({
  pickupAddress,
  dropoffAddress,
  pickupLat,
  pickupLng,
  dropoffLat,
  dropoffLng,
  pickupLabel = "Pickup",
  dropoffLabel = "Drop-off",
  storeName,
  etaMinutes,
  distanceMiles,
  compact = false,
}: {
  pickupAddress: string;
  dropoffAddress: string;
  pickupLat?: number | null;
  pickupLng?: number | null;
  dropoffLat?: number | null;
  dropoffLng?: number | null;
  pickupLabel?: string;
  dropoffLabel?: string;
  storeName?: string | null;
  etaMinutes?: number;
  distanceMiles?: number;
  compact?: boolean;
}) {
  const pickup = buildPoint(pickupAddress, pickupLat, pickupLng);
  const dropoff = buildPoint(dropoffAddress, dropoffLat, dropoffLng);
  const minLat = Math.min(pickup.lat, dropoff.lat) - 0.015;
  const maxLat = Math.max(pickup.lat, dropoff.lat) + 0.015;
  const minLng = Math.min(pickup.lng, dropoff.lng) - 0.015;
  const maxLng = Math.max(pickup.lng, dropoff.lng) + 0.015;
  const width = Math.max(0.01, maxLng - minLng);
  const height = Math.max(0.01, maxLat - minLat);
  const pickupX = clampPercent(((pickup.lng - minLng) / width) * 100);
  const pickupY = clampPercent(100 - ((pickup.lat - minLat) / height) * 100);
  const dropoffX = clampPercent(((dropoff.lng - minLng) / width) * 100);
  const dropoffY = clampPercent(100 - ((dropoff.lat - minLat) / height) * 100);
  const lineLength = Math.hypot(dropoffX - pickupX, dropoffY - pickupY);
  const lineAngle = (Math.atan2(dropoffY - pickupY, dropoffX - pickupX) * 180) / Math.PI;

  return (
    <div className={`route-preview-card ${compact ? "compact" : ""}`}>
      <div className={`dynamic-map-surface ${compact ? "compact" : ""}`}>
        <div
          className="route-connector"
          style={{
            left: `${pickupX}%`,
            top: `${pickupY}%`,
            width: `${lineLength}%`,
            transform: `rotate(${lineAngle}deg)`,
          }}
        />
        <div className="dynamic-map-point pickup" style={{ left: `${pickupX}%`, top: `${pickupY}%` }}>
          <span>{pickupLabel}</span>
        </div>
        <div className="dynamic-map-point dropoff" style={{ left: `${dropoffX}%`, top: `${dropoffY}%` }}>
          <span>{dropoffLabel}</span>
        </div>
        <div className="map-caption">
          <strong>{storeName ?? "Route preview"}</strong>
          <p>Map-ready coordinates are saved with this errand for live dispatch and ETA upgrades.</p>
        </div>
      </div>
      <div className="route-preview-meta">
        <article>
          <span>{pickupLabel}</span>
          <strong>{storeName ?? pickupAddress}</strong>
          <p>{pickupAddress}</p>
        </article>
        <article>
          <span>{dropoffLabel}</span>
          <strong>{dropoffAddress}</strong>
          <p>
            {distanceMiles ? `${distanceMiles.toFixed(1)} mi route` : "Route distance estimating"}{" "}
            {etaMinutes ? `- ${etaMinutes} min ETA` : ""}
          </p>
        </article>
      </div>
    </div>
  );
}
