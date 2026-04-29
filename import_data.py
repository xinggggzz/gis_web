"""将 XLSX 口述史数据清洗并导入 SQLite"""
import sqlite3
import pandas as pd
from pathlib import Path

DB_PATH = Path(__file__).parent / "data" / "canal.db"
XLSX_PATH = Path(__file__).parent / "data" / "oral_histories.xlsx"

def import_data():
    if not XLSX_PATH.exists():
        print(f"❌ 未找到 {XLSX_PATH}，请先运行 generate_sample_data.py")
        return
    if not DB_PATH.exists():
        print(f"❌ 未找到 {DB_PATH}，请先运行 init_db.py")
        return

    df = pd.read_excel(XLSX_PATH, engine="openpyxl")
    print(f"📖 读取到 {len(df)} 条记录")

    # 数据清洗
    df["map_id"] = df["map_id"].astype(str).str.strip()
    df["title"] = df["title"].astype(str).str.strip()
    # Fill NA for other string fields or create them if missing
    str_cols = ["province", "city", "county", "protection_level", "category", "media_url", "construction_year", "historical_bg", "related_events", "related_people", "damage_degree", "repair_records"]
    for col in str_cols:
        if col in df.columns:
            df[col] = df[col].fillna("").astype(str).str.strip()
        else:
            df[col] = ""
    # lat/lng 保持为数值
    for col in ["lat", "lng"]:
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors="coerce")
        else:
            df[col] = None

    # 去除 map_id 或 title 为空的行
    before = len(df)
    df = df[df["map_id"].str.len() > 0]
    df = df[df["title"].str.len() > 0]
    if len(df) < before:
        print(f"⚠️ 清洗掉 {before - len(df)} 条无效记录")

    conn = sqlite3.connect(DB_PATH)
    conn.execute("DELETE FROM oral_histories")
    conn.commit()
    cols = ["map_id", "title", "province", "city", "county", "protection_level",
            "category", "lat", "lng", "media_url", "construction_year",
            "historical_bg", "related_events", "related_people",
            "damage_degree", "repair_records"]
    df[cols].to_sql("oral_histories", conn, if_exists="append", index=False)
    conn.close()
    print(f"✅ 成功导入 {len(df)} 条口述史记录到数据库")

if __name__ == "__main__":
    import_data()
