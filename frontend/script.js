
// ==========================================
// FOUNDLY - FRONTEND / BACKEND INTEGRATION
// ==========================================

const API_BASE_URL = "https://event-lost-and-found-system-1.onrender.com/api";
const TOKEN_KEY = "foundly_token";

let currentUser = null;
let activeConversation = null;
let toastTimer = null;

// ==========================================
// API CONNECTION
// ==========================================

async function apiRequest(endpoint, options = {}) {
    const headers = { ...(options.headers || {}) };
    const token = localStorage.getItem(TOKEN_KEY);

    if (options.body && !(options.body instanceof FormData)) {
        headers["Content-Type"] = "application/json";
    }

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    let response;

    try {
        response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers
        });
    } catch (error) {
        throw new Error(
            "Cannot reach the backend. Make sure the Node.js server is running on port 3000."
        );
    }

    const contentType = response.headers.get("content-type") || "";

    const data = contentType.includes("application/json")
        ? await response.json()
        : { message: await response.text() };

    if (!response.ok) {
        throw new Error(data.message || `Request failed (${response.status}).`);
    }

    return data;
}

const apiGet = (endpoint) => apiRequest(endpoint);

const apiPost = (endpoint, body) =>
    apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify(body)
    });

const apiPatch = (endpoint, body) =>
    apiRequest(endpoint, {
        method: "PATCH",
        body: JSON.stringify(body)
    });

// ==========================================
// TOKEN MANAGEMENT
// ==========================================

function saveToken(token) {
    localStorage.setItem(TOKEN_KEY, token);
}

function removeToken() {
    localStorage.removeItem(TOKEN_KEY);
}

function getToken() {
    return localStorage.getItem(TOKEN_KEY);
}

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function showToast(message, isError = false) {
    const toast = document.getElementById("toast");

    if (!toast) return;

    toast.textContent = message;
    toast.classList.toggle("toast-error", isError);
    toast.classList.remove("hidden");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.add("hidden");
    }, 4000);
}

function setFormMessage(id, message, isError = false) {
    const el = document.getElementById(id);

    if (!el) return;

    el.textContent = message;
    el.classList.toggle("error", isError);
}

// ==========================================
// MODAL MANAGEMENT
// ==========================================

function openModal(id) {
    const modal = document.getElementById(id);

    if (modal) {
        modal.classList.remove("hidden");
        document.body.classList.add("modal-open");
    }
}

function closeModal(id) {
    const modal = document.getElementById(id);

    if (modal) {
        modal.classList.add("hidden");
    }

    if (![...document.querySelectorAll(".modal")]
        .some((m) => !m.classList.contains("hidden"))) {

        document.body.classList.remove("modal-open");
    }
}

function closeAllModals() {
    document.querySelectorAll(".modal").forEach((modal) => {
        modal.classList.add("hidden");
    });

    document.body.classList.remove("modal-open");
}

// ==========================================
// AUTHENTICATION
// ==========================================

function openAuthModal(mode = "login") {
    if (getToken() && currentUser) {
        openDashboard();
        return;
    }

    switchAuthMode(mode);

    setFormMessage("auth-message", "");

    document.getElementById("login-form").reset();
    document.getElementById("register-form").reset();

    openModal("auth-modal");
}

function switchAuthMode(mode) {
    const isRegister = mode === "register";

    document.getElementById("login-form")
        .classList.toggle("hidden", isRegister);

    document.getElementById("register-form")
        .classList.toggle("hidden", !isRegister);

    document.getElementById("auth-title").textContent =
        isRegister ? "Join the community." : "Welcome back.";

    document.getElementById("auth-subtitle").textContent =
        isRegister
            ? "Create your FOUNDLY account to report and reconnect."
            : "Log in to continue to your account.";

    setFormMessage("auth-message", "");
}

window.openAuthModal = openAuthModal;
window.switchAuthMode = switchAuthMode;
window.closeModal = closeModal;

// ==========================================
// NAVIGATION
// ==========================================

function updateNavigation() {
    const navActions = document.getElementById("nav-actions");
    const userActions = document.getElementById("user-actions");
    const welcome = document.getElementById("welcome-user");

    if (currentUser) {
        navActions?.classList.add("hidden");
        userActions?.classList.remove("hidden");

        if (welcome) {
            welcome.textContent =
                `Hi, ${currentUser.name.split(" ")[0]}`;
        }

    } else {
        navActions?.classList.remove("hidden");
        userActions?.classList.add("hidden");
    }
}

// Restore login after page refresh
async function restoreSession() {
    if (!getToken()) {
        updateNavigation();
        return;
    }

    try {
        const data = await apiGet("/auth/me");
        currentUser = data.user;

    } catch (error) {
        removeToken();
        currentUser = null;

        console.warn(
            "Saved session could not be restored:",
            error.message
        );
    }

    updateNavigation();
}

// Login and registration submission
async function handleAuthSubmit(event, mode) {
    event.preventDefault();

    const form = event.currentTarget;

    const button = form.querySelector(
        'button[type="submit"]'
    );

    const formData = new FormData(form);

    const payload = Object.fromEntries(formData.entries());

    button.disabled = true;

    setFormMessage(
        "auth-message",
        mode === "register"
            ? "Creating your account..."
            : "Logging in..."
    );

    try {
        const data = await apiPost(`/auth/${mode}`, payload);

        saveToken(data.token);

        currentUser = data.user;

        updateNavigation();

        closeModal("auth-modal");

        form.reset();

        showToast(
            data.message ||
            (mode === "register"
                ? "Account created."
                : "Logged in.")
        );

        await loadItems();

    } catch (error) {
        setFormMessage(
            "auth-message",
            error.message,
            true
        );

    } finally {
        button.disabled = false;
    }
}

// Logout
function logout() {
    removeToken();

    currentUser = null;

    updateNavigation();

    closeAllModals();

    showToast("You have been logged out.");

    loadItems();
}

window.logout = logout;

// Check whether login is required
function requireLogin() {
    if (currentUser && getToken()) {
        return true;
    }

    openAuthModal("login");

    setFormMessage(
        "auth-message",
        "Please log in to use this feature."
    );

    return false;
}

// ==========================================
// MOBILE MENU
// ==========================================

function toggleMenu() {
    document.querySelector(".nav-links")
        ?.classList.toggle("show");
}

window.toggleMenu = toggleMenu;

// ==========================================
// ITEM DISPLAY
// ==========================================

function categoryEmoji(category) {
    const map = {
        electronics: "🎧",
        accessories: "⌚",
        clothing: "👕",
        books: "📚",
        bags: "🎒",
        documents: "📄",
        personal: "🎒"
    };

    return map[String(category || "").toLowerCase()] || "📦";
}

// Display items from database
function displayItems(items) {
    const container =
        document.getElementById("items-container");

    const message =
        document.getElementById("items-message");

    if (!container || !message) return;

    container.innerHTML = "";

    if (!items || items.length === 0) {
        message.textContent =
            "No matching reports yet. Be the first to report an item.";

        return;
    }

    message.textContent =
        `${items.length} report${items.length === 1 ? "" : "s"} found.`;

    items.forEach((item) => {

        const isLost = item.type === "lost";

        const reporterId =
            item.reporter?._id || item.reporter;

        const isOwn = currentUser &&
            reporterId &&
            String(reporterId) ===
            String(currentUser._id || currentUser.id);

        const card = document.createElement("article");

        card.className = "explore-card";

        const imageBlock = item.image
            ? `
                <img
                    class="item-photo"
                    src="${escapeHTML(item.image)}"
                    alt="${escapeHTML(item.title)}"
                    loading="lazy"
                    onerror="this.style.display='none'"
                >
            `
            : `
                <span class="product-emoji">
                    ${categoryEmoji(item.category)}
                </span>
            `;

        card.innerHTML = `
            <div class="product-art ${isLost ? "art-headphones" : "art-watch"}">

                <span class="art-label">
                    ${escapeHTML(item.category)}
                </span>

                ${imageBlock}

            </div>

            <div class="product-details">

                <span class="status ${isLost ? "lost-status" : "found-status"}">
                    ● ${isLost ? "LOST ITEM" : "FOUND ITEM"}
                </span>

                <h3>${escapeHTML(item.title)}</h3>

                <p>📍 ${escapeHTML(item.location)}</p>

                <p class="item-description">
                    ${escapeHTML(item.description)}
                </p>

                <p class="product-date">
                    ${item.date ? new Date(item.date).toLocaleDateString() : ""}
                    · ${escapeHTML(item.status || "open")}
                </p>

                ${item.reporter?.name
                    ? `<p class="reporter-name">
                        Reported by ${escapeHTML(item.reporter.name)}
                       </p>`
                    : ""}

                ${!isLost && !isOwn && item.status === "open"
                    ? `
                        <button
                            class="primary-btn card-action"
                            type="button"
                            data-claim-item="${escapeHTML(item._id)}">
                            Submit a claim
                        </button>
                    `
                    : ""}

                ${isOwn
                    ? `<span class="own-item-label">Your report</span>`
                    : ""}

            </div>
        `;

        container.appendChild(card);
    });
}

// Load items from backend
async function loadItems() {
    const message =
        document.getElementById("items-message");

    const params = new URLSearchParams();

    const search =
        document.getElementById("item-search")?.value.trim();

    const type =
        document.getElementById("item-type-filter")?.value;

    const category =
        document.getElementById("item-category-filter")?.value;

    if (search) params.set("search", search);

    if (type) params.set("type", type);

    if (category) params.set("category", category);

    if (message) {
        message.textContent = "Loading community reports...";
    }

    try {
        const data = await apiGet(
            `/items${params.toString() ? `?${params}` : ""}`
        );

        displayItems(data.items || []);

    } catch (error) {
        if (message) {
            message.textContent = error.message;
        }

        console.error("Could not load items:", error);
    }
}

// ==========================================
// REPORT LOST OR FOUND ITEM
// ==========================================

function openItemModal(type) {
    if (!requireLogin()) return;

    const form =
        document.getElementById("item-form");

    form.reset();

    document.getElementById("item-form-type").value = type;

    document.getElementById("item-modal-title").textContent =
        type === "lost"
            ? "Report a lost item"
            : "Report a found item";

    setFormMessage("item-message", "");

    openModal("item-modal");
}

window.openItemModal = openItemModal;

// Submit item report
async function submitItem(event) {
    event.preventDefault();

    if (!requireLogin()) return;

    const form = event.currentTarget;

    const button =
        form.querySelector('button[type="submit"]');

    const payload =
        Object.fromEntries(new FormData(form).entries());

    if (!payload.image) {
        delete payload.image;
    }

    button.disabled = true;

    setFormMessage(
        "item-message",
        "Submitting your report..."
    );

    try {
        const data = await apiPost("/items", payload);

        closeModal("item-modal");

        showToast(
            data.message || "Item report submitted."
        );

        await loadItems();

    } catch (error) {
        setFormMessage(
            "item-message",
            error.message,
            true
        );

    } finally {
        button.disabled = false;
    }
}

// ==========================================
// CLAIM MANAGEMENT
// ==========================================

function openClaimModal(itemId) {
    if (!requireLogin()) return;

    const form =
        document.getElementById("claim-form");

    form.reset();

    form.elements.itemId.value = itemId;

    setFormMessage("claim-message", "");

    openModal("claim-modal");
}

// Submit claim
async function submitClaim(event) {
    event.preventDefault();

    const form = event.currentTarget;

    const button =
        form.querySelector('button[type="submit"]');

    const itemId = form.elements.itemId.value;

    button.disabled = true;

    setFormMessage(
        "claim-message",
        "Submitting your claim..."
    );

    try {
        const data = await apiPost(
            `/claims/${encodeURIComponent(itemId)}`,
            {
                description: form.elements.description.value
            }
        );

        closeModal("claim-modal");

        showToast(
            data.message || "Claim submitted."
        );

        await loadItems();

    } catch (error) {
        setFormMessage(
            "claim-message",
            error.message,
            true
        );

    } finally {
        button.disabled = false;
    }
}

// ==========================================
// DASHBOARD CLAIM ROWS
// ==========================================

function claimRow(claim, received = false) {

    const item = claim.item || {};

    const other = received
        ? claim.claimant
        : claim.owner;

    const otherId = other?._id || other;

    const itemId = item._id || claim.item;

    const status = escapeHTML(claim.status);

    const buttons =
        received && claim.status === "pending"

            ? `
                <button
                    class="small-action approve"
                    data-claim-status="approved"
                    data-claim-id="${escapeHTML(claim._id)}">
                    Approve
                </button>

                <button
                    class="small-action reject"
                    data-claim-status="rejected"
                    data-claim-id="${escapeHTML(claim._id)}">
                    Reject
                </button>
            `

            : (!received && claim.status === "pending"

                ? `
                    <button
                        class="small-action reject"
                        data-claim-status="cancelled"
                        data-claim-id="${escapeHTML(claim._id)}">
                        Cancel
                    </button>
                `

                : "");

    const messageButton = otherId && itemId
        ? `
            <button
                class="small-action"
                data-message-item="${escapeHTML(itemId)}"
                data-message-user="${escapeHTML(otherId)}"
                data-message-claim="${escapeHTML(claim._id)}">

                Message ${received ? "claimant" : "owner"}

            </button>
        `
        : "";

    return `
        <article class="dashboard-row">

            <div>

                <strong>
                    ${escapeHTML(item.title || "Item")}
                </strong>

                <p>
                    ${received ? "Claim from" : "Owner"}:
                    ${escapeHTML(other?.name || "User")}
                    ·
                    <span class="claim-status">${status}</span>
                </p>

                <p>
                    ${escapeHTML(claim.description)}
                </p>

            </div>

            <div class="row-actions">
                ${buttons}
                ${messageButton}
            </div>

        </article>
    `;
}

// ==========================================
// USER DASHBOARD
// ==========================================

async function loadDashboard() {

    const myClaimsEl =
        document.getElementById("my-claims");

    const receivedEl =
        document.getElementById("received-claims");

    document.getElementById("dashboard-user").textContent =
        `${currentUser.name} · ${currentUser.email}`;

    myClaimsEl.textContent = "Loading...";

    receivedEl.textContent = "Loading...";

    try {

        const [mine, received] = await Promise.all([
            apiGet("/claims/my"),
            apiGet("/claims/received")
        ]);

        myClaimsEl.innerHTML = mine.claims?.length

            ? mine.claims
                .map((c) => claimRow(c, false))
                .join("")

            : `
                <p class="empty-state">
                    You have not submitted any claims.
                </p>
            `;

        receivedEl.innerHTML = received.claims?.length

            ? received.claims
                .map((c) => claimRow(c, true))
                .join("")

            : `
                <p class="empty-state">
                    No one has claimed your found items yet.
                </p>
            `;

    } catch (error) {

        myClaimsEl.textContent = error.message;

        receivedEl.textContent = error.message;
    }

    // Admin statistics
    const stats =
        document.getElementById("admin-stats");

    if (currentUser.role === "admin") {

        try {

            const data = await apiGet("/admin/stats");

            const s = data.statistics;

            stats.innerHTML = Object.entries(s).map(
                ([key, value]) => `
                    <div class="stat-card">
                        <strong>${Number(value)}</strong>
                        <span>
                            ${escapeHTML(
                                key.replace(/([A-Z])/g, " $1")
                            )}
                        </span>
                    </div>
                `
            ).join("");

            stats.classList.remove("hidden");

        } catch (error) {

            stats.innerHTML =
                `<p>${escapeHTML(error.message)}</p>`;

            stats.classList.remove("hidden");
        }

    } else {

        stats.classList.add("hidden");

        stats.innerHTML = "";
    }
}

async function openDashboard() {

    if (!requireLogin()) return;

    openModal("dashboard-modal");

    await loadDashboard();
}

window.openDashboard = openDashboard;

// Update claim status
async function updateClaimStatus(claimId, status) {

    try {

        const data = await apiPatch(
            `/claims/${encodeURIComponent(claimId)}`,
            { status }
        );

        showToast(
            data.message || `Claim ${status}.`
        );

        await loadDashboard();

        await loadItems();

    } catch (error) {

        showToast(error.message, true);
    }
}

// ==========================================
// MESSAGING
// ==========================================

async function openConversation(
    itemId,
    otherUserId,
    claimId
) {

    if (!requireLogin()) return;

    activeConversation = {
        itemId,
        otherUserId,
        claimId
    };

    const form =
        document.getElementById("message-form");

    form.elements.itemId.value = itemId;

    form.elements.receiverId.value = otherUserId;

    form.elements.claimId.value = claimId;

    document.getElementById("conversation").innerHTML =
        '<p class="empty-state">Loading conversation...</p>';

    setFormMessage("message-status", "");

    openModal("message-modal");

    await loadConversation();
}

// Load conversation
async function loadConversation() {

    if (!activeConversation) return;

    const { itemId, otherUserId } =
        activeConversation;

    const box =
        document.getElementById("conversation");

    try {

        const data = await apiGet(
            `/messages/item/${encodeURIComponent(itemId)}/${encodeURIComponent(otherUserId)}`
        );

        if (!data.messages?.length) {

            box.innerHTML = `
                <p class="empty-state">
                    No messages yet. Start the conversation below.
                </p>
            `;

            return;
        }

        box.innerHTML = data.messages.map((message) => {

            const senderId =
                message.sender?._id || message.sender;

            const mine =
                String(senderId) ===
                String(currentUser._id || currentUser.id);

            return `
                <div class="message-bubble ${mine ? "mine" : ""}">

                    <p>
                        ${escapeHTML(message.content)}
                    </p>

                    <small>
                        ${mine
                            ? "You"
                            : escapeHTML(message.sender?.name || "User")}
                        ·
                        ${new Date(message.createdAt).toLocaleString()}
                    </small>

                </div>
            `;

        }).join("");

        box.scrollTop = box.scrollHeight;

    } catch (error) {

        box.innerHTML = `
            <p class="form-message error">
                ${escapeHTML(error.message)}
            </p>
        `;
    }
}

// Send message
async function sendMessage(event) {

    event.preventDefault();

    if (!activeConversation) return;

    const form = event.currentTarget;

    const button =
        form.querySelector('button[type="submit"]');

    const payload =
        Object.fromEntries(new FormData(form).entries());

    button.disabled = true;

    try {

        const data = await apiPost(
            "/messages",
            payload
        );

        form.elements.content.value = "";

        setFormMessage(
            "message-status",
            data.message || "Message sent."
        );

        await loadConversation();

    } catch (error) {

        setFormMessage(
            "message-status",
            error.message,
            true
        );

    } finally {

        button.disabled = false;
    }
}

// ==========================================
// CLICK EVENT HANDLING
// ==========================================

document.addEventListener("click", (event) => {

    const claimButton =
        event.target.closest("[data-claim-item]");

    if (claimButton) {
        openClaimModal(claimButton.dataset.claimItem);
    }

    const statusButton =
        event.target.closest("[data-claim-status]");

    if (statusButton) {
        updateClaimStatus(
            statusButton.dataset.claimId,
            statusButton.dataset.claimStatus
        );
    }

    const messageButton =
        event.target.closest("[data-message-item]");

    if (messageButton) {

        openConversation(
            messageButton.dataset.messageItem,
            messageButton.dataset.messageUser,
            messageButton.dataset.messageClaim
        );
    }

    if (event.target.classList.contains("modal")) {
        closeModal(event.target.id);
    }
});

// Close dialogs with Escape
document.addEventListener("keydown", (event) => {

    if (event.key === "Escape") {
        closeAllModals();
    }

});

// ==========================================
// PAGE INITIALIZATION
// ==========================================

document.addEventListener("DOMContentLoaded", async () => {

    console.log(
        "FOUNDLY frontend is running successfully!"
    );

    // Form event listeners
    document.getElementById("login-form")
        .addEventListener("submit", (e) =>
            handleAuthSubmit(e, "login")
        );

    document.getElementById("register-form")
        .addEventListener("submit", (e) =>
            handleAuthSubmit(e, "register")
        );

    document.getElementById("item-form")
        .addEventListener("submit", submitItem);

    document.getElementById("claim-form")
        .addEventListener("submit", submitClaim);

    document.getElementById("message-form")
        .addEventListener("submit", sendMessage);

    // Search
    document.getElementById("item-search")
        .addEventListener("keydown", (e) => {

            if (e.key === "Enter") {

                e.preventDefault();

                loadItems();
            }
        });

    // Filters
    document.getElementById("item-type-filter")
        .addEventListener("change", loadItems);

    document.getElementById("item-category-filter")
        .addEventListener("change", loadItems);

    // Navigation links
    document.querySelectorAll(".nav-links a")
        .forEach((link) => {

            link.addEventListener("click", () => {

                document.querySelector(".nav-links")
                    ?.classList.remove("show");

            });
        });

    // Test backend connection
    try {

        const response = await fetch(
            `${API_BASE_URL}/test`
        );

        if (!response.ok) {
            throw new Error(`API returned ${response.status}`);
        }

        const data = await response.json();

        console.log("Backend connection successful!");

        console.log(data.message);

    } catch (error) {

        console.warn(
            "Backend connection check failed:",
            error.message
        );
    }

    // Restore login and load items
    await restoreSession();

    await loadItems();

});