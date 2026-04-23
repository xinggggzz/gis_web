"""大运河数字人文专题网站 — Flask 全栈后端 v3"""
import json
import os
import sqlite3
from datetime import datetime
from functools import wraps
from pathlib import Path

import pandas as pd
from flask import (Flask, jsonify, render_template, request,
                   send_from_directory, session, redirect, url_for, flash,
                   Response)
from werkzeug.utils import secure_filename

BASE_DIR = Path(__file__).parent
DB_PATH = BASE_DIR / "data" / "canal.db"
GEOJSON_PATH = BASE_DIR / "data" / "canal.geojson"
UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

app = Flask(__name__)
app.secret_key = "canal_heritage_2026_secret_key"
ADMIN_PASSWORD = "admin123"  # 可修改


# ==================== 数据库助手 ====================

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db_if_needed():
    """确保数据库和表存在"""
    DB_PATH.parent.mkdir(exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS oral_histories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            map_id TEXT NOT NULL,
            title TEXT NOT NULL,
            interviewee TEXT,
            interviewer TEXT,
            interview_date TEXT,
            content TEXT,
            lat REAL,
            lng REAL,
            media_url TEXT,
            category TEXT,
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


def log_activity(action, target_type=None, target_id=None, detail=None):
    """记录操作日志"""
    try:
        conn = get_db()
        conn.execute(
            "INSERT INTO activity_log (action, target_type, target_id, detail) VALUES (?,?,?,?)",
            (action, target_type, target_id, detail)
        )
        conn.commit()
        conn.close()
    except Exception:
        pass


# ==================== 认证 ====================

def login_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if not session.get("admin_logged_in"):
            if request.is_json or request.path.startswith("/admin/api"):
                return jsonify({"error": "未登录"}), 401
            return redirect(url_for("admin_login"))
        return f(*args, **kwargs)
    return decorated


# ==================== 前台页面 ====================

@app.route("/")
def index():
    return render_template("index.html")


# ==================== 前台 API ====================

@app.route("/api/geojson")
def api_geojson():
    with open(GEOJSON_PATH, "r", encoding="utf-8") as f:
        return jsonify(json.load(f))


@app.route("/api/stories/<map_id>")
def api_stories(map_id):
    feature_name = _get_feature_name(map_id)
    conn = get_db()
    rows = conn.execute(
        "SELECT * FROM oral_histories WHERE map_id=? ORDER BY interview_date DESC", (map_id,)
    ).fetchall()
    conn.close()
    stories = [dict(r) for r in rows]
    return jsonify({"map_id": map_id, "feature_name": feature_name, "count": len(stories), "stories": stories})


@app.route("/api/features")
def api_features():
    with open(GEOJSON_PATH, "r", encoding="utf-8") as f:
        geojson = json.load(f)
    features = [{"id": f["properties"]["id"], "name": f["properties"]["name"],
                 "type": f["properties"].get("type", ""), "description": f["properties"].get("description", "")}
                for f in geojson["features"]]
    return jsonify({"features": features})


@app.route("/api/stats")
def api_stats():
    conn = get_db()
    total = conn.execute("SELECT COUNT(*) FROM oral_histories").fetchone()[0]
    by_cat = conn.execute("SELECT category, COUNT(*) c FROM oral_histories GROUP BY category ORDER BY c DESC").fetchall()
    by_loc = conn.execute("SELECT map_id, COUNT(*) c FROM oral_histories GROUP BY map_id ORDER BY c DESC").fetchall()
    conn.close()
    return jsonify({
        "total_stories": total,
        "by_category": [{"category": r[0], "count": r[1]} for r in by_cat],
        "by_location": [{"map_id": r[0], "count": r[1]} for r in by_loc]
    })


@app.route("/api/search")
def api_search():
    q = request.args.get("q", "").strip()
    if not q:
        return jsonify({"query": q, "count": 0, "results": []})
    conn = get_db()
    rows = conn.execute(
        "SELECT * FROM oral_histories WHERE title LIKE ? OR content LIKE ? OR interviewee LIKE ? OR category LIKE ? ORDER BY interview_date DESC LIMIT 50",
        (f"%{q}%", f"%{q}%", f"%{q}%", f"%{q}%")
    ).fetchall()
    conn.close()
    return jsonify({"query": q, "count": len(rows), "results": [dict(r) for r in rows]})


@app.route("/api/timeline")
def api_timeline():
    """时间线数据：按采访日期排序的所有口述史"""
    conn = get_db()
    rows = conn.execute(
        "SELECT id, map_id, title, interviewee, interview_date, category, lat, lng "
        "FROM oral_histories WHERE interview_date IS NOT NULL AND interview_date != '' "
        "ORDER BY interview_date ASC"
    ).fetchall()
    conn.close()
    return jsonify({"count": len(rows), "items": [dict(r) for r in rows]})


@app.route("/api/stories/filter")
def api_stories_filter():
    """按分类筛选口述史"""
    category = request.args.get("category", "").strip()
    if not category:
        return jsonify({"count": 0, "stories": []})
    conn = get_db()
    rows = conn.execute(
        "SELECT * FROM oral_histories WHERE category=? ORDER BY interview_date DESC", (category,)
    ).fetchall()
    conn.close()
    return jsonify({"category": category, "count": len(rows), "stories": [dict(r) for r in rows]})


# ==================== 管理后台页面 ====================

@app.route("/admin/login", methods=["GET", "POST"])
def admin_login():
    if request.method == "POST":
        if request.is_json:
            pw = request.json.get("password", "")
        else:
            pw = request.form.get("password", "")
        if pw == ADMIN_PASSWORD:
            session["admin_logged_in"] = True
            log_activity("登录", detail="管理员登录系统")
            if request.is_json:
                return jsonify({"success": True})
            return redirect(url_for("admin_page"))
        if request.is_json:
            return jsonify({"error": "密码错误"}), 401
        flash("密码错误")
    return render_template("admin.html", logged_in=False)


@app.route("/admin/logout")
def admin_logout():
    log_activity("登出", detail="管理员退出系统")
    session.pop("admin_logged_in", None)
    return redirect(url_for("admin_login"))


@app.route("/admin")
@login_required
def admin_page():
    return render_template("admin.html", logged_in=True)


# ==================== 管理后台 API ====================

@app.route("/admin/api/stories", methods=["GET"])
@login_required
def admin_list_stories():
    page = int(request.args.get("page", 1))
    per_page = int(request.args.get("per_page", 20))
    q = request.args.get("q", "").strip()
    conn = get_db()
    if q:
        where = "WHERE title LIKE ? OR content LIKE ? OR interviewee LIKE ? OR map_id LIKE ?"
        params = (f"%{q}%", f"%{q}%", f"%{q}%", f"%{q}%")
        total = conn.execute(f"SELECT COUNT(*) FROM oral_histories {where}", params).fetchone()[0]
        rows = conn.execute(
            f"SELECT * FROM oral_histories {where} ORDER BY id DESC LIMIT ? OFFSET ?",
            (*params, per_page, (page - 1) * per_page)
        ).fetchall()
    else:
        total = conn.execute("SELECT COUNT(*) FROM oral_histories").fetchone()[0]
        rows = conn.execute(
            "SELECT * FROM oral_histories ORDER BY id DESC LIMIT ? OFFSET ?",
            (per_page, (page - 1) * per_page)
        ).fetchall()
    conn.close()
    return jsonify({
        "total": total, "page": page, "per_page": per_page,
        "total_pages": (total + per_page - 1) // per_page,
        "stories": [dict(r) for r in rows]
    })


@app.route("/admin/api/stories", methods=["POST"])
@login_required
def admin_create_story():
    data = request.json
    required = ["map_id", "title"]
    for field in required:
        if not data.get(field):
            return jsonify({"error": f"缺少必填字段: {field}"}), 400
    conn = get_db()
    conn.execute(
        "INSERT INTO oral_histories (map_id,title,interviewee,interviewer,interview_date,content,lat,lng,media_url,category) VALUES (?,?,?,?,?,?,?,?,?,?)",
        (data["map_id"], data["title"], data.get("interviewee", ""), data.get("interviewer", ""),
         data.get("interview_date", ""), data.get("content", ""),
         data.get("lat"), data.get("lng"), data.get("media_url", ""), data.get("category", ""))
    )
    conn.commit()
    story_id = conn.execute("SELECT last_insert_rowid()").fetchone()[0]
    conn.close()
    log_activity("新建", "口述史", story_id, f"新建口述史「{data['title']}」")
    return jsonify({"success": True, "id": story_id}), 201


@app.route("/admin/api/stories/<int:story_id>", methods=["GET"])
@login_required
def admin_get_story(story_id):
    conn = get_db()
    row = conn.execute("SELECT * FROM oral_histories WHERE id=?", (story_id,)).fetchone()
    conn.close()
    if not row:
        return jsonify({"error": "未找到"}), 404
    return jsonify(dict(row))


@app.route("/admin/api/stories/<int:story_id>", methods=["PUT"])
@login_required
def admin_update_story(story_id):
    data = request.json
    conn = get_db()
    conn.execute(
        "UPDATE oral_histories SET map_id=?,title=?,interviewee=?,interviewer=?,interview_date=?,content=?,lat=?,lng=?,media_url=?,category=? WHERE id=?",
        (data.get("map_id"), data.get("title"), data.get("interviewee", ""), data.get("interviewer", ""),
         data.get("interview_date", ""), data.get("content", ""),
         data.get("lat"), data.get("lng"), data.get("media_url", ""), data.get("category", ""), story_id)
    )
    conn.commit()
    conn.close()
    log_activity("编辑", "口述史", story_id, f"编辑口述史「{data.get('title', '')}」")
    return jsonify({"success": True})


@app.route("/admin/api/stories/<int:story_id>", methods=["DELETE"])
@login_required
def admin_delete_story(story_id):
    conn = get_db()
    row = conn.execute("SELECT title FROM oral_histories WHERE id=?", (story_id,)).fetchone()
    title = row["title"] if row else "未知"
    conn.execute("DELETE FROM oral_histories WHERE id=?", (story_id,))
    conn.commit()
    conn.close()
    log_activity("删除", "口述史", story_id, f"删除口述史「{title}」")
    return jsonify({"success": True})


@app.route("/admin/api/stories/batch-delete", methods=["POST"])
@login_required
def admin_batch_delete():
    """批量删除口述史"""
    data = request.json
    ids = data.get("ids", [])
    if not ids:
        return jsonify({"error": "未选择条目"}), 400
    conn = get_db()
    placeholders = ",".join("?" * len(ids))
    conn.execute(f"DELETE FROM oral_histories WHERE id IN ({placeholders})", ids)
    conn.commit()
    conn.close()
    log_activity("批量删除", "口述史", None, f"批量删除 {len(ids)} 条口述史")
    return jsonify({"success": True, "deleted": len(ids)})


@app.route("/admin/api/upload/geojson", methods=["POST"])
@login_required
def admin_upload_geojson():
    if "file" not in request.files:
        return jsonify({"error": "未选择文件"}), 400
    file = request.files["file"]
    if not file.filename.endswith(".geojson") and not file.filename.endswith(".json"):
        return jsonify({"error": "仅支持 .geojson 或 .json 文件"}), 400
    try:
        content = file.read().decode("utf-8")
        data = json.loads(content)
        if data.get("type") != "FeatureCollection" or "features" not in data:
            return jsonify({"error": "无效的 GeoJSON: 需要 FeatureCollection"}), 400
        # 验证每个 feature 都有 id 和 name
        for feat in data["features"]:
            props = feat.get("properties", {})
            if not props.get("id") or not props.get("name"):
                return jsonify({"error": f"Feature 缺少 id 或 name 属性"}), 400
        # 备份旧文件
        if GEOJSON_PATH.exists():
            backup = GEOJSON_PATH.with_suffix(f".backup_{datetime.now().strftime('%Y%m%d_%H%M%S')}.geojson")
            GEOJSON_PATH.rename(backup)
        with open(GEOJSON_PATH, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        count = len(data["features"])
        log_activity("上传", "GeoJSON", None, f"上传新 GeoJSON 文件，共 {count} 个 feature")
        return jsonify({"success": True, "message": f"已更新 GeoJSON，共 {count} 个 feature"})
    except json.JSONDecodeError:
        return jsonify({"error": "JSON 解析失败"}), 400


@app.route("/admin/api/upload/xlsx", methods=["POST"])
@login_required
def admin_upload_xlsx():
    if "file" not in request.files:
        return jsonify({"error": "未选择文件"}), 400
    file = request.files["file"]
    if not file.filename.endswith(".xlsx"):
        return jsonify({"error": "仅支持 .xlsx 文件"}), 400
    mode = request.form.get("mode", "append")  # append 或 replace
    try:
        df = pd.read_excel(file, engine="openpyxl")
        required_cols = {"map_id", "title"}
        if not required_cols.issubset(set(df.columns)):
            return jsonify({"error": f"XLSX 缺少必要列: {required_cols - set(df.columns)}"}), 400
        df["map_id"] = df["map_id"].astype(str).str.strip()
        df["title"] = df["title"].astype(str).str.strip()
        df = df[df["map_id"].str.len() > 0]
        df = df[df["title"].str.len() > 0]
        for col in ["media_url", "category", "interviewee", "interviewer", "content", "interview_date"]:
            if col in df.columns:
                df[col] = df[col].fillna("").astype(str).str.strip()
            else:
                df[col] = ""
        conn = get_db()
        if mode == "replace":
            conn.execute("DELETE FROM oral_histories")
        cols = ["map_id", "title", "interviewee", "interviewer", "interview_date", "content", "lat", "lng", "media_url", "category"]
        available = [c for c in cols if c in df.columns]
        df[available].to_sql("oral_histories", conn, if_exists="append", index=False)
        conn.commit()
        conn.close()
        mode_text = '替换' if mode == 'replace' else '追加'
        log_activity("导入", "XLSX", None, f"导入 {len(df)} 条记录（模式: {mode_text}）")
        return jsonify({"success": True, "message": f"已导入 {len(df)} 条记录（模式: {mode_text}）"})
    except Exception as e:
        return jsonify({"error": f"导入失败: {str(e)}"}), 400


@app.route("/admin/api/export")
@login_required
def admin_export():
    conn = get_db()
    rows = conn.execute("SELECT * FROM oral_histories ORDER BY id").fetchall()
    conn.close()
    return jsonify({"count": len(rows), "stories": [dict(r) for r in rows]})


@app.route("/admin/api/export/download")
@login_required
def admin_export_download():
    """导出为可下载的 JSON 文件"""
    conn = get_db()
    rows = conn.execute("SELECT * FROM oral_histories ORDER BY id").fetchall()
    conn.close()
    data = {"exported_at": datetime.now().isoformat(), "count": len(rows), "stories": [dict(r) for r in rows]}
    content = json.dumps(data, ensure_ascii=False, indent=2)
    log_activity("导出", "JSON", None, f"导出 {len(rows)} 条口述史数据")
    return Response(
        content,
        mimetype="application/json",
        headers={"Content-Disposition": f"attachment; filename=oral_histories_{datetime.now().strftime('%Y%m%d')}.json"}
    )


@app.route("/admin/api/logs")
@login_required
def admin_logs():
    """获取操作日志"""
    page = int(request.args.get("page", 1))
    per_page = int(request.args.get("per_page", 30))
    conn = get_db()
    total = conn.execute("SELECT COUNT(*) FROM activity_log").fetchone()[0]
    rows = conn.execute(
        "SELECT * FROM activity_log ORDER BY created_at DESC LIMIT ? OFFSET ?",
        (per_page, (page - 1) * per_page)
    ).fetchall()
    conn.close()
    return jsonify({
        "total": total, "page": page, "per_page": per_page,
        "total_pages": (total + per_page - 1) // per_page,
        "logs": [dict(r) for r in rows]
    })


@app.route("/admin/api/map_ids")
@login_required
def admin_map_ids():
    """获取 GeoJSON 中所有可用的 map_id"""
    with open(GEOJSON_PATH, "r", encoding="utf-8") as f:
        geojson = json.load(f)
    ids = [{"id": f["properties"]["id"], "name": f["properties"]["name"]} for f in geojson["features"]]
    return jsonify({"map_ids": ids})


@app.route("/admin/api/features_overview")
@login_required
def admin_features_overview():
    """地图要素概览：每个要素关联的口述史数量"""
    with open(GEOJSON_PATH, "r", encoding="utf-8") as f:
        geojson = json.load(f)
    conn = get_db()
    counts = {}
    for row in conn.execute("SELECT map_id, COUNT(*) c FROM oral_histories GROUP BY map_id").fetchall():
        counts[row[0]] = row[1]
    conn.close()
    result = []
    for f in geojson["features"]:
        p = f["properties"]
        result.append({
            "id": p["id"], "name": p["name"],
            "type": p.get("type", ""),
            "story_count": counts.get(p["id"], 0)
        })
    return jsonify({"features": result})


# ==================== 静态文件 ====================

@app.route("/data/<path:filename>")
def serve_data(filename):
    return send_from_directory(BASE_DIR / "data", filename)


@app.route("/uploads/<path:filename>")
def serve_uploads(filename):
    return send_from_directory(UPLOAD_DIR, filename)


# ==================== 辅助函数 ====================

def _get_feature_name(map_id):
    try:
        with open(GEOJSON_PATH, "r", encoding="utf-8") as f:
            geojson = json.load(f)
        for feat in geojson["features"]:
            if feat["properties"]["id"] == map_id:
                return feat["properties"]["name"]
    except Exception:
        pass
    return map_id


# ==================== 启动 ====================

if __name__ == "__main__":
    init_db_if_needed()
    app.run(debug=True, host="127.0.0.1", port=5000)
