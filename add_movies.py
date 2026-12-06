
import sqlite3

conn = sqlite3.connect("streamflix.db")
cursor = conn.cursor()

movies = [
    ("The Conjuring", "Horror", "Movie", 2013, 8.5, "A family experiences terrifying supernatural events.", "The Conjuring trailer"),
    ("Insidious", "Horror", "Movie", 2010, 8.0, "A family discovers a dark supernatural mystery.", "Insidious trailer"),
    ("Annabelle", "Horror", "Movie", 2014, 5.5, "A haunted doll brings terror to a family.", "Annabelle trailer"),
    ("IT", "Horror", "Movie", 2017, 7.3, "A group of children face a terrifying evil.", "IT movie trailer"),
    ("A Quiet Place", "Horror", "Movie", 2018, 7.5, "A family must stay silent to survive.", "A Quiet Place trailer"),

    ("The Notebook", "Romance", "Movie", 2004, 7.8, "A beautiful love story across many years.", "The Notebook trailer"),
    ("Titanic", "Romance", "Movie", 1997, 7.9, "Two people fall in love aboard a famous ship.", "Titanic trailer"),
    ("La La Land", "Romance", "Movie", 2016, 8.0, "A musician and an actress follow their dreams.", "La La Land trailer"),
    ("Me Before You", "Romance", "Movie", 2016, 7.4, "An unexpected relationship changes two lives.", "Me Before You trailer"),
    ("To All the Boys I've Loved Before", "Romance", "Movie", 2018, 7.0, "Secret love letters create unexpected romance.", "To All the Boys I've Loved Before trailer"),

    ("Shutter Island", "Thriller", "Movie", 2010, 8.2, "A detective investigates a mysterious disappearance.", "Shutter Island trailer"),
    ("Gone Girl", "Thriller", "Movie", 2014, 8.1, "A disappearance leads to shocking discoveries.", "Gone Girl trailer"),
    ("Se7en", "Thriller", "Movie", 1995, 8.6, "Two detectives investigate a series of crimes.", "Se7en trailer"),
    ("Prisoners", "Thriller", "Movie", 2013, 8.2, "A desperate father searches for his missing daughter.", "Prisoners trailer"),

    ("The Hangover", "Comedy", "Movie", 2009, 7.7, "Friends wake up after a wild night.", "The Hangover trailer"),
    ("Home Alone", "Comedy", "Movie", 1990, 7.7, "A young boy protects his home from burglars.", "Home Alone trailer"),
    ("Jumanji", "Adventure", "Movie", 1995, 7.1, "A magical board game brings adventure to life.", "Jumanji trailer"),
    ("Free Guy", "Comedy", "Movie", 2021, 7.1, "A video game character discovers his world.", "Free Guy trailer"),

    ("Avengers: Endgame", "Action", "Movie", 2019, 8.4, "Heroes unite for one final battle.", "Avengers Endgame trailer"),
    ("John Wick", "Action", "Movie", 2014, 7.4, "A retired assassin returns for revenge.", "John Wick trailer"),
    ("Interstellar", "Sci-Fi", "Movie", 2014, 8.7, "Explorers travel through space to save humanity.", "Interstellar trailer"),
    ("The Matrix", "Sci-Fi", "Movie", 1999, 8.7, "A hacker discovers the truth about reality.", "The Matrix trailer"),

    ("Wednesday", "Mystery", "Series", 2022, 8.0, "A student investigates mysterious events at school.", "Wednesday Netflix trailer"),
    ("Stranger Things", "Sci-Fi", "Series", 2016, 8.7, "Friends uncover supernatural secrets in their town.", "Stranger Things trailer"),
    ("Money Heist", "Thriller", "Series", 2017, 8.2, "A criminal mastermind plans an extraordinary heist.", "Money Heist trailer"),
    ("The Witcher", "Fantasy", "Series", 2019, 7.9, "A monster hunter explores a magical world.", "The Witcher trailer"),
    ("Friends", "Comedy", "Series", 1994, 8.9, "Six friends experience life and relationships together.", "Friends TV series trailer"),
    ("Dark", "Mystery", "Series", 2017, 8.7, "A disappearance reveals secrets across generations.", "Dark Netflix trailer"),
    ("The Last of Us", "Drama", "Series", 2023, 8.5, "Survivors travel through a dangerous world.", "The Last of Us trailer"),
    ("One Piece", "Adventure", "Series", 2023, 8.3, "A young pirate searches for legendary treasure.", "One Piece Netflix trailer")
]

added = 0

for movie in movies:
    cursor.execute(
        "SELECT id FROM movies WHERE title = ?",
        (movie[0],)
    )

    if cursor.fetchone() is None:
        cursor.execute("""
            INSERT INTO movies
            (title, genre, content_type, release_year, rating,
             description, poster_url, trailer_search)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            movie[0],
            movie[1],
            movie[2],
            movie[3],
            movie[4],
            movie[5],
            "https://placehold.co/300x450/171717/ffffff?text=StreamFlix",
            movie[6]
        ))
        added += 1

conn.commit()

cursor.execute("SELECT COUNT(*) FROM movies")
total = cursor.fetchone()[0]

print("Movies added successfully:", added)
print("Total movies in database:", total)

conn.close()
