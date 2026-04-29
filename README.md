# 🏛️ 大运河数字人文专题网站 (Grand Canal Digital Humanities)

## 1. 项目简介
本项目是一个专注于**江苏大运河文化遗产保护与口述史数字化呈现**的 Web GIS 交互系统。通过地理信息系统（GIS）将江苏段运河的真实航道数据、遗产点矢量数据与实地采集的口述史资料进行关联，实现"以图索史、以史观地"的展示范式。

### 核心特性 (v4.0 优化重构版)
- **深蓝视觉风格**: 采用"深邃星空蓝 + 琉璃金"的高端配色，大屏仪表盘布局，适配专业人文科研展示。
- **高精度真实航线**: 集成真实 SHP 测绘数据转换而来的京杭大运河江苏段航道图，并以**运河蓝**高亮标记。
- **自动化数据管线**: 内置从原始 JSON 到 GeoJSON、XLSX 以及 SQLite 数据库的全自动处理流程。
- **交互式 GIS**: 基于 Leaflet.js，支持分类过滤、全局搜索、侧边详情面板与地图要素联动。
- **管理后台**: 具备完善的数据导入、导出、批量管理与操作日志追踪功能。
- **性能优化**: GeoJSON 内存缓存、合并初始化 API、前端单次请求加载。
- **体验增强**: 加载动画、搜索面板、ESC 快捷键、响应式移动端适配。

---

## 2. 技术架构与依赖
- **前端**: HTML5, CSS3, JS (Vanilla), Leaflet.js
- **后端**: Python 3.10+, Flask 3.1.3, SQLite 3
- **核心库**: 
  - `pandas`, `openpyxl`: 处理口述史 XLSX 数据。
  - `pyshp`: 用于将专业 SHP 矢量数据转换为 Web GeoJSON。
- **地图源**: 高德地图 (AMap) 中文彩色底图 + 自定义 CSS 艺术滤镜（四色图风格）。

---

## 3. 目录结构与关键文件
```text
d:\PythonCharm\gis\
├── app.py                  # Flask 主应用 (含 API、GeoJSON 缓存、管理后台)
├── process_new_data.py     # 数据预处理脚本：将原始 JSON 拆分为 GeoJSON 和 XLSX
├── convert_shp.py          # SHP 转换脚本：将 canal/ 目录下的 SHP 转换为 real_canal.geojson
├── init_db.py              # 数据库初始化 (创建表结构)
├── import_data.py          # 数据同步：将 XLSX 内容导入 SQLite
├── requirements.txt        # Python 依赖
├── canal/                  # 存放原始 SHP 测绘数据 (京杭大运河2024.shp 等)
├── data/                   # 系统核心数据区
│   ├── new_jiangsu.json    # 甲方提供的原始总数据 (500+遗址)
│   ├── real_canal.geojson  # 转换后的真实航道线数据 (蓝色)
│   ├── canal.geojson       # 自动生成的遗产点数据 (散点)
│   └── canal.db            # 系统运行数据库
├── templates/
│   ├── index.html          # 前台 GIS 页面
│   └── admin.html          # 管理后台页面
├── static/
│   ├── css/
│   │   ├── style.css       # 前台深蓝主题样式
│   │   └── admin.css       # 后台管理样式
│   ├── js/
│   │   ├── app.js          # 前台 GIS 逻辑
│   │   └── admin.js        # 后台管理逻辑
│   └── images/
│       └── canal_bg.png    # 开屏背景图
└── uploads/                # 用户上传文件目录
```

---

## 4. 维护者/接手 Agent 指导手册 (重要)

### 🚀 环境准备
1. **环境激活**: 必须使用 `conda activate gis_web`。
2. **编码处理**: Windows 环境下运行脚本请务必添加 `$env:PYTHONIOENCODING='utf-8'` 前缀。

### 🔄 数据更新流程 (三部曲)
如果您修改了 `data/new_jiangsu.json`（例如删除了某个遗址点），请按顺序执行：
1. `python process_new_data.py` (更新 GeoJSON 和 XLSX)
2. `python init_db.py` (清空数据库旧表)
3. `python import_data.py` (重新同步数据)

### 🗺️ 航道更新
若要更新地图上的蓝色航线，请将新的 SHP 文件放入 `canal/` 目录，检查 `convert_shp.py` 中的编码（通常为 UTF-8），然后运行该脚本。

### ⚠️ 注意事项
- **前端 JS**: `renderMapFeatures` 函数已被声明为 `async`。后续修改时，若涉及 `fetch` 加载新图层，请务必保持异步逻辑。
- **GeoJSON 缓存**: 后端使用内存缓存加速 GeoJSON 读取。上传新 GeoJSON 时会自动刷新缓存。
- **浏览器缓存**: 修改 CSS 或 JS 后，请务必提醒用户使用 **`Ctrl + F5`** 强制刷新。
- **背景图片**: 主页背景图位于 `/static/images/canal_bg.png`，在 `style.css` 中引用。

---

## 5. 后续待办
1. **多媒体优化**: 进一步完善详情页对音视频文件的兼容性与加载速度。
2. **搜索增强**: 可扩展至全文搜索（历史背景、相关事件等字段）。

---
**© 2026 江苏大运河数字人文研究团队**
