
// ==========================================
// FOUNDLY - FRONTEND API CONNECTION
// ==========================================

const API_BASE_URL = "http://localhost:3000/api";
const TOKEN_KEY = "foundly_token";

// ==========================================
// API REQUEST FUNCTIONS
// ==========================================

async function apiRequest(endpoint, options = {}) {
    const token = localStorage.getItem(TOKEN_KEY);
    const headers = { ...options.headers };

    if (options.body && !(options.body instanceof FormData)) {
        headers["Content-Type"] = "application/json";
    }

    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Something went wrong.");
        }

        return data;

    } catch (error) {
        console.error("API Error:", error);
        throw error;
    }
}

function apiGet(endpoint) {
    return apiRequest(endpoint, { method: "GET" });
}

function apiPost(endpoint, body) {
    return apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify(body)
    });
}

function apiPut(endpoint, body) {
    return apiRequest(endpoint, {
        method: "PUT",
        body: JSON.stringify(body)
    });
}

function apiPatch(endpoint, body) {
    return apiRequest(endpoint, {
        method: "PATCH",
        body: JSON.stringify(body)
    });
}

function apiDelete(endpoint) {
    return apiRequest(endpoint, { method: "DELETE" });
}

// ==========================================
// AUTHENTICATION TOKEN FUNCTIONS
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
// BACKEND CONNECTION TEST
// ==========================================

async function testBackendConnection() {
    try {
        const response = await fetch(`${API_BASE_URL}/test`);
        const data = await response.json();

        console.log("Backend connection successful!");
        console.log(data.message);

    } catch (error) {
        console.warn("Backend is not currently reachable:", error.message);
    }
}

// ==========================================
// GENERAL FUNCTIONS
// ==========================================

window.showMessage = function(message) {
    alert(message);
};


function toggleMenu() {
    const nav = document.querySelector(".nav-links");

    if (nav) {
        nav.classList.toggle("show");
    }
}

// Close mobile menu after clicking a navigation link
document.querySelectorAll(".nav-links a").forEach(function(link) {
    link.addEventListener("click", function() {
        document.querySelector(".nav-links").classList.remove("show");
    });
});

// ==========================================
// LOAD ITEMS FROM BACKEND
// ==========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function(char) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[char];
    });
}

function getItemEmoji(category) {
    const emojis = {
        electronics: "🎧",
        accessories: "⌚",
        clothing: "👕",
        books: "📚",
        bags: "🎒",
        documents: "📄",
        personal: "🎒"
    };

    return emojis[String(category || "").toLowerCase()] || "📦";
}

function displayItems(items) {
    const container = document.getElementById("items-container");
    const message = document.getElementById("items-message");

    if (!container || !message) return;

    container.innerHTML = "";

    if (!items || items.length === 0) {
        message.textContent = "No items have been reported yet.";
        return;
    }

    message.textContent = "";

    items.forEach(function(item) {
        const isLost = item.type === "lost";

        const card = document.createElement("article");
        card.className = "explore-card";

        const title = escapeHTML(item.title);
        const category = escapeHTML(item.category);
        const location = escapeHTML(item.location);

        const statusClass = isLost ? "lost-status" : "found-status";
        const statusText = isLost ? "LOST ITEM" : "FOUND ITEM";
        const emoji = getItemEmoji(item.category);

        card.innerHTML = `
            <div class="product-art art-headphones">
                <span class="art-label">${category}</span>
                <span class="product-emoji">${emoji}</span>
            </div>

            <div class="product-details">
                <span class="status ${statusClass}">
                    ● ${statusText}
                </span>

                <h3>${title}</h3>

                <p>📍 ${location}</p>
            </div>
        `;

        container.appendChild(card);
    });
}

// Fetch items from the backend
async function loadItems() {
    const message = document.getElementById("items-message");

    try {
        if (message) {
            message.textContent = "Loading items...";
        }

        const data = await apiGet("/items");

        displayItems(data.items || []);

        console.log("Items loaded successfully!");

    } catch (error) {
        console.error("Could not load items:", error);

        if (message) {
            message.textContent =
                "Unable to load items. Please try again later.";
        }
    }
}

// ==========================================
// INITIALIZE WEBSITE
// ==========================================

document.addEventListener("DOMContentLoaded", function() {
    console.log("FOUNDLY frontend is running successfully!");

    testBackendConnection();
    loadItems();
});