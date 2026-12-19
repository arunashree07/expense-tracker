const STORAGE_KEY = "moneymate_transactions";
const THEME_KEY = "moneymate_dark_mode";

const form = document.getElementById("transactionForm");
const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");
const formError = document.getElementById("formError");
const transactionList = document.getElementById("transactionList");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const filterType = document.getElementById("filterType");

let transactions = loadTransactions();

function loadTransactions() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    console.error("Could not load saved transactions:", error);
    return [];
  }
}

function saveTransactions() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  } catch (error) {
    formError.textContent = "Your browser could not save the transactions.";
    console.error("Could not save transactions:", error);
  }
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2
  }).format(value);
}

function formatDate(dateString) {
  const date = new Date(`${dateString}T00:00:00`);
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function updateSummary() {
  const income = transactions
    .filter((item) => item.type === "income")
    .reduce((total, item) => total + item.amount, 0);

  const expenses = transactions
    .filter((item) => item.type === "expense")
    .reduce((total, item) => total + item.amount, 0);

  document.getElementById("incomeAmount").textContent = formatCurrency(income);
  document.getElementById("expenseAmount").textContent = formatCurrency(expenses);
  document.getElementById("balanceAmount").textContent = formatCurrency(income - expenses);
  document.getElementById("transactionCount").textContent = transactions.length;
}

function renderTransactions() {
  const searchTerm = searchInput.value.trim().toLowerCase();
  const selectedType = filterType.value;

  const filteredTransactions = transactions
    .filter((item) => selectedType === "all" || item.type === selectedType)
    .filter((item) =>
      `${item.description} ${item.category}`.toLowerCase().includes(searchTerm)
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  transactionList.innerHTML = "";
  emptyState.hidden = filteredTransactions.length > 0;

  if (transactions.length === 0) {
    emptyState.querySelector("h3").textContent = "No transactions yet";
    emptyState.querySelector("p").textContent =
      "Add your first transaction to start tracking your money.";
  } else if (filteredTransactions.length === 0) {
    emptyState.querySelector("h3").textContent = "No matching transactions";
    emptyState.querySelector("p").textContent =
      "Try another search or change the activity filter.";
  }

  filteredTransactions.forEach((item) => {
    const row = document.createElement("article");
    row.className = "transaction-row";

    const symbol = document.createElement("div");
    symbol.className = `transaction-symbol ${item.type}`;
    symbol.textContent = item.type === "income" ? "↗" : "↘";
    symbol.setAttribute("aria-hidden", "true");

    const info = document.createElement("div");
    info.className = "transaction-info";

    const title = document.createElement("strong");
    title.textContent = item.description;

    const details = document.createElement("small");
    details.textContent = `${item.category} · ${formatDate(item.date)}`;
    info.append(title, details);

    const right = document.createElement("div");
    right.className = "transaction-right";

    const amount = document.createElement("div");
    amount.className = `transaction-amount ${item.type}`;
    amount.textContent = `${item.type === "income" ? "+" : "−"}${formatCurrency(item.amount)}`;

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "Delete";
    deleteButton.setAttribute("aria-label", `Delete ${item.description}`);
    deleteButton.addEventListener("click", () => deleteTransaction(item.id));

    right.append(amount, deleteButton);
    row.append(symbol, info, right);
    transactionList.appendChild(row);
  });
}

function refreshApp() {
  updateSummary();
  renderTransactions();
}

function deleteTransaction(id) {
  transactions = transactions.filter((item) => item.id !== id);
  saveTransactions();
  refreshApp();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  formError.textContent = "";

  const description = descriptionInput.value.trim();
  const amount = Number(amountInput.value);
  const type = typeInput.value;
  const category = categoryInput.value;
  const date = dateInput.value;

  if (!description || !amountInput.value || !category || !date) {
    formError.textContent = "Please complete every field.";
    return;
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    formError.textContent = "Amount must be a number greater than zero.";
    amountInput.focus();
    return;
  }

  if (type !== "income" && type !== "expense") {
    formError.textContent = "Please choose a valid transaction type.";
    return;
  }

  transactions.push({
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    description,
    amount: Math.round(amount * 100) / 100,
    type,
    category,
    date
  });

  saveTransactions();
  form.reset();
  dateInput.value = new Date().toISOString().slice(0, 10);
  typeInput.value = "income";
  formError.textContent = "";
  refreshApp();
  descriptionInput.focus();
});

searchInput.addEventListener("input", renderTransactions);
filterType.addEventListener("change", renderTransactions);

const themeToggle = document.getElementById("themeToggle");
function applyTheme(isDark) {
  document.body.classList.toggle("dark", isDark);
  themeToggle.textContent = isDark ? "☀" : "☾";
  themeToggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
}
themeToggle.addEventListener("click", () => {
  const isDark = !document.body.classList.contains("dark");
  localStorage.setItem(THEME_KEY, String(isDark));
  applyTheme(isDark);
});

document.getElementById("todayLabel").textContent = new Date().toLocaleDateString("en-IN", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric"
});
dateInput.value = new Date().toISOString().slice(0, 10);
applyTheme(localStorage.getItem(THEME_KEY) === "true");
refreshApp();
