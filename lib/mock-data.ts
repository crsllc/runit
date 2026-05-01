import type { AppState, Category, StatusStage, Task } from "@/lib/types";

export const categories: Category[] = [
  { id: "groceries", label: "Groceries", icon: "Basket", accent: "#eef3df", price: 28.45, eta: 18 },
  { id: "pharmacy", label: "Pharmacy", icon: "Rx", accent: "#e3f0ff", price: 19.75, eta: 14 },
  { id: "returns", label: "Returns", icon: "Box", accent: "#f9ead8", price: 16.1, eta: 12 },
  { id: "dry-cleaning", label: "Dry Cleaning", icon: "Hanger", accent: "#ebe3ff", price: 24.2, eta: 20 },
  { id: "other", label: "Other", icon: "Plus", accent: "#f6f1e8", price: 22.4, eta: 17 },
];

export const statusStages: StatusStage[] = [
  { key: "confirmed", label: "Order received" },
  { key: "assigned", label: "Marcus is on the way" },
  { key: "shopping", label: "Shopping your list" },
  { key: "delivering", label: "On the way to you" },
  { key: "complete", label: "Order delivered" },
];

export const initialAvailableTasks: Task[] = [
  {
    id: 1,
    title: "Safeway Grocery",
    pickup: "123 Market St, SF",
    dropoff: "289 Dolores St, SF",
    eta: 8,
    payout: 18.45,
    tip: "High tip",
    category: "groceries",
  },
  {
    id: 2,
    title: "Walgreens",
    pickup: "166 Geary St, SF",
    dropoff: "1010 Bush St, SF",
    eta: 10,
    payout: 14.25,
    tip: "Quick pickup",
    category: "pharmacy",
  },
  {
    id: 3,
    title: "UPS Store Return",
    pickup: "450 Sutter St, SF",
    dropoff: "155 5th St, SF",
    eta: 12,
    payout: 13.1,
    tip: "Label ready",
    category: "returns",
  },
];

export function getInitialState(): AppState {
  return {
    activeCategory: "groceries",
    customerName: "Avery",
    driverName: "Marcus",
    driverId: "runner-marcus",
    driverEarnings: 126.75,
    completedTasks: 4,
    currentOrder: {
      title: "Safeway Grocery",
      pickup: "123 Market St, SF",
      dropoff: "289 Dolores St, SF",
      payout: 18.45,
      tip: "High tip",
      eta: 18,
      distance: 2.1,
      statusIndex: 2,
      items: [
        "Bananas - 2 lbs",
        "Turkey breast - 1 lb",
        "Sourdough bread - 1 loaf",
        "Greek yogurt - 1 tub",
      ],
      note: "Text on arrival. Sub oat milk if whole milk is sold out.",
    },
    availableTasks: initialAvailableTasks,
  };
}
