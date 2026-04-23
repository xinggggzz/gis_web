# 🏛️ 大运河数字人文专题网站 (Grand Canal Digital Humanities)

## 1. 项目简介
本项目是一个专注于**江苏大运河文化遗产保护与口述史数字化呈现**的 Web GIS 交互系统。通过地理信息系统（GIS）将江苏段运河的河段矢量数据与实地采集的口述史资料（文字、音视频）进行 1:N 关联，实现“以图索史、以史观地”的数字人文研究与展示范式。

### 核心特性 (v3 水墨运河版)
- **水墨视觉风格**: 摒弃传统科技蓝，采用“水墨青+琉璃金”的国风配色体系，打造沉浸式开屏引导与浮动抽屉交互。
- **交互式地图**: 基于 Leaflet.js 和高德中文底图，支持运河河段高亮点击与特色“印章”遗产点交互。
- **时间轴与分类**: 新增线性时间轴视图浏览口述史，支持按民俗、水利等分类联动过滤地图要素。
- **全栈架构**: 后端采用 Flask，数据库使用轻量级 SQLite。
- **管理后台 (Admin)**: 完整的 CRUD 功能，新增**永久操作日志追踪**、**批量选择/删除**与**地图要素概览统计**。
- **多媒体支持**: 详情页内嵌音视频播放器，支持口述史影音资料的实时播放。
- **数据管线**: 支持 GeoJSON 文件的在线替换、XLSX 批量数据的追加或覆盖导入，以及**一键导出全部数据为 JSON**功能。

---

## 2. 技术架构
| 层级 | 技术选型 |
|------|------|
| **前端** | HTML5, CSS3 (Vanilla), JavaScript, Leaflet.js |
| **后端** | Python 3.10, Flask 3.1.3 |
| **数据库** | SQLite 3 |
| **数据处理** | Pandas, Openpyxl (用于 XLSX 导入) |
| **底图服务** | 高德地图 (AMap) 中文瓦片服务 |

---

## 3. 目录结构
```text
d:\PythonCharm\gis\
├── app.py                  # Flask 主应用 (包含 API 与管理后台逻辑)
├── init_db.py              # 数据库初始化脚本
├── import_data.py          # XLSX 数据导入工具
├── validate_data.py        # 数据一致性校验脚本
├── generate_sample_data.py # 样本口述史数据生成器
├── requirements.txt        # Python 依赖清单
├── README.md               # 项目说明文档
├── data/
│   ├── canal.geojson       # 运河地理矢量数据 (8河段 + 6遗产点)
│   ├── canal.db            # SQLite 数据库文件
│   └── oral_histories.xlsx # 原始口述史样本文件
├── static/
│   ├── css/
│   │   ├── style.css       # 前台 UI 样式
│   │   └── admin.css       # 后台管理系统样式
│   └── js/
│       ├── app.js          # 前台 GIS 交互逻辑
│       └── admin.js        # 后台管理业务逻辑
└── templates/
    ├── index.html          # 前台主页模板
    └── admin.html          # 后台管理页面模板
```

---

## 4. 环境配置与启动

### 第一步：创建 Conda 环境
本电脑使用 Conda 管理环境。请在终端执行：
```powershell
conda create -n gis_web python=3.10 -y
conda activate gis_web
pip install flask pandas openpyxl
```

### 第二步：数据初始化 (可选)
如果您需要重新生成演示数据，请依次运行：
```powershell
$env:PYTHONIOENCODING='utf-8'
python generate_sample_data.py  # 生成样本 Excel
python init_db.py               # 初始化数据库表结构
python import_data.py           # 导入样本数据到数据库
python validate_data.py         # 校验 GIS 与数据库 ID 匹配度
```

### 第三步：启动网站
```powershell
$env:PYTHONIOENCODING='utf-8'
python app.py
```
启动后访问：
- **前台**: `http://127.0.0.1:5000`
- **后台**: `http://127.0.0.1:5000/admin` (默认密码: `admin123`)

---

## 5. 数据规范
### 地理数据 (GeoJSON)
- 格式：WGS 84 坐标系。
- 必须包含属性：`id` (唯一标识), `name` (展示名称)。
- 存放位置：`data/canal.geojson` (可通过后台上传更新)。

### 内容数据 (口述史)
- 关联逻辑：通过 `map_id` 关联 GeoJSON 中的 `id`。
- XLSX 字段：`map_id`, `title`, `interviewee`, `interviewer`, `interview_date`, `content`, `lat`, `lng`, `media_url`, `category`。

---

## 6. 后续扩展方向
1. **音视频托管**: 当前 `media_url` 支持外部链接，后续可接入本地 OSS 存储。
2. **搜索增强**: 引入全文检索引擎（如 Whoosh）提升海量口述史文本的搜索效率。
3. **响应式优化**: 进一步优化移动端在地图操作上的用户体验。
4. **多用户权限**: 增加多级管理员账号管理功能。

---
**© 2026 江苏大运河数字人文研究团队**
