import shapefile
import json
import os

def convert_shp_to_geojson(shp_path, geojson_path):
    # Read the shapefile
    try:
        # Try different encodings for Chinese characters in attributes if needed
        # Standard for many Chinese SHPs is GBK or UTF-8
        reader = shapefile.Reader(shp_path, encoding='utf-8')
        fields = reader.fields[1:]
        field_names = [field[0] for field in fields]
        
        features = []
        for sr in reader.shapeRecords():
            atr = dict(zip(field_names, sr.record))
            geom = sr.shape.__geo_interface__
            features.append({
                "type": "Feature",
                "geometry": geom,
                "properties": atr
            })
        
        geojson = {
            "type": "FeatureCollection",
            "features": features
        }
        
        with open(geojson_path, "w", encoding="utf-8") as f:
            json.dump(geojson, f, ensure_ascii=False, indent=2)
        
        print(f"Successfully converted {shp_path} to {geojson_path}")
        return True
    except Exception as e:
        print(f"Error: {e}")
        return False

if __name__ == "__main__":
    shp_file = os.path.join("canal", "京杭大运河2024.shp")
    out_file = os.path.join("data", "real_canal.geojson")
    convert_shp_to_geojson(shp_file, out_file)
