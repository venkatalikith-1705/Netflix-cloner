const API_BASE = "/api";
let movies = [];
let watchlist = [];
let authToken = sessionStorage.getItem("streamflixAccessToken");
let isSignup = false;

const genres = [
    "Horror", "Romance", "Thriller", "Comedy", "Action", "Sci-Fi",
    "Mystery", "Crime", "Fantasy", "Adventure", "Drama"
];

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
}

async function apiRequest(url, options = {}) {
    const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
    if (authToken) headers.Authorization = `Bearer ${authToken}`;
    const response = await fetch(`${API_BASE}${url}`, { ...options, headers });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
        if (response.status === 401 && authToken) {
            authToken = null;
            sessionStorage.removeItem("streamflixAccessToken");
            updateProfile();
        }
        throw new Error(result.error || `Request failed (${response.status}).`);
    }
    return result;
}

function normalizeMovie(movie) {
    const list = Array.isArray(movie.genres)
        ? movie.genres
        : String(movie.genre || "Other").split(",").map((genre) => genre.trim());
    return {
        ...movie,
        genres: list,
        genre: movie.genre || list.join(", "),
        year: movie.year || "N/A",
        rating: movie.rating || "N/A",
        image: movie.image || "https://placehold.co/300x450/171717/ffffff?text=No+Poster"
    };
}

async function loadMovies(query = "") {
    const parameters = new URLSearchParams();
    if (query) parameters.set("q", query);
    const result = await apiRequest(`/movies${parameters.size ? `?${parameters}` : ""}`);
    movies = (result.movies || []).map(normalizeMovie);
    document.getElementById("appError").hidden = true;
    displayMovies();
    displayGenres();
}

async function loadWatchlist() {
    if (!authToken) {
        watchlist = [];
        displayMovies();
        return;
    }
    const result = await apiRequest("/watchlist");
    watchlist = (result.movies || []).map(normalizeMovie);
    displayMovies();
}

function createCard(movie) {
    const index = movies.findIndex((item) => String(item.id) === String(movie.id));
    const isAdded = watchlist.some((item) => String(item.id) === String(movie.id));
    const safeIndex = index >= 0 ? index : -1;

    return `
        <article class="movie-card">
            <img src="${escapeHtml(movie.image)}"
                 alt="${escapeHtml(movie.title)}"
                 loading="lazy"
                 onerror="this.onerror=null;this.src='/images/poster-placeholder.svg'">
            <div class="movie-info">
                <h3>${escapeHtml(movie.title)}</h3>
                <p>${escapeHtml(movie.year)} | ${escapeHtml(movie.genre)} | ⭐ ${escapeHtml(movie.rating)}</p>
                <div class="card-buttons">
                    <button class="add-btn" onclick="toggleList(${safeIndex})" ${safeIndex < 0 ? "disabled" : ""}>
                        ${isAdded ? "✓ Added" : "+ My List"}
                    </button>
                    <button class="details-btn" onclick="showDetails(${safeIndex})" ${safeIndex < 0 ? "disabled" : ""}>Info</button>
                </div>
            </div>
        </article>`;
}

function renderCards(elementId, list, emptyText) {
    const element = document.getElementById(elementId);
    if (!element) return;
    element.innerHTML = list.length
        ? list.map(createCard).join("")
        : `<p>${escapeHtml(emptyText)}</p>`;
}

function displayMovies() {
    renderCards("trendingMovies", movies.slice(0, 8), "No titles available.");
    renderCards("popularMovies", movies.filter((movie) => movie.type !== "Series"), "No movies found.");
    renderCards("seriesMovies", movies.filter((movie) => movie.type === "Series"), "No series found.");
    renderCards("myListMovies", watchlist, authToken ? "Your watchlist is empty. Add some movies!" : "Sign in to see your watchlist.");
}

function displayGenres() {
    let section = document.getElementById("genreSections");
    if (!section) {
        section = document.createElement("div");
        section.id = "genreSections";
        document.querySelector("main").appendChild(section);
    }
    section.innerHTML = genres.map((genre) => {
        const genreMovies = movies.filter((movie) => movie.genres.includes(genre));
        return `
            <section class="movie-section" id="genre-${escapeHtml(genre)}">
                <h2>${escapeHtml(genre)} Movies &amp; Series</h2>
                <div class="movie-container">
                    ${genreMovies.length ? genreMovies.map(createCard).join("") : "<p>No titles in this category.</p>"}
                </div>
            </section>`;
    }).join("");
}

function toggleList(index) {
    const movie = movies[index];
    if (!movie) return;
    if (!authToken) {
        openAuthModal();
        return;
    }

    const present = watchlist.some((item) => String(item.id) === String(movie.id));
    const request = present
        ? apiRequest(`/watchlist/${encodeURIComponent(movie.id)}`, { method: "DELETE" })
        : apiRequest("/watchlist", { method: "POST", body: JSON.stringify({ movie }) });
    request.then(loadWatchlist).catch(showError);
}

function showDetails(indexOrTitle) {
    const movie = typeof indexOrTitle === "number"
        ? movies[indexOrTitle]
        : movies.find((item) => item.title.toLowerCase() === String(indexOrTitle).toLowerCase());
    if (!movie) return;

    document.getElementById("modalTitle").textContent = movie.title;
    document.getElementById("modalDescription").textContent = movie.description || "No description available.";
    document.getElementById("modalGenre").textContent =
        `${movie.year} | ${movie.genre} | ${movie.type || "Movie"} | ⭐ ${movie.rating}`;
    document.getElementById("trailerButton").onclick = () => openTrailer(movie.title);
    document.getElementById("movieModal").style.display = "flex";
}

function openTrailer(title) {
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} official trailer`)}`;
    window.open(url, "_blank", "noopener,noreferrer");
}

function closeModal() {
    document.getElementById("movieModal").style.display = "none";
}

function filterGenre(genre) {
    document.querySelectorAll("#genreSections .movie-section").forEach((section) => {
        section.style.display = section.id === `genre-${genre}` ? "block" : "none";
    });
    ["trending", "movies", "series", "mylist"].forEach((id) => {
        document.getElementById(id).style.display = "none";
    });
}

function showAllGenres() {
    document.querySelectorAll("#genreSections .movie-section").forEach((section) => {
        section.style.display = "block";
    });
    ["trending", "movies", "series", "mylist"].forEach((id) => {
        document.getElementById(id).style.display = "block";
    });
    const genreButtons = document.getElementById("genreButtons");
    if (genreButtons) genreButtons.style.display = "block";
}

function createGenreButtons() {
    const section = document.createElement("section");
    section.id = "genreButtons";
    section.className = "movie-section";
    section.innerHTML = `
        <h2>🎬 Explore Genres</h2>
        <div class="genre-buttons">
            <button onclick="showAllGenres()">All</button>
            ${genres.map((genre) => `<button onclick="filterGenre('${genre}')">${genre}</button>`).join("")}
        </div>`;
    document.querySelector("main").prepend(section);
}

function showError(error) {
    console.error(error);
    const banner = document.getElementById("appError");
    banner.textContent = error.message;
    banner.hidden = false;
}

function updateProfile() {
    const button = document.getElementById("profileButton");
    button.textContent = authToken ? "✓" : "U";
    button.setAttribute("aria-label", authToken ? "Sign out" : "Sign in");
}

function openAuthModal() {
    document.getElementById("authMessage").textContent = "";
    document.getElementById("authModal").style.display = "flex";
}

function setAuthMode(signup) {
    isSignup = signup;
    document.getElementById("authTitle").textContent = signup ? "Create your account" : "Sign in to StreamFlix";
    document.getElementById("nameField").hidden = !signup;
    document.getElementById("authName").required = signup;
    document.getElementById("authPassword").autocomplete = signup ? "new-password" : "current-password";
    document.getElementById("authSubmit").textContent = signup ? "Create account" : "Sign in";
    document.getElementById("authModeButton").textContent = signup ? "Already have an account? Sign in" : "Create an account";
}

document.getElementById("searchInput").addEventListener("input", async function () {
    const query = this.value.trim();
    if (!query) {
        const results = document.getElementById("searchResults");
        if (results) results.remove();
        showAllGenres();
        loadMovies().then(loadWatchlist).catch(showError);
        return;
    }

    try {
        await loadMovies(query);
        ["trending", "movies", "series", "mylist", "genreSections", "genreButtons"].forEach((id) => {
            const element = document.getElementById(id);
            if (element) element.style.display = "none";
        });
        let results = document.getElementById("searchResults");
        if (!results) {
            results = document.createElement("section");
            results.id = "searchResults";
            results.className = "movie-section";
            document.querySelector("main").prepend(results);
        }
        results.style.display = "block";
        results.innerHTML = `<h2>🔎 Search Results</h2><div class="movie-container">${
            movies.length ? movies.map(createCard).join("") : "<p>No movies found!</p>"
        }</div>`;
    } catch (error) {
        showError(error);
    }
});

document.getElementById("movieModal").addEventListener("click", (event) => {
    if (event.target === event.currentTarget) closeModal();
});
document.getElementById("authModal").addEventListener("click", (event) => {
    if (event.target === event.currentTarget) event.currentTarget.style.display = "none";
});
document.getElementById("closeAuthButton").addEventListener("click", () => {
    document.getElementById("authModal").style.display = "none";
});
document.getElementById("profileButton").addEventListener("click", () => {
    if (authToken) {
        apiRequest("/auth/logout", { method: "POST" })
            .catch(showError)
            .finally(() => {
                authToken = null;
                sessionStorage.removeItem("streamflixAccessToken");
                watchlist = [];
                updateProfile();
                displayMovies();
            });
    } else {
        openAuthModal();
    }
});
document.getElementById("authModeButton").addEventListener("click", () => setAuthMode(!isSignup));
document.getElementById("authForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = document.getElementById("authMessage");
    message.textContent = "";
    const payload = {
        email: document.getElementById("authEmail").value,
        password: document.getElementById("authPassword").value
    };
    if (isSignup) payload.name = document.getElementById("authName").value;

    try {
        const result = await apiRequest(`/auth/${isSignup ? "signup" : "login"}`, {
            method: "POST",
            body: JSON.stringify(payload)
        });
        if (!result.session?.access_token) {
            message.textContent = result.message || "Check your email to confirm your account, then sign in.";
            return;
        }
        authToken = result.session.access_token;
        sessionStorage.setItem("streamflixAccessToken", authToken);
        document.getElementById("authModal").style.display = "none";
        updateProfile();
        await loadWatchlist();
    } catch (error) {
        message.textContent = error.message;
    }
});

createGenreButtons();
updateProfile();
loadMovies().then(loadWatchlist).catch(showError);
