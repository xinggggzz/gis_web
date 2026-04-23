"""初始化 SQLite 数据库"""
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).parent / "data" / "canal.db"

def init_db():
    DB_PATH.parent.mkdir(exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.execute("DROP TABLE IF EXISTS oral_histories")
    cur.execute("""
        CREATE TABLE oral_histories (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            map_id      TEXT    NOT NULL,
            title       TEXT    NOT NULL,
            interviewee TEXT,
            interviewer TEXT,
            interview_date TEXT,
            content     TEXT,
            lat         REAL,
            lng         REAL,
            media_url   TEXT,
            category    TEXT,
            created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    cur.execute("CREATE INDEX idx_map_id ON oral_histories(map_id)")
    conn.commit()
    conn.close()
    print(f"✅ 数据库已初始化 → {DB_PATH}")

if __name__ == "__main__":
    init_db()
