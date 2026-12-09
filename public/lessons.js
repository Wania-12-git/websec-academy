
const lessonList = document.getElementById("lesson-list");
const lessonMessage = document.getElementById("lesson-message");

const lessonReader = document.getElementById("lesson-reader");
const readerTitle = document.getElementById("reader-title");
const readerDescription = document.getElementById("reader-description");
const readerContent = document.getElementById("reader-content");

const backButton = document.getElementById("back-button");

async function apiRequest(url) {
    const response = await fetch(url, {
        credentials: "same-origin",
        headers: {
            Accept: "application/json"
        }
    });

    const data = await response.json().catch(() => ({
        status: "error",
        message: "Invalid server response."
    }));

    if (!response.ok) {
        throw new Error(data.message || "Request failed.");
    }

    return data;
}

function createLessonCard(lesson) {
    const card = document.createElement("article");
    card.className = "lesson-card";

    const heading = document.createElement("h2");
    heading.textContent = lesson.title;

    const description = document.createElement("p");
    description.textContent =
        lesson.description || "No description available.";

    const button = document.createElement("button");
    button.textContent = "Read lesson";
    button.addEventListener("click", () => openLesson(lesson.id));

    card.append(heading, description, button);

    return card;
}

async function loadLessons() {
    try {
        const data = await apiRequest("/api/lessons");

        lessonList.replaceChildren();

        if (data.lessons.length === 0) {
            lessonMessage.textContent =
                "No lessons have been published yet.";
            return;
        }

        data.lessons.forEach((lesson) => {
            lessonList.append(createLessonCard(lesson));
        });

        lessonMessage.textContent =
            `${data.count} published lesson${data.count === 1 ? "" : "s"}`;
    } catch (error) {
        lessonMessage.textContent = error.message;
    }
}

async function openLesson(id) {
    try {
        const data = await apiRequest(`/api/lessons/${id}`);
        const lesson = data.lesson;

        readerTitle.textContent = lesson.title;
        readerDescription.textContent = lesson.description || "";
        readerContent.textContent = lesson.content;

        lessonList.hidden = true;
        lessonReader.hidden = false;
        lessonMessage.textContent = "";

        window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
        lessonMessage.textContent = error.message;
    }
}

backButton.addEventListener("click", () => {
    lessonReader.hidden = true;
    lessonList.hidden = false;
    lessonMessage.textContent = "Published lessons";
});

async function initialize() {
    try {
        await apiRequest("/api/auth/me");
        await loadLessons();
    } catch (error) {
        lessonMessage.textContent =
            "Please log in to access your lessons.";
    }
}

initialize();
