/**
 * 大运河数字人文网站 — 前台交互 v4 (优化重构版)
 * 改进: 合并初始化API、搜索结果面板、键盘快捷键、加载状态
 */

// ==================== 状态管理 ====================
let state = {
    geojsonData: null,
    segmentLayer: null,
    pointLayer: null,
    selectedLayer: null,
    currentFilter: '',
    mapIdsWithStories: new Set(),
    categoryColors: {},
    searchTimeout: null
};

// ==================== 地图初始化 ====================
const map = L.map('map', { center: [32.8, 119.2], zoom: 8, zoomControl: false });
L.control.zoom({ position: 'bottomright' }).addTo(map);

// 中文彩色底图 (高德标准版 + 艺术滤镜)
L.tileLayer('https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=7&x={x}&y={y}&z={z}', {
    subdomains: ['1','2','3','4'], 
    maxZoom: 18,
    attribution: '&copy; 高德地图',
    className: 'thematic-map-tile'
}).addTo(map);


// ==================== 初始化流程 (合并API) ====================
async function init() {
    try {
        // 一次请求获取所有初始数据
        const resp = await fetch('/api/init');
        const data = await resp.json();
        
        state.geojsonData = data.geojson;
        const stats = data.stats;
        
        // 填充 Hero 统计 (口述史数量从后端动态获取)
        if (stats.oral_count !== undefined) {
            document.getElementById('hero-stat-stories').textContent = stats.oral_count;
        }
        // segments 和 points 固定在 HTML 中
        
        // 记录有口述史的遗产点 ID
        state.oralMapIds = new Set(stats.oral_map_ids || []);
        
        // 动态提取分类并分配颜色
        const cats = [...new Set(data.geojson.features.map(f => f.properties.category).filter(Boolean))];
        const palette = ['#e63946', '#457b9d', '#2a9d8f', '#f4a261', '#e9c46a', '#6d597a', '#355070', '#b56576', '#588157', '#0077b6'];
        cats.forEach((c, i) => {
            state.categoryColors[c] = palette[i % palette.length];
        });
        
        // 生成下拉框选项
        const select = document.getElementById('category-select');
        select.innerHTML = `<option value="">全部类别 (${cats.length} 种)</option>` + 
            cats.map(c => `<option value="${c}">${c}</option>`).join('');
        select.onchange = (e) => {
            state.currentFilter = e.target.value;
            renderMapFeatures();
        };

        await renderMapFeatures();
        await loadJiangsuBoundary();
        
    } catch (err) {
        console.error('初始化失败:', err);
    }
    
    // 隐藏加载遮罩
    const overlay = document.getElementById('loading-overlay');
    overlay.classList.add('fade-out');
    setTimeout(() => overlay.style.display = 'none', 600);
    
    setupEventListeners();
}

async function loadJiangsuBoundary() {
    try {
        const resp = await fetch('https://geo.datav.aliyun.com/areas_v3/bound/320000.json');
        const data = await resp.json();
        L.geoJSON(data, {
            style: {
                color: '#1a73e8',
                weight: 3,
                opacity: 0.8,
                dashArray: '5, 5',
                fill: true,
                fillColor: '#1a73e8',
                fillOpacity: 0.03
            },
            interactive: false
        }).addTo(map);
    } catch (err) { console.error('无法加载江苏边界:', err); }
}

// ==================== 地图渲染 ====================
async function renderMapFeatures() {
    if (state.segmentLayer) map.removeLayer(state.segmentLayer);
    if (state.pointLayer) map.removeLayer(state.pointLayer);

    // 运河航线蓝色样式
    const styleNormal = { color: '#0ea5e9', weight: 4, opacity: 0.8, lineJoin: 'round' };
    const styleHover = { color: '#38bdf8', weight: 6, opacity: 1 };
    const styleSelected = { color: '#0284c7', weight: 8, opacity: 1 };

    // 加载真实的运河航道数据
    try {
        const realCanalResp = await fetch('/data/real_canal.geojson');
        const realCanalData = await realCanalResp.json();
        
        state.segmentLayer = L.geoJSON(realCanalData, {
            style: (f) => {
                return state.selectedLayer?.feature === f ? styleSelected : styleNormal;
            },
            onEachFeature: (feature, layer) => {
                const name = feature.properties.NAME || "京杭大运河航道";
                layer.bindTooltip(name, { className: 'canal-tooltip', sticky: true });
                layer.on({
                    mouseover: () => { if(layer !== state.selectedLayer) layer.setStyle(styleHover); },
                    mouseout: () => { if(layer !== state.selectedLayer) layer.setStyle(styleNormal); },
                    click: () => onFeatureClick(feature, layer)
                });
            }
        }).addTo(map);
    } catch (e) {
        console.error("无法加载真实航道数据:", e);
    }

    // 加载遗产点数据
    state.pointLayer = L.geoJSON(state.geojsonData, {
        filter: f => {
            if (f.geometry.type !== 'Point') return false;
            if (state.currentFilter && f.properties.category !== state.currentFilter) return false;
            return true;
        },
        pointToLayer: (feature, latlng) => {
            const color = state.categoryColors[feature.properties.category] || '#e8d5a3';
            const icon = L.divIcon({
                className: 'heritage-marker-wrapper',
                html: `<div class="heritage-marker" style="background:${color}; box-shadow: 0 0 10px ${color}66;"></div>`,
                iconSize: [14, 14], iconAnchor: [7, 7]
            });
            return L.marker(latlng, { icon });
        },
        onEachFeature: (feature, layer) => {
            layer.bindTooltip(feature.properties.name, { className: 'canal-tooltip', direction: 'top', offset: [0,-20] });
            layer.on('click', () => onFeatureClick(feature, layer));
        }
    }).addTo(map);
}

// ==================== 交互逻辑 ====================
async function onFeatureClick(feature, layer) {
    if (state.selectedLayer) {
        state.selectedLayer.setStyle({ color: '#0ea5e9', weight: 4 });
    }
    
    if (feature.geometry.type === 'LineString') {
        layer.setStyle({ color: '#0284c7', weight: 8 });
        state.selectedLayer = layer;
    }

    document.getElementById('drawer-title').textContent = feature.properties.name || feature.properties.NAME || '详情';
    document.getElementById('drawer-panel').classList.add('open');
    document.getElementById('story-detail').classList.add('hidden');
    document.getElementById('stories-container').style.display = 'block';
    
    loadStories(feature.properties.id);
}

async function loadStories(featureId) {
    document.getElementById('drawer-loading').style.display = 'block';
    document.getElementById('stories-container').innerHTML = '';
    
    try {
        // 并行请求数据史料和口述史
        const [storiesResp, oralResp] = await Promise.all([
            fetch(`/api/stories/${featureId}`),
            fetch(`/api/oral/${featureId}`)
        ]);
        const storiesData = await storiesResp.json();
        const oralData = await oralResp.json();
        
        let stories = storiesData.stories;
        if (state.currentFilter) {
            stories = stories.filter(s => s.category === state.currentFilter);
        }
        
        document.getElementById('drawer-loading').style.display = 'none';
        
        let html = '';
        
        // 第一区块: 数据史料
        html += `<div class="drawer-section-title">📋 数据史料</div>`;
        if (stories.length === 0) {
            html += `<div class="empty-state-mini">此地暂无数据史料</div>`;
        } else {
            html += stories.map((s, i) => `
                <div class="story-card" onclick='showStoryDetail(${JSON.stringify(s).replace(/'/g, "&#39;")})' style="animation: slideUp ${0.3 + i*0.08}s ease-out both">
                    <div class="story-card-title">${esc(s.title)}</div>
                    <div class="story-meta">
                        <span class="story-cat">${esc(s.category)}</span>
                        <span>${esc(s.city || '')}</span>
                        <span>${esc(s.protection_level || '')}</span>
                    </div>
                    <div class="story-excerpt">${esc(s.historical_bg || '').substring(0, 80)}${s.historical_bg && s.historical_bg.length > 80 ? '...' : ''}</div>
                </div>
            `).join('');
        }
        
        // 第二区块: 口述史 (仅有数据时才显示)
        if (oralData.narratives.length > 0) {
            html += `<div class="drawer-section-title" style="margin-top:20px">📝 口述史</div>`;
            html += oralData.narratives.map((n, i) => `
                <div class="oral-card" onclick='showOralDetail(${JSON.stringify(n).replace(/'/g, "&#39;")})' style="animation: slideUp ${0.5 + i*0.1}s ease-out both">
                    <div class="oral-card-header">
                        <span class="oral-icon">📝</span>
                        <span class="oral-title">${esc(n.title)}</span>
                    </div>
                    <div class="oral-excerpt">${esc(n.content || '').substring(0, 120)}${n.content && n.content.length > 120 ? '...' : ''}</div>
                    ${n.images && n.images.length > 0 ? `<div class="oral-img-count">📷 ${n.images.length} 张图片</div>` : ''}
                </div>
            `).join('');
        }
        
        document.getElementById('stories-container').innerHTML = html;

    } catch(err) { console.error(err); }
}

// 口述史详情展示
window.showOralDetail = function(narrative) {
    document.getElementById('stories-container').style.display = 'none';
    const detail = document.getElementById('story-detail');
    detail.classList.remove('hidden');

    document.getElementById('detail-title').textContent = narrative.title;
    document.getElementById('detail-meta').innerHTML = `
        <div><strong>遗产点:</strong> <span style="color:var(--canal-cyan-light)">${esc(narrative.site_name)}</span></div>
        <div><strong>类型:</strong> 口述史</div>
    `;

    const mediaEl = document.getElementById('detail-media');
    mediaEl.classList.add('hidden');

    // 构建内容：文字 + 图片
    let contentHtml = '';
    if (narrative.content) {
        contentHtml += `<div class="detail-section"><h4>口述内容</h4><p>${esc(narrative.content).replace(/\n/g, '<br>')}</p></div>`;
    }
    if (narrative.images && narrative.images.length > 0) {
        contentHtml += `<div class="detail-section"><h4>相关图片 (${narrative.images.length})</h4><div class="oral-images-grid">`;
        narrative.images.forEach(img => {
            contentHtml += `<img src="${esc(img)}" class="oral-detail-img" onclick="window.open('${esc(img)}','_blank')" alt="口述史图片">`;
        });
        contentHtml += `</div></div>`;
    }

    document.getElementById('detail-content').innerHTML = contentHtml;
}

function closeDrawer() {
    document.getElementById('drawer-panel').classList.remove('open');
    if (state.selectedLayer && state.selectedLayer.setStyle) {
        state.selectedLayer.setStyle({ color: '#0ea5e9', weight: 4, opacity: 0.8 });
    }
    state.selectedLayer = null;
}

window.showStoryDetail = function(story) {
    document.getElementById('stories-container').style.display = 'none';
    const detail = document.getElementById('story-detail');
    detail.classList.remove('hidden');

    document.getElementById('detail-title').textContent = story.title;
    document.getElementById('detail-meta').innerHTML = `
        <div><strong>分类:</strong> <span style="color:var(--canal-cyan-light)">${esc(story.category)}</span></div>
        <div><strong>地点:</strong> ${esc(story.province)} ${esc(story.city)} ${esc(story.county)}</div>
        <div><strong>级别:</strong> ${esc(story.protection_level || '未知')}</div>
        <div><strong>年代:</strong> ${esc(story.construction_year || '未知')}</div>
        ${story.lat ? `<div><strong>坐标:</strong> ${Number(story.lat).toFixed(3)}, ${Number(story.lng).toFixed(3)}</div>` : ''}
    `;

    const mediaEl = document.getElementById('detail-media');
    if (story.media_url) {
        const isVideo = /\.(mp4|webm|ogg)(\?|$)/i.test(story.media_url);
        mediaEl.innerHTML = isVideo ? `<video controls src="${esc(story.media_url)}"></video>` : `<audio controls src="${esc(story.media_url)}"></audio>`;
        mediaEl.classList.remove('hidden');
    } else {
        mediaEl.classList.add('hidden');
    }

    let contentHtml = '';
    if (story.historical_bg) contentHtml += `<div class="detail-section"><h4>历史背景</h4><p>${esc(story.historical_bg).replace(/\n/g, '<br>')}</p></div>`;
    if (story.related_events) contentHtml += `<div class="detail-section"><h4>相关事件</h4><p>${esc(story.related_events).replace(/\n/g, '<br>')}</p></div>`;
    if (story.related_people) contentHtml += `<div class="detail-section"><h4>相关人物</h4><p>${esc(story.related_people).replace(/\n/g, '<br>')}</p></div>`;
    if (story.damage_degree || story.repair_records) {
        contentHtml += `<div class="detail-section"><h4>保存现状</h4>`;
        if (story.damage_degree) contentHtml += `<p><strong>损坏程度：</strong>${esc(story.damage_degree)}</p>`;
        if (story.repair_records) contentHtml += `<p><strong>修缮记录：</strong>${esc(story.repair_records)}</p>`;
        contentHtml += `</div>`;
    }

    document.getElementById('detail-content').innerHTML = contentHtml;
    if (story.lat && story.lng) map.flyTo([story.lat, story.lng], 13, { duration: 1.5 });
}

// ==================== 搜索功能 ====================
function handleSearch(query) {
    const panel = document.getElementById('search-results-panel');
    if (!query || query.length < 1) {
        panel.classList.add('hidden');
        return;
    }
    
    const results = state.geojsonData.features.filter(f => {
        const name = (f.properties.name || '').toLowerCase();
        const cat = (f.properties.category || '').toLowerCase();
        return name.includes(query) || cat.includes(query);
    }).slice(0, 8);
    
    if (results.length === 0) {
        panel.innerHTML = '<div class="search-empty">未找到匹配结果</div>';
        panel.classList.remove('hidden');
        return;
    }
    
    panel.innerHTML = results.map(f => `
        <div class="search-item" data-id="${f.properties.id}">
            <div class="search-item-name">${highlightMatch(f.properties.name, query)}</div>
            <div class="search-item-cat">${esc(f.properties.category || '')}</div>
        </div>
    `).join('');
    
    panel.querySelectorAll('.search-item').forEach(item => {
        item.addEventListener('click', () => {
            panel.classList.add('hidden');
            document.getElementById('search-input-top').value = '';
            flyAndOpen(item.dataset.id);
        });
    });
    
    panel.classList.remove('hidden');
}

function highlightMatch(text, query) {
    if (!text) return '';
    const escaped = esc(text);
    const idx = text.toLowerCase().indexOf(query);
    if (idx === -1) return escaped;
    return esc(text.substring(0, idx)) + 
           '<mark>' + esc(text.substring(idx, idx + query.length)) + '</mark>' + 
           esc(text.substring(idx + query.length));
}

// ==================== 事件绑定 ====================
function setupEventListeners() {
    // Hero 进入
    document.getElementById('btn-enter').addEventListener('click', () => {
        document.getElementById('hero-section').classList.add('hidden');
    });

    // 关闭抽屉
    document.getElementById('btn-close-drawer').addEventListener('click', closeDrawer);
    document.getElementById('btn-back-list').addEventListener('click', () => {
        document.getElementById('story-detail').classList.add('hidden');
        document.getElementById('stories-container').style.display = 'block';
    });

    // 统计面板
    document.getElementById('btn-stats').addEventListener('click', loadStatsPanel);
    document.getElementById('close-stats').addEventListener('click', () => {
        document.getElementById('stats-overlay').classList.add('hidden');
    });

    // 搜索框
    const searchInput = document.getElementById('search-input-top');
    searchInput.addEventListener('input', (e) => {
        clearTimeout(state.searchTimeout);
        const val = e.target.value.trim().toLowerCase();
        state.searchTimeout = setTimeout(() => handleSearch(val), 200);
    });
    searchInput.addEventListener('focus', (e) => {
        const val = e.target.value.trim().toLowerCase();
        if (val) handleSearch(val);
    });
    
    // 点击外部关闭搜索面板
    document.addEventListener('click', (e) => {
        const searchBox = document.querySelector('.search-box');
        if (searchBox && !searchBox.contains(e.target)) {
            document.getElementById('search-results-panel').classList.add('hidden');
        }
    });

    // 键盘快捷键: ESC
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            // 依次关闭: 搜索结果 -> 统计面板 -> 抽屉 -> Hero
            const searchPanel = document.getElementById('search-results-panel');
            if (!searchPanel.classList.contains('hidden')) {
                searchPanel.classList.add('hidden');
                return;
            }
            const stats = document.getElementById('stats-overlay');
            if (!stats.classList.contains('hidden')) {
                stats.classList.add('hidden');
                return;
            }
            if (document.getElementById('drawer-panel').classList.contains('open')) {
                closeDrawer();
                return;
            }
            const timeline = document.getElementById('timeline-view');
            if (!timeline.classList.contains('hidden')) {
                timeline.classList.add('hidden');
                return;
            }
        }
    });

    // 点击地图空白区域关闭抽屉
    map.on('click', (e) => {
        // 只在非要素点击时关闭
        if (e.originalEvent && !e.originalEvent._featureClicked) {
            if (document.getElementById('drawer-panel').classList.contains('open')) {
                closeDrawer();
            }
        }
    });
}

async function loadStatsPanel() {
    const overlay = document.getElementById('stats-overlay');
    if (!overlay.classList.contains('hidden')) { overlay.classList.add('hidden'); return; }
    
    overlay.classList.remove('hidden');
    try {
        const resp = await fetch('/api/stats');
        const data = await resp.json();
        document.getElementById('stat-total').textContent = data.total_stories;
        
        const colors = ['#e8d5a3', '#778da9', '#415a77', '#2c3e50', '#1b263b'];
        
        document.getElementById('stat-categories').innerHTML = data.by_category.map((c, i) => `
            <div class="donut-row">
                <div class="donut-label">
                    <div class="donut-color" style="background:${colors[i%colors.length]}"></div>
                    <span>${c.category}</span>
                </div>
                <span>${c.count} 篇</span>
            </div>
        `).join('');
    } catch(err) {}
}

async function loadTimeline() {
    const view = document.getElementById('timeline-view');
    view.classList.remove('hidden');
    const container = document.getElementById('timeline-list');
    
    try {
        const resp = await fetch('/api/timeline');
        const data = await resp.json();
        
        const eraMap = { '春秋': -770, '战国': -475, '秦': -221, '汉': 0, '隋': 581, '唐': 618, '五代': 907, '宋': 960, '元': 1271, '明': 1368, '清': 1644, '民国': 1912 };
        
        const parseYear = (str) => {
            if (!str) return 9999;
            for (let era in eraMap) { if (str.includes(era)) return eraMap[era]; }
            const match = str.match(/\d+/);
            return match ? parseInt(match[0]) : 9999;
        };

        const sortedItems = data.items.sort((a, b) => parseYear(a.construction_year) - parseYear(b.construction_year));
        
        container.innerHTML = sortedItems.map(item => `
            <div class="timeline-item" onclick="flyAndOpen('${item.map_id}')">
                <div class="timeline-dot" style="background:${state.categoryColors[item.category] || 'var(--canal-cyan)'}"></div>
                <div class="timeline-content">
                    <div class="timeline-date">${esc(item.construction_year)}</div>
                    <div class="timeline-title">${esc(item.title)}</div>
                    <div style="font-size:0.85rem;color:var(--text-muted)">${esc(item.category)}</div>
                </div>
            </div>
        `).join('');
    } catch(err) {
        container.innerHTML = '加载失败';
    }
}

window.flyAndOpen = function(mapId) {
    document.getElementById('timeline-view').classList.add('hidden');
    document.getElementById('search-results-panel').classList.add('hidden');
    
    const feature = state.geojsonData.features.find(f => f.properties.id === mapId);
    if (!feature) return;
    
    // 用 ID 匹配图层（而非引用比较，避免 Leaflet 重建后引用失效）
    let targetLayer = null;
    if (state.pointLayer) {
        state.pointLayer.eachLayer(l => {
            if (l.feature && l.feature.properties && l.feature.properties.id === mapId) targetLayer = l;
        });
    }
    if (!targetLayer && state.segmentLayer) {
        state.segmentLayer.eachLayer(l => {
            if (l.feature && l.feature.properties && l.feature.properties.id === mapId) targetLayer = l;
        });
    }
    
    // 高亮图层（如果找到）
    if (targetLayer) {
        if (state.selectedLayer && state.selectedLayer.setStyle) {
            state.selectedLayer.setStyle({ color: '#0ea5e9', weight: 4 });
        }
        if (feature.geometry.type === 'LineString' || feature.geometry.type === 'MultiLineString') {
            targetLayer.setStyle({ color: '#0284c7', weight: 8 });
            state.selectedLayer = targetLayer;
        }
    }
    
    // 无论是否找到图层，都打开抽屉并加载数据
    document.getElementById('drawer-title').textContent = feature.properties.name || '详情';
    document.getElementById('drawer-panel').classList.add('open');
    document.getElementById('story-detail').classList.add('hidden');
    document.getElementById('stories-container').style.display = 'block';
    loadStories(feature.properties.id);
    
    // 飞行到目标位置
    if (feature.geometry.type === 'Point') {
        map.flyTo([feature.geometry.coordinates[1], feature.geometry.coordinates[0]], 14, { duration: 1.2 });
    } else {
        map.flyToBounds(L.geoJSON(feature).getBounds(), { padding: [50, 50] });
    }
}

function esc(str) {
    if (!str) return '';
    const d = document.createElement('div'); d.textContent = str; return d.innerHTML;
}

init();
