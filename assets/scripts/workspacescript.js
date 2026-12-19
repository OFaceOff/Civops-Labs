lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });

const CIVOPS_WS_KEY = 'civops_workspace_v1';

function wsGetAll() {
    try { return JSON.parse(localStorage.getItem(CIVOPS_WS_KEY) || '[]'); }
    catch (e) { return []; }
}
function wsSetAll(list) {
    localStorage.setItem(CIVOPS_WS_KEY, JSON.stringify(list));
}
function wsAdd(entry) {
    const list = wsGetAll();
    const record = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
        source: entry.source || 'Manual',
        query: entry.query || '',
        result: entry.result || '',
        confidence: entry.confidence === 'confirmado' ? 'confirmado' : 'possivel',
        note: entry.note || '',
        createdAt: new Date().toISOString()
    };
    list.unshift(record);
    wsSetAll(list);
    return record;
}

let currentFilter = 'todos';

function confidenceBadge(c) {
    if (c === 'confirmado') return '<span class="px-2 py-0.5 rounded text-[9px] font-bold uppercase bg-emerald-900/40 text-emerald-400 border border-emerald-800">Confirmado</span>';
    return '<span class="px-2 py-0.5 rounded text-[9px] font-bold uppercase bg-amber-900/40 text-amber-400 border border-amber-800">Possível</span>';
}

function renderList() {
    const search = document.getElementById('wsSearch').value.trim().toLowerCase();
    const list = wsGetAll().filter(r => {
        if (currentFilter !== 'todos' && r.confidence !== currentFilter) return false;
        if (!search) return true;
        const hay = (r.source + ' ' + r.query + ' ' + r.result + ' ' + r.note).toLowerCase();
        return hay.includes(search);
    });

    const container = document.getElementById('wsList');
    const empty = document.getElementById('wsEmpty');
    if (list.length === 0) {
        container.innerHTML = '';
        empty.classList.remove('hidden');
        return;
    }
    empty.classList.add('hidden');

    container.innerHTML = list.map(r => `
        <div class="bg-slate-900/60 border border-slate-800 rounded-lg p-3 flex items-start justify-between gap-3 fade-in-up">
            <div class="min-w-0 flex-1 space-y-1">
                <div class="flex items-center gap-2 flex-wrap">
                    <span class="text-[10px] font-bold text-sky-400 uppercase">${esc(r.source)}</span>
                    ${confidenceBadge(r.confidence)}
                    <span class="text-[9px] text-slate-600">${new Date(r.createdAt).toLocaleString('pt-BR')}</span>
                </div>
                <div class="text-xs text-slate-300"><span class="text-slate-600">Consulta:</span> ${esc(r.query) || 'N/D'}</div>
                <div class="text-xs text-slate-200 break-all"><span class="text-slate-600">Resultado:</span> ${esc(r.result) || 'N/D'}</div>
                ${r.note ? `<div class="text-[10px] text-slate-500 italic">${esc(r.note)}</div>` : ''}
            </div>
            <button data-id="${r.id}" class="wsDeleteBtn text-slate-600 hover:text-red-400 flex-shrink-0" title="Remover">
                <i data-lucide="trash-2" class="w-4 h-4"></i>
            </button>
        </div>
    `).join('');

    lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
    container.querySelectorAll('.wsDeleteBtn').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.dataset.id;
            wsSetAll(wsGetAll().filter(r => r.id !== id));
            renderList();
        });
    });
}

function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

document.getElementById('wsSaveBtn').addEventListener('click', () => {
    const query = document.getElementById('wsQuery').value.trim();
    const result = document.getElementById('wsResult').value.trim();
    if (!query && !result) return;
    wsAdd({
        source: document.getElementById('wsSource').value.trim() || 'Manual',
        query,
        result,
        confidence: document.getElementById('wsConfidence').value,
        note: document.getElementById('wsNote').value.trim()
    });
    document.getElementById('wsSource').value = '';
    document.getElementById('wsQuery').value = '';
    document.getElementById('wsResult').value = '';
    document.getElementById('wsNote').value = '';
    renderList();
});

document.getElementById('wsSearch').addEventListener('input', renderList);

document.querySelectorAll('.ws-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.ws-filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        renderList();
    });
});

document.getElementById('wsExportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(wsGetAll(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'civops-workspace-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    URL.revokeObjectURL(url);
});

document.getElementById('wsImportBtn').addEventListener('click', () => {
    document.getElementById('wsImportFile').click();
});

document.getElementById('wsImportFile').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        try {
            const imported = JSON.parse(reader.result);
            if (!Array.isArray(imported)) throw new Error('Formato inválido');
            const existing = wsGetAll();
            const existingIds = new Set(existing.map(r => r.id));
            const merged = existing.concat(imported.filter(r => r && r.id && !existingIds.has(r.id)));
            wsSetAll(merged);
            renderList();
        } catch (err) {
            alert('Não foi possível importar este arquivo: ' + err.message);
        }
    };
    reader.readAsText(file);
    e.target.value = '';
});

document.getElementById('wsClearBtn').addEventListener('click', () => {
    if (confirm('Apagar todos os registros do Workspace? Esta ação não pode ser desfeita. Considere exportar antes.')) {
        wsSetAll([]);
        renderList();
    }
});

const helpBtn = document.getElementById('helpBtn');
const helpModal = document.getElementById('helpModal');
const helpCloseBtn = document.getElementById('helpCloseBtn');
if (helpBtn && helpModal) {
    helpBtn.addEventListener('click', () => { helpModal.classList.remove('hidden'); helpModal.classList.add('flex'); });
    const closeHelp = () => { helpModal.classList.add('hidden'); helpModal.classList.remove('flex'); };
    helpCloseBtn.addEventListener('click', closeHelp);
    helpModal.addEventListener('click', (e) => { if (e.target === helpModal) closeHelp(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeHelp(); });
}

renderList();
