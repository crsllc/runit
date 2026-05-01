"use client";

import { useState } from "react";

import { createErrandAction } from "@/app/actions/errands";
import type { ProfileRecord, StoreRecord } from "@/lib/domain";
import { formatMoney, isStorePickupCategory, type ErrandCategory } from "@/lib/domain";
import { estimateErrandPrice } from "@/lib/marketplace";

export function CustomerBookingForm({
  profile,
  stores,
}: {
  profile: ProfileRecord;
  stores: StoreRecord[];
}) {
  const initialCategory: ErrandCategory = "prepaid-pickup";
  const initialStore = stores[0] ?? null;
  const [category, setCategory] = useState<ErrandCategory>(initialCategory);
  const [selectedStoreId, setSelectedStoreId] = useState(initialStore?.id ?? "");
  const [pickupAddress, setPickupAddress] = useState(initialStore?.pickup_address ?? profile.home_address ?? "");
  const [dropoffAddress, setDropoffAddress] = useState(profile.home_address ?? "");
  const [declaredValue, setDeclaredValue] = useState("");
  const [checklistText, setChecklistText] = useState("");
  const selectedStore = stores.find((store) => store.id === selectedStoreId) ?? null;
  const usesStorePickup = isStorePickupCategory(category);
  const checklistCount = checklistText
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter(Boolean).length;
  const estimate = estimateErrandPrice({
    category,
    pickupAddress,
    dropoffAddress,
    itemCount: Math.max(checklistCount, 1),
    pickupCoordinates:
      usesStorePickup &&
      selectedStore?.latitude !== null &&
      selectedStore?.latitude !== undefined &&
      selectedStore?.longitude !== null &&
      selectedStore?.longitude !== undefined
        ? {
            lat: selectedStore.latitude,
            lng: selectedStore.longitude,
          }
        : undefined,
  });
  const pickupReadOnly = usesStorePickup && Boolean(selectedStore);

  function handleCategoryChange(nextCategory: ErrandCategory) {
    setCategory(nextCategory);

    if (isStorePickupCategory(nextCategory) && stores[0]) {
      setSelectedStoreId(stores[0].id);
      setPickupAddress(stores[0].pickup_address);
      return;
    }

    setSelectedStoreId("");
    setPickupAddress(profile.home_address ?? "");
  }

  return (
    <form action={createErrandAction} className="booking-form enhanced-booking-form">
      <input type="hidden" name="category" value={category} />
      <input type="hidden" name="store_id" value={usesStorePickup ? selectedStore?.id ?? "" : ""} />

      <div className="job-type-grid">
        <button
          className={`job-type-card ${category === "prepaid-pickup" ? "selected" : ""}`}
          type="button"
          onClick={() => handleCategoryChange("prepaid-pickup")}
        >
          <span className="section-label">Prepaid pickup</span>
          <strong>Runner collects an order the customer already bought and paid for.</strong>
          <p>Great for store pickup, grocery pickup, pharmacy pickup, or retailer order handoff.</p>
        </button>
        <button
          className={`job-type-card ${category === "package-delivery" ? "selected" : ""}`}
          type="button"
          onClick={() => handleCategoryChange("package-delivery")}
        >
          <span className="section-label">Customer delivery</span>
          <strong>Runner moves an item or package from one customer to another.</strong>
          <p>Use this for gifts, documents, forgotten items, or direct neighborhood drop-offs.</p>
        </button>
      </div>

      {usesStorePickup ? (
        <div className="store-picker">
          <div className="mini-heading">
            <span>Choose a pickup partner</span>
            <span className="badge success">{stores.length} local options</span>
          </div>
          <div className="store-grid">
            {stores.map((store) => {
              const isSelected = selectedStore?.id === store.id;

              return (
                <button
                  key={store.id}
                  className={`store-card ${isSelected ? "selected" : ""}`}
                  type="button"
                  onClick={() => {
                    setSelectedStoreId(store.id);
                    setPickupAddress(store.pickup_address);
                  }}
                >
                  <div>
                    <strong>{store.name}</strong>
                    <p>{store.pickup_address}</p>
                  </div>
                  <span className="badge">{store.category}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="instruction-card">
        <div className="mini-heading">
          <span>Job summary</span>
          <span className="badge success">{usesStorePickup ? "Pickup only" : "Direct handoff"}</span>
        </div>
        <p className="detail-copy">
          {usesStorePickup
            ? "The customer has already paid the store. The runner only verifies the pickup, collects the order, and delivers it."
            : "The runner picks up an item from the sender and hands it directly to the recipient."}
        </p>
      </div>

      <div className="basket-summary">
        <div>
          <span className="section-label">Delivery fee estimate</span>
          <strong>{usesStorePickup ? "Prepaid pickup run" : "Customer-to-customer delivery"}</strong>
          <p>
            {usesStorePickup
              ? "This estimate covers pickup and delivery only. Product payment happens outside the app."
              : "This estimate covers pickup, transport, and recipient handoff only."}{" "}
            Estimated total {formatMoney(estimate.total)}.
          </p>
        </div>
        <div className="basket-metrics">
          <article>
            <span>Delivery fee</span>
            <strong>{formatMoney(estimate.total)}</strong>
          </article>
          <article>
            <span>ETA</span>
            <strong>{estimate.etaMinutes} min</strong>
          </article>
        </div>
      </div>

      <label>
        Pickup address
        <input
          name="pickup_address"
          type="text"
          value={pickupAddress}
          readOnly={pickupReadOnly}
          onChange={(event) => setPickupAddress(event.target.value)}
          required
        />
      </label>
      <label>
        Recipient address
        <input
          name="dropoff_address"
          type="text"
          value={dropoffAddress}
          onChange={(event) => setDropoffAddress(event.target.value)}
          placeholder="Recipient delivery address"
          required
        />
      </label>
      <label>
        {usesStorePickup ? "Order number or pickup reference" : "Sender or handoff reference"}
        <input
          name="pickup_reference"
          type="text"
          placeholder={usesStorePickup ? "Order #48291 or locker code" : "Sender name, suite number, or claim code"}
        />
      </label>
      <div className="detail-grid">
        <label>
          Recipient name
          <input name="recipient_name" type="text" placeholder="Who should receive this delivery?" />
        </label>
        <label>
          Recipient phone
          <input name="recipient_phone" type="tel" placeholder="(903) 555-0119" />
        </label>
      </div>
      <label>
        {usesStorePickup ? "Prepaid order value" : "Declared package value"}
        <input
          name="declared_value"
          type="number"
          min="0"
          step="0.01"
          value={declaredValue}
          onChange={(event) => setDeclaredValue(event.target.value)}
          placeholder="0.00"
        />
      </label>
      <label>
        {usesStorePickup ? "Order contents or handoff checklist" : "Package contents or handoff checklist"}
        <textarea
          name="item_list"
          rows={4}
          value={checklistText}
          onChange={(event) => setChecklistText(event.target.value)}
          placeholder={
            usesStorePickup
              ? "2 grocery bags\n1 pharmacy pickup\nCold items in separate bag"
              : "Brown envelope\nLaptop charger\nCollect signature from recipient"
          }
        />
      </label>
      <label>
        Notes for your runner
        <textarea
          name="note"
          rows={4}
          placeholder={
            usesStorePickup
              ? "Call me if the pickup desk is missing any bags."
              : "Text sender on arrival. Leave only with the named recipient."
          }
        />
      </label>
      <button className="primary-button" type="submit">
        Request delivery
      </button>
    </form>
  );
}

