const STORAGE_KEY = "todo-list-items";
const THEME_STORAGE_KEY = "todo-list-theme";
const themeToggle = document.querySelector("#theme-toggle");
const themeColor = document.querySelector('meta[name="theme-color"]');
const filterButtons = document.querySelectorAll(".filter-button");
const colorSchemePreference = window.matchMedia("(prefers-color-scheme: dark)");

const form = document.querySelector("#todo-form");
const input = document.querySelector("#todo-input");
const list = document.querySelector("#todo-list");
const emptyState = document.querySelector("#empty-state");
const remainingCount = document.querySelector("#remaining-count");
const storageMessage = document.querySelector("#storage-message");

// 只接受格式正確的待辦資料，避免損壞的儲存內容影響清單。
function loadTodos() {
  try {
    const savedItems = localStorage.getItem(STORAGE_KEY);
    if (savedItems === null) return [];

    const parsedItems = JSON.parse(savedItems);
    if (!Array.isArray(parsedItems)) throw new TypeError("待辦資料格式錯誤");

    const hasValidItems = parsedItems.every(
      (item) =>
        item &&
        typeof item.id === "string" &&
        typeof item.text === "string" &&
        typeof item.completed === "boolean",
    );
    if (!hasValidItems) throw new TypeError("待辦資料內容錯誤");

    return parsedItems;
  } catch (error) {
    console.error("無法讀取待辦清單：", error);
    storageMessage.textContent = "無法讀取已儲存的清單，請確認瀏覽器儲存空間可用。";
    return [];
  }
}

let todos = loadTodos();
let activeFilter = "all";
let manuallySelectedTheme = false;

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeColor.content = getComputedStyle(document.documentElement).getPropertyValue("--color-page").trim();
  themeToggle.textContent = theme === "dark" ? "☀️ Light mode" : "🌙 Dark mode";
  themeToggle.setAttribute("aria-pressed", String(theme === "dark"));
}

try {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  if (savedTheme === "light" || savedTheme === "dark") {
    manuallySelectedTheme = true;
    setTheme(savedTheme);
  } else {
    setTheme(colorSchemePreference.matches ? "dark" : "light");
  }
} catch (error) {
  console.error("無法讀取主題設定：", error);
  storageMessage.textContent = "無法讀取主題設定，將依照系統外觀顯示。";
  setTheme(colorSchemePreference.matches ? "dark" : "light");
}

// 儲存失敗時保留目前畫面，並明確提示使用者。
function saveTodos() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    storageMessage.textContent = "";
  } catch (error) {
    console.error("無法儲存待辦清單：", error);
    storageMessage.textContent = "清單無法儲存到此瀏覽器，重新整理後可能會遺失。";
  }
}

function renderTodos() {
  list.replaceChildren();

  const visibleTodos = todos.filter((todo) => {
    if (activeFilter === "active") return !todo.completed;
    if (activeFilter === "completed") return todo.completed;
    return true;
  });

  visibleTodos.forEach((todo) => {
    const item = document.createElement("li");
    item.className = "todo-item";
    if (todo.completed) item.classList.add("is-complete");

    const checkbox = document.createElement("input");
    checkbox.className = "todo-checkbox";
    checkbox.type = "checkbox";
    checkbox.checked = todo.completed;
    checkbox.setAttribute("aria-label", `標記「${todo.text}」為${todo.completed ? "未完成" : "已完成"}`);
    checkbox.addEventListener("change", () => {
      todo.completed = checkbox.checked;
      saveTodos();
      renderTodos();
    });

    const text = document.createElement("span");
    text.className = "todo-text";
    text.textContent = todo.text;

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "刪除";
    deleteButton.setAttribute("aria-label", `刪除「${todo.text}」`);
    deleteButton.addEventListener("click", () => {
      todos = todos.filter((itemToKeep) => itemToKeep.id !== todo.id);
      saveTodos();
      renderTodos();
    });

    item.append(checkbox, text, deleteButton);
    list.append(item);
  });

  const remaining = todos.filter((todo) => !todo.completed).length;
  remainingCount.textContent = `Remaining: ${remaining}`;
  emptyState.hidden = visibleTodos.length > 0;
  if (activeFilter === "active") {
    emptyState.textContent = "目前沒有未完成的待辦事項。";
  } else if (activeFilter === "completed") {
    emptyState.textContent = "目前沒有已完成的待辦事項。";
  } else {
    emptyState.textContent = "目前還沒有待辦事項，新增一件開始吧！";
  }
}

themeToggle.addEventListener("click", () => {
  const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(theme);
  manuallySelectedTheme = true;

  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch (error) {
    console.error("無法儲存主題設定：", error);
    storageMessage.textContent = "主題設定無法儲存到此瀏覽器，重新整理後可能會依照系統外觀顯示。";
  }
});

colorSchemePreference.addEventListener("change", (event) => {
  if (!manuallySelectedTheme) setTheme(event.matches ? "dark" : "light");
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach((filterButton) => {
      const selected = filterButton === button;
      filterButton.classList.toggle("is-selected", selected);
      filterButton.setAttribute("aria-pressed", String(selected));
    });
    renderTodos();
  });
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;

  todos.push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    text,
    completed: false,
  });

  saveTodos();
  renderTodos();
  form.reset();
  input.focus();
});

renderTodos();
