(() => {
    const shared = window.CafeShared;
    const icons = window.CafeIcons;

    shared.renderTopbar("menu");

    let editingId = null;

    const els = {
        formHeading: document.getElementById("formHeading"),
        menuListHeading: document.getElementById("menuListHeading"),
        cancelEditBtn: document.getElementById("cancelEditBtn"),
        crudStatus: document.getElementById("crudStatus"),
        form: document.getElementById("coffeeCrudForm"),
        coffeeNameInput: document.getElementById("coffeeNameInput"),
        moodSelectInput: document.getElementById("moodSelectInput"),
        tempSelectInput: document.getElementById("tempSelectInput"),
        sugarSelectInput: document.getElementById("sugarSelectInput"),
        priceInput: document.getElementById("priceInput"),
        notesInput: document.getElementById("notesInput"),
        submitCrudBtn: document.getElementById("submitCrudBtn"),
        searchInputWrap: document.getElementById("searchInputWrap"),
        searchMenuInput: document.getElementById("searchMenuInput"),
        searchMenuBtn: document.getElementById("searchMenuBtn"),
        refreshMenuBtn: document.getElementById("refreshMenuBtn"),
        menuList: document.getElementById("menuList")
    };

    function decorateIcons() {
        els.formHeading.prepend(icons.create("plus", 17));
        els.menuListHeading.prepend(icons.create("database", 17));
        els.submitCrudBtn.prepend(icons.create("check", 16));
        els.refreshMenuBtn.prepend(icons.create("refresh", 14));
        els.searchInputWrap.prepend(icons.create("search", 15));
    }

    function showStatus(message, isError = false) {
        els.crudStatus.textContent = message;
        els.crudStatus.classList.toggle("error", isError);
        els.crudStatus.classList.remove("hidden");
    }

    function clearStatus() {
        els.crudStatus.classList.add("hidden");
    }

    async function readErrorMessage(response) {
        const raw = await response.text();
        try {
            const parsed = JSON.parse(raw);
            return parsed.error || parsed.message || `HTTP ${response.status}`;
        } catch {
            return raw || `HTTP ${response.status}`;
        }
    }

    async function loadCoffees(query = "") {
        const url = query
            ? `/api/coffees?search=${encodeURIComponent(query)}`
            : "/api/coffees";
        try {
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(await readErrorMessage(response));
            }
            const items = await response.json();
            renderList(items);
        } catch (err) {
            showStatus(`Unable to load database records: ${err.message}`, true);
        }
    }

    function renderList(items) {
        els.menuList.replaceChildren();
        if (!items || items.length === 0) {
            const empty = document.createElement("p");
            empty.className = "empty-state";
            empty.textContent = "No custom coffees stored in database yet.";
            els.menuList.appendChild(empty);
            return;
        }

        items.forEach(item => {
            const row = document.createElement("div");
            row.className = "menu-row";

            const main = document.createElement("div");
            main.className = "menu-row-main";

            const iconBadge = document.createElement("span");
            iconBadge.className = "icon-badge";
            iconBadge.appendChild(icons.create(item.mood || "coffee", 16));

            const details = document.createElement("div");
            const title = document.createElement("div");
            title.className = "menu-row-title";
            title.textContent = item.coffeeName;

            const meta = document.createElement("div");
            meta.className = "menu-row-meta";
            meta.textContent = `By ${item.customerNickname} • ${item.mood} • ${item.temperature} • ${item.sugarLevel}`;

            details.append(title, meta);
            if (item.notes) {
                const notes = document.createElement("div");
                notes.className = "menu-row-notes";
                notes.textContent = item.notes;
                details.appendChild(notes);
            }

            main.append(iconBadge, details);

            const actions = document.createElement("div");
            actions.className = "menu-row-actions";

            const priceTag = document.createElement("span");
            priceTag.className = "price-tag";
            priceTag.textContent = `INR ${item.priceInr}`;

            const editBtn = document.createElement("button");
            editBtn.type = "button";
            editBtn.className = "btn-outline";
            editBtn.append(icons.create("edit", 14), document.createTextNode(" Edit"));
            editBtn.addEventListener("click", () => startEdit(item));

            const deleteBtn = document.createElement("button");
            deleteBtn.type = "button";
            deleteBtn.className = "btn-danger-outline";
            deleteBtn.append(icons.create("trash", 14), document.createTextNode(" Delete"));
            deleteBtn.addEventListener("click", () => deleteCoffee(item.id, item.coffeeName));

            actions.append(priceTag, editBtn, deleteBtn);
            row.append(main, actions);
            els.menuList.appendChild(row);
        });
    }

    function startEdit(item) {
        editingId = item.id;
        els.coffeeNameInput.value = item.coffeeName;
        els.moodSelectInput.value = item.mood;
        els.tempSelectInput.value = item.temperature;
        els.sugarSelectInput.value = item.sugarLevel;
        els.priceInput.value = item.priceInr;
        els.notesInput.value = item.notes || "";

        els.formHeading.replaceChildren(icons.create("edit", 17), document.createTextNode(` Edit #${item.id}`));
        els.submitCrudBtn.replaceChildren(icons.create("check", 16), document.createTextNode(" Update Record"));
        els.cancelEditBtn.classList.remove("hidden");
        clearStatus();
        els.coffeeNameInput.focus();
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function resetForm() {
        editingId = null;
        els.form.reset();
        els.priceInput.value = "180";
        els.sugarSelectInput.value = "Regular";
        els.formHeading.replaceChildren(icons.create("plus", 17), document.createTextNode(" Create Custom Coffee"));
        els.submitCrudBtn.replaceChildren(icons.create("check", 16), document.createTextNode(" Save to Database"));
        els.cancelEditBtn.classList.add("hidden");
    }

    async function submitForm(event) {
        event.preventDefault();
        clearStatus();
        els.submitCrudBtn.disabled = true;

        const nickname = await shared.ensureUniqueNickname();
        const payload = {
            coffeeName: els.coffeeNameInput.value.trim(),
            customerNickname: nickname,
            mood: els.moodSelectInput.value,
            temperature: els.tempSelectInput.value,
            sugarLevel: els.sugarSelectInput.value,
            priceInr: Number(els.priceInput.value) || 180,
            notes: els.notesInput.value.trim()
        };

        const isUpdate = editingId !== null;
        const url = isUpdate ? `/api/coffees/${editingId}` : "/api/coffees";
        const method = isUpdate ? "PUT" : "POST";

        try {
            const response = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            if (!response.ok) {
                throw new Error(await readErrorMessage(response));
            }
            const saved = await response.json();
            resetForm();
            showStatus(
                isUpdate
                    ? `Updated "${saved.coffeeName}" in database.`
                    : `Saved "${saved.coffeeName}" to database.`
            );
            await loadCoffees(els.searchMenuInput.value.trim());
        } catch (err) {
            showStatus(`Save failed: ${err.message}`, true);
        } finally {
            els.submitCrudBtn.disabled = false;
        }
    }

    async function deleteCoffee(id, name) {
        clearStatus();
        try {
            const response = await fetch(`/api/coffees/${id}`, { method: "DELETE" });
            if (!response.ok) {
                throw new Error(await readErrorMessage(response));
            }
            if (editingId === id) {
                resetForm();
            }
            showStatus(`Deleted "${name}" from database.`);
            await loadCoffees(els.searchMenuInput.value.trim());
        } catch (err) {
            showStatus(`Delete failed: ${err.message}`, true);
        }
    }

    els.form.addEventListener("submit", submitForm);
    els.cancelEditBtn.addEventListener("click", resetForm);
    els.refreshMenuBtn.addEventListener("click", () => loadCoffees(els.searchMenuInput.value.trim()));
    els.searchMenuBtn.addEventListener("click", () => loadCoffees(els.searchMenuInput.value.trim()));
    els.searchMenuInput.addEventListener("keydown", e => {
        if (e.key === "Enter") {
            e.preventDefault();
            loadCoffees(els.searchMenuInput.value.trim());
        }
    });

    decorateIcons();
    loadCoffees();
})();
