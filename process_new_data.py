"""
从 new_jiangsu.json 提取数据，生成 canal.geojson 和 oral_histories.xlsx
"""
import json
import pandas as pd
from pathlib import Path

BASE_DIR = Path(__file__).parent
DATA_DIR = BASE_DIR / "data"
JSON_PATH = DATA_DIR / "new_jiangsu.json"
GEOJSON_PATH = DATA_DIR / "canal.geojson"
XLSX_PATH = DATA_DIR / "oral_histories.xlsx"

def process_data():
    with open(JSON_PATH, "r", encoding="utf-8") as f:
        data = json.load(f)
    
    # Skip the first element which is translation mapping
    records = data[1:]
    
    features = []
    xlsx_data = []
    
    for r in records:
        try:
            # Check for valid coordinates
            lat = float(r.get("纬度1", 0))
            lng = float(r.get("经度1", 0))
        except (ValueError, TypeError):
            lat, lng = None, None
            
        map_id = f"point_{r.get('序号', '')}"
        name = r.get("遗产点名称", "")
        
        # Build GeoJSON feature if coords exist
        if lat and lng:
            feature = {
                "type": "Feature",
                "properties": {
                    "id": map_id,
                    "name": name,
                    "type": "heritage_point",
                    "category": r.get("类型", "")
                },
                "geometry": {
                    "type": "Point",
                    "coordinates": [lng, lat]
                }
            }
            features.append(feature)
        
        # Build XLSX record
        xlsx_data.append({
            "map_id": map_id,
            "title": name,
            "province": r.get("省份", ""),
            "city": r.get("地级市", ""),
            "county": r.get("区县", ""),
            "protection_level": r.get("保护级别", ""),
            "category": r.get("类型", ""),
            "lat": lat,
            "lng": lng,
            "construction_year": r.get("建造年代", ""),
            "historical_bg": r.get("历史背景", ""),
            "related_events": r.get("相关事件", ""),
            "related_people": r.get("相关人物", ""),
            "damage_degree": r.get("损坏程度", ""),
            "repair_records": r.get("修缮记录", "")
        })
        
    # ===== 大运河江苏段 LineString =====
    # 京杭大运河江苏段简化线路（南→北）
    canal_line = {
        "type": "Feature",
        "properties": {
            "id": "canal_jiangsu",
            "name": "京杭大运河（江苏段）",
            "type": "segment",
            "category": ""
        },
        "geometry": {
            "type": "LineString",
            "coordinates": [
                # 苏州段
                [120.75, 31.22], [120.70, 31.26], [120.63, 31.30], [120.58, 31.35],
                # 无锡段
                [120.45, 31.45], [120.35, 31.52], [120.30, 31.57], [120.25, 31.62],
                # 常州段
                [120.10, 31.70], [119.97, 31.78], [119.88, 31.85],
                # 镇江/丹阳段
                [119.73, 31.95], [119.60, 32.05], [119.55, 32.10], [119.50, 32.18],
                # 扬州段
                [119.45, 32.25], [119.43, 32.32], [119.42, 32.39], [119.43, 32.45],
                # 高邮/邵伯段
                [119.44, 32.52], [119.46, 32.63], [119.47, 32.75], [119.45, 32.82],
                # 宝应段
                [119.35, 32.95], [119.28, 33.10], [119.22, 33.22],
                # 淮安段
                [119.18, 33.35], [119.15, 33.50], [119.10, 33.58], [119.02, 33.65],
                # 宿迁段
                [118.85, 33.72], [118.65, 33.80], [118.45, 33.88], [118.28, 33.96],
                # 邳州/新沂段
                [118.05, 34.05], [117.95, 34.15], [117.85, 34.22],
                # 徐州段
                [117.65, 34.25], [117.45, 34.26], [117.19, 34.27]
            ]
        }
    }
    features.insert(0, canal_line)  # 运河线放在最前面

    # Write GeoJSON
    geojson_collection = {
        "type": "FeatureCollection",
        "name": "江苏大运河文化遗产",
        "crs": {
            "type": "name",
            "properties": {
                "name": "urn:ogc:def:crs:EPSG::4326"
            }
        },
        "features": features
    }
    
    with open(GEOJSON_PATH, "w", encoding="utf-8") as f:
        json.dump(geojson_collection, f, ensure_ascii=False, indent=2)
        
    # Write XLSX
    df = pd.DataFrame(xlsx_data)
    df.to_excel(XLSX_PATH, index=False, engine="openpyxl")
    print(f"✅ 处理完成: 提取了 {len(features)} 个地理点位, {len(xlsx_data)} 条记录")

if __name__ == "__main__":
    process_data()
