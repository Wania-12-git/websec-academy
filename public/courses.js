
const grid = document.getElementById("course-grid");
const message = document.getElementById("course-message");
const count = document.getElementById("course-count");
const search = document.getElementById("course-search");

let courses = [];

async function loadCourses() {
    message.textContent = "";
    count.textContent = "Loading courses...";

    try {
        const response = await fetch("/api/courses", {
            headers: { "Accept": "application/json" }
        });

        const data = await response.json();

        if (!response.ok || data.status !== "success") {
            throw new Error(data.message || "Could not load courses.");
        }

        courses = data.courses;
        renderCourses(courses);
    } catch (error) {
        count.textContent = "";
        message.textContent = error.message;
    }
}

function renderCourses(items) {
    grid.replaceChildren();

    count.textContent =
        `${items.length} course${items.length === 1 ? "" : "s"} available`;

    if (items.length === 0) {
        message.textContent = "No matching courses found.";
        return;
    }

    message.textContent = "";

    for (const course of items) {
        const article = document.createElement("article");
        article.className = "course-card";

        const title = document.createElement("h3");
        title.textContent = course.title;

        const description = document.createElement("p");
        description.textContent = course.description;

        const meta = document.createElement("div");
        meta.className = "course-meta";
        meta.textContent =
            `${course.difficulty} · ${course.module_count} modules · ${course.lesson_count} lessons`;

        const link = document.createElement("a");
        link.href = `course.html?slug=${encodeURIComponent(course.slug)}`;
        link.textContent = "Explore course";

        article.append(title, description, meta, link);
        grid.appendChild(article);
    }
}

search.addEventListener("input", () => {
    const query = search.value.trim().toLowerCase();

    const filtered = courses.filter(course =>
        course.title.toLowerCase().includes(query) ||
        course.description.toLowerCase().includes(query)
    );

    renderCourses(filtered);
});

loadCourses();
