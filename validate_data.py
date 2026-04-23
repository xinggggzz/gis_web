"""校验 GeoJSON feature id 与数据库 map_id 的匹配关系"""
import json
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).parent / "data" / "canal.db"
GEOJSON_PATH = Path(__file__).parent / "data" / "canal.geojson"

def validate():
    with open(GEOJSON_PATH, "r", encoding="utf-8") as f:
        geojson = json.load(f)

    geo_ids = {feat["properties"]["id"] for feat in geojson["features"]}
    print(f"🗺️  GeoJSON 中共有 {len(geo_ids)} 个 feature ID")

    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.execute("SELECT DISTINCT map_id FROM oral_histories")
    db_ids = {row[0] for row in cur.fetchall()}
    conn.close()
    print(f"🗄️  数据库中共有 {len(db_ids)} 个不同的 map_id")

    # 检查覆盖情况
    matched = geo_ids & db_ids
    geo_only = geo_ids - db_ids
    db_only = db_ids - geo_ids

    print(f"\n✅ 匹配的 ID ({len(matched)} 个): {sorted(matched)}")
    if geo_only:
        print(f"⚠️ 仅在 GeoJSON 中的 ID ({len(geo_only)} 个): {sorted(geo_only)}")
    if db_only:
        print(f"❌ 仅在数据库中的 ID ({len(db_only)} 个): {sorted(db_only)}")

    if not geo_only and not db_only:
        print("\n🎉 完美匹配！所有 GeoJSON feature 都有对应的口述史数据。")
    elif not db_only:
        print(f"\n✅ 数据库中的所有 map_id 都能在 GeoJSON 中找到对应 feature。")
        print(f"   有 {len(geo_only)} 个 GeoJSON feature 暂无口述史数据（可后续补充）。")
    else:
        print(f"\n❌ 存在 {len(db_only)} 个 map_id 在 GeoJSON 中找不到对应 feature，请检查数据！")

if __name__ == "__main__":
    validate()
