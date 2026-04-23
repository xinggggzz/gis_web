/**
 * 大运河数字人文网站 — 前台交互 v3
 */

// ==================== 状态管理 ====================
let state = {
    geojsonData: null,
    segmentLayer: null,
    pointLayer: null,
    selectedLayer: null,
    currentFilter: '',
    mapIdsWithStories: new Set()
};

// ==================== 地图初始化 ====================
const map = L.map('map', { center: [32.8, 119.2], zoom: 8, zoomControl: false });
L.control.zoom({ position: 'bottomright' }).addTo(map);

// 暗色系底图 (高德)
L.tileLayer('https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}', {
    subdomains: ['1','2','3','4'], maxZoom: 18,
    attribution: '&copy; 高德地图'
}).addTo(map);

// ==================== 初始化流程 ====================
async function init() {
    await loadInitialStats();
    await loadGeoJSON();
    setupEventListeners();
}

async function loadInitialStats() {
    try {
        const [statsResp, geoResp] = await Promise.all([ fetch('/api/stats'), fetch('/api/geojson') ]);
        const stats = await statsResp.json();
        const geo = await geoResp.json();
        
        document.getElementById('hero-stat-stories').textContent = stats.total_stories;
        
        let segments = 0, points = 0;
        geo.features.forEach(f => {
            if (f.geometry.type === 'LineString') segments++;
            if (f.geometry.type === 'Point') points++;
        });
        document.getElementById('hero-stat-segments').textContent = segments;
        document.getElementById('hero-stat-points').textContent = points;
        
        // 记录哪些地点有故事，用于过滤
        stats.by_location.forEach(loc => state.mapIdsWithStories.add(loc.map_id));
    } catch(err) { console.error(err); }
}

async function loadGeoJSON() {
    try {
        const resp = await fetch('/api/geojson');
        state.geojsonData = await resp.json();
        renderMapFeatures();
    } catch (err) { console.error(err); }
}

// ==================== 地图渲染 ====================
function renderMapFeatures() {
    if (state.segmentLayer) map.removeLayer(state.segmentLayer);
    if (state.pointLayer) map.removeLayer(state.pointLayer);

    // 默认样式
    const styleNormal = { color: '#415a77', weight: 4, opacity: 0.7, lineJoin: 'round' };
    const styleHover = { color: '#e8d5a3', weight: 6, opacity: 1 };
    const styleSelected = { color: '#e8d5a3', weight: 8, opacity: 1 };
    // 过滤掉没数据的灰色样式
    const styleDim = { color: '#2c3e50', weight: 3, opacity: 0.3 };

    state.segmentLayer = L.geoJSON(state.geojsonData, {
        filter: f => f.geometry.type === 'LineString',
        style: (f) => {
            if (state.currentFilter && !state.mapIdsWithStories.has(f.properties.id)) return styleDim;
            return state.selectedLayer?.feature === f ? styleSelected : styleNormal;
        },
        onEachFeature: (feature, layer) => {
            layer.bindTooltip(feature.properties.name, { className: 'canal-tooltip', sticky: true });
            layer.on({
                mouseover: () => { if(layer !== state.selectedLayer) layer.setStyle(styleHover); },
                mouseout: () => { if(layer !== state.selectedLayer) layer.setStyle(state.currentFilter && !state.mapIdsWithStories.has(feature.properties.id) ? styleDim : styleNormal); },
                click: () => onFeatureClick(feature, layer)
            });
        }
    }).addTo(map);

    state.pointLayer = L.geoJSON(state.geojsonData, {
        filter: f => f.geometry.type === 'Point',
        pointToLayer: (feature, latlng) => {
            const isDim = state.currentFilter && !state.mapIdsWithStories.has(feature.properties.id);
            const icon = L.divIcon({
                className: 'heritage-marker-wrapper',
                html: `<div class="heritage-marker" style="${isDim ? 'background:#555;border-color:#777;box-shadow:none;' : ''}"><span class="heritage-marker-inner">印</span></div>`,
                iconSize: [24, 24], iconAnchor: [12, 24]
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
    if (state.selectedLayer && state.selectedLayer.setStyle) {
        state.selectedLayer.setStyle({ color: '#415a77', weight: 4, opacity: 0.7 });
    }
    state.selectedLayer = layer;
    if (layer.setStyle) { layer.setStyle({ color: '#e8d5a3', weight: 8, opacity: 1 }); layer.bringToFront(); }

    openDrawer(feature.properties.name);
    document.getElementById('drawer-loading').style.display = 'block';
    document.getElementById('stories-container').innerHTML = '';
    
    try {
        const resp = await fetch(`/api/stories/${feature.properties.id}`);
        const data = await resp.json();
        
        let stories = data.stories;
        if (state.currentFilter) {
            stories = stories.filter(s => s.category === state.currentFilter);
        }
        
        document.getElementById('drawer-loading').style.display = 'none';
        
        if (stories.length === 0) {
            document.getElementById('stories-container').innerHTML = '<div style="color:var(--text-muted);text-align:center;padding:40px">此地暂无相关档案</div>';
            return;
        }

        document.getElementById('stories-container').innerHTML = stories.map((s, i) => `
            <div class="story-card" onclick='showStoryDetail(${JSON.stringify(s).replace(/'/g, "&#39;")})' style="animation: heroFadeIn ${0.3 + i*0.1}s ease-out">
                <div class="story-card-title">${esc(s.title)}</div>
                <div class="story-meta">
                    <span class="story-cat">${esc(s.category)}</span>
                    <span>${esc(s.interviewee || '佚名')}</span>
                    <span>${esc(s.interview_date || '')}</span>
                </div>
                <div class="story-excerpt">${esc(s.content)}</div>
            </div>
        `).join('');

    } catch(err) { console.error(err); }
}

function openDrawer(title) {
    document.getElementById('drawer-title').textContent = title;
    document.getElementById('drawer-panel').classList.add('open');
    document.getElementById('stories-container').style.display = 'block';
    document.getElementById('story-detail').classList.add('hidden');
}

function closeDrawer() {
    document.getElementById('drawer-panel').classList.remove('open');
    if (state.selectedLayer && state.selectedLayer.setStyle) {
        state.selectedLayer.setStyle({ color: '#415a77', weight: 4, opacity: 0.7 });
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
        <div><strong>受访者:</strong> ${esc(story.interviewee || '佚名')}</div>
        <div><strong>日期:</strong> ${esc(story.interview_date || '未知')}</div>
        ${story.lat ? `<div><strong>坐标:</strong> ${story.lat.toFixed(3)}, ${story.lng.toFixed(3)}</div>` : ''}
    `;

    const mediaEl = document.getElementById('detail-media');
    if (story.media_url) {
        const isVideo = /\.(mp4|webm|ogg)(\?|$)/i.test(story.media_url);
        mediaEl.innerHTML = isVideo ? `<video controls src="${esc(story.media_url)}"></video>` : `<audio controls src="${esc(story.media_url)}"></audio>`;
        mediaEl.classList.remove('hidden');
    } else {
        mediaEl.classList.add('hidden');
    }

    document.getElementById('detail-content').textContent = story.content;
    if (story.lat && story.lng) map.flyTo([story.lat, story.lng], 13, { duration: 1.5 });
}

// ==================== 顶部功能栏 ====================
function setupEventListeners() {
    document.getElementById('btn-enter').addEventListener('click', () => {
        document.getElementById('hero-section').classList.add('hidden');
    });

    document.getElementById('btn-close-drawer').addEventListener('click', closeDrawer);
    document.getElementById('btn-back-list').addEventListener('click', () => {
        document.getElementById('story-detail').classList.add('hidden');
        document.getElementById('stories-container').style.display = 'block';
    });

    // 筛选
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.currentFilter = btn.dataset.cat;
            
            // 重新计算 mapIdsWithStories
            state.mapIdsWithStories.clear();
            if (state.currentFilter) {
                try {
                    const resp = await fetch(`/api/stories/filter?category=${encodeURIComponent(state.currentFilter)}`);
                    const data = await resp.json();
                    data.stories.forEach(s => state.mapIdsWithStories.add(s.map_id));
                } catch(err) {}
            } else {
                try {
                    const resp = await fetch('/api/stats');
                    const stats = await resp.json();
                    stats.by_location.forEach(loc => state.mapIdsWithStories.add(loc.map_id));
                } catch(err) {}
            }
            renderMapFeatures();
            closeDrawer();
        });
    });

    // 统计面板
    document.getElementById('btn-stats').addEventListener('click', loadStatsPanel);
    document.getElementById('close-stats').addEventListener('click', () => {
        document.getElementById('stats-overlay').classList.add('hidden');
    });

    // 时间线
    document.getElementById('btn-timeline').addEventListener('click', loadTimeline);
    document.getElementById('close-timeline').addEventListener('click', () => {
        document.getElementById('timeline-view').classList.add('hidden');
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
        const max = Math.max(...data.by_category.map(c => c.count));
        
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
        
        container.innerHTML = data.items.map(item => `
            <div class="timeline-item" onclick="flyAndOpen('${item.map_id}')">
                <div class="timeline-dot"></div>
                <div class="timeline-content">
                    <div class="timeline-date">${item.interview_date}</div>
                    <div class="timeline-title">${esc(item.title)}</div>
                    <div style="font-size:0.85rem;color:var(--text-muted)">${esc(item.category)} · ${esc(item.interviewee || '佚名')}</div>
                </div>
            </div>
        `).join('');
    } catch(err) {
        container.innerHTML = '加载失败';
    }
}

window.flyAndOpen = function(mapId) {
    document.getElementById('timeline-view').classList.add('hidden');
    const feature = state.geojsonData.features.find(f => f.properties.id === mapId);
    if (feature) {
        let targetLayer;
        state.segmentLayer.eachLayer(l => { if(l.feature === feature) targetLayer = l; });
        state.pointLayer.eachLayer(l => { if(l.feature === feature) targetLayer = l; });
        if (targetLayer) onFeatureClick(feature, targetLayer);
        
        if (feature.geometry.type === 'Point') {
            map.flyTo([feature.geometry.coordinates[1], feature.geometry.coordinates[0]], 12);
        } else {
            map.flyToBounds(L.geoJSON(feature).getBounds());
        }
    }
}

function esc(str) {
    if (!str) return '';
    const d = document.createElement('div'); d.textContent = str; return d.innerHTML;
}

init();
