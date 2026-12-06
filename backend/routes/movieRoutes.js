const express = require("express");
const createSupabaseClient = require("../config/supabase");

const router = express.Router();
const genreNames = {
    28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy",
    80: "Crime", 18: "Drama", 14: "Fantasy", 27: "Horror",
    9648: "Mystery", 10749: "Romance", 878: "Sci-Fi", 53: "Thriller"
};

function mapTmdbMovie(item, type) {
    const genres = (item.genre_ids || []).map((id) => genreNames[id]).filter(Boolean);
    const releaseDate = item.release_date || item.first_air_date || "";

    return {
        id: item.id,
        title: item.title || item.name,
        genre: genres.join(", ") || "Other",
        genres,
        type,
        year: releaseDate.slice(0, 4) || "N/A",
        rating: Number(item.vote_average || 0).toFixed(1),
        description: item.overview || "No description available.",
        image: item.poster_path
            ? `https://image.tmdb.org/t/p/w500${item.poster_path}`
            : "https://placehold.co/300x450/171717/ffffff?text=No+Poster"
    };
}

function mapDatabaseMovie(item) {
    const genres = (item.genre || "Other").split(",").map((genre) => genre.trim());
    return {
        id: item.id,
        title: item.title,
        genre: genres.join(", "),
        genres,
        type: "Movie",
        year: item.release_year || "N/A",
        rating: Number(item.rating || 0).toFixed(1),
        description: item.description || "No description available.",
        image: item.image_url || "/images/poster-placeholder.svg"
    };
}

async function loadFromTmdb(query, type) {
    const apiKey = process.env.TMDB_API_KEY?.trim();
    if (!apiKey) return null;

    const mediaType = type === "Series" ? "tv" : type === "Movie" ? "movie" : "multi";
    const pages = query
        ? [`https://api.themoviedb.org/3/search/${mediaType}?api_key=${encodeURIComponent(apiKey)}&query=${encodeURIComponent(query)}`]
        : type
            ? [`https://api.themoviedb.org/3/discover/${mediaType}?api_key=${encodeURIComponent(apiKey)}&sort_by=popularity.desc`]
            : [
                `https://api.themoviedb.org/3/discover/movie?api_key=${encodeURIComponent(apiKey)}&sort_by=popularity.desc`,
                `https://api.themoviedb.org/3/discover/tv?api_key=${encodeURIComponent(apiKey)}&sort_by=popularity.desc`
            ];

    const responses = await Promise.all(pages.map((url) => fetch(url)));
    if (responses.some((response) => !response.ok)) {
        throw new Error("TMDB request failed.");
    }

    const results = await Promise.all(responses.map((response) => response.json()));
    return results.flatMap((data, index) => (data.results || [])
        .filter((item) => !query || item.media_type !== "person")
        .map((item) => {
            const itemType = item.media_type === "tv" || (!item.media_type && (mediaType === "tv" || (mediaType === "multi" && index === 1)))
                ? "Series"
                : "Movie";
            return mapTmdbMovie(item, itemType);
        }));
}

router.get("/", async (req, res, next) => {
    const query = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "";
    const type = ["Movie", "Series"].includes(req.query.type) ? req.query.type : "";

    try {
        const tmdbMovies = await loadFromTmdb(query, type);
        if (tmdbMovies) {
            const movies = tmdbMovies.filter((movie) => !type || movie.type === type);
            return res.json({ success: true, movies });
        }

        const supabase = createSupabaseClient();
        let request = supabase.from("movies").select("*").order("rating", { ascending: false });
        if (query) request = request.ilike("title", `%${query.replace(/[%_,]/g, "")}%`);
        const { data, error } = await request.limit(100);
        if (error) {
            console.error("Supabase movie query failed:", error.message);
            return res.status(502).json({ success: false, error: "Unable to load the movie catalogue." });
        }
        const movies = (data || []).map(mapDatabaseMovie).filter((movie) => !type || movie.type === type);
        return res.json({ success: true, movies });
    } catch (error) {
        if (error.status) return res.status(error.status).json({ success: false, error: error.message });
        if (process.env.TMDB_API_KEY) {
            console.error("Movie catalogue request failed:", error.message);
            return res.status(502).json({ success: false, error: "Unable to load the movie catalogue." });
        }
        return next(error);
    }
});

module.exports = router;
