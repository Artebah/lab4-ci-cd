const form = document.querySelector("#editor");
const mode = document.querySelector("#mode");
const status = document.querySelector("#status");
const list = document.querySelector("#items");
const cancel = document.querySelector("#cancel");
const fields = form.elements;
let editing = null;

async function request(path = "", options = {}) {
  const response = await fetch("/api/items" + path, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Помилка запиту");
  return data;
}

function reset() {
  editing = null;
  form.reset();
  mode.textContent = "Новий запис";
  cancel.hidden = true;
}

function action(label, handler) {
  const button = document.createElement("button");
  button.textContent = label;
  button.onclick = handler;
  return button;
}

async function refresh() {
  const items = await request();
  list.replaceChildren();
  if (!items.length) {
    const empty = document.createElement("li");
    empty.textContent = "Записів поки немає.";
    list.append(empty);
  }
  for (const item of items) {
    const row = document.createElement("li");
    const title = document.createElement("strong");
    const description = document.createElement("p");
    title.textContent = item.name;
    description.textContent = item.description;
    row.append(title, description, action("Редагувати", () => {
      editing = item.id;
      fields.name.value = item.name;
      fields.description.value = item.description;
      mode.textContent = "Редагування запису";
      cancel.hidden = false;
      fields.name.focus();
    }), action("Видалити", async () => {
      try {
        await request("/" + item.id, { method: "DELETE" });
        if (editing === item.id) reset();
        status.textContent = "Запис видалено.";
        await refresh();
      } catch (error) {
        status.textContent = error.message;
      }
    }));
    list.append(row);
  }
}

cancel.onclick = reset;
form.onsubmit = async event => {
  event.preventDefault();
  const submit = event.submitter;
  submit.disabled = true;
  try {
    await request(editing === null ? "" : "/" + editing, {
      method: editing === null ? "POST" : "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    status.textContent = editing === null ? "Запис додано." : "Зміни збережено.";
    reset();
    await refresh();
  } catch (error) {
    status.textContent = error.message;
  } finally {
    submit.disabled = false;
  }
};

refresh().catch(error => { status.textContent = error.message; });
