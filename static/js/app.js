/**
 * 大运河数字人文网站 — 前端交互 v2
 * 高德底图 + 搜索 + 媒体播放
 */

// ==================== 地图初始化 ====================

const map = L.map('map', { center: [32.8, 119.2], zoom: 8, zoomControl: true });

// 高德地图底图（中文标注）
L.tileLayer('https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=7&x={x}&y={y}&z={z}', {
    subdomains: ['1','2','3','4'],
    maxZoom: 18,
    attribution: '&copy; 高德地图'
}).addTo(map);

let segmentLayer = null, pointLayer = null, selectedLayer = null, geojsonData = null;

// ==================== 加载 GeoJSON ====================

async function loadGeoJSON() {
    try {
        const resp = await fetch('/api/geojson');
        geojsonData = await resp.json();
        renderGeoJSON(geojsonData);
    } catch (err) { console.error('加载GeoJSON失败:', err); }
}

function renderGeoJSON(data) {
    segmentLayer = L.geoJSON(data, {
        filter: f => f.geometry.type === 'LineString',
        style: () => ({ color: '#1D4ED8', weight: 5, opacity: 0.8, lineJoin: 'round', lineCap: 'round' }),
        onEachFeature: (feature, layer) => {
            const p = feature.properties;
            layer.bindTooltip(p.name, { className: 'canal-tooltip', sticky: true, direction: 'top', offset: [0, -10] });
            layer.on('mouseover', () => {
                if (layer !== selectedLayer) { layer.setStyle({ weight: 8, opacity: 1, color: '#3B82F6' }); layer.bringToFront(); }
            });
            layer.on('mouseout', () => {
                if (layer !== selectedLayer) { layer.setStyle({ weight: 5, opacity: 0.8, color: '#1D4ED8' }); }
            });
            layer.on('click', () => onFeatureClick(p.id, layer));
        }
    }).addTo(map);

    pointLayer = L.geoJSON(data, {
        filter: f => f.geometry.type === 'Point',
        pointToLayer: (feature, latlng) => {
            const icon = L.divIcon({
                className: 'heritage-marker-wrapper',
                html: '<div class="heritage-marker"><span class="heritage-marker-inner">🏛</span></div>',
                iconSize: [30, 30], iconAnchor: [15, 30], tooltipAnchor: [0, -30]
            });
            return L.marker(latlng, { icon });
        },
        onEachFeature: (feature, layer) => {
            const p = feature.properties;
            layer.bindTooltip(p.name, { className: 'canal-tooltip', direction: 'top', offset: [0, -5] });
            layer.on('click', () => onFeatureClick(p.id, layer));
        }
    }).addTo(map);
}

// ==================== Feature 点击 ====================

async function onFeatureClick(mapId, layer) {
    if (selectedLayer && selectedLayer !== layer && selectedLayer.setStyle) {
        selectedLayer.setStyle({ weight: 5, opacity: 0.8, color: '#1D4ED8' });
    }
    selectedLayer = layer;
    if (layer.setStyle) { layer.setStyle({ weight: 9, opacity: 1, color: '#60A5FA' }); layer.bringToFront(); }

    switchPanel('loading');
    try {
        const resp = await fetch(`/api/stories/${mapId}`);
        const data = await resp.json();
        if (data.count === 0) { switchPanel('empty'); return; }
        renderStories(data);
        switchPanel('content');
    } catch (err) { console.error(err); switchPanel('empty'); }
}

// ==================== 面板管理 ====================

function switchPanel(state) {
    document.querySelectorAll('.panel-state').forEach(el => el.classList.remove('active'));
    const t = document.getElementById(`panel-${state}`);
    if (t) t.classList.add('active');
    if (state === 'content') {
        document.getElementById('stories-list').classList.remove('hidden');
        document.getElementById('story-detail').classList.add('hidden');
    }
}

function renderStories(data) {
    document.getElementById('panel-title').textContent = data.feature_name;
    document.getElementById('panel-count').textContent = `${data.count} 篇`;
    const list = document.getElementById('stories-list');
    list.innerHTML = '';
    data.stories.forEach((s, i) => {
        const card = document.createElement('div');
        card.className = 'story-card';
        card.style.animationDelay = `${i * 0.05}s`;
        card.innerHTML = `
            <div class="story-card-title">${esc(s.title)}</div>
            <div class="story-card-meta">
                <span class="category-tag" data-cat="${esc(s.category)}">${esc(s.category)}</span>
                <span>👤 ${esc(s.interviewee || '佚名')}</span>
                <span>📅 ${esc(s.interview_date || '')}</span>
                ${s.media_url ? '<span>🎬 有媒体</span>' : ''}
            </div>
            <div class="story-card-excerpt">${esc(s.content || '')}</div>`;
        card.addEventListener('click', () => showDetail(s));
        list.appendChild(card);
    });
}

function showDetail(story) {
    document.getElementById('stories-list').classList.add('hidden');
    const det = document.getElementById('story-detail');
    det.classList.remove('hidden');

    document.getElementById('detail-title').textContent = story.title;
    document.getElementById('detail-meta').innerHTML = `
        <span class="category-tag" data-cat="${esc(story.category)}">${esc(story.category)}</span>
        <span>👤 受访者：${esc(story.interviewee || '佚名')}</span>
        <span>🎙️ 采访者：${esc(story.interviewer || '')}</span>
        <span>📅 ${esc(story.interview_date || '')}</span>
        ${story.lat && story.lng ? `<span>📍 ${story.lat.toFixed(4)}, ${story.lng.toFixed(4)}</span>` : ''}`;

    // 媒体播放器
    const mediaEl = document.getElementById('detail-media');
    if (story.media_url && story.media_url.trim()) {
        const url = story.media_url.trim();
        const isVideo = /\.(mp4|webm|ogg)(\?|$)/i.test(url);
        const isAudio = /\.(mp3|wav|ogg|m4a|aac)(\?|$)/i.test(url);
        if (isVideo) {
            mediaEl.innerHTML = `<video controls src="${esc(url)}" preload="metadata"></video>`;
        } else if (isAudio) {
            mediaEl.innerHTML = `<audio controls src="${esc(url)}" preload="metadata"></audio>`;
        } else {
            // 尝试作为视频加载
            mediaEl.innerHTML = `<video controls src="${esc(url)}" preload="metadata"></video>`;
        }
        mediaEl.classList.remove('hidden');
    } else {
        mediaEl.innerHTML = '';
        mediaEl.classList.add('hidden');
    }

    document.getElementById('detail-content').textContent = story.content || '';
    if (story.lat && story.lng) map.flyTo([story.lat, story.lng], 12, { duration: 1 });
}

// ==================== 搜索 ====================

const searchInput = document.getElementById('search-input');
const searchResults = document.getElementById('search-results');
let searchTimeout = null;

searchInput.addEventListener('input', () => {
    clearTimeout(searchTimeout);
    const q = searchInput.value.trim();
    if (!q) { searchResults.classList.add('hidden'); return; }
    searchTimeout = setTimeout(() => doSearch(q), 300);
});

searchInput.addEventListener('focus', () => {
    if (searchInput.value.trim()) doSearch(searchInput.value.trim());
});

document.addEventListener('click', (e) => {
    if (!document.getElementById('search-box').contains(e.target)) {
        searchResults.classList.add('hidden');
    }
});

async function doSearch(q) {
    try {
        const resp = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        const data = await resp.json();
        if (data.count === 0) {
            searchResults.innerHTML = '<div class="search-result-item"><div class="sr-title" style="color:var(--text-muted)">无搜索结果</div></div>';
        } else {
            searchResults.innerHTML = data.results.slice(0, 8).map(s => `
                <div class="search-result-item" data-story='${JSON.stringify(s).replace(/'/g, "&#39;")}'>
                    <div class="sr-title">${esc(s.title)}</div>
                    <div class="sr-meta">${esc(s.category)} · ${esc(s.interviewee || '')} · ${esc(s.map_id)}</div>
                </div>`).join('');
            searchResults.querySelectorAll('.search-result-item[data-story]').forEach(item => {
                item.addEventListener('click', () => {
                    const story = JSON.parse(item.dataset.story);
                    searchResults.classList.add('hidden');
                    searchInput.value = '';
                    // 展示搜索结果到侧边面板
                    showSearchResults([story]);
                });
            });
        }
        searchResults.classList.remove('hidden');
    } catch (err) { console.error(err); }
}

function showSearchResults(stories) {
    // 如果只有一条，直接显示详情
    if (stories.length === 1) {
        const s = stories[0];
        // 尝试高亮地图上的对应 feature
        if (s.lat && s.lng) map.flyTo([s.lat, s.lng], 12, { duration: 1 });
        // 显示在面板
        document.getElementById('search-panel-title').textContent = '搜索结果';
        document.getElementById('search-count').textContent = '1 篇';
        const list = document.getElementById('search-stories-list');
        list.innerHTML = '';
        const card = document.createElement('div');
        card.className = 'story-card';
        card.innerHTML = `
            <div class="story-card-title">${esc(s.title)}</div>
            <div class="story-card-meta">
                <span class="category-tag" data-cat="${esc(s.category)}">${esc(s.category)}</span>
                <span>👤 ${esc(s.interviewee || '佚名')}</span>
                <span>📅 ${esc(s.interview_date || '')}</span>
            </div>
            <div class="story-card-excerpt">${esc(s.content || '')}</div>`;
        card.addEventListener('click', () => {
            switchPanel('content');
            renderStories({ feature_name: s.title, count: 1, stories: [s] });
            showDetail(s);
        });
        list.appendChild(card);
        switchPanel('search');
    }
}

// ==================== 统计面板 ====================

document.getElementById('btn-stats').addEventListener('click', async function() {
    const overlay = document.getElementById('map-overlay-stats');
    document.getElementById('map-overlay-about').classList.add('hidden');
    document.getElementById('btn-about').classList.remove('active');
    if (!overlay.classList.contains('hidden')) { overlay.classList.add('hidden'); this.classList.remove('active'); return; }
    this.classList.add('active');
    overlay.classList.remove('hidden');
    const content = document.getElementById('stats-content');
    content.innerHTML = '<div class="loading-spinner"></div>';
    try {
        const resp = await fetch('/api/stats');
        const stats = await resp.json();
        const max = Math.max(...stats.by_category.map(c => c.count));
        content.innerHTML = `
            <div class="stat-grid">
                <div class="stat-card"><div class="stat-number">${stats.total_stories}</div><div class="stat-label">口述史总数</div></div>
                <div class="stat-card"><div class="stat-number">${stats.by_location.length}</div><div class="stat-label">覆盖地点</div></div>
            </div>
            <h4 style="font-size:.82rem;color:var(--text-secondary);margin-bottom:8px">分类统计</h4>
            <ul class="stat-category-list">${stats.by_category.map(c => `
                <li class="stat-category-item">
                    <span class="category-tag" data-cat="${esc(c.category)}">${esc(c.category)}</span>
                    <div class="stat-bar-wrap"><div class="stat-bar" style="width:${(c.count/max*100).toFixed(0)}%"></div></div>
                    <span style="font-size:.82rem;color:var(--text-primary);font-weight:500">${c.count}</span>
                </li>`).join('')}</ul>`;
    } catch(err) { content.innerHTML = '<p>加载失败</p>'; }
});

document.getElementById('btn-about').addEventListener('click', function() {
    const overlay = document.getElementById('map-overlay-about');
    document.getElementById('map-overlay-stats').classList.add('hidden');
    document.getElementById('btn-stats').classList.remove('active');
    if (!overlay.classList.contains('hidden')) { overlay.classList.add('hidden'); this.classList.remove('active'); return; }
    this.classList.add('active');
    overlay.classList.remove('hidden');
});

document.querySelectorAll('.overlay-close').forEach(btn => {
    btn.addEventListener('click', () => {
        btn.closest('.map-overlay').classList.add('hidden');
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    });
});

// ==================== 返回按钮 ====================

document.getElementById('btn-back').addEventListener('click', () => {
    if (selectedLayer && selectedLayer.setStyle) selectedLayer.setStyle({ weight: 5, opacity: 0.8, color: '#1D4ED8' });
    selectedLayer = null;
    switchPanel('welcome');
    map.flyTo([32.8, 119.2], 8, { duration: 1 });
});

document.getElementById('btn-back-list').addEventListener('click', () => {
    document.getElementById('story-detail').classList.add('hidden');
    document.getElementById('stories-list').classList.remove('hidden');
});

document.getElementById('btn-search-back').addEventListener('click', () => {
    switchPanel('welcome');
    map.flyTo([32.8, 119.2], 8, { duration: 1 });
});

// ==================== 工具 ====================

function esc(text) {
    if (!text) return '';
    const d = document.createElement('div');
    d.textContent = text;
    return d.innerHTML;
}

// ==================== 启动 ====================
loadGeoJSON();
