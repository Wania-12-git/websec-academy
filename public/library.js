
const resourceList = document.getElementById("resource-list");
const libraryMessage = document.getElementById("library-message");
const resultCount = document.getElementById("result-count");

const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const topicFilter = document.getElementById("topic-filter");
const typeFilter = document.getElementById("type-filter");
const clearFiltersButton = document.getElementById("clear-filters");

async function apiRequest(url) {
    const response = await fetch(url, {
        credentials: "same-origin",
        headers: {
            "Accept": "application/json"
        }
    });

    const data = await response.json().catch(() => ({
        status: "error",
        message: "The server returned an invalid response."
    }));

    if (!response.ok) {
        throw new Error(data.message || "Request failed.");
    }

    return data;
}

function showMessage(message) {
    libraryMessage.textContent = message;
}

function createResourceCard(resource) {
    const card = document.createElement("article");
    card.className = "resource-card";

    const heading = document.createElement("h3");
    heading.textContent = resource.title;

    const description = document.createElement("p");
    description.textContent =
        resource.description || "No description available.";

    const metadata = document.createElement("div");
    metadata.className = "resource-meta";

    const provider = document.createElement("span");
    provider.className = "resource-tag";
    provider.textContent = resource.provider;

    const topic = document.createElement("span");
    topic.className = "resource-tag";
    topic.textContent = resource.topic;

    const type = document.createElement("span");
    type.className = "resource-tag";
    type.textContent = resource.resource_type;

    metadata.append(provider, topic, type);

    const link = document.createElement("a");
    link.className = "resource-link";
    link.textContent = "Visit external resource";

    try {
        const parsedUrl = new URL(resource.url);

        if (parsedUrl.protocol !== "https:") {
            throw new Error("Unsupported link protocol.");
        }

        link.href = parsedUrl.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
    } catch {
        link.textContent = "Unavailable link";
        link.removeAttribute("href");
    }

    card.append(heading, description, metadata, link);

    return card;
}

async function loadTopics() {
    const data = await apiRequest("/api/learning/topics");

    topicFilter.replaceChildren();

    const allOption = document.createElement("option");
    allOption.value = "";
    allOption.textContent = "All topics";
    topicFilter.append(allOption);

    data.topics.forEach((topic) => {
        const option = document.createElement("option");
        option.value = topic;
        option.textContent = topic;
        topicFilter.append(option);
    });
}

async function loadResources() {
    showMessage("Loading learning resources...");
    resultCount.textContent = "";
    resourceList.replaceChildren();

    const params = new URLSearchParams();

    const search = searchInput.value.trim();
    const topic = topicFilter.value;
    const type = typeFilter.value;

    if (search) params.set("search", search);
    if (topic) params.set("topic", topic);
    if (type) params.set("type", type);

    const queryString = params.toString();
    const endpoint = queryString
        ? `/api/learning/resources?${queryString}`
        : "/api/learning/resources";

    try {
        const data = await apiRequest(endpoint);

        if (data.resources.length === 0) {
            showMessage("No matching resources were found.");
            resultCount.textContent = "0 resources";
            return;
        }

        data.resources.forEach((resource) => {
            resourceList.append(createResourceCard(resource));
        });

        showMessage("");
        resultCount.textContent =
            `${data.count} resource${data.count === 1 ? "" : "s"}`;
    } catch (error) {
        showMessage(error.message);
        resultCount.textContent = "";
    }
}

async function initializeLibrary() {
    try {
        // Check whether the user has a valid login session.
        await apiRequest("/api/auth/me");

        await loadTopics();
        await loadResources();
    } catch (error) {
        if (error.message === "Not authenticated") {
            showMessage("Please log in to access the Learning Library.");
            resultCount.textContent = "";
            return;
        }

        showMessage(error.message);
        resultCount.textContent = "";
    }
}

searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    loadResources();
});

clearFiltersButton.addEventListener("click", () => {
    searchInput.value = "";
    topicFilter.value = "";
    typeFilter.value = "";
    loadResources();
});

initializeLibrary();
