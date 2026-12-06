require("dotenv").config({ path: require("path").join(__dirname, ".env") });
const path = require("path");
const express = require("express");
const { rateLimit } = require("express-rate-limit");

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(express.json({ limit: "100kb" }));

const movieRoutes = require("./routes/movieRoutes");
const authRoutes = require("./routes/authRoutes");
const watchlistRoutes = require("./routes/watchlistRoutes");

app.use("/api/movies", movieRoutes);
app.use("/api/auth", rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { success: false, error: "Too many authentication attempts. Try again later." }
}), authRoutes);
app.use("/api/watchlist", watchlistRoutes);

app.get("/api/health", (req, res) => {
    res.json({ success: true, status: "ok" });
});

app.use(express.static(path.join(__dirname, "..", "static")));

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "..", "templates", "index.html"));
});

app.use("/api", (req, res) => {
    res.status(404).json({ success: false, error: "API route not found." });
});

app.use((err, req, res, next) => {
    console.error("Request failed:", err.message);
    res.status(err.status || 500).json({
        success: false,
        error: err.status === 400 ? "Invalid request body." : "Internal server error."
    });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`StreamFlix server listening on port ${PORT}`);
});