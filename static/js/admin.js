/**
 * 管理后台交互逻辑
 */

let currentPage = 1;
let currentSearch = '';
let mapIds = [];

// ==================== 初始化 ====================

async function init() {
    await loadMapIds();
    loadDashboard();
    loadStories();
    setupTabNav();
    setupModal();
    setupUploads();
}

// ==================== Tab 导航 ====================

function setupTabNav() {
    document.querySelectorAll('.sidebar-btn[data-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.sidebar-btn[data-tab]').forEach(b => b.classList.remove('active'));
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
            <div class="stat-card-admin" style="animation-delay:.05s"><div class="stat-number">${stats.total_stories}</div><div class="stat-label">口述史总数</div></div>
            <div class="stat-card-admin" style="animation-delay:.1s"><div class="stat-number">${stats.by_category.length}</div><div class="stat-label">分类数</div></div>
            <div class="stat-card-admin" style="animation-delay:.15s"><div class="stat-number">${stats.by_location.length}</div><div class="stat-label">覆盖地点</div></div>
            <div class="stat-card-admin" style="animation-delay:.2s"><div class="stat-number">${mapIds.length}</div><div class="stat-label">地图要素</div></div>`;

        const max = Math.max(...stats.by_category.map(c => c.count), 1);
        document.getElementById('dashboard-categories').innerHTML = `
            <ul class="cat-bar-list">${stats.by_category.map(c => `
                <li class="cat-bar-item">
                    <span class="cat-bar-label">${c.category}</span>
                    <div class="cat-bar-track"><div class="cat-bar-fill ${c.category}" style="width:${(c.count/max*100).toFixed(0)}%"></div></div>
                    <span class="cat-bar-count">${c.count}</span>
                </li>`).join('')}</ul>`;
    } catch(err) { console.error(err); }
}

// ==================== 口述史列表 ====================

async function loadStories(page = 1, q = '') {
    currentPage = page;
    currentSearch = q;
    try {
        const resp = await fetch(`/admin/api/stories?page=${page}&per_page=15&q=${encodeURIComponent(q)}`);
        const data = await resp.json();
        const tbody = document.getElementById('stories-tbody');
        if (data.stories.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:30px;color:var(--text-muted)">暂无数据</td></tr>';
        } else {
            tbody.innerHTML = data.stories.map(s => `
                <tr>
                    <td>${s.id}</td>
                    <td class="td-title">${esc(s.title)}</td>
                    <td>${esc(s.interviewee || '-')}</td>
                    <td><code style="font-size:.75rem;color:var(--canal-blue-light)">${esc(s.map_id)}</code></td>
                    <td>${esc(s.category || '-')}</td>
                    <td>${esc(s.interview_date || '-')}</td>
                    <td class="actions">
                        <button class="btn btn-ghost btn-sm" onclick="editStory(${s.id})">编辑</button>
                        <button class="btn btn-danger btn-sm" onclick="deleteStory(${s.id},'${esc(s.title)}')">删除</button>
                    </td>
                </tr>`).join('');
        }
        // 分页
        const pag = document.getElementById('stories-pagination');
        let html = `<span class="page-info">共 ${data.total} 条 · 第 ${data.page}/${data.total_pages} 页</span>`;
        html += `<button class="page-btn" ${data.page <= 1 ? 'disabled' : ''} onclick="loadStories(${data.page - 1},'${q}')">上一页</button>`;
        html += `<button class="page-btn" ${data.page >= data.total_pages ? 'disabled' : ''} onclick="loadStories(${data.page + 1},'${q}')">下一页</button>`;
        pag.innerHTML = html;
    } catch(err) { console.error(err); }
}

// 搜索
document.getElementById('admin-search').addEventListener('input', function() {
    clearTimeout(this._t);
    this._t = setTimeout(() => loadStories(1, this.value.trim()), 300);
});

// ==================== CRUD ====================

async function loadMapIds() {
    try {
        const resp = await fetch('/admin/api/map_ids');
        const data = await resp.json();
        mapIds = data.map_ids;
        const sel = document.getElementById('form-map-id');
        sel.innerHTML = mapIds.map(m => `<option value="${m.id}">${m.name} (${m.id})</option>`).join('');
    } catch(err) { console.error(err); }
}

function setupModal() {
    document.getElementById('btn-new-story').addEventListener('click', () => openModal());
    document.getElementById('modal-close').addEventListener('click', closeModal);
    document.getElementById('btn-cancel').addEventListener('click', closeModal);
    document.getElementById('story-modal-backdrop').addEventListener('click', (e) => {
        if (e.target === e.currentTarget) closeModal();
    });
    document.getElementById('story-form').addEventListener('submit', saveStory);
}

function openModal(story = null) {
    const backdrop = document.getElementById('story-modal-backdrop');
    backdrop.classList.remove('hidden');
    document.getElementById('modal-title').textContent = story ? '编辑口述史' : '新建口述史';
    document.getElementById('form-id').value = story ? story.id : '';
    document.getElementById('form-map-id').value = story ? story.map_id : (mapIds[0]?.id || '');
    document.getElementById('form-title').value = story ? story.title : '';
    document.getElementById('form-interviewee').value = story ? (story.interviewee || '') : '';
    document.getElementById('form-interviewer').value = story ? (story.interviewer || '') : '';
    document.getElementById('form-date').value = story ? (story.interview_date || '') : '';
    document.getElementById('form-media').value = story ? (story.media_url || '') : '';
    document.getElementById('form-lat').value = story ? (story.lat || '') : '';
    document.getElementById('form-lng').value = story ? (story.lng || '') : '';
    document.getElementById('form-content').value = story ? (story.content || '') : '';
    document.getElementById('form-category').value = story ? (story.category || '航运记忆') : '航运记忆';
}

function closeModal() {
    document.getElementById('story-modal-backdrop').classList.add('hidden');
}

async function saveStory(e) {
    e.preventDefault();
    const id = document.getElementById('form-id').value;
    const body = {
        map_id: document.getElementById('form-map-id').value,
        title: document.getElementById('form-title').value,
        interviewee: document.getElementById('form-interviewee').value,
        interviewer: document.getElementById('form-interviewer').value,
        interview_date: document.getElementById('form-date').value,
        media_url: document.getElementById('form-media').value,
        lat: parseFloat(document.getElementById('form-lat').value) || null,
        lng: parseFloat(document.getElementById('form-lng').value) || null,
        content: document.getElementById('form-content').value,
        category: document.getElementById('form-category').value
    };
    try {
        const url = id ? `/admin/api/stories/${id}` : '/admin/api/stories';
        const method = id ? 'PUT' : 'POST';
        const resp = await fetch(url, { method, headers: {'Content-Type':'application/json'}, body: JSON.stringify(body) });
        const data = await resp.json();
        if (data.error) { toast(data.error, 'error'); return; }
        toast(id ? '更新成功' : '创建成功', 'success');
        closeModal();
        loadStories(currentPage, currentSearch);
        loadDashboard();
    } catch(err) { toast('操作失败', 'error'); }
}

async function editStory(id) {
    try {
        const resp = await fetch(`/admin/api/stories/${id}`);
        const story = await resp.json();
        openModal(story);
    } catch(err) { toast('加载失败', 'error'); }
}

async function deleteStory(id, title) {
    if (!confirm(`确认删除「${title}」？此操作不可恢复。`)) return;
    try {
        await fetch(`/admin/api/stories/${id}`, { method: 'DELETE' });
        toast('已删除', 'success');
        loadStories(currentPage, currentSearch);
        loadDashboard();
    } catch(err) { toast('删除失败', 'error'); }
}

// ==================== 文件上传 ====================

function setupUploads() {
    // GeoJSON
    const geoArea = document.getElementById('geojson-upload');
    const geoInput = document.getElementById('geojson-file');
    geoArea.addEventListener('click', () => geoInput.click());
    geoArea.addEventListener('dragover', (e) => { e.preventDefault(); geoArea.classList.add('dragover'); });
    geoArea.addEventListener('dragleave', () => geoArea.classList.remove('dragover'));
    geoArea.addEventListener('drop', (e) => { e.preventDefault(); geoArea.classList.remove('dragover'); if (e.dataTransfer.files[0]) uploadGeoJSON(e.dataTransfer.files[0]); });
    geoInput.addEventListener('change', () => { if (geoInput.files[0]) uploadGeoJSON(geoInput.files[0]); });

    // XLSX
    const xlsArea = document.getElementById('xlsx-upload');
    const xlsInput = document.getElementById('xlsx-file');
    xlsArea.addEventListener('click', () => xlsInput.click());
    xlsArea.addEventListener('dragover', (e) => { e.preventDefault(); xlsArea.classList.add('dragover'); });
    xlsArea.addEventListener('dragleave', () => xlsArea.classList.remove('dragover'));
    xlsArea.addEventListener('drop', (e) => { e.preventDefault(); xlsArea.classList.remove('dragover'); if (e.dataTransfer.files[0]) uploadXLSX(e.dataTransfer.files[0]); });
    xlsInput.addEventListener('change', () => { if (xlsInput.files[0]) uploadXLSX(xlsInput.files[0]); });
}

async function uploadGeoJSON(file) {
    const status = document.getElementById('geojson-status');
    const fd = new FormData();
    fd.append('file', file);
    try {
        const resp = await fetch('/admin/api/upload/geojson', { method: 'POST', body: fd });
        const data = await resp.json();
        status.classList.remove('hidden', 'success', 'error');
        if (data.error) { status.classList.add('error'); status.textContent = data.error; }
        else { status.classList.add('success'); status.textContent = data.message; loadMapIds(); }
    } catch(err) { status.classList.remove('hidden'); status.classList.add('error'); status.textContent = '上传失败'; }
}

async function uploadXLSX(file) {
    const status = document.getElementById('xlsx-status');
    const mode = document.getElementById('xlsx-mode').value;
    const fd = new FormData();
    fd.append('file', file);
    fd.append('mode', mode);
    try {
        const resp = await fetch('/admin/api/upload/xlsx', { method: 'POST', body: fd });
        const data = await resp.json();
        status.classList.remove('hidden', 'success', 'error');
        if (data.error) { status.classList.add('error'); status.textContent = data.error; }
        else { status.classList.add('success'); status.textContent = data.message; loadStories(); loadDashboard(); }
    } catch(err) { status.classList.remove('hidden'); status.classList.add('error'); status.textContent = '上传失败'; }
}

// ==================== Toast ====================

function toast(msg, type = 'success') {
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 300); }, 2500);
}

// ==================== 工具 ====================

function esc(text) {
    if (!text) return '';
    const d = document.createElement('div');
    d.textContent = String(text);
    return d.innerHTML;
}

// ==================== 启动 ====================
init();
