
const lessonForm = document.getElementById("lesson-form");
const titleInput = document.getElementById("lesson-title");
const descriptionInput = document.getElementById("lesson-description");
const contentInput = document.getElementById("lesson-content");

const lessonList = document.getElementById("lesson-list");
const editorMessage = document.getElementById("editor-message");
const listMessage = document.getElementById("list-message");

const formHeading = document.getElementById("form-heading");
const saveButton = document.getElementById("save-button");
const cancelButton = document.getElementById("cancel-edit");

let editingId = null;

async function request(url, options = {}) {
    const response = await fetch(url, {
        credentials: "same-origin",
        ...options,
        headers: {
            Accept: "application/json",
            ...(options.body ? { "Content-Type": "application/json" } : {}),
            ...(options.headers || {})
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

async function getCsrfHeaders() {
    const data = await request("/api/auth/csrf-token");

    return {
        "X-CSRF-Token": data.token
    };
}

function showEditorMessage(message) {
    editorMessage.textContent = message;
}

function resetForm() {
    editingId = null;
    lessonForm.reset();

    formHeading.textContent = "Create a lesson";
    saveButton.textContent = "Create lesson";
    cancelButton.hidden = true;

    showEditorMessage("");
}

function createLessonCard(lesson) {
    const card = document.createElement("article");
    card.className = "lesson-card";

    const heading = document.createElement("h3");
    heading.textContent = lesson.title;

    const description = document.createElement("p");
    description.textContent =
        lesson.description || "No description provided.";

    const status = document.createElement("p");
    status.className = "status";
    status.textContent = lesson.is_published ? "Published" : "Draft";

    const actions = document.createElement("div");
    actions.className = "lesson-actions";

    const editButton = document.createElement("button");
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => editLesson(lesson.id));

    const publishButton = document.createElement("button");
    publishButton.className = "secondary";
    publishButton.textContent = lesson.is_published
        ? "Unpublish"
        : "Publish";

    publishButton.addEventListener("click", () =>
        changePublication(lesson.id, !lesson.is_published)
    );

    actions.append(editButton, publishButton);
    card.append(heading, description, status, actions);

    return card;
}

async function loadLessons() {
    listMessage.textContent = "Loading lessons...";
    lessonList.replaceChildren();

    try {
        const data = await request("/api/lessons/manage");

        if (data.lessons.length === 0) {
            listMessage.textContent = "You haven't created any lessons yet.";
            return;
        }

        data.lessons.forEach((lesson) => {
            lessonList.append(createLessonCard(lesson));
        });

        listMessage.textContent =
            `${data.count} lesson${data.count === 1 ? "" : "s"}`;
    } catch (error) {
        listMessage.textContent = error.message;
    }
}

async function editLesson(id) {
    try {
        const data = await request(`/api/lessons/${id}`);
        const lesson = data.lesson;

        editingId = lesson.id;

        titleInput.value = lesson.title;
        descriptionInput.value = lesson.description || "";
        contentInput.value = lesson.content;

        formHeading.textContent = "Edit lesson";
        saveButton.textContent = "Save changes";
        cancelButton.hidden = false;

        showEditorMessage("Editing lesson.");
        window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
        showEditorMessage(error.message);
    }
}

lessonForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    saveButton.disabled = true;
    showEditorMessage("Saving lesson...");

    const lesson = {
        title: titleInput.value,
        description: descriptionInput.value,
        content: contentInput.value
    };

    try {
        const csrfHeaders = await getCsrfHeaders();

        const data = await request(
            editingId
                ? `/api/lessons/${editingId}`
                : "/api/lessons",
            {
                method: editingId ? "PUT" : "POST",
                headers: csrfHeaders,
                body: JSON.stringify(lesson)
            }
        );

        showEditorMessage(data.message);
        resetForm();
        await loadLessons();
    } catch (error) {
        showEditorMessage(error.message);
    } finally {
        saveButton.disabled = false;
    }
});

async function changePublication(id, publish) {
    try {
        const csrfHeaders = await getCsrfHeaders();

        const data = await request(
            `/api/lessons/${id}/${publish ? "publish" : "unpublish"}`,
            {
                method: "PATCH",
                headers: csrfHeaders
            }
        );

        listMessage.textContent = data.message;
        await loadLessons();
    } catch (error) {
        listMessage.textContent = error.message;
    }
}

cancelButton.addEventListener("click", resetForm);

async function initialize() {
    try {
        const data = await request("/api/auth/me");

        if (
            !["instructor", "admin"].includes(data.user.role)
        ) {
            listMessage.textContent =
                "You need an instructor or administrator account.";
            lessonForm.hidden = true;
            return;
        }

        await loadLessons();
    } catch (error) {
        listMessage.textContent =
            "Please log in with an instructor or administrator account.";
        lessonForm.hidden = true;
    }
}

initialize();
