const STORAGE_KEY = "todo-list-items";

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

  todos.forEach((todo) => {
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
  emptyState.hidden = todos.length > 0;
}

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
