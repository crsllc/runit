const categories = [
  { id: "groceries", label: "Groceries", icon: "Basket", accent: "#eef3df", price: 28.45, eta: 18 },
  { id: "pharmacy", label: "Pharmacy", icon: "Rx", accent: "#e3f0ff", price: 19.75, eta: 14 },
  { id: "returns", label: "Returns", icon: "Box", accent: "#f9ead8", price: 16.1, eta: 12 },
  { id: "dry-cleaning", label: "Dry Cleaning", icon: "Hanger", accent: "#ebe3ff", price: 24.2, eta: 20 },
  { id: "other", label: "Other", icon: "Plus", accent: "#f6f1e8", price: 22.4, eta: 17 },
];

const statusStages = [
  { key: "confirmed", label: "Order received" },
  { key: "assigned", label: "Marcus is on the way" },
  { key: "shopping", label: "Shopping your list" },
  { key: "delivering", label: "On the way to you" },
  { key: "complete", label: "Order delivered" },
];

const state = {
  activeCategory: "groceries",
  customerName: "Avery",
  driverName: "Marcus",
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
    items: ["Bananas - 2 lbs", "Turkey breast - 1 lb", "Sourdough bread - 1 loaf", "Greek yogurt - 1 tub"],
    note: "Text on arrival. Sub oat milk if whole milk is sold out.",
  },
  availableTasks: [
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
  ],
};

const categoryList = document.querySelector("#category-list");
const categorySelect = document.querySelector("#category");
const bookingForm = document.querySelector("#booking-form");
const estimatedPrice = document.querySelector("#estimated-price");
const estimatedEta = document.querySelector("#estimated-eta");
const miniOrderTitle = document.querySelector("#mini-order-title");
const miniOrderSubtitle = document.querySelector("#mini-order-subtitle");
const liveRequestCount = document.querySelector("#live-request-count");
const averageEta = document.querySelector("#average-eta");
const earningsCard = document.querySelector("#earnings-card");
const heroEarnings = document.querySelector("#driver-earnings");
const tasksCompleted = document.querySelector("#tasks-completed");
const availableCount = document.querySelector("#available-count");
const availableTasks = document.querySelector("#available-tasks");
const timelineList = document.querySelector("#timeline-list");
const timelineEta = document.querySelector("#timeline-eta");
const mapStatus = document.querySelector("#map-status");
const routeDistance = document.querySelector("#route-distance");
const routeTaskTitle = document.querySelector("#route-task-title");
const routeTaskMeta = document.querySelector("#route-task-meta");
const currentTask = document.querySelector("#current-task");
const driverStageBadge = document.querySelector("#driver-stage-badge");
const advanceStatusButton = document.querySelector("#advance-status-button");
const completeTaskButton = document.querySelector("#complete-task-button");

function formatMoney(value) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
}

function renderCategories() {
  categoryList.innerHTML = "";
  categorySelect.innerHTML = "";

  for (const category of categories) {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "category-item";
    item.style.background = `linear-gradient(135deg, ${category.accent}, rgba(255,255,255,0.92))`;
    item.innerHTML = `
      <span class="category-icon" style="background:${category.accent}">${category.icon}</span>
      <span>
        <strong>${category.label}</strong>
        <small class="muted">${category.eta} min average</small>
      </span>
    `;
    item.addEventListener("click", () => {
      state.activeCategory = category.id;
      categorySelect.value = category.id;
      updateEstimate();
      document.querySelectorAll(".category-item").forEach((node) => {
        node.style.outline = "none";
      });
      item.style.outline = "2px solid rgba(255, 122, 26, 0.45)";
    });
    categoryList.appendChild(item);

    const option = document.createElement("option");
    option.value = category.id;
    option.textContent = category.label;
    categorySelect.appendChild(option);
  }

  categorySelect.value = state.activeCategory;
  categoryList.firstElementChild.style.outline = "2px solid rgba(255, 122, 26, 0.45)";
}

function updateEstimate() {
  const category = categories.find((entry) => entry.id === categorySelect.value) || categories[0];
  state.activeCategory = category.id;
  estimatedPrice.textContent = formatMoney(category.price);
  estimatedEta.textContent = `${category.eta} min`;
}

function renderTimeline() {
  timelineList.innerHTML = "";

  statusStages.forEach((stage, index) => {
    const item = document.createElement("li");
    const statusClass =
      index < state.currentOrder.statusIndex
        ? "done"
        : index === state.currentOrder.statusIndex
          ? "active"
          : "";
    item.className = statusClass;
    item.innerHTML = `
      <strong>${stage.label}</strong>
      <p>${index <= state.currentOrder.statusIndex ? "Updated now" : "Waiting for next step"}</p>
    `;
    timelineList.appendChild(item);
  });

  const currentStage = statusStages[state.currentOrder.statusIndex];
  timelineEta.textContent = currentStage.key === "complete" ? "Delivered" : `ETA ${state.currentOrder.eta} min`;
  mapStatus.textContent = currentStage.label;
  driverStageBadge.textContent = currentStage.label;
  miniOrderTitle.textContent =
    currentStage.key === "complete" ? "Errand delivered" : currentStage.label;
  miniOrderSubtitle.textContent =
    currentStage.key === "complete" ? "Thanks for using RunIt" : `Arriving in ${state.currentOrder.eta} min`;
}

function renderAvailableTasks() {
  availableTasks.innerHTML = "";
  availableCount.textContent = `${state.availableTasks.length} waiting`;
  liveRequestCount.textContent = String(state.availableTasks.length);

  const average =
    state.availableTasks.reduce((total, task) => total + task.eta, 0) /
    Math.max(state.availableTasks.length, 1);
  averageEta.textContent = `${Math.round(average)} min`;

  state.availableTasks.forEach((task) => {
    const card = document.createElement("article");
    card.className = "task-card";
    card.innerHTML = `
      <header>
        <div>
          <strong>${task.title}</strong>
          <p>${task.pickup}</p>
        </div>
        <div>
          <strong>${task.eta} min</strong>
          <p>est. pickup</p>
        </div>
      </header>
      <div class="task-row">
        <span>${task.dropoff}</span>
        <strong class="price">${formatMoney(task.payout)}</strong>
      </div>
      <footer>
        <span class="badge">${task.tip}</span>
        <button class="ghost-button" data-task-id="${task.id}">Accept</button>
      </footer>
    `;

    card.querySelector("button").addEventListener("click", () => acceptTask(task.id));
    availableTasks.appendChild(card);
  });
}

function renderCurrentTask() {
  routeDistance.textContent = `${state.currentOrder.distance.toFixed(1)} mi`;
  routeTaskTitle.textContent = state.currentOrder.title;
  routeTaskMeta.textContent = `${state.currentOrder.pickup} to ${state.currentOrder.dropoff}`;
  currentTask.innerHTML = `
    <div>
      <strong>${state.currentOrder.title}</strong>
      <p>${state.currentOrder.pickup}</p>
      <p>${state.currentOrder.dropoff}</p>
      <p>${state.currentOrder.note}</p>
    </div>
    <div class="checklist">
      ${state.currentOrder.items
        .map(
          (item, index) => `
            <label class="checklist-item">
              <input type="checkbox" ${index < state.currentOrder.statusIndex - 1 ? "checked" : ""} />
              <span>${item}</span>
            </label>
          `,
        )
        .join("")}
    </div>
  `;
}

function acceptTask(taskId) {
  const task = state.availableTasks.find((entry) => entry.id === taskId);

  if (!task) {
    return;
  }

  state.currentOrder = {
    ...state.currentOrder,
    title: task.title,
    pickup: task.pickup,
    dropoff: task.dropoff,
    payout: task.payout,
    eta: task.eta + 10,
    distance: Number((task.eta / 3.8).toFixed(1)),
    statusIndex: 1,
    items:
      task.category === "returns"
        ? ["Return package", "Confirm label attached", "Drop off at carrier"]
        : task.category === "pharmacy"
          ? ["Prescription pickup", "Vitamin C", "Sparkling water"]
          : ["Bananas - 2 lbs", "Turkey breast - 1 lb", "Sourdough bread - 1 loaf", "Greek yogurt - 1 tub"],
    note: "Customer prefers text updates at pickup and drop-off.",
  };
  state.availableTasks = state.availableTasks.filter((entry) => entry.id !== taskId);

  renderAll();
}

function advanceStatus() {
  if (state.currentOrder.statusIndex < statusStages.length - 1) {
    state.currentOrder.statusIndex += 1;
    state.currentOrder.eta = Math.max(4, state.currentOrder.eta - 4);
    renderAll();
  }
}

function completeErrand() {
  state.currentOrder.statusIndex = statusStages.length - 1;
  state.driverEarnings += state.currentOrder.payout;
  state.completedTasks += 1;
  heroEarnings.textContent = formatMoney(state.driverEarnings);
  earningsCard.textContent = formatMoney(state.driverEarnings);
  tasksCompleted.textContent = `${state.completedTasks} tasks completed`;
  renderAll();
}

function renderAll() {
  heroEarnings.textContent = formatMoney(state.driverEarnings);
  earningsCard.textContent = formatMoney(state.driverEarnings);
  tasksCompleted.textContent = `${state.completedTasks} tasks completed`;
  updateEstimate();
  renderTimeline();
  renderAvailableTasks();
  renderCurrentTask();
}

bookingForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(bookingForm);
  const category = categories.find((entry) => entry.id === formData.get("category")) || categories[0];
  const taskId = Date.now();
  const newTask = {
    id: taskId,
    title: `${category.label} Errand`,
    pickup: String(formData.get("pickup")),
    dropoff: String(formData.get("dropoff")),
    eta: category.eta - 6,
    payout: Number((category.price * 0.62).toFixed(2)),
    tip: "Fresh request",
    category: category.id,
  };

  state.availableTasks = [newTask, ...state.availableTasks];
  state.currentOrder = {
    ...state.currentOrder,
    title: newTask.title,
    pickup: newTask.pickup,
    dropoff: newTask.dropoff,
    payout: newTask.payout,
    eta: category.eta,
    distance: Number((category.eta / 4.2).toFixed(1)),
    statusIndex: 0,
    items: String(formData.get("items"))
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean),
    note: String(formData.get("note")),
  };

  renderAll();
  document.querySelector("#driver-panel").scrollIntoView({ behavior: "smooth", block: "start" });
});

advanceStatusButton.addEventListener("click", advanceStatus);
completeTaskButton.addEventListener("click", completeErrand);
categorySelect.addEventListener("change", updateEstimate);

document.querySelectorAll("[data-panel-target]").forEach((button) => {
  button.addEventListener("click", () => {
    const target = document.querySelector(`#${button.dataset.panelTarget}`);
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
});

renderCategories();
renderAll();
