const STORAGE_KEY = "todo-list-items";
const form = document.querySelector("#todo-form");
const input = document.querySelector("#todo-input");
const list = document.querySelector("#todo-list");
const remainingCount = document.querySelector("#remaining-count");
const storageMessage = document.querySelector("#storage-message");
const themeToggle = document.querySelector("#theme-toggle");
const themeIcon = document.querySelector("#theme-icon");
const themeLabel = document.querySelector("#theme-label");
const filterGroup = document.querySelector("#filter-group");
const THEME_STORAGE_KEY = "todo-list-theme";
const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");

let todoStorageError = "";
let themeStorageError = "";
let todos = loadTodos();
let activeFilter = "all";
let savedTheme = loadSavedTheme();
let isDarkMode = savedTheme ? savedTheme === "dark" : systemTheme.matches;

applyTheme();

function loadTodos() {
  try {
    const savedTodos = localStorage.getItem(STORAGE_KEY);
    if (savedTodos === null) {
      return [];
    }

    const parsedTodos = JSON.parse(savedTodos);
    if (
      !Array.isArray(parsedTodos) ||
      !parsedTodos.every(
        (todo) =>
          todo &&
          typeof todo.id === "string" &&
          typeof todo.text === "string" &&
          typeof todo.completed === "boolean",
      )
    ) {
      throw new TypeError("儲存的待辦資料格式不正確。");
    }

    return parsedTodos;
  } catch (error) {
    console.error("無法讀取待辦清單資料：", error);
    todoStorageError = "無法讀取已儲存的待辦事項，請檢查瀏覽器資料。";
    updateStorageMessage();
    return [];
  }
}

function loadSavedTheme() {
  try {
    const theme = localStorage.getItem(THEME_STORAGE_KEY);
    return theme === "light" || theme === "dark" ? theme : null;
  } catch (error) {
    console.error("無法讀取深色模式設定：", error);
    themeStorageError = "無法讀取深色模式設定，請檢查瀏覽器資料。";
    updateStorageMessage();
    return null;
  }
}

function updateStorageMessage() {
  storageMessage.textContent = todoStorageError || themeStorageError;
}

function saveTodos() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    todoStorageError = "";
  } catch (error) {
    console.error("無法儲存待辦清單資料：", error);
    todoStorageError = "儲存失敗，請確認瀏覽器允許使用本機儲存空間。";
  }

  updateStorageMessage();
}

function applyTheme() {
  document.documentElement.dataset.theme = isDarkMode ? "dark" : "light";
  themeIcon.textContent = isDarkMode ? "☀️" : "🌙";
  themeLabel.textContent = isDarkMode ? "淺色模式" : "深色模式";
  themeToggle.setAttribute(
    "aria-label",
    isDarkMode ? "切換至淺色模式" : "切換至深色模式",
  );
}

function renderTodos() {
  list.replaceChildren();

  const visibleTodos = todos.filter((todo) => {
    if (activeFilter === "active") {
      return !todo.completed;
    }

    if (activeFilter === "completed") {
      return todo.completed;
    }

    return true;
  });

  if (todos.length === 0) {
    list.dataset.emptyMessage = "還沒有任何待辦事項,新增一個吧!";
  } else if (activeFilter === "active" && visibleTodos.length === 0) {
    list.dataset.emptyMessage = "目前沒有未完成的待辦事項。";
  } else if (activeFilter === "completed" && visibleTodos.length === 0) {
    list.dataset.emptyMessage = "目前沒有已完成的待辦事項。";
  } else {
    list.dataset.emptyMessage = "";
  }

  for (const todo of visibleTodos) {
    const item = document.createElement("li");
    item.className = "todo-item";
    item.dataset.id = todo.id;

    const checkbox = document.createElement("input");
    checkbox.className = "todo-checkbox";
    checkbox.type = "checkbox";
    checkbox.checked = todo.completed;
    checkbox.setAttribute("aria-label", `標記「${todo.text}」為完成`);

    const text = document.createElement("span");
    text.className = "todo-text";
    text.textContent = todo.text;

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "刪除";
    deleteButton.setAttribute("aria-label", `刪除「${todo.text}」`);

    if (todo.completed) {
      item.classList.add("is-completed");
    }

    item.append(checkbox, text, deleteButton);
    list.append(item);
  }

  const remaining = todos.filter((todo) => !todo.completed).length;
  remainingCount.textContent = `未完成:${remaining} 項`;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = input.value.trim();

  if (!text) {
    input.value = "";
    return;
  }

  todos.push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    text,
    completed: false,
  });
  saveTodos();
  renderTodos();
  input.value = "";
  input.focus();
});

themeToggle.addEventListener("click", () => {
  isDarkMode = !isDarkMode;
  savedTheme = isDarkMode ? "dark" : "light";
  applyTheme();

  try {
    localStorage.setItem(THEME_STORAGE_KEY, isDarkMode ? "dark" : "light");
    themeStorageError = "";
  } catch (error) {
    console.error("無法儲存深色模式設定：", error);
    themeStorageError = "深色模式設定儲存失敗，重新整理後可能會還原。";
  }

  updateStorageMessage();
});

systemTheme.addEventListener("change", (event) => {
  if (savedTheme !== null) {
    return;
  }

  isDarkMode = event.matches;
  applyTheme();
});

filterGroup.addEventListener("click", (event) => {
  if (!(event.target instanceof HTMLButtonElement)) {
    return;
  }

  activeFilter = event.target.dataset.filter;
  for (const button of filterGroup.querySelectorAll(".filter-button")) {
    const isSelected = button.dataset.filter === activeFilter;
    button.classList.toggle("is-selected", isSelected);
    button.setAttribute("aria-pressed", String(isSelected));
  }

  renderTodos();
});

list.addEventListener("change", (event) => {
  if (
    !(event.target instanceof HTMLInputElement) ||
    event.target.type !== "checkbox"
  ) {
    return;
  }

  const item = event.target.closest(".todo-item");
  const todo = todos.find((entry) => entry.id === item?.dataset.id);
  if (!todo) {
    return;
  }

  todo.completed = event.target.checked;
  saveTodos();
  renderTodos();
});

list.addEventListener("click", (event) => {
  if (!(event.target instanceof HTMLButtonElement)) {
    return;
  }

  const item = event.target.closest(".todo-item");
  if (!item) {
    return;
  }

  todos = todos.filter((todo) => todo.id !== item.dataset.id);
  saveTodos();
  renderTodos();
});

renderTodos();
