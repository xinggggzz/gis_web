"""
口述史 DOCX 导入脚本
功能：读取 口述史/ 目录下的 docx 文件，提取文字和图片，
      存入独立的 oral_narratives 数据库表，图片保存到 uploads/oral_images/
"""
import json
import os
import sqlite3
import uuid
from pathlib import Path

from docx import Document
from docx.opc.constants import RELATIONSHIP_TYPE as RT

BASE_DIR = Path(__file__).parent
DB_PATH = BASE_DIR / "data" / "canal.db"
ORAL_DIR = BASE_DIR / "口述史"
IMAGE_DIR = BASE_DIR / "uploads" / "oral_images"
GEOJSON_PATH = BASE_DIR / "data" / "canal.geojson"


def get_map_id_by_name(name):
    """根据遗产点名称查找 map_id"""
    with open(GEOJSON_PATH, "r", encoding="utf-8") as f:
        geo = json.load(f)
    for feat in geo["features"]:
        if feat["properties"]["name"] == name:
            return feat["properties"]["id"]
    # 模糊匹配
    for feat in geo["features"]:
        if name in feat["properties"]["name"] or feat["properties"]["name"] in name:
            return feat["properties"]["id"]
    return None


def extract_docx(docx_path, site_name):
    """
    从 docx 文件中完整提取所有文字（段落+表格+文本框）和图片。
    返回: (text_content, image_paths_list)
    """
    doc = Document(docx_path)
    IMAGE_DIR.mkdir(parents=True, exist_ok=True)

    paragraphs = []
    images = []

    # 1. 提取段落文字
    for para in doc.paragraphs:
        text = para.text.strip()
        if text:
            paragraphs.append(text)

    # 2. 提取表格内容
    for table in doc.tables:
        for row in table.rows:
            row_texts = [cell.text.strip() for cell in row.cells if cell.text.strip()]
            if row_texts:
                paragraphs.append(" | ".join(row_texts))

    # 3. 提取文本框 (WordprocessingShape) 中的文字
    ns = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
          'wps': 'http://schemas.microsoft.com/office/word/2010/wordprocessingShape'}
    for txbx_p in doc.element.body.findall('.//wps:txbx//w:p', ns):
        runs = txbx_p.findall('.//w:t', ns)
        txt = "".join(r.text for r in runs if r.text)
        if txt.strip():
            paragraphs.append(txt.strip())

    # 4. 提取嵌入图片
    for rel in doc.part.rels.values():
        if "image" in rel.reltype:
            image_data = rel.target_part.blob
            ext = rel.target_part.content_type.split("/")[-1]
            if ext == "jpeg":
                ext = "jpg"
            img_name = f"{site_name}_{uuid.uuid4().hex[:8]}.{ext}"
            img_path = IMAGE_DIR / img_name
            with open(img_path, "wb") as f:
                f.write(image_data)
            images.append(f"/uploads/oral_images/{img_name}")

    full_text = "\n".join(paragraphs)
    return full_text, images


def init_oral_table():
    """创建口述史专用表"""
    conn = sqlite3.connect(DB_PATH)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS oral_narratives (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            map_id TEXT NOT NULL,
            site_name TEXT NOT NULL,
            title TEXT NOT NULL,
            content TEXT,
            images TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    conn.execute("CREATE INDEX IF NOT EXISTS idx_oral_map_id ON oral_narratives(map_id)")
    conn.commit()
    conn.close()
    print("✓ oral_narratives 表已就绪")


def import_all():
    """扫描并导入所有口述史"""
    init_oral_table()

    conn = sqlite3.connect(DB_PATH)
    # 清空旧数据，避免重复
    conn.execute("DELETE FROM oral_narratives")
    conn.commit()

    imported = 0
    for folder in sorted(ORAL_DIR.iterdir()):
        if not folder.is_dir():
            continue
        site_name = folder.name
        map_id = get_map_id_by_name(site_name)
        if not map_id:
            print(f"✗ 跳过「{site_name}」: 未在 GeoJSON 中找到匹配的遗产点")
            continue

        # 查找 docx 文件
        docx_files = list(folder.glob("*.docx"))
        if not docx_files:
            print(f"✗ 跳过「{site_name}」: 文件夹内无 .docx 文件")
            continue

        for docx_file in docx_files:
            title = docx_file.stem  # 用文件名（不含扩展名）作为标题
            print(f"  导入: {site_name}/{docx_file.name} -> {map_id}")
            text, images = extract_docx(docx_file, site_name)
            images_json = json.dumps(images, ensure_ascii=False)

            conn.execute(
                "INSERT INTO oral_narratives (map_id, site_name, title, content, images) VALUES (?,?,?,?,?)",
                (map_id, site_name, title, text, images_json)
            )
            imported += 1

    conn.commit()
    total = conn.execute("SELECT COUNT(*) FROM oral_narratives").fetchone()[0]
    conn.close()
    print(f"\n✓ 导入完成! 共 {imported} 篇口述史入库, 数据库总计 {total} 条记录")


if __name__ == "__main__":
    import_all()
