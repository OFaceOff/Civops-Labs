lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });

const CIVOPS_WS_KEY = 'civops_workspace_v1';

function wsGetAll() {
    try { return JSON.parse(localStorage.getItem(CIVOPS_WS_KEY) || '[]'); }
    catch (e) { return []; }
}

function hashId(s) {
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return 'n' + Math.abs(h).toString(36);
}

function truncate(s, n) {
    s = String(s);
    return s.length > n ? s.slice(0, n - 1) + '…' : s;
}

let cy = null;
let recordsById = {};

function buildGraph() {
    const records = wsGetAll();
    recordsById = {};
    records.forEach(r => { recordsById[r.id] = r; });

    const nodes = new Map();
    const edges = new Map();

    records.forEach(r => {
        const q = (r.query || '').trim();
        const res = (r.result || '').trim();
        if (!q || !res) return;

        const qKey = q.toLowerCase();
        const rKey = res.toLowerCase();
        const qId = hashId('q:' + qKey);
        const rId = hashId('r:' + rKey);

        if (!nodes.has(qId)) nodes.set(qId, { id: qId, label: q, type: 'subject', recordIds: new Set() });
        nodes.get(qId).recordIds.add(r.id);

        if (!nodes.has(rId)) nodes.set(rId, { id: rId, label: res, type: 'finding', recordIds: new Set() });
        nodes.get(rId).recordIds.add(r.id);

        const eKey = qId + '|' + rId;
        if (!edges.has(eKey)) edges.set(eKey, { id: 'e' + eKey, source: qId, target: rId, recordIds: new Set() });
        edges.get(eKey).recordIds.add(r.id);
    });

    edges.forEach(e => {
        const confs = [...e.recordIds].map(id => recordsById[id] && recordsById[id].confidence);
        e.confidence = confs.includes('confirmado') ? 'confirmado' : 'possivel';
    });

    const empty = document.getElementById('graphEmpty');
    if (nodes.size === 0) {
        empty.classList.remove('hidden');
        if (cy) { cy.destroy(); cy = null; }
        return;
    }
    empty.classList.add('hidden');

    const elements = [
        ...[...nodes.values()].map(n => ({ data: { id: n.id, label: truncate(n.label, 26), fullLabel: n.label, type: n.type, recordIds: [...n.recordIds] } })),
        ...[...edges.values()].map(e => ({ data: { id: e.id, source: e.source, target: e.target, confidence: e.confidence, recordIds: [...e.recordIds] } }))
    ];

    if (cy) cy.destroy();
    cy = cytoscape({
        container: document.getElementById('cyContainer'),
        elements,
        style: [
            { selector: 'node', style: {
                'label': 'data(label)',
                'color': '#e2e8f0',
                'font-size': '9px',
                'font-family': 'JetBrains Mono, monospace',
                'text-valign': 'bottom',
                'text-margin-y': 4,
                'text-wrap': 'wrap',
                'text-max-width': '80px'
            } },
            { selector: 'node[type = "subject"]', style: {
                'background-color': '#0ea5e9',
                'shape': 'ellipse',
                'width': 26,
                'height': 26,
                'border-width': 2,
                'border-color': '#38bdf8'
            } },
            { selector: 'node[type = "finding"]', style: {
                'background-color': '#475569',
                'shape': 'round-rectangle',
                'width': 20,
                'height': 20,
                'border-width': 1,
                'border-color': '#64748b'
            } },
            { selector: 'edge', style: {
                'curve-style': 'bezier',
                'target-arrow-shape': 'triangle',
                'arrow-scale': 0.7,
                'width': 1.5
            } },
            { selector: 'edge[confidence = "confirmado"]', style: {
                'line-color': '#10b981',
                'target-arrow-color': '#10b981',
                'line-style': 'solid',
                'width': 2
            } },
            { selector: 'edge[confidence = "possivel"]', style: {
                'line-color': '#f59e0b',
                'target-arrow-color': '#f59e0b',
                'line-style': 'dashed'
            } },
            { selector: '.dimmed', style: { 'opacity': 0.15 } },
            { selector: '.search-match', style: { 'border-color': '#22d3ee', 'border-width': 3 } }
        ],
        layout: { name: 'cose', animate: false, padding: 40 }
    });

    cy.on('tap', 'node', (evt) => showPanel(evt.target));
    cy.on('tap', (evt) => { if (evt.target === cy) hidePanel(); });

    applyFilter();
}

function showPanel(node) {
    const panel = document.getElementById('graphPanel');
    const title = document.getElementById('graphPanelTitle');
    const body = document.getElementById('graphPanelBody');
    title.textContent = node.data('fullLabel');
    const ids = node.data('recordIds') || [];
    const records = ids.map(id => recordsById[id]).filter(Boolean)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    body.innerHTML = records.map(r => `
        <div class="bg-slate-900/60 border border-slate-800 rounded p-2 space-y-1">
            <div class="flex items-center gap-2 flex-wrap">
                <span class="text-[9px] font-bold text-sky-400 uppercase">${esc(r.source)}</span>
                <span class="px-1.5 py-0.5 rounded text-[8px] font-bold uppercase ${r.confidence === 'confirmado' ? 'bg-emerald-900/40 text-emerald-400 border border-emerald-800' : 'bg-amber-900/40 text-amber-400 border border-amber-800'}">${r.confidence === 'confirmado' ? 'Confirmado' : 'Possível'}</span>
            </div>
            <div class="text-[10px] text-slate-400"><span class="text-slate-600">Consulta:</span> ${esc(r.query)}</div>
            <div class="text-[10px] text-slate-300 break-all"><span class="text-slate-600">Resultado:</span> ${esc(r.result)}</div>
            <div class="text-[8px] text-slate-600">${new Date(r.createdAt).toLocaleString('pt-BR')}</div>
        </div>
    `).join('') || '<p class="text-[10px] text-slate-600">Nenhum registro encontrado.</p>';

    panel.classList.remove('hidden');
}
function hidePanel() {
    document.getElementById('graphPanel').classList.add('hidden');
}
function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

let currentFilter = 'todos';
function applyFilter() {
    if (!cy) return;
    cy.edges().forEach(e => {
        const match = currentFilter === 'todos' || e.data('confidence') === currentFilter;
        e.style('display', match ? 'element' : 'none');
    });
    cy.nodes().forEach(n => {
        const hasVisibleEdge = n.connectedEdges().some(e => e.style('display') !== 'none');
        n.style('display', hasVisibleEdge ? 'element' : 'none');
    });
    applySearch();
}

function applySearch() {
    if (!cy) return;
    const term = document.getElementById('graphSearch').value.trim().toLowerCase();
    cy.elements().removeClass('dimmed search-match');
    if (!term) return;
    cy.nodes().forEach(n => {
        if (n.style('display') === 'none') return;
        if (n.data('fullLabel').toLowerCase().includes(term)) n.addClass('search-match');
        else n.addClass('dimmed');
    });
}

document.querySelectorAll('.graph-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.graph-filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        applyFilter();
    });
});
document.getElementById('graphSearch').addEventListener('input', applySearch);
document.getElementById('graphReloadBtn').addEventListener('click', buildGraph);
document.getElementById('graphFitBtn').addEventListener('click', () => { if (cy) cy.fit(undefined, 30); });
document.getElementById('graphPanelClose').addEventListener('click', hidePanel);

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

buildGraph();
