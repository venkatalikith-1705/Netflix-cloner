
from flask import Flask, render_template, request, jsonify, session
from werkzeug.security import generate_password_hash, check_password_hash
from functools import wraps
import sqlite3
from pathlib import Path

app = Flask(__name__)
app.secret_key = "streamflix-secret-key-change-before-deployment"

DB_PATH = Path(__file__).with_name("streamflix.db")


# DATABASE CONNECTION
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


# CREATE DATABASE TABLES AND SAMPLE MOVIES
def init_db():
    with get_db() as db:

        db.executescript("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS movies (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            genre TEXT NOT NULL,
            content_type TEXT NOT NULL,
            release_year INTEGER,
            rating REAL,
            description TEXT,
            poster_url TEXT,
            trailer_search TEXT
        );

        CREATE TABLE IF NOT EXISTS watchlist (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            movie_id INTEGER NOT NULL,
            added_at TEXT DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(user_id, movie_id),
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY(movie_id) REFERENCES movies(id) ON DELETE CASCADE
        );
        """)

        count = db.execute(
            "SELECT COUNT(*) FROM movies"
        ).fetchone()[0]

        if count == 0:

            movies = [
                ("The Dark Knight", "Action", "Movie", 2008, 9.0,
                 "Batman faces the Joker.",
                 "https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg",
                 "The Dark Knight official trailer"),

                ("Inception", "Sci-Fi", "Movie", 2010, 8.8,
                 "A thief enters people's dreams.",
                 "https://image.tmdb.org/t/p/w500/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg",
                 "Inception official trailer"),

                ("Interstellar", "Adventure", "Movie", 2014, 8.7,
                 "Explorers travel through space.",
                 "https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
                 "Interstellar official trailer"),

                ("Avatar", "Fantasy", "Movie", 2009, 7.9,
                 "Explore the world of Pandora.",
                 "https://image.tmdb.org/t/p/w500/kyeqWdyUXW608qlYkRqosgbbJyK.jpg",
                 "Avatar official trailer"),

                ("Avengers Endgame", "Action", "Movie", 2019, 8.4,
                 "The Avengers unite to save the universe.",
                 "https://image.tmdb.org/t/p/w500/or06FN3Dka5tukK1e9sl16pB3iy.jpg",
                 "Avengers Endgame official trailer"),

                ("Joker", "Drama", "Movie", 2019, 8.4,
                 "The story of a troubled comedian.",
                 "https://image.tmdb.org/t/p/w500/udDclJoHjfjb8Ekgsd4FDteOkCU.jpg",
                 "Joker official trailer"),

                ("John Wick", "Action", "Movie", 2014, 7.4,
                 "A retired assassin returns.",
                 "https://image.tmdb.org/t/p/w500/fZPSd91yGE9fCcCe6OoQr6E3Bev.jpg",
                 "John Wick official trailer"),

                ("Stranger Things", "Sci-Fi", "Series", 2016, 8.7,
                 "Friends discover supernatural events.",
                 "https://image.tmdb.org/t/p/w500/x2LSRK2Cm7MZhjluni1msVJ3wDF.jpg",
                 "Stranger Things official trailer"),

                ("Wednesday", "Comedy", "Series", 2022, 8.0,
                 "Wednesday investigates mysterious events.",
                 "https://image.tmdb.org/t/p/w500/9PFonBhy4cQy7Jz20NpMygczOkv.jpg",
                 "Wednesday official trailer"),

                ("Money Heist", "Crime", "Series", 2017, 8.2,
                 "A group plans an ambitious robbery.",
                 "https://image.tmdb.org/t/p/w500/reEMJA1uzscCbkpeRJeTT2bjqUp.jpg",
                 "Money Heist official trailer"),

                ("The Witcher", "Fantasy", "Series", 2019, 8.0,
                 "A monster hunter explores a fantasy world.",
                 "https://image.tmdb.org/t/p/w500/cZ0d3rtvXPVvuiX22sP79K3Hmjz.jpg",
                 "The Witcher official trailer"),

                ("Breaking Bad", "Crime", "Series", 2008, 9.5,
                 "A chemistry teacher enters the criminal world.",
                 "https://image.tmdb.org/t/p/w500/ztkUQFLlC19CCMYHW9o1zWhJRNq.jpg",
                 "Breaking Bad official trailer")
            ]

            db.executemany("""
                INSERT INTO movies
                (title, genre, content_type, release_year,
                 rating, description, poster_url, trailer_search)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, movies)


# LOGIN PROTECTION
def login_required(func):
    @wraps(func)
    def wrapper(*args, **kwargs):

        if not session.get("user_id"):
            return jsonify({"error": "Please log in first."}), 401

        return func(*args, **kwargs)

    return wrapper


# HOME PAGE
@app.route("/")
def home():
    return render_template("index.html")


# GET ALL MOVIES AND SEARCH MOVIES
@app.route("/api/movies", methods=["GET"])
def get_movies():

    search = request.args.get("q", "").strip()
    movie_type = request.args.get("type", "").strip()

    with get_db() as db:

        query = "SELECT * FROM movies WHERE 1=1"
        params = []

        if search:
            query += " AND (title LIKE ? OR genre LIKE ?)"
            params.extend([
                f"%{search}%",
                f"%{search}%"
            ])

        if movie_type in ["Movie", "Series"]:
            query += " AND content_type = ?"
            params.append(movie_type)

        query += " ORDER BY rating DESC"

        movies = db.execute(query, params).fetchall()

        return jsonify([dict(movie) for movie in movies])


# USER REGISTRATION
@app.route("/api/register", methods=["POST"])
def register():

    data = request.get_json(silent=True) or {}

    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not name or not email or len(password) < 6:
        return jsonify({
            "error": "Enter name, email and password with at least 6 characters."
        }), 400

    try:

        with get_db() as db:

            cursor = db.execute("""
                INSERT INTO users (name, email, password_hash)
                VALUES (?, ?, ?)
            """, (
                name,
                email,
                generate_password_hash(password)
            ))

            session["user_id"] = cursor.lastrowid
            session["user_name"] = name

        return jsonify({
            "message": "Registration successful!",
            "user": {
                "name": name,
                "email": email
            }
        })

    except sqlite3.IntegrityError:

        return jsonify({
            "error": "Email already registered."
        }), 409


# USER LOGIN
@app.route("/api/login", methods=["POST"])
def login():

    data = request.get_json(silent=True) or {}

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    with get_db() as db:

        user = db.execute("""
            SELECT * FROM users WHERE email = ?
        """, (email,)).fetchone()

    if user and check_password_hash(
        user["password_hash"], password
    ):

        session["user_id"] = user["id"]
        session["user_name"] = user["name"]

        return jsonify({
            "message": "Login successful!",
            "user": {
                "name": user["name"],
                "email": user["email"]
            }
        })

    return jsonify({
        "error": "Invalid email or password."
    }), 401


# USER LOGOUT
@app.route("/api/logout", methods=["POST"])
def logout():

    session.clear()

    return jsonify({
        "message": "Logged out successfully!"
    })


# CHECK LOGIN STATUS
@app.route("/api/me", methods=["GET"])
def current_user():

    if not session.get("user_id"):
        return jsonify({"logged_in": False})

    return jsonify({
        "logged_in": True,
        "name": session.get("user_name")
    })


# GET USER WATCHLIST
@app.route("/api/watchlist", methods=["GET"])
@login_required
def get_watchlist():

    with get_db() as db:

        movies = db.execute("""
            SELECT movies.*
            FROM movies
            JOIN watchlist
            ON movies.id = watchlist.movie_id
            WHERE watchlist.user_id = ?
            ORDER BY watchlist.added_at DESC
        """, (session["user_id"],)).fetchall()

    return jsonify([dict(movie) for movie in movies])


# ADD MOVIE TO WATCHLIST
@app.route("/api/watchlist/<int:movie_id>", methods=["POST"])
@login_required
def add_watchlist(movie_id):

    try:

        with get_db() as db:

            db.execute("""
                INSERT INTO watchlist (user_id, movie_id)
                VALUES (?, ?)
            """, (session["user_id"], movie_id))

        return jsonify({
            "message": "Movie added to My List!"
        })

    except sqlite3.IntegrityError:

        return jsonify({
            "error": "Movie already exists in My List."
        }), 409


# REMOVE MOVIE FROM WATCHLIST
@app.route("/api/watchlist/<int:movie_id>", methods=["DELETE"])
@login_required
def remove_watchlist(movie_id):

    with get_db() as db:

        db.execute("""
            DELETE FROM watchlist
            WHERE user_id = ? AND movie_id = ?
        """, (session["user_id"], movie_id))

    return jsonify({
        "message": "Movie removed from My List!"
    })


# RUN APPLICATION
if __name__ == "__main__":

    init_db()

    app.run(
        debug=True,
        host="127.0.0.1",
        port=5000
    )
