import { errandCategories } from "@/lib/domain";
import type { CategoryId, Task } from "@/lib/types";

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface ErrandPricingInput {
  category: string;
  pickupAddress: string;
  dropoffAddress: string;
  itemCount: number;
  itemSubtotal?: number;
  pickupCoordinates?: Coordinates;
  dropoffCoordinates?: Coordinates;
  priority?: "standard" | "rush";
}

export interface ErrandEstimate {
  total: number;
  runnerPayout: number;
  etaMinutes: number;
  distanceMiles: number;
  platformFee: number;
  serviceFee: number;
  itemSubtotal: number;
}

export interface DriverCandidate {
  id: string;
  name: string;
  status: string;
  rating: number;
  lat: number | null;
  lng: number | null;
  serviceRadiusMiles?: number | null;
  activeErrands?: number;
}

export interface DriverMatch extends DriverCandidate {
  distanceMiles: number;
  score: number;
  etaMinutes: number;
}

const cityCenter: Coordinates = { lat: 32.3513, lng: -95.3011 };

const categoryMultipliers: Record<string, number> = {
  "prepaid-pickup": 1,
  "package-delivery": 0.94,
  other: 1,
};

function toRadians(value: number) {
  return (value * Math.PI) / 180;
}

export function distanceMiles(from: Coordinates, to: Coordinates) {
  const radiusMiles = 3958.8;
  const latDelta = toRadians(to.lat - from.lat);
  const lngDelta = toRadians(to.lng - from.lng);
  const a =
    Math.sin(latDelta / 2) ** 2 +
    Math.cos(toRadians(from.lat)) *
      Math.cos(toRadians(to.lat)) *
      Math.sin(lngDelta / 2) ** 2;

  return radiusMiles * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function approximateCoordinates(address: string): Coordinates {
  const seed = address
    .toLowerCase()
    .split("")
    .reduce((total, char) => total + char.charCodeAt(0), 0);

  return {
    lat: cityCenter.lat + ((seed % 89) - 44) / 1000,
    lng: cityCenter.lng + (((seed * 7) % 109) - 54) / 1000,
  };
}

export function estimateErrandPrice(input: ErrandPricingInput): ErrandEstimate {
  const category =
    errandCategories.find((entry) => entry.value === input.category) ?? errandCategories[0];
  const pickup = input.pickupCoordinates ?? approximateCoordinates(input.pickupAddress);
  const dropoff = input.dropoffCoordinates ?? approximateCoordinates(input.dropoffAddress);
  const distance = Math.max(1.1, distanceMiles(pickup, dropoff));
  const multiplier = categoryMultipliers[input.category] ?? 1;
  const itemSubtotal = Number((input.itemSubtotal ?? 0).toFixed(2));
  const itemFee = Math.min(6.75, Math.max(1, input.itemCount - 1) * 0.85);
  const rushFee = input.priority === "rush" ? 6.5 : 0;
  const serviceFee = 3.25;
  const deliverySubtotal = (8.75 + distance * 2.4 + itemFee + rushFee) * multiplier;
  const platformFee = Math.max(2.75, deliverySubtotal * 0.14);
  const total = Number((deliverySubtotal + platformFee + serviceFee).toFixed(2));
  const runnerPayout = Number((deliverySubtotal * 0.72 + rushFee * 0.55).toFixed(2));
  const etaMinutes = Math.round(
    8 + distance * 4.1 + Math.min(input.itemCount, 8) * 1.2 + (input.priority === "rush" ? -3 : 0),
  );

  return {
    total,
    runnerPayout,
    etaMinutes: Math.max(10, etaMinutes),
    distanceMiles: Number(distance.toFixed(2)),
    platformFee: Number(platformFee.toFixed(2)),
    serviceFee,
    itemSubtotal,
  };
}

export function matchNearbyDrivers(
  pickupAddress: string,
  drivers: DriverCandidate[],
  declinedDriverIds: string[] = [],
) {
  const pickup = approximateCoordinates(pickupAddress);
  const declined = new Set(declinedDriverIds);

  return drivers
    .filter((driver) => driver.status === "online" && !declined.has(driver.id))
    .map<DriverMatch>((driver) => {
      const driverLocation =
        driver.lat !== null && driver.lng !== null
          ? { lat: driver.lat, lng: driver.lng }
          : approximateCoordinates(driver.name);
      const distance = distanceMiles(driverLocation, pickup);
      const loadPenalty = (driver.activeErrands ?? 0) * 2.2;
      const ratingBoost = Math.max(0, driver.rating - 4.5) * 3;
      const score = distance + loadPenalty - ratingBoost;

      return {
        ...driver,
        distanceMiles: Number(distance.toFixed(2)),
        etaMinutes: Math.max(4, Math.round(5 + distance * 3.5)),
        score: Number(score.toFixed(2)),
      };
    })
    .filter((driver) => driver.distanceMiles <= (driver.serviceRadiusMiles ?? 8))
    .sort((a, b) => a.score - b.score);
}

export function createMarketplaceTask(
  id: number,
  input: ErrandPricingInput,
  match: DriverMatch | null,
): Task {
  const category = errandCategories.find((entry) => entry.value === input.category);
  const estimate = estimateErrandPrice(input);

  return {
    id,
    title: `${category?.label ?? "General"} Errand`,
    pickup: input.pickupAddress,
    dropoff: input.dropoffAddress,
    eta: match?.etaMinutes ?? estimate.etaMinutes,
    payout: estimate.runnerPayout,
    tip: match ? `Offered to ${match.name}` : "Open request",
    category: "other" as CategoryId,
    assignedDriverId: match?.id ?? null,
    assignedDriverName: match?.name ?? null,
    distance: estimate.distanceMiles,
    total: estimate.total,
    declinedDriverIds: [],
  };
}
