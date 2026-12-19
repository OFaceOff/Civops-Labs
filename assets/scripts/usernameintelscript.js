lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });

const CIVOPS_WS_KEY = 'civops_workspace_v1';
function civopsAddToWorkspace(entry) {
    const list = JSON.parse(localStorage.getItem(CIVOPS_WS_KEY) || '[]');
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
    localStorage.setItem(CIVOPS_WS_KEY, JSON.stringify(list));
    return record;
}

const platforms = [
    { name: 'Instagram', icon: 'camera', url: u => `https://instagram.com/${u}` },
    { name: 'GitHub', icon: 'code-2', url: u => `https://github.com/${u}` },
    { name: 'X / Twitter', icon: 'at-sign', url: u => `https://x.com/${u}` },
    { name: 'TikTok', icon: 'music-2', url: u => `https://www.tiktok.com/@${u}` },
    { name: 'Reddit', icon: 'message-circle', url: u => `https://www.reddit.com/user/${u}` },
    { name: 'Pinterest', icon: 'image', url: u => `https://www.pinterest.com/${u}` },
    { name: 'Twitch', icon: 'tv', url: u => `https://www.twitch.tv/${u}` },
    { name: 'YouTube', icon: 'play-circle', url: u => `https://www.youtube.com/@${u}` },
    { name: 'Facebook', icon: 'users', url: u => `https://www.facebook.com/${u}` },
    { name: 'Steam', icon: 'gamepad-2', url: u => `https://steamcommunity.com/id/${u}` },
    { name: 'Telegram', icon: 'send', url: u => `https://t.me/${u}` },
    { name: 'Medium', icon: 'pen-line', url: u => `https://medium.com/@${u}` },
    { name: 'DeviantArt', icon: 'palette', url: u => `https://www.deviantart.com/${u}` },
    { name: 'SoundCloud', icon: 'music', url: u => `https://soundcloud.com/${u}` },
    { name: 'Vimeo', icon: 'video', url: u => `https://vimeo.com/${u}` },
    { name: 'Keybase', icon: 'key-round', url: u => `https://keybase.io/${u}` },
    { name: 'Patreon', icon: 'heart-handshake', url: u => `https://www.patreon.com/${u}` }
];

let currentUsername = '';

function sanitize(u) {
    return u.trim().replace(/^@/, '').replace(/\s+/g, '');
}

function renderResults(username) {
    const grid = document.getElementById('unameResults');
    grid.innerHTML = platforms.map((p, i) => `
        <div class="bg-slate-900/60 border border-slate-800 rounded-lg p-3 flex items-center justify-between gap-3 fade-in-up" data-i="${i}">
            <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2">
                    <i data-lucide="${p.icon}" class="w-4 h-4 text-slate-500"></i>
                    <span class="text-xs font-bold text-slate-200">${p.name}</span>
                </div>
                <div class="text-[10px] text-slate-500 font-mono truncate mt-0.5">${p.url(username)}</div>
            </div>
            <div class="flex items-center gap-2 flex-shrink-0">
                <button class="unameOpenBtn bg-slate-800 border border-slate-700 hover:border-sky-500 text-slate-300 text-[10px] px-2 py-1.5 rounded" data-i="${i}" title="Abrir em nova aba">
                    <i data-lucide="external-link" class="w-3 h-3"></i>
                </button>
                <button class="unameConfirmBtn bg-slate-800 border border-slate-700 hover:border-emerald-500 hover:text-emerald-400 text-slate-300 text-[10px] px-2 py-1.5 rounded" data-i="${i}" title="Marcar como confirmado e salvar no Workspace">
                    <i data-lucide="check" class="w-3 h-3"></i>
                </button>
            </div>
        </div>
    `).join('');
    lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });

    grid.querySelectorAll('.unameOpenBtn').forEach(btn => {
        btn.addEventListener('click', () => {
            const p = platforms[Number(btn.dataset.i)];
            window.open(p.url(username), '_blank', 'noopener');
        });
    });
    grid.querySelectorAll('.unameConfirmBtn').forEach(btn => {
        btn.addEventListener('click', () => {
            const p = platforms[Number(btn.dataset.i)];
            civopsAddToWorkspace({
                source: 'Username Intelligence',
                query: username,
                result: `${p.name}: ${p.url(username)}`,
                confidence: 'confirmado',
                note: 'Confirmado manualmente pelo investigador'
            });
            btn.classList.add('text-emerald-400', 'border-emerald-500');
            btn.disabled = true;
        });
    });
}

document.getElementById('unameGenBtn').addEventListener('click', () => {
    const raw = document.getElementById('unameInput').value;
    const username = sanitize(raw);
    if (!username) return;
    currentUsername = username;
    document.getElementById('unameLabel').textContent = username;
    document.getElementById('unameToolbar').classList.remove('hidden');
    document.getElementById('unameToolbar').classList.add('flex');
    renderResults(username);
});

document.getElementById('unameInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') document.getElementById('unameGenBtn').click();
});

document.getElementById('unameOpenAllBtn').addEventListener('click', () => {
    if (!currentUsername) return;
    if (!confirm(`Isso abre ${platforms.length} novas abas, uma por plataforma. Seu navegador pode bloquear pop-ups. Continuar?`)) return;
    platforms.forEach(p => window.open(p.url(currentUsername), '_blank', 'noopener'));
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
