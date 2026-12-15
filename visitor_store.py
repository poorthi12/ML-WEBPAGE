import os
import sqlite3
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent
configured_path = os.environ.get("VISITOR_DB_PATH")

if configured_path:
    DB_PATH = Path(configured_path).expanduser()
    if not DB_PATH.is_absolute():
        DB_PATH = BASE_DIR / DB_PATH
elif os.environ.get("VERCEL"):
    DB_PATH = Path("/tmp/visitor_data.sqlite3")
else:
    DB_PATH = BASE_DIR / "visitor_data.sqlite3"


def initialize_visitor_store():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(DB_PATH) as connection:
        columns = {
            row[1]
            for row in connection.execute("PRAGMA table_info(visitors)")
        }
        if {"latitude", "longitude", "accuracy"} & columns:
            connection.execute(
                """
                CREATE TABLE visitors_without_location (
                    id INTEGER PRIMARY KEY,
                    visited_at TEXT NOT NULL
                )
                """
            )
            connection.execute(
                """
                INSERT INTO visitors_without_location (id, visited_at)
                SELECT id, visited_at FROM visitors
                """
            )
            connection.execute("DROP TABLE visitors")
            connection.execute(
                "ALTER TABLE visitors_without_location RENAME TO visitors"
            )

        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS visitors (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                visited_at TEXT NOT NULL
            )
            """
        )


def record_visit(record=True):
    with sqlite3.connect(DB_PATH) as connection:
        connection.row_factory = sqlite3.Row
        visitor_id = None
        if record:
            cursor = connection.execute(
                "INSERT INTO visitors (visited_at) VALUES (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))"
            )
            visitor_id = cursor.lastrowid
        count = connection.execute("SELECT COUNT(*) FROM visitors").fetchone()[0]
    return {
        "visitor_id": visitor_id,
        "count": count,
    }
