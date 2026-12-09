
const authSection = document.getElementById("auth-section");
const dashboardSection = document.getElementById("dashboard-section");

const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");

const loginTab = document.getElementById("show-login");
const registerTab = document.getElementById("show-register");

const authMessage = document.getElementById("auth-message");
const dashboardMessage = document.getElementById("dashboard-message");

const welcomeHeading = document.getElementById("welcome-heading");
const roleLabel = document.getElementById("role-label");
const dashboardContent = document.getElementById("dashboard-content");

const logoutButton = document.getElementById("logout-button");

function showMessage(element, message) {
    element.textContent = message;
}

async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        credentials: "same-origin"
    });

    const data = await response.json().catch(() => ({
        status: "error",
        message: "The server returned an invalid response."
    }));

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
    }

    return data;
}

async function getCsrfToken() {
    const data = await apiRequest("/api/auth/csrf-token");
    return data.token;
}

async function protectedPost(url, body = undefined) {
    const token = await getCsrfToken();

    return apiRequest(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "X-CSRF-Token": token
        },
        body: body === undefined ? undefined : JSON.stringify(body)
    });
}

function showLoginForm() {
    loginForm.hidden = false;
    registerForm.hidden = true;
    loginTab.classList.add("active");
    registerTab.classList.remove("active");
    showMessage(authMessage, "");
}

function showRegisterForm() {
    loginForm.hidden = true;
    registerForm.hidden = false;
    loginTab.classList.remove("active");
    registerTab.classList.add("active");
    showMessage(authMessage, "");
}

loginTab.addEventListener("click", showLoginForm);
registerTab.addEventListener("click", showRegisterForm);

registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = document.getElementById("register-name").value;
    const email = document.getElementById("register-email").value;
    const password = document.getElementById("register-password").value;

    try {
        showMessage(authMessage, "Creating your account...");

        const data = await protectedPost("/api/auth/register", {
            name,
            email,
            password
        });

        registerForm.reset();
        showLoginForm();

        showMessage(
            authMessage,
            data.message + ". You can now log in."
        );
    } catch (error) {
        showMessage(authMessage, error.message);
    }
});

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-password").value;

    try {
        showMessage(authMessage, "Logging in...");

        await protectedPost("/api/auth/login", {
            email,
            password
        });

        loginForm.reset();
        await loadCurrentUser();
    } catch (error) {
        showMessage(authMessage, error.message);
    }
});

function createCard(title, description, linkUrl = null, linkText = null) {
    const card = document.createElement("article");
    card.className = "dashboard-card";

    const heading = document.createElement("h2");
    heading.textContent = title;

    const paragraph = document.createElement("p");
    paragraph.textContent = description;

    card.append(heading, paragraph);

    if (linkUrl && linkText) {
        const link = document.createElement("a");
        link.href = linkUrl;
        link.textContent = linkText;
        card.append(link);
    }

    return card;
}

async function displayDashboard(user) {
    authSection.hidden = true;
    dashboardSection.hidden = false;

    welcomeHeading.textContent = `Welcome, ${user.name}!`;
    roleLabel.textContent = `Your role: ${user.role}`;

    dashboardContent.replaceChildren();
    showMessage(dashboardMessage, "Checking your permissions...");

    let endpoint;
    let cards;

    if (user.role === "student") {
        endpoint = "/api/dashboard/student";
        cards = [
            [
                "My Learning",
                "Browse lessons and external learning resources.",
                "/library.html",
                "Open Learning Library"
            ],
            [
                "Practice",
                "Test your knowledge with quizzes."
            ],
            [
                "Security Lab",
                "Explore controlled security exercises."
            ]
        ];
    } else if (user.role === "instructor") {
        endpoint = "/api/dashboard/instructor";
        cards = [
            ["Manage Lessons", "Create and edit learning materials."],
            ["Publish Content", "Prepare lessons for students."],
            ["Instructor Area", "Access instructor features."]
        ];
    } else if (user.role === "admin") {
        endpoint = "/api/dashboard/admin";
        cards = [
            ["User Management", "Manage platform accounts and roles."],
            ["Platform Settings", "Access administrator controls."],
            ["Administration", "Manage the learning platform."]
        ];
    } else {
        showMessage(
            dashboardMessage,
            "Your account has an unrecognized role."
        );
        return;
    }

    try {
        const data = await apiRequest(endpoint);

        cards.forEach(([title, description, linkUrl, linkText]) => {
            dashboardContent.append(
                createCard(title, description, linkUrl, linkText)
            );
        });

        showMessage(dashboardMessage, data.message);
    } catch (error) {
        showMessage(dashboardMessage, error.message);
    }
}

async function loadCurrentUser() {
    try {
        const data = await apiRequest("/api/auth/me");
        await displayDashboard(data.user);
    } catch (error) {
        authSection.hidden = false;
        dashboardSection.hidden = true;
        showMessage(authMessage, "");
    }
}

logoutButton.addEventListener("click", async () => {
    try {
        showMessage(dashboardMessage, "Logging out...");

        await protectedPost("/api/auth/logout");

        dashboardSection.hidden = true;
        authSection.hidden = false;

        showLoginForm();
        showMessage(
            authMessage,
            "You have logged out successfully."
        );
    } catch (error) {
        showMessage(dashboardMessage, error.message);
    }
});

loadCurrentUser();
