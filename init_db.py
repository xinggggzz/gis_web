"""数据库初始化脚本 — 包含 oral_histories 和 activity_log 表"""
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).parent / "data" / "canal.db"
DB_PATH.parent.mkdir(exist_ok=True)

conn = sqlite3.connect(DB_PATH)

conn.execute("DROP TABLE IF EXISTS oral_histories")
conn.execute("""
    CREATE TABLE IF NOT EXISTS oral_histories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        map_id TEXT NOT NULL,
        title TEXT NOT NULL,
        province TEXT,
        city TEXT,
        county TEXT,
        protection_level TEXT,
        category TEXT,
        lat REAL,
        lng REAL,
        media_url TEXT,
        construction_year TEXT,
        historical_bg TEXT,
        related_events TEXT,
        related_people TEXT,
        damage_degree TEXT,
        repair_records TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
""")
conn.execute("CREATE INDEX IF NOT EXISTS idx_map_id ON oral_histories(map_id)")

conn.execute("""
    CREATE TABLE IF NOT EXISTS activity_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        action TEXT NOT NULL,
        target_type TEXT,
        target_id INTEGER,
        detail TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
""")
conn.execute("CREATE INDEX IF NOT EXISTS idx_log_time ON activity_log(created_at)")

conn.commit()
conn.close()
print("✅ 数据库初始化完成（oral_histories + activity_log）")
