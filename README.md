StreamFlix – Full Stack Student Project
A Netflix-inspired OTT catalogue demo built with Flask, SQLite, HTML, CSS and JavaScript.

Folder structure

StreamFlix_Full_Project/
├── app.py
├── streamflix.db
├── requirements.txt
├── README.md
├── templates/
│   └── index.html
└── static/
    ├── css/style.css
    └── js/script.js

Run in VS Code (Windows)

1. Install Python 3.10 or newer.
2. Open this folder in VS Code.
3. Open Terminal → New Terminal.
4. Run:
   python -m venv venv
   venv\Scripts\activate
   pip install -r requirements.txt
   python app.py
5. Open http://127.0.0.1:5000 in your browser.

The SQLite database streamflix.db is included. The app also creates missing tables and inserts the sample movies automatically when it starts.

Test account

Create your own account using the Sign up button. Passwords are stored as secure password hashes, not plain text.

Database tables

- users: account details and password hashes
- movies: movie/series catalogue
- watchlist: saved titles for each user

API endpoints

Method	Endpoint	Purpose
GET	/api/movies	List movies; optional ?q=batman
POST	/api/register	Create account
POST	/api/login	Log in
POST	/api/logout	Log out
GET	/api/me	Current login status
GET	/api/watchlist	Current user's saved movies
POST	/api/watchlist/<movie_id>	Add a movie
DELETE	/api/watchlist/<movie_id>	Remove a movie


Notes
- This is a learning/demo project, not Netflix and not a commercial streaming service.
- Trailer buttons search YouTube; they do not host or stream films.
- Movie poster images need an internet connection.
- Before public deployment, replace app.secret_key with a strong secret stored in an environment variable, disable debug mode, and add production security protections.
- Only use video content that you own or are licensed to stream.