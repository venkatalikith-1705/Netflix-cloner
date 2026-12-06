const express = require("express");
const requireUser = require("../middleware/auth");
const { createSupabaseAdminClient } = require("../config/supabase");

const router = express.Router();
const movieFields = ["id", "title", "genre", "type", "year", "rating", "description", "image"];

function normalizeMovie(input) {
    if (!input || typeof input !== "object" || !Number.isSafeInteger(Number(input.id)) || Number(input.id) <= 0) {
        return null;
    }
    if (typeof input.title !== "string" || !input.title.trim() || input.title.length > 200) return null;

    const movie = {};
    for (const field of movieFields) movie[field] = input[field];
    return movie;
}

router.use(requireUser);

router.get("/", async (req, res) => {
    const { data, error } = await req.supabase
        .from("watchlist")
        .select("movie_id, added_at")
        .eq("user_id", req.user.id)
        .order("added_at", { ascending: false });

    if (error) {
        console.error("Supabase watchlist read failed:", error.message);
        return res.status(502).json({ success: false, error: "Unable to load your watchlist." });
    }

    const ids = (data || []).map((item) => item.movie_id);
    if (!ids.length) return res.json({ success: true, movies: [] });

    const { data: movies, error: movieError } = await req.supabase
        .from("movies")
        .select("id, title, description, genre, image_url, release_year, rating")
        .in("id", ids);
    if (movieError) {
        console.error("Supabase watchlist movie lookup failed:", movieError.message);
        return res.status(502).json({ success: false, error: "Unable to load your watchlist." });
    }

    const byId = new Map((movies || []).map((movie) => [String(movie.id), movie]));
    const normalized = ids.map((id) => byId.get(String(id))).filter(Boolean).map((movie) => ({
        id: movie.id,
        title: movie.title,
        genre: movie.genre || "Other",
        genres: (movie.genre || "Other").split(",").map((genre) => genre.trim()),
        type: "Movie",
        year: movie.release_year || "N/A",
        rating: Number(movie.rating || 0).toFixed(1),
        description: movie.description || "No description available.",
        image: movie.image_url || "/images/poster-placeholder.svg"
    }));

    return res.json({ success: true, movies: normalized });
});

router.post("/", async (req, res) => {
    const movie = normalizeMovie(req.body && req.body.movie);
    if (!movie) return res.status(400).json({ success: false, error: "A valid movie is required." });

    const movieId = Number(movie.id);
    const { data: existingMovie, error: lookupError } = await req.supabase
        .from("movies")
        .select("id")
        .eq("id", movieId)
        .maybeSingle();
    if (lookupError) {
        console.error("Supabase movie lookup failed:", lookupError.message);
        return res.status(502).json({ success: false, error: "Unable to verify this title." });
    }

    if (!existingMovie) {
        let admin;
        try {
            admin = createSupabaseAdminClient();
        } catch (error) {
            return res.status(error.status || 500).json({
                success: false,
                error: error.status ? error.message : "Unable to save this title."
            });
        }

        const { error: movieError } = await admin.from("movies").insert({
            id: movieId,
            title: movie.title.trim(),
            genre: typeof movie.genre === "string" ? movie.genre.slice(0, 300) : "Other",
            release_year: /^\d{4}$/.test(String(movie.year)) ? Number(movie.year) : null,
            rating: Number.isFinite(Number(movie.rating)) ? Number(movie.rating) : null,
            description: typeof movie.description === "string" ? movie.description.slice(0, 5000) : "",
            image_url: typeof movie.image === "string" && movie.image.startsWith("https://") ? movie.image.slice(0, 1000) : null
        });
        if (movieError && movieError.code !== "23505") {
            console.error("Supabase movie insert failed:", movieError.message);
            return res.status(502).json({ success: false, error: "Unable to save this title." });
        }
    }

    const { error } = await req.supabase.from("watchlist").insert({
        user_id: req.user.id,
        movie_id: movieId
    });
    if (error && error.code === "23505") return res.status(409).json({ success: false, error: "Title is already in your watchlist." });
    if (error) {
        console.error("Supabase watchlist save failed:", error.message);
        return res.status(502).json({ success: false, error: "Unable to update your watchlist." });
    }
    return res.status(201).json({ success: true });
});

router.delete("/:movieId", async (req, res) => {
    const movieId = Number(req.params.movieId);
    if (!Number.isSafeInteger(movieId) || movieId <= 0) {
        return res.status(400).json({ success: false, error: "Invalid movie ID." });
    }

    const { error } = await req.supabase.from("watchlist")
        .delete()
        .eq("user_id", req.user.id)
        .eq("movie_id", movieId);
    if (error) {
        console.error("Supabase watchlist delete failed:", error.message);
        return res.status(502).json({ success: false, error: "Unable to update your watchlist." });
    }
    return res.json({ success: true });
});

module.exports = router;
