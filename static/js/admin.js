/**
 * 管理后台交互逻辑 v3
 */

let state = {
    storiesPage: 1,
    logsPage: 1,
    searchQuery: '',
    mapIds: [],
    selectedIds: new Set()
};

// ==================== 初始化 ====================
async function init() {
    startClock();
    setupTabNav();
    await loadMapIds();
    loadDashboard();
    loadStories();
    loadLogs();
    loadFeaturesOverview();
    setupEventListeners();
    setupUploads();
}

function startClock() {
    setInterval(() => {
        const now = new Date();
        document.getElementById('clock').textContent = now.toLocaleTimeString('zh-CN', { hour12: false });
    }, 1000);
}

function setupTabNav() {
    document.querySelectorAll('.nav-btn[data-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.nav-btn[data-tab]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
            document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
        });
    });
}

// ==================== Dashboard ====================
async function loadDashboard() {
    try {
        const resp = await fetch('/api/stats');
        const stats = await resp.json();
        
        document.getElementById('dashboard-stats').innerHTML = `
            <div class="stat-box"><div class="num">${stats.total_stories}</div><div class="lbl">口述史总数</div></div>
            <div class="stat-box"><div class="num">${stats.by_category.length}</div><div class="lbl">涵盖分类</div></div>
            <div class="stat-box"><div class="num">${stats.by_location.length}</div><div class="lbl">有数据的地点</div></div>
            <div class="stat-box"><div class="num">${state.mapIds.length}</div><div class="lbl">地图总要素</div></div>
        `;

        document.getElementById('dashboard-categories').innerHTML = stats.by_category.map(c => `
            <tr>
                <td style="width:120px">${c.category}</td>
                <td>
                    <div style="background:var(--bg-ink-dark);height:8px;border-radius:4px;overflow:hidden">
                        <div style="width:${(c.count/stats.total_stories)*100}%;height:100%;background:var(--canal-cyan)"></div>
                    </div>
                </td>
                <td style="width:60px;text-align:right">${c.count} 篇</td>
            </tr>
        `).join('');
    } catch(err) { console.error(err); }
}

// ==================== 口述史管理 ====================
async function loadStories(page = 1, q = '') {
    state.storiesPage = page;
    state.searchQuery = q;
    try {
        const resp = await fetch(`/admin/api/stories?page=${page}&per_page=15&q=${encodeURIComponent(q)}`);
        const data = await resp.json();
        const tbody = document.getElementById('stories-tbody');
        
        if (data.stories.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--text-muted)">暂无数据</td></tr>';
        } else {
            tbody.innerHTML = data.stories.map(s => `
                <tr>
                    <td><input type="checkbox" class="cb-story" value="${s.id}" ${state.selectedIds.has(String(s.id)) ? 'checked' : ''}></td>
                    <td>${s.id}</td>
                    <td style="color:var(--gold);max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(s.title)}">${esc(s.title)}</td>
                    <td>${esc(s.city || '-')}</td>
                    <td>${esc(s.category)}</td>
                    <td>${esc(s.protection_level || '-')}</td>
                    <td class="td-actions">
                        <button class="btn btn-ghost" style="padding:4px 8px" onclick="editStory(${s.id})">编辑</button>
                        <button class="btn btn-danger" style="padding:4px 8px" onclick="deleteStory(${s.id}, '${esc(s.title)}')">删除</button>
                    </td>
                </tr>
            `).join('');
        }
        
        // 更新全选复选框状态和批量删除按钮
        updateBatchDeleteUI();

        // 复选框事件
        document.querySelectorAll('.cb-story').forEach(cb => {
            cb.addEventListener('change', (e) => {
                if(e.target.checked) state.selectedIds.add(e.target.value);
                else state.selectedIds.delete(e.target.value);
                updateBatchDeleteUI();
            });
        });

        // 分页
        const pag = document.getElementById('stories-pagination');
        let html = `<span style="font-size:0.85rem;color:var(--text-muted);margin-right:15px">共 ${data.total} 条 · ${data.page}/${data.total_pages} 页</span>`;
        html += `<button class="page-btn" ${data.page <= 1 ? 'disabled' : ''} onclick="loadStories(${data.page - 1},'${q}')">上一页</button>`;
        html += `<button class="page-btn" ${data.page >= data.total_pages ? 'disabled' : ''} onclick="loadStories(${data.page + 1},'${q}')">下一页</button>`;
        pag.innerHTML = html;
    } catch(err) { console.error(err); }
}

function updateBatchDeleteUI() {
    const btn = document.getElementById('btn-batch-delete');
    const count = document.getElementById('batch-count');
    const allCb = document.getElementById('cb-all');
    
    if (state.selectedIds.size > 0) {
        btn.style.display = 'inline-block';
        count.textContent = state.selectedIds.size;
    } else {
        btn.style.display = 'none';
    }
    
    // 如果当前页的所有复选框都被选中，全选框打钩
    const cbs = document.querySelectorAll('.cb-story');
    if (cbs.length > 0) {
        allCb.checked = Array.from(cbs).every(cb => cb.checked);
    } else {
        allCb.checked = false;
    }
}

// ==================== 批量删除 ====================
document.getElementById('cb-all').addEventListener('change', (e) => {
    document.querySelectorAll('.cb-story').forEach(cb => {
        cb.checked = e.target.checked;
        if(e.target.checked) state.selectedIds.add(cb.value);
        else state.selectedIds.delete(cb.value);
    });
    updateBatchDeleteUI();
});

document.getElementById('btn-batch-delete').addEventListener('click', async () => {
    if (!confirm(`确定要删除选中的 ${state.selectedIds.size} 条记录吗？操作不可逆！`)) return;
    
    try {
        const resp = await fetch('/admin/api/stories/batch-delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ids: Array.from(state.selectedIds) })
        });
        const data = await resp.json();
        if (data.success) {
            toast(`已批量删除 ${data.deleted} 条记录`);
            state.selectedIds.clear();
            loadStories(state.storiesPage, state.searchQuery);
            loadDashboard();
            loadLogs();
        } else {
            toast(data.error || '删除失败', 'error');
        }
    } catch(err) { toast('请求失败', 'error'); }
});


// ==================== 操作日志 ====================
async function loadLogs(page = 1) {
    state.logsPage = page;
    try {
        const resp = await fetch(`/admin/api/logs?page=${page}&per_page=20`);
        const data = await resp.json();
        const tbody = document.getElementById('logs-tbody');
        
        if (data.logs.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted)">无日志记录</td></tr>';
        } else {
            tbody.innerHTML = data.logs.map(log => `
                <tr>
                    <td style="color:var(--text-muted)">${log.created_at}</td>
                    <td><span style="background:var(--bg-hover);padding:3px 8px;border-radius:4px;font-size:0.8rem;color:var(--gold)">${esc(log.action)}</span></td>
                    <td>${esc(log.target_type || '-')}</td>
                    <td>${log.target_id || '-'}</td>
                    <td style="color:var(--canal-cyan-light)">${esc(log.detail || '-')}</td>
                </tr>
            `).join('');
        }

        const pag = document.getElementById('logs-pagination');
        let html = `<span style="font-size:0.85rem;color:var(--text-muted);margin-right:15px">共 ${data.total} 条 · ${data.page}/${data.total_pages} 页</span>`;
        html += `<button class="page-btn" ${data.page <= 1 ? 'disabled' : ''} onclick="loadLogs(${data.page - 1})">上一页</button>`;
        html += `<button class="page-btn" ${data.page >= data.total_pages ? 'disabled' : ''} onclick="loadLogs(${data.page + 1})">下一页</button>`;
        pag.innerHTML = html;
    } catch(err) { console.error(err); }
}

// ==================== 地图要素概览 ====================
async function loadFeaturesOverview() {
    try {
        const resp = await fetch('/admin/api/features_overview');
        const data = await resp.json();
        const tbody = document.getElementById('features-tbody');
        
        tbody.innerHTML = data.features.map(f => `
            <tr>
                <td><code style="color:var(--canal-cyan-light)">${esc(f.id)}</code></td>
                <td style="color:var(--gold)">${esc(f.name)}</td>
                <td>${f.type === 'segment' ? '运河河段' : '遗产点位'}</td>
                <td>
                    <div style="display:flex;align-items:center;gap:10px">
                        <span style="width:30px">${f.story_count}</span>
                        <div style="width:100px;height:6px;background:var(--bg-ink-dark);border-radius:3px;overflow:hidden">
                            <div style="width:${Math.min(100, f.story_count * 10)}%;height:100%;background:${f.story_count > 0 ? 'var(--canal-cyan)' : 'transparent'}"></div>
                        </div>
                    </div>
                </td>
            </tr>
        `).join('');
    } catch(err) { console.error(err); }
}

// ==================== CRUD ====================
async function loadMapIds() {
    try {
        const resp = await fetch('/admin/api/map_ids');
        const data = await resp.json();
        state.mapIds = data.map_ids;
        document.getElementById('form-map-id').innerHTML = state.mapIds.map(m => `<option value="${m.id}">${m.name} (${m.id})</option>`).join('');
    } catch(err) {}
}

function setupEventListeners() {
    document.getElementById('admin-search').addEventListener('input', function() {
        clearTimeout(this._t);
        this._t = setTimeout(() => loadStories(1, this.value.trim()), 300);
    });

    document.getElementById('btn-new-story').addEventListener('click', () => openModal());
    document.getElementById('modal-close').addEventListener('click', closeModal);
    document.getElementById('btn-cancel').addEventListener('click', closeModal);
    
    document.getElementById('story-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('form-id').value;
        const body = {
            map_id: document.getElementById('form-map-id').value,
            title: document.getElementById('form-title').value,
            province: document.getElementById('form-province').value,
            city: document.getElementById('form-city').value,
            county: document.getElementById('form-county').value,
            protection_level: document.getElementById('form-protection_level').value,
            construction_year: document.getElementById('form-construction_year').value,
            historical_bg: document.getElementById('form-historical_bg').value,
            related_events: document.getElementById('form-related_events').value,
            related_people: document.getElementById('form-related_people').value,
            damage_degree: document.getElementById('form-damage_degree').value,
            repair_records: document.getElementById('form-repair_records').value,
            media_url: document.getElementById('form-media').value,
            category: document.getElementById('form-category').value
        };
        try {
            const url = id ? `/admin/api/stories/${id}` : '/admin/api/stories';
            const method = id ? 'PUT' : 'POST';
            const resp = await fetch(url, { method, headers: {'Content-Type':'application/json'}, body: JSON.stringify(body) });
            const data = await resp.json();
            if (data.error) { toast(data.error, 'error'); return; }
            toast(id ? '更新成功' : '创建成功');
            closeModal();
            loadStories(state.storiesPage, state.searchQuery);
            loadDashboard();
            loadLogs();
            loadFeaturesOverview();
        } catch(err) { toast('操作失败', 'error'); }
    });

    // 导出 JSON
    document.getElementById('btn-export-json').addEventListener('click', () => {
        window.location.href = '/admin/api/export/download';
    });
}

function openModal(story = null) {
    document.getElementById('story-modal').classList.remove('hidden');
    document.getElementById('modal-title').textContent = story ? '编辑口述史' : '新建口述史';
    document.getElementById('form-id').value = story ? story.id : '';
    document.getElementById('form-map-id').value = story ? story.map_id : (state.mapIds[0]?.id || '');
    document.getElementById('form-title').value = story ? story.title : '';
    document.getElementById('form-province').value = story ? (story.province || '') : '';
    document.getElementById('form-city').value = story ? (story.city || '') : '';
    document.getElementById('form-county').value = story ? (story.county || '') : '';
    document.getElementById('form-protection_level').value = story ? (story.protection_level || '') : '';
    document.getElementById('form-construction_year').value = story ? (story.construction_year || '') : '';
    document.getElementById('form-historical_bg').value = story ? (story.historical_bg || '') : '';
    document.getElementById('form-related_events').value = story ? (story.related_events || '') : '';
    document.getElementById('form-related_people').value = story ? (story.related_people || '') : '';
    document.getElementById('form-damage_degree').value = story ? (story.damage_degree || '') : '';
    document.getElementById('form-repair_records').value = story ? (story.repair_records || '') : '';
    document.getElementById('form-media').value = story ? (story.media_url || '') : '';
    document.getElementById('form-category').value = story ? (story.category || '运河水利遗存') : '运河水利遗存';
}

function closeModal() { document.getElementById('story-modal').classList.add('hidden'); }

window.editStory = async function(id) {
    try {
        const resp = await fetch(`/admin/api/stories/${id}`);
        const story = await resp.json();
        openModal(story);
    } catch(err) { toast('加载失败', 'error'); }
}

window.deleteStory = async function(id, title) {
    if (!confirm(`确认删除「${title}」？此操作不可恢复。`)) return;
    try {
        await fetch(`/admin/api/stories/${id}`, { method: 'DELETE' });
        toast('已删除');
        state.selectedIds.delete(String(id));
        loadStories(state.storiesPage, state.searchQuery);
        loadDashboard();
        loadLogs();
        loadFeaturesOverview();
    } catch(err) { toast('删除失败', 'error'); }
}

// ==================== 文件上传 ====================
function setupUploads() {
    const setupDrop = (areaId, inputId, uploadFn) => {
        const area = document.getElementById(areaId);
        const input = document.getElementById(inputId);
        area.addEventListener('click', () => input.click());
        area.addEventListener('dragover', (e) => { e.preventDefault(); area.style.borderColor = 'var(--canal-cyan-light)'; });
        area.addEventListener('dragleave', () => area.style.borderColor = 'var(--border-subtle)');
        area.addEventListener('drop', (e) => { e.preventDefault(); area.style.borderColor = 'var(--border-subtle)'; if (e.dataTransfer.files[0]) uploadFn(e.dataTransfer.files[0]); });
        input.addEventListener('change', () => { if (input.files[0]) uploadFn(input.files[0]); });
    };

    setupDrop('geojson-upload', 'geojson-file', async (file) => {
        const status = document.getElementById('geojson-status');
        const fd = new FormData(); fd.append('file', file);
        try {
            const resp = await fetch('/admin/api/upload/geojson', { method: 'POST', body: fd });
            const data = await resp.json();
            status.style.display = 'block';
            status.style.color = data.error ? 'var(--danger)' : 'var(--success)';
            status.textContent = data.error || data.message;
            if(!data.error) { loadMapIds(); loadLogs(); }
        } catch(err) { status.textContent = '上传失败'; }
    });

    setupDrop('xlsx-upload', 'xlsx-file', async (file) => {
        const status = document.getElementById('xlsx-status');
        const mode = document.getElementById('xlsx-mode').value;
        const fd = new FormData(); fd.append('file', file); fd.append('mode', mode);
        try {
            const resp = await fetch('/admin/api/upload/xlsx', { method: 'POST', body: fd });
            const data = await resp.json();
            status.style.display = 'block';
            status.style.color = data.error ? 'var(--danger)' : 'var(--success)';
            status.textContent = data.error || data.message;
            if(!data.error) { loadStories(); loadDashboard(); loadLogs(); loadFeaturesOverview(); }
        } catch(err) { status.textContent = '上传失败'; }
    });
}

function toast(msg, type = 'success') {
    const el = document.createElement('div');
    el.className = 'toast';
    el.style.borderLeft = `4px solid ${type === 'success' ? 'var(--success)' : 'var(--danger)'}`;
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.3s'; setTimeout(() => el.remove(), 300); }, 3000);
}

function esc(text) {
    if (!text) return '';
    const d = document.createElement('div'); d.textContent = String(text); return d.innerHTML;
}

init();
