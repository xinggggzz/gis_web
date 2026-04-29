# 江苏大运河文化遗产 · 口述史数字档案系统

基于 GIS 的京杭大运河（江苏段）文化遗产数字化展示与管理平台，集成高精度航道数据、遗产点位信息和实地采集口述史资料，实现"以图索史、以史观地"的交互范式。

---

## 系统架构

```
┌─────────────────────────────────────────────────────┐
│                    前端 (Browser)                     │
│  index.html  app.js  style.css  Leaflet.js           │
│  开屏引导 | 地图交互 | 侧边详情 | 时间轴 | 搜索      │
└──────────────────────┬──────────────────────────────┘
                       │ HTTP / JSON API
┌──────────────────────┴──────────────────────────────┐
│               Flask 后端 (app.py)                     │
│  前台 API  │  管理后台 API  │  静态文件服务             │
│  GeoJSON 内存缓存  │  认证会话  │  操作日志             │
└──────────────┬──────────────────┬───────────────────┘
               │                  │
    ┌──────────┴─────┐    ┌──────┴─────────┐
    │   SQLite 数据库  │    │  GeoJSON 文件   │
    │   canal.db      │    │  canal.geojson │
    │   oral_histories│    │ real_canal.geo │
    │   activity_log  │    │   json         │
    │   oral_narratives│   └────────────────┘
    └────────────────┘
```

---

## 核心功能

### 1. GIS 地图交互
- **高德中文底图** + 艺术化 CSS 滤镜（四色图风格）
- **真实航道线**：基于 SHP 测绘数据转换的京杭大运河江苏段精确航线
- **遗产散点**：500+ 遗产点位，按类别颜色区分
- **图例面板**：运河主河段 / 重点遗产点位
- **江苏省边界**：叠加 GeoJSON 行政边界

### 2. 遗产数据浏览
- 点击地图要素 → 右侧抽屉面板展示详情
- **双栏信息**：数据史料（结构化）+ 口述史（叙事文档）
- 分类筛选下拉框，动态过滤地图与列表
- 图片网格展示，点击放大

### 3. 搜索系统
- 前端实时搜索（遗产点名称、类别）
- 搜索结果高亮匹配文字
- 点击结果 → 飞行定位 + 打开详情面板

### 4. 时间轴
- 按建造年代排列所有遗产点
- 朝代解析（春秋→战国→...→清→民国）
- 点击时间轴条目 → 飞行定位到对应地点

### 5. 数据统计
- 悬浮统计面板：口述史总数 + 分类环形图（柱状）

### 6. 开屏引导
- 背景图片 + 统计数字动画
- "探索运河记忆" 入口按钮

### 7. 管理后台
- 登录认证（会话机制），默认密码可配置
- **仪表盘**：数据概览 + 分类统计（带进度条）
- **口述史 CRUD**：分页列表、搜索、新建/编辑/删除、批量删除
- **数据管理**：
  - GeoJSON 文件上传（验证 FeatureCollection 格式）
  - XLSX 文件导入（追加/替换模式）
  - JSON 数据导出下载
  - 地图要素概览（关联口述史数量）
- **操作日志**：记录所有管理操作，支持分页

### 8. 键盘快捷键
- `ESC`：逐层关闭（搜索结果 → 统计面板 → 抽屉 → 时间轴）

---

## 目录结构

```text
D:\PythonCharm\gis\
├── app.py                   # Flask 主应用（所有 API 路由 + GeoJSON 缓存）
├── process_new_data.py      # 数据预处理：原始 JSON → GeoJSON + XLSX
├── convert_shp.py           # SHP 测绘数据 → real_canal.geojson
├── init_db.py               # 数据库建表（oral_histories + activity_log）
├── import_data.py           # XLSX → SQLite 数据导入
├── import_oral.py           # DOCX 口述史导入（文字+图片提取）
├── requirements.txt         # Python 依赖
│
├── data/
│   ├── new_jiangsu.json     # 原始数据源（500+ 遗址条目 JSON）
│   ├── canal.geojson        # 遗产点位 + 简化运河线（由 process_new_data 生成）
│   ├── real_canal.geojson   # 真实航道（由 convert_shp 生成）
│   ├── oral_histories.xlsx  # 结构化口述史数据（由 process_new_data 生成）
│   └── canal.db             # SQLite 数据库
│
├── canal/
│   └── 京杭大运河2024.shp   # 原始 SHP 测绘数据（含 .dbf .prj .shx 等）
│
├── 口述史/
│   ├── 清明桥历史文化街区/   # 12 个遗产点的口述史 DOCX 文件
│   ├── 京口闸遗址/
│   ├── 宝带桥/
│   ├── 瘦西湖/
│   └── ...                  # 每文件夹含 .docx 文件，含文字+图片
│
├── templates/
│   ├── index.html           # 前台 GIS 页面
│   └── admin.html           # 管理后台（登录 + 管理面板）
│
├── static/
│   ├── css/
│   │   ├── style.css        # 前台样式（深蓝星空 + 琉璃金配色）
│   │   └── admin.css        # 后台样式（水墨运河风格）
│   ├── js/
│   │   ├── app.js           # 前台 GIS 交互逻辑
│   │   └── admin.js         # 后台管理逻辑
│   └── images/
│       └── canal_bg.png     # 开屏背景图
│
└── uploads/
    └── oral_images/         # 从 DOCX 提取的图片资源
```

---

## 数据流水线

```
new_jiangsu.json (原始数据)
        │
        ▼
process_new_data.py
        │
        ├──▶ canal.geojson       (遗产点位 + 简化运河 LineString)
        └──▶ oral_histories.xlsx (结构化表格数据)
                 │
                 ▼
          init_db.py → create tables
                 │
                 ▼
          import_data.py → XLSX → SQLite
                 │
                 ▼
          oral_histories 表

canal/*.shp (测绘数据)
        │
        ▼
convert_shp.py
        │
        ▼
real_canal.geojson (精确航道)

口述史/*.docx (Word 文档)
        │
        ▼
import_oral.py
        │
        ├──▶ 提取文字 → oral_narratives 表
        └──▶ 提取图片 → uploads/oral_images/
```

### 数据更新流程

修改 `data/new_jiangsu.json` 后按顺序执行：

```bash
python process_new_data.py    # 重新生成 GeoJSON + XLSX
python init_db.py             # 重建数据库表
python import_data.py         # 重新导入数据
```

航道更新：替换 `canal/` 目录下的 SHP 文件后运行：

```bash
python convert_shp.py         # 生成新的 real_canal.geojson
```

口述史更新：在 `口述史/` 目录下添加新遗产点文件夹和 DOCX 文件后运行：

```bash
python import_oral.py         # 导入文字和图片到数据库
```

---

## 技术栈

| 层级       | 技术                                    |
| ---------- | --------------------------------------- |
| 前端框架   | Vanilla JS + Leaflet.js 1.9.4           |
| 地图底图   | 高德地图（AMap 中文彩色瓦片）             |
| 行政边界   | DataV GeoJSON API                       |
| 后端框架   | Python 3.10+ / Flask 3.1.3              |
| 数据库     | SQLite 3                                |
| 数据处理   | pandas / openpyxl / pyshp               |
| DOCX 解析  | python-docx                             |
| 配色方案   | 深邃星空蓝 + 琉璃金 / 水墨运河风格       |

---

## 环境部署

```bash
# 1. 创建并激活 Conda 环境
conda create -n gis_web python=3.10
conda activate gis_web

# 2. 安装依赖
pip install -r requirements.txt

# 3. 数据初始化（首次部署）
python process_new_data.py
python init_db.py
python import_data.py
python import_oral.py

# 4. 可选：导入真实航道
python convert_shp.py

# 5. 启动应用
python app.py
# → 访问 http://127.0.0.1:5000

# Windows 编码处理（如遇控制台乱码）
set PYTHONIOENCODING=utf-8
```

---

## API 文档

### 前台 API

| 端点                       | 方法 | 功能                               |
| -------------------------- | ---- | ---------------------------------- |
| `/api/init`                | GET  | 初始化聚合：GeoJSON + 统计数据     |
| `/api/geojson`             | GET  | 获取 GeoJSON 数据                  |
| `/api/features`            | GET  | 获取所有遗产点列表（id/name/type） |
| `/api/stories/<map_id>`    | GET  | 获取指定遗产点的数据史料           |
| `/api/oral/<map_id>`       | GET  | 获取指定遗产点的口述史             |
| `/api/stories/filter`      | GET  | 按分类筛选口述史                   |
| `/api/stats`               | GET  | 统计数据（总数 / 分类 / 地点）     |
| `/api/search?q=`           | GET  | 全文搜索口述史                     |
| `/api/timeline`            | GET  | 时间轴数据（按年代排序）           |

### 管理后台 API

| 端点                                   | 方法   | 功能                 |
| -------------------------------------- | ------ | -------------------- |
| `/admin/login`                         | POST   | 登录认证             |
| `/admin/logout`                        | GET    | 退出登录             |
| `/admin/api/stories`                   | GET    | 分页列出（含搜索）   |
| `/admin/api/stories`                   | POST   | 新建口述史           |
| `/admin/api/stories/<id>`              | GET    | 获取单条             |
| `/admin/api/stories/<id>`              | PUT    | 更新单条             |
| `/admin/api/stories/<id>`              | DELETE | 删除单条             |
| `/admin/api/stories/batch-delete`      | POST   | 批量删除             |
| `/admin/api/upload/geojson`            | POST   | 上传 GeoJSON 文件    |
| `/admin/api/upload/xlsx`               | POST   | 上传 XLSX 数据       |
| `/admin/api/export/download`           | GET    | 导出 JSON 下载       |
| `/admin/api/logs`                      | GET    | 操作日志（分页）     |
| `/admin/api/map_ids`                   | GET    | 获取所有可用 map_id  |
| `/admin/api/features_overview`         | GET    | 要素关联概览         |

---

## 关键设计说明

### GeoJSON 内存缓存
- 应用启动时预加载 `canal.geojson` 到全局变量 `_geojson_cache`
- 上传新文件时自动刷新缓存，避免重复磁盘 I/O
- `_feature_name_map` 提供 id→name 的 O(1) 快速查找

### 前端初始化合并
- `/api/init` 一次性返回 GeoJSON + 统计信息，代替多次往返请求
- 开屏统计数字从后端动态获取（显示真实的数据库记录数）

### 编码注意事项
- 原始 JSON/SHP/DOCX 均为 UTF-8 编码
- Windows 环境下运行脚本建议设置 `PYTHONIOENCODING=utf-8`
- SHP 转换时需确认编码参数（通常为 UTF-8 或 GBK）

### 浏览器缓存
- 修改 CSS/JS 后需 `Ctrl + F5` 强制刷新
- 避免因缓存导致前端代码未更新

### 管理后台默认密码
- `app.py` 中 `ADMIN_PASSWORD = "admin123"`
- 生产环境建议修改为强密码

---

## SHAPE 数据说明

`canal/` 目录包含京杭大运河 2024 年 SHP 矢量数据：
- `京杭大运河2024.shp` — 主文件（几何数据）
- `京杭大运河2024.dbf` — 属性数据（含 NAME 等字段）
- `京杭大运河2024.prj` — 投影坐标系定义（WGS 84 / EPSG:4326）
- `京杭大运河2024.shx` — 空间索引
- `京杭大运河2024.sbx` / `京杭大运河2024.sbn` — 空间索引文件
- `京杭大运河2024.cpg` — 编码声明

---

## 待办与扩展方向

- [ ] 多媒体优化：详情页音视频加载性能与兼容性提升
- [ ] 搜索增强：扩展至全文搜索（历史背景、相关事件等字段）
- [ ] 口述史管理前端：后台增加口述史（oral_narratives）的管理界面
- [ ] 图片上传：管理后台支持图片直接上传
- [ ] 用户权限：多级管理员账号体系
- [ ] 移动端深度适配：触控手势优化

---

**© 2026 江苏大运河数字人文研究团队**
