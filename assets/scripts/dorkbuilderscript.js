lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });

// ---------- Workspace helper (shared schema with Investigation Workspace) ----------
function civopsAddToWorkspace(entry) {
    const key = 'civops_workspace_v1';
    let items = [];
    try {
        items = JSON.parse(localStorage.getItem(key)) || [];
    } catch (e) {
        items = [];
    }
    items.unshift({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
        source: entry.source || 'Dork Builder',
        query: entry.query || '',
        result: entry.result || '',
        confidence: entry.confidence || 'possivel',
        note: entry.note || '',
        createdAt: new Date().toISOString()
    });
    try {
        localStorage.setItem(key, JSON.stringify(items));
    } catch (e) { /* storage unavailable, fail silently */ }
}

// ---------- Local history (this module only) ----------
const HISTORY_KEY = 'civops_dork_history_v1';
const HISTORY_MAX = 30;

function loadHistory() {
    try {
        return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
    } catch (e) {
        return [];
    }
}

function saveHistory(list) {
    try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
    } catch (e) { /* fail silently */ }
}

function pushHistory(dork) {
    if (!dork || !dork.trim()) return;
    let list = loadHistory();
    if (list.length && list[0].dork === dork) {
        list[0].createdAt = new Date().toISOString();
    } else {
        list.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), dork, createdAt: new Date().toISOString() });
        list = list.slice(0, HISTORY_MAX);
    }
    saveHistory(list);
    renderHistory();
}

function removeHistoryItem(id) {
    const list = loadHistory().filter(h => h.id !== id);
    saveHistory(list);
    renderHistory();
}

function renderHistory() {
    const list = loadHistory();
    const container = document.getElementById('dorkHistoryList');
    const empty = document.getElementById('dorkHistoryEmpty');
    container.innerHTML = '';
    if (!list.length) {
        empty.classList.remove('hidden');
        return;
    }
    empty.classList.add('hidden');
    list.forEach(item => {
        const row = document.createElement('div');
        row.className = 'flex items-center gap-2 bg-slate-950/60 border border-slate-800 rounded px-2 py-1.5 text-[10px]';
        const d = new Date(item.createdAt);
        const timeLabel = isNaN(d.getTime()) ? '' : d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
        row.innerHTML = `
            <span class="font-mono text-slate-400 truncate flex-1" title="${item.dork.replace(/"/g, '&quot;')}">${item.dork}</span>
            <span class="text-slate-600 whitespace-nowrap">${timeLabel}</span>
            <button data-dork="${encodeURIComponent(item.dork)}" class="hist-open text-sky-500 hover:text-sky-300" title="Abrir no Google"><i data-lucide="external-link" class="w-3 h-3"></i></button>
            <button data-id="${item.id}" class="hist-del text-slate-600 hover:text-red-400" title="Remover"><i data-lucide="trash-2" class="w-3 h-3"></i></button>
        `;
        container.appendChild(row);
    });
    lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
    container.querySelectorAll('.hist-open').forEach(btn => {
        btn.addEventListener('click', () => {
            window.open('https://www.google.com/search?q=' + btn.dataset.dork, '_blank');
        });
    });
    container.querySelectorAll('.hist-del').forEach(btn => {
        btn.addEventListener('click', () => removeHistoryItem(btn.dataset.id));
    });
}

document.getElementById('dorkHistoryClearBtn').addEventListener('click', () => {
    saveHistory([]);
    renderHistory();
});

// ---------- Template categories ----------
const categories = [
    {
        id: 'social', label: 'Redes Sociais',
        templates: [
            { label: 'Perfil no LinkedIn', fill: { site: 'linkedin.com/in' } },
            { label: 'Empresa no LinkedIn', fill: { site: 'linkedin.com/company' } },
            { label: 'Perfil no Instagram', fill: { site: 'instagram.com' } },
            { label: 'Perfil no X/Twitter', fill: { orField: 'site:twitter.com, site:x.com' } },
            { label: 'Página no Facebook', fill: { site: 'facebook.com' } },
            { label: 'Perfil no TikTok', fill: { site: 'tiktok.com' } },
            { label: 'Perfil no GitHub', fill: { site: 'github.com' } },
            { label: 'Canal/grupo no Telegram', fill: { site: 't.me' } },
        ]
    },
    {
        id: 'docs', label: 'Documentos',
        templates: [
            { label: 'PDFs expostos', fill: { filetype: 'pdf' } },
            { label: 'Planilhas (XLS/XLSX)', fill: { orField: 'filetype:xls, filetype:xlsx' } },
            { label: 'Documentos Word', fill: { orField: 'filetype:doc, filetype:docx' } },
            { label: 'Apresentações', fill: { orField: 'filetype:ppt, filetype:pptx' } },
            { label: 'Arquivos CSV', fill: { filetype: 'csv' } },
            { label: 'Dump de banco (SQL)', fill: { filetype: 'sql' } },
            { label: 'Backups (.bak)', fill: { filetype: 'bak' } },
        ]
    },
    {
        id: 'infra', label: 'Painéis & Infra',
        templates: [
            { label: 'Painel de login genérico', fill: { intitle: 'login', inurl: 'admin' } },
            { label: 'phpMyAdmin exposto', fill: { intitle: 'phpMyAdmin' } },
            { label: 'cPanel exposto', fill: { intitle: 'cpanel' } },
            { label: 'Câmeras/webcams expostas', fill: { intitle: 'webcam' } },
            { label: 'Impressoras em rede', fill: { intitle: 'printer', inurl: 'status' } },
            { label: 'Roteadores expostos', fill: { intitle: 'router', inurl: 'login' } },
        ]
    },
    {
        id: 'exposure', label: 'Exposição de Dados',
        templates: [
            { label: 'Arquivo .env exposto', fill: { filetype: 'env' } },
            { label: 'Repositório .git exposto', fill: { inurl: '.git', intitle: 'index of' } },
            { label: 'Chaves privadas (.pem/.key)', fill: { orField: 'filetype:pem, filetype:key' } },
            { label: 'Credenciais de nuvem (AWS)', fill: { term: 'aws_access_key_id', filetype: 'env' } },
            { label: 'Logs com senha', fill: { filetype: 'log', intext: 'password' } },
            { label: 'Arquivos de configuração', fill: { orField: 'filetype:conf, filetype:cfg, filetype:ini' } },
        ]
    },
    {
        id: 'advanced', label: 'Avançado',
        templates: [
            { label: 'Índice de diretório aberto', fill: { intitle: '"index of"' } },
            { label: 'Subdomínios (exclui www)', fill: { exclude: 'www' } },
            { label: 'Resultados dos últimos 30 dias', fill: { afterDaysAgo: 30 } },
            { label: 'Faixa de valores (numrange)', fill: { numrange: '100..500' } },
        ]
    },
];

function renderCategoryTabs() {
    const tabsEl = document.getElementById('dorkCatTabs');
    tabsEl.innerHTML = '';
    categories.forEach((cat, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tab-btn text-[10px] px-3 py-1.5 rounded uppercase font-bold text-slate-500 border border-transparent' + (idx === 0 ? ' active' : '');
        btn.textContent = cat.label;
        btn.dataset.cat = cat.id;
        btn.addEventListener('click', () => {
            tabsEl.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderTemplateChips(cat.id);
        });
        tabsEl.appendChild(btn);
    });
}

function renderTemplateChips(catId) {
    const cat = categories.find(c => c.id === catId) || categories[0];
    const wrap = document.getElementById('dorkTemplates');
    wrap.innerHTML = '';
    cat.templates.forEach(t => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'text-[10px] bg-slate-800 border border-slate-700 hover:border-teal-500 hover:bg-teal-900/20 text-teal-300 py-2 px-3 rounded transition text-left';
        btn.textContent = t.label;
        btn.addEventListener('click', () => applyTemplate(t.fill));
        wrap.appendChild(btn);
    });
}

function applyTemplate(fill) {
    clearFields(false);
    if (fill.term) document.getElementById('opTerm').value = fill.term;
    if (fill.site) document.getElementById('opSite').value = fill.site;
    if (fill.intitle) document.getElementById('opIntitle').value = fill.intitle;
    if (fill.intext) document.getElementById('opIntext').value = fill.intext;
    if (fill.inurl) document.getElementById('opInurl').value = fill.inurl;
    if (fill.filetype) document.getElementById('opFiletype').value = fill.filetype;
    if (fill.orField) document.getElementById('opOr').value = fill.orField;
    if (fill.exclude) document.getElementById('opExclude').value = fill.exclude;
    if (fill.numrange) {
        document.getElementById('advancedOps').classList.remove('hidden');
        document.getElementById('opNumrange').value = fill.numrange;
    }
    if (fill.afterDaysAgo) {
        document.getElementById('advancedOps').classList.remove('hidden');
        const d = new Date();
        d.setDate(d.getDate() - fill.afterDaysAgo);
        document.getElementById('opAfter').value = d.toISOString().slice(0, 10);
    }
    updatePreview();
}

// ---------- Build the dork string ----------
function quoteIfNeeded(val) {
    val = val.trim();
    if (!val) return '';
    if (val.startsWith('"') && val.endsWith('"')) return val;
    return val.includes(' ') ? `"${val}"` : val;
}

function buildDork() {
    const parts = [];

    const term = document.getElementById('opTerm').value.trim();
    if (term) parts.push(quoteIfNeeded(term));

    const site = document.getElementById('opSite').value.trim();
    if (site) parts.push('site:' + site);

    const intitle = document.getElementById('opIntitle').value.trim();
    if (intitle) parts.push('intitle:' + quoteIfNeeded(intitle));

    const intext = document.getElementById('opIntext').value.trim();
    if (intext) parts.push('intext:' + quoteIfNeeded(intext));

    const inurl = document.getElementById('opInurl').value.trim();
    if (inurl) parts.push('inurl:' + quoteIfNeeded(inurl));

    const filetype = document.getElementById('opFiletype').value.trim();
    if (filetype) parts.push('filetype:' + filetype);

    const allintitle = document.getElementById('opAllintitle').value.trim();
    if (allintitle) parts.push('allintitle:' + allintitle);

    const allintext = document.getElementById('opAllintext').value.trim();
    if (allintext) parts.push('allintext:' + allintext);

    const allinurl = document.getElementById('opAllinurl').value.trim();
    if (allinurl) parts.push('allinurl:' + allinurl);

    const inanchor = document.getElementById('opInanchor').value.trim();
    if (inanchor) parts.push('inanchor:' + quoteIfNeeded(inanchor));

    const before = document.getElementById('opBefore').value.trim();
    if (before) parts.push('before:' + before);

    const after = document.getElementById('opAfter').value.trim();
    if (after) parts.push('after:' + after);

    const numrange = document.getElementById('opNumrange').value.trim();
    if (numrange) parts.push(numrange);

    const orField = document.getElementById('opOr').value.trim();
    if (orField) {
        const alts = orField.split(',').map(s => s.trim()).filter(Boolean).map(quoteIfNeeded);
        if (alts.length > 1) parts.push('(' + alts.join(' OR ') + ')');
        else if (alts.length === 1) parts.push(alts[0]);
    }

    const exclude = document.getElementById('opExclude').value.trim();
    if (exclude) {
        exclude.split(',').map(s => s.trim()).filter(Boolean).forEach(w => parts.push('-' + w));
    }

    return parts.join(' ');
}

function updatePreview() {
    const dork = buildDork();
    document.getElementById('dorkPreview').textContent = dork || '(preencha os campos acima ou escolha um modelo pronto)';
}

function clearFields(refreshPreview = true) {
    ['opTerm', 'opSite', 'opIntitle', 'opIntext', 'opInurl', 'opOr', 'opExclude',
     'opAllintitle', 'opAllintext', 'opAllinurl', 'opInanchor', 'opBefore', 'opAfter', 'opNumrange']
        .forEach(id => document.getElementById(id).value = '');
    document.getElementById('opFiletype').value = '';
    if (refreshPreview) updatePreview();
}

document.querySelectorAll('#opTerm, #opSite, #opIntitle, #opIntext, #opInurl, #opOr, #opExclude, #opAllintitle, #opAllintext, #opAllinurl, #opInanchor, #opBefore, #opAfter, #opNumrange')
    .forEach(el => el.addEventListener('input', updatePreview));
document.getElementById('opFiletype').addEventListener('change', updatePreview);
document.getElementById('opClearBtn').addEventListener('click', () => clearFields(true));

document.getElementById('toggleAdvancedBtn').addEventListener('click', () => {
    document.getElementById('advancedOps').classList.toggle('hidden');
});

document.getElementById('toggleRefBtn').addEventListener('click', () => {
    const ref = document.getElementById('refTable');
    const chevron = document.getElementById('refChevron');
    ref.classList.toggle('hidden');
    chevron.setAttribute('data-lucide', ref.classList.contains('hidden') ? 'chevron-down' : 'chevron-up');
    lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
});

function openSearch(baseUrl) {
    const dork = buildDork();
    if (!dork) return;
    window.open(baseUrl + encodeURIComponent(dork), '_blank');
    pushHistory(dork);
}

document.getElementById('openGoogle').addEventListener('click', () => openSearch('https://www.google.com/search?q='));
document.getElementById('openBing').addEventListener('click', () => openSearch('https://www.bing.com/search?q='));
document.getElementById('openDdg').addEventListener('click', () => openSearch('https://duckduckgo.com/?q='));

document.getElementById('copyDork').addEventListener('click', (e) => {
    const dork = buildDork();
    if (!dork) return;
    navigator.clipboard.writeText(dork).then(() => {
        const btn = e.currentTarget;
        const original = btn.textContent;
        btn.textContent = 'COPIADO!';
        btn.classList.add('copied');
        setTimeout(() => { btn.textContent = original; btn.classList.remove('copied'); }, 1500);
    });
});

document.getElementById('saveToWorkspace').addEventListener('click', () => {
    const dork = buildDork();
    if (!dork) return;
    civopsAddToWorkspace({
        source: 'Dork Builder',
        query: dork,
        result: '',
        confidence: 'possivel',
        note: 'Consulta montada no Dork Builder'
    });
    pushHistory(dork);
    const btn = document.getElementById('saveToWorkspace');
    const original = btn.innerHTML;
    btn.textContent = 'SALVO!';
    setTimeout(() => { btn.innerHTML = original; lucide.createIcons({ attrs: { 'aria-hidden': 'true' } }); }, 1500);
});

// ---------- Help modal ----------
const helpModal = document.getElementById('helpModal');
document.getElementById('helpBtn').addEventListener('click', () => {
    helpModal.classList.remove('hidden');
    helpModal.classList.add('flex');
});
function closeHelp() {
    helpModal.classList.add('hidden');
    helpModal.classList.remove('flex');
}
document.getElementById('helpCloseBtn').addEventListener('click', closeHelp);
helpModal.addEventListener('click', (e) => { if (e.target === helpModal) closeHelp(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeHelp(); });

// ---------- Init ----------
renderCategoryTabs();
renderTemplateChips(categories[0].id);
renderHistory();
updatePreview();
