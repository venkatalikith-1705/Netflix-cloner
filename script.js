

// Optional poster images for titles you already had
const posters = {
    "The Dark Knight":"https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg",
    "Inception":"https://image.tmdb.org/t/p/w500/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg",
    "Interstellar":"https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
    "Avatar":"https://image.tmdb.org/t/p/w500/kyeqWdyUXW608qlYkRqosgbbJyK.jpg",
    "Avengers Endgame":"https://image.tmdb.org/t/p/w500/or06FN3Dka5tukK1e9sl16pB3iy.jpg",
    "Joker":"https://image.tmdb.org/t/p/w500/udDclJoHjfjb8Ekgsd4FDteOkCU.jpg",
    "Stranger Things":"https://image.tmdb.org/t/p/w500/x2LSRK2Cm7MZhjluni1msVJ3wDF.jpg",
    "Wednesday":"https://image.tmdb.org/t/p/w500/9PFonBhy4cQy7Jz20NpMygczOkv.jpg",
    "Money Heist":"https://image.tmdb.org/t/p/w500/reEMJA1uzscCbkpeRJeTT2bjqUp.jpg",
    "The Witcher":"https://image.tmdb.org/t/p/w500/cZ0d3rtvXPVvuiX22sP79K3Hmjz.jpg",
    "John Wick":"https://image.tmdb.org/t/p/w500/fZPSd91yGE9fCcCe6OoQr6E3Bev.jpg",
    "Breaking Bad":"https://image.tmdb.org/t/p/w500/ztkUQFLlC19CCMYHW9o1zWhJRNq.jpg"
};



const TMDB_API_KEY = "10c01f247554054f52bd4636c48b4dfc";


let movies = [];

const genreNames = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  18: "Drama",
  14: "Fantasy",
  27: "Horror",
  9648: "Mystery",
  10749: "Romance",
  878: "Sci-Fi",
  53: "Thriller"
};

async function loadMoviesFromTMDB() {
  try {
    const requests = [];

    // Load 5 pages of movies and 5 pages of TV shows
    for (let page = 1; page <= 5; page++) {
      requests.push(
        fetch(`https://api.themoviedb.org/3/discover/movie?api_key=${TMDB_API_KEY}&sort_by=popularity.desc&page=${page}`)
          .then(response => response.json())
      );

      requests.push(
        fetch(`https://api.themoviedb.org/3/discover/tv?api_key=${TMDB_API_KEY}&sort_by=popularity.desc&page=${page}`)
          .then(response => response.json())
      );
    }

    const results = await Promise.all(requests);

    movies = results.flatMap((data, index) =>
    (data.results || []).map(item => {
        const ids = item.genre_ids || [];
        const movieGenres = ids
            .map(id => genreNames[id])
            .filter(Boolean);

        const date = item.release_date || item.first_air_date || "";
        const title = item.title || item.name;

        return {
            id: item.id,
            title: title,
            genre: movieGenres.join(", ") || "Other",
            genres: movieGenres,
            type: index % 2 === 0 ? "Movie" : "Series",
            year: date ? date.slice(0, 4) : "N/A",
            rating: item.vote_average?.toFixed(1) || "N/A",
            description: item.overview || "No description available.",
            image: item.poster_path
                ? `https://image.tmdb.org/t/p/w500${item.poster_path}`
                : "https://placehold.co/300x450/171717/ffffff?text=No+Poster"
        };
    })
);

    displayMovies();
    displayGenres();

    console.log("Loaded titles:", movies.length);

  } catch (error) {
    console.error("Unable to load movies:", error);
  }
}

async function loadMoviePosters() {

    for (const movie of movies) {

        try {

            const url =
                `https://api.themoviedb.org/3/search/multi?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(movie.title)}`;

            const response = await fetch(url);

            if (!response.ok) {
                console.error("TMDB error:", response.status, movie.title);
                continue;
            }

            const data = await response.json();

            const result = data.results.find(item =>
                item.poster_path &&
                (item.media_type === "movie" || item.media_type === "tv")
            );

            if (result) {
                movie.image =
                    `https://image.tmdb.org/t/p/w500${result.poster_path}`;
            } else {
                console.log("Poster not found:", movie.title);
            }

        } catch (error) {
            console.error("Poster loading error:", movie.title, error);
        }
    }

    displayMovies();
}

let myList = JSON.parse(localStorage.getItem("streamflixList") || "[]");

const genres = [
    "Horror", "Romance", "Thriller", "Comedy",
    "Action", "Sci-Fi", "Mystery", "Crime",
    "Fantasy", "Adventure", "Drama"
];

function createCard(movie) {
    const index = movies.indexOf(movie);
    const isAdded = myList.includes(movie.title);

    return `
        <div class="movie-card">
            <img src="${movie.image}"
                 alt="${movie.title}"
                 onerror="this.src='https://placehold.co/300x450/222/fff?text=No+Poster'">

            <div class="movie-info">
                <h3>${movie.title}</h3>
                <p>${movie.year} | ${movie.genre} | ⭐ ${movie.rating}</p>

                <div class="card-buttons">
                    <button class="add-btn" onclick="toggleList(${index})">
                        ${isAdded ? "✓ Added" : "+ My List"}
                    </button>

                    <button class="details-btn" onclick="showDetails(${index})">
                        Info
                    </button>
                </div>
            </div>
        </div>
    `;
}

function displayMovies() {
    const trending = document.getElementById("trendingMovies");
    const popular = document.getElementById("popularMovies");
    const series = document.getElementById("seriesMovies");
    const list = document.getElementById("myListMovies");

    if (trending) {
        trending.innerHTML = movies.slice(0, 8).map(createCard).join("");
    }

    if (popular) {
        popular.innerHTML = movies
            .filter(movie => movie.type === "Movie")
            .map(createCard).join("");
    }

    if (series) {
        series.innerHTML = movies
            .filter(movie => movie.type === "Series")
            .map(createCard).join("");
    }

    const savedMovies = movies.filter(movie =>
        myList.includes(movie.title)
    );

    if (list) {
        list.innerHTML = savedMovies.length
            ? savedMovies.map(createCard).join("")
            : "<p>Your watchlist is empty. Add some movies!</p>";
    }

    displayGenres();
}

function displayGenres() {
    let section = document.getElementById("genreSections");

    if (!section) {
        section = document.createElement("div");
        section.id = "genreSections";

        const main = document.querySelector("main");
        if (main) {
            main.appendChild(section);
        }
    }

    section.innerHTML = genres.map(genre => {
       const genreMovies = movies.filter(movie =>
    movie.genres && movie.genres.includes(genre)
);

        return `
            <section class="movie-section" id="genre-${genre}">
                <h2>${genre === "Horror" ? "👻" :
                    genre === "Romance" ? "❤️" :
                    genre === "Thriller" ? "🔪" :
                    genre === "Comedy" ? "😂" :
                    genre === "Action" ? "💥" :
                    genre === "Sci-Fi" ? "🚀" :
                    genre === "Mystery" ? "🕵️" :
                    genre === "Crime" ? "🚔" :
                    genre === "Fantasy" ? "🧙" :
                    genre === "Adventure" ? "🧭" : "🎭"}
                    ${genre} Movies & Series
                </h2>

                <div class="movie-container">
                    ${genreMovies.map(createCard).join("")}
                </div>
            </section>
        `;
    }).join("");
}

function toggleList(index) {
    const movie = movies[index];
    if (!movie) return;

    if (myList.includes(movie.title)) {
        myList = myList.filter(title => title !== movie.title);
    } else {
        myList.push(movie.title);
    }

    localStorage.setItem("streamflixList", JSON.stringify(myList));
    displayMovies();
}

function showDetails(index) {
    const movie = movies[index];
    if (!movie) return;

    document.getElementById("modalTitle").textContent = movie.title;
    document.getElementById("modalDescription").textContent = movie.description;
    document.getElementById("modalGenre").textContent =
        `${movie.year} | ${movie.genre} | ${movie.type} | ⭐ ${movie.rating}`;

    document.getElementById("trailerButton").onclick = function() {
        openTrailer(movie.title);
    };

    document.getElementById("movieModal").style.display = "flex";
}

function openTrailer(title) {
    const url = "https://www.youtube.com/results?search_query=" +
        encodeURIComponent(title + " official trailer");

    window.open(url, "_blank");
}

function closeModal() {
    document.getElementById("movieModal").style.display = "none";
}

function filterGenre(genre) {
    const searchSection = document.getElementById("searchResults");

    if (searchSection) {
        searchSection.style.display = "none";
    }

    ["trending", "movies", "series", "mylist"].forEach(id => {
        const element = document.getElementById(id);
        if (element) element.style.display = "none";
    });

    const genreSections = document.getElementById("genreSections");
    genreSections.style.display = "block";

    genres.forEach(item => {
        const element = document.getElementById("genre-" + item);
        if (element) {
            element.style.display = item === genre ? "block" : "none";
        }
    });
}

function showAllGenres() {
    ["trending", "movies", "series", "mylist"].forEach(id => {
        const element = document.getElementById(id);
        if (element) element.style.display = "block";
    });

    document.getElementById("genreSections").style.display = "block";

    genres.forEach(genre => {
        const element = document.getElementById("genre-" + genre);
        if (element) element.style.display = "block";
    });

    const searchSection = document.getElementById("searchResults");
    if (searchSection) searchSection.style.display = "none";
}

// Add clickable genre buttons to the homepage
function createGenreButtons() {
    const main = document.querySelector("main");
    if (!main || document.getElementById("genreButtons")) return;

    const section = document.createElement("section");
    section.id = "genreButtons";
    section.className = "movie-section";

    section.innerHTML = `
        <h2>🎬 Explore Genres</h2>
        <div class="genre-buttons">
            <button onclick="showAllGenres()">All</button>
            ${genres.map(genre =>
                `<button onclick="filterGenre('${genre}')">${genre}</button>`
            ).join("")}
        </div>
    `;

    main.prepend(section);
}

// Search functionality
document.getElementById("searchInput").addEventListener("input", function() {
    const searchValue = this.value.toLowerCase().trim();

    const filteredMovies = movies.filter(movie =>
        movie.title.toLowerCase().includes(searchValue) ||
        movie.genre.toLowerCase().includes(searchValue) ||
        movie.type.toLowerCase().includes(searchValue)
    );

    ["trending", "movies", "series", "mylist", "genreSections"].forEach(id => {
        const element = document.getElementById(id);
        if (element) element.style.display = searchValue ? "none" : "block";
    });

    const searchSection = document.getElementById("searchResults");

    if (searchValue === "") {
        if (searchSection) searchSection.style.display = "none";
        return;
    }

    let results = document.getElementById("searchResults");

    if (!results) {
        results = document.createElement("section");
        results.id = "searchResults";
        results.className = "movie-section";
        document.querySelector("main").prepend(results);
    }

    results.style.display = "block";

    results.innerHTML = `
        <h2>🔎 Search Results</h2>
        <div class="movie-container">
            ${filteredMovies.length
                ? filteredMovies.map(createCard).join("")
                : "<p>No movies found!</p>"}
        </div>
    `;
});

document.getElementById("movieModal").addEventListener("click", function(event) {
    if (event.target === this) closeModal();
});

createGenreButtons();
loadMoviesFromTMDB();