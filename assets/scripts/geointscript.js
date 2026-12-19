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

function wsButton(id) {
    return `<button id="${id}" class="text-[10px] bg-slate-800 border border-slate-700 hover:border-emerald-500 hover:text-emerald-400 text-slate-400 px-3 py-1.5 rounded transition">
        <i data-lucide="save" class="w-3 h-3 inline mr-1"></i>SALVAR NO WORKSPACE
    </button>`;
}

const helpBtn = document.getElementById('helpBtn');
const helpModal = document.getElementById('helpModal');
const helpCloseBtn = document.getElementById('helpCloseBtn');
if (helpBtn && helpModal) {
    helpBtn.addEventListener('click', () => { helpModal.classList.remove('hidden'); helpModal.classList.add('flex'); });
    const closeHelp = () => { helpModal.classList.add('hidden'); helpModal.classList.remove('flex'); };
    helpCloseBtn.addEventListener('click', closeHelp);
    helpModal.addEventListener('click', (e) => { if (e.target === helpModal) closeHelp(); });
}

document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const tab = btn.dataset.tab;
        document.getElementById('panel-geo').classList.toggle('hidden', tab !== 'geo');
        document.getElementById('panel-dns').classList.toggle('hidden', tab !== 'dns');
    });
});

function row(k, v) { return `<div class="data-row"><span class="k">${k}</span><span class="v">${v}</span></div>`; }

/* ---------- Histórico local ---------- */
const GEO_HIST_KEY = 'civops_geoint_history_v1';
function getGeoHistory() { return JSON.parse(localStorage.getItem(GEO_HIST_KEY) || '[]'); }
function addGeoHistory(type, value) {
    const list = getGeoHistory();
    list.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), type, value, createdAt: new Date().toISOString() });
    localStorage.setItem(GEO_HIST_KEY, JSON.stringify(list.slice(0, 40)));
    renderGeoHistory();
}
function renderGeoHistory() {
    const list = getGeoHistory();
    const listEl = document.getElementById('geoHistoryList');
    const emptyEl = document.getElementById('geoHistoryEmpty');
    if (!list.length) { listEl.innerHTML = ''; emptyEl.classList.remove('hidden'); return; }
    emptyEl.classList.add('hidden');
    listEl.innerHTML = list.map(h => `
        <button data-id="${h.id}" class="geo-hist-item w-full flex items-center justify-between text-left bg-slate-800/50 hover:bg-slate-800 rounded px-2 py-1.5 text-[10px] font-mono text-slate-400 transition">
            <span class="truncate">
                <span class="text-slate-600 uppercase mr-1">${h.type === 'ip' ? 'IP' : 'DOM'}</span>${h.value}
            </span>
            <span class="text-slate-600 flex-shrink-0 ml-2">${new Date(h.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
        </button>`).join('');
    listEl.querySelectorAll('.geo-hist-item').forEach(btn => {
        btn.addEventListener('click', () => {
            const entry = list.find(x => x.id === btn.dataset.id);
            if (!entry) return;
            if (entry.type === 'ip') {
                document.querySelector('.tab-btn[data-tab="geo"]').click();
                document.getElementById('geoIpInput').value = entry.value;
                runGeoLookup(entry.value);
            } else {
                document.querySelector('.tab-btn[data-tab="dns"]').click();
                document.getElementById('dnsDomainInput').value = entry.value;
                document.getElementById('dnsLookupBtn').click();
            }
        });
    });
}
document.getElementById('geoHistoryClearBtn').addEventListener('click', () => {
    localStorage.removeItem(GEO_HIST_KEY);
    renderGeoHistory();
});
renderGeoHistory();

/* ---------- Geolocalização de IP ---------- */
async function lookupIp(ip) {
    const url = ip ? `https://ipapi.co/${encodeURIComponent(ip)}/json/` : 'https://ipapi.co/json/';
    const res = await fetch(url);
    if (!res.ok) throw new Error('Serviço retornou status ' + res.status);
    const data = await res.json();
    if (data.error) throw new Error(data.reason || 'IP inválido ou não encontrado.');
    return data;
}

async function runGeoLookup(ipOverride) {
    const resultEl = document.getElementById('geoResult');
    const ip = ipOverride !== undefined ? ipOverride : document.getElementById('geoIpInput').value.trim();
    if (ipOverride !== undefined) document.getElementById('geoIpInput').value = ipOverride;
    resultEl.innerHTML = '<p class="text-[10px] text-sky-500 mt-2">CONSULTANDO...</p>';
    try {
        const data = await lookupIp(ip);
        const lat = data.latitude, lon = data.longitude;
        const mapUrl = (lat != null && lon != null)
            ? `https://staticmap.openstreetmap.de/staticmap.php?center=${lat},${lon}&zoom=9&size=600x280&markers=${lat},${lon},red-pushpin`
            : null;

        resultEl.innerHTML = `
            <div class="bg-slate-900/60 border border-slate-800 rounded-lg p-4 space-y-3">
                <div class="grid sm:grid-cols-2 gap-x-6">
                    ${row('IP', data.ip || 'N/D')}
                    ${row('Cidade', data.city || 'N/D')}
                    ${row('Região', data.region || 'N/D')}
                    ${row('País', (data.country_name || 'N/D') + (data.country_code ? ' (' + data.country_code + ')' : ''))}
                    ${row('CEP/Postal', data.postal || 'N/D')}
                    ${row('Latitude/Longitude', (lat != null && lon != null) ? `${lat.toFixed(4)}, ${lon.toFixed(4)}` : 'N/D')}
                    ${row('Fuso Horário', data.timezone || 'N/D')}
                    ${row('Provedor (ISP/Org)', data.org || 'N/D')}
                    ${row('ASN', data.asn || 'N/D')}
                    ${row('Moeda Local', data.currency || 'N/D')}
                </div>
                ${mapUrl ? `
                <div class="mt-2">
                    <img src="${mapUrl}" alt="Mapa aproximado" class="rounded border border-slate-700 w-full max-w-xl"
                         onerror="this.style.display='none'; document.getElementById('mapFallback').classList.remove('hidden');">
                    <p id="mapFallback" class="hidden text-[10px] text-slate-500 mt-1">
                        Mapa estático indisponível no momento.
                        <a href="https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=10/${lat}/${lon}" target="_blank" rel="noopener" class="text-sky-400 underline">Ver no OpenStreetMap</a>
                    </p>
                </div>` : ''}
                <div class="pt-2 border-t border-slate-800 flex justify-end">${wsButton('geoWsSaveBtn')}</div>
            </div>`;
        lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });

        document.getElementById('geoWsSaveBtn').addEventListener('click', (e) => {
            civopsAddToWorkspace({
                source: 'Geo-INT Lookup',
                query: data.ip || ip || 'IP próprio',
                result: `${data.city || 'N/D'}, ${data.region || 'N/D'}, ${data.country_name || 'N/D'} · ${data.org || 'N/D'}`,
                confidence: 'confirmado',
                note: 'Geolocalização de IP (aproximada)'
            });
            e.currentTarget.innerHTML = '<i data-lucide="check" class="w-3 h-3 inline mr-1"></i>SALVO';
            lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
        });

        addGeoHistory('ip', data.ip || ip || 'IP próprio');
    } catch (e) {
        resultEl.innerHTML = `<div class="p-3 rounded bg-red-900/30 border border-red-800 text-red-400 text-xs mt-2">Erro: ${e.message}</div>`;
    }
}
document.getElementById('geoLookupBtn').addEventListener('click', () => runGeoLookup());

/* ---------- RDAP (sucessor do WHOIS) ---------- */
function extractVcardField(entity, field) {
    try {
        const arr = entity.vcardArray[1];
        const hit = arr.find(f => f[0] === field);
        return hit ? hit[3] : null;
    } catch { return null; }
}
function summarizeRdapEntities(entities) {
    if (!entities || !entities.length) return 'N/D';
    const names = entities.map(e => extractVcardField(e, 'fn') || extractVcardField(e, 'org') || e.handle).filter(Boolean);
    return names.length ? [...new Set(names)].join(', ') : 'N/D';
}
async function fetchRdap(kind, value) {
    const url = `https://rdap.org/${kind}/${encodeURIComponent(value)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('RDAP não encontrou registro (status ' + res.status + ')');
    return res.json();
}
function renderRdapIp(data) {
    return `
        <div class="bg-slate-900/60 border border-slate-800 rounded-lg p-4 space-y-3">
            <h4 class="text-[10px] font-bold text-sky-500 uppercase tracking-widest">RDAP · Bloco de IP</h4>
            <div class="grid sm:grid-cols-2 gap-x-6">
                ${row('Nome do bloco', data.name || 'N/D')}
                ${row('Handle', data.handle || 'N/D')}
                ${row('Faixa', `${data.startAddress || '?'} &ndash; ${data.endAddress || '?'}`)}
                ${row('País', data.country || 'N/D')}
                ${row('Tipo', data.type || 'N/D')}
                ${row('Responsável', summarizeRdapEntities(data.entities))}
            </div>
            <details class="text-[10px] text-slate-500">
                <summary class="cursor-pointer hover:text-slate-300">Ver resposta completa (JSON)</summary>
                <pre class="mt-2 p-2 bg-slate-950 rounded overflow-x-auto max-h-64 custom-scrollbar">${JSON.stringify(data, null, 2)}</pre>
            </details>
        </div>`;
}
function renderRdapDomain(data) {
    const events = (data.events || []).map(ev => row(ev.eventAction, ev.eventDate ? new Date(ev.eventDate).toLocaleDateString('pt-BR') : 'N/D')).join('');
    const ns = (data.nameservers || []).map(n => n.ldhName).filter(Boolean).join(', ') || 'N/D';
    return `
        <div class="bg-slate-900/60 border border-slate-800 rounded-lg p-4 space-y-3">
            <h4 class="text-[10px] font-bold text-sky-500 uppercase tracking-widest">RDAP · Domínio</h4>
            <div class="grid sm:grid-cols-2 gap-x-6">
                ${row('Domínio', data.ldhName || 'N/D')}
                ${row('Status', (data.status || []).join(', ') || 'N/D')}
                ${row('Registrador/Contatos', summarizeRdapEntities(data.entities))}
                ${row('Servidores DNS', ns)}
            </div>
            ${events ? `<div class="pt-1"><h5 class="text-[10px] font-bold text-slate-500 uppercase mb-1">Eventos</h5>${events}</div>` : ''}
            <details class="text-[10px] text-slate-500">
                <summary class="cursor-pointer hover:text-slate-300">Ver resposta completa (JSON)</summary>
                <pre class="mt-2 p-2 bg-slate-950 rounded overflow-x-auto max-h-64 custom-scrollbar">${JSON.stringify(data, null, 2)}</pre>
            </details>
        </div>`;
}

document.getElementById('geoRdapBtn').addEventListener('click', async () => {
    const resultEl = document.getElementById('geoResult');
    const ip = document.getElementById('geoIpInput').value.trim();
    if (!ip) { resultEl.innerHTML = '<p class="text-[10px] text-slate-500 mt-2">Informe um IP para consultar o RDAP (deixe vazio consulta o seu, geolocalização apenas).</p>'; return; }
    resultEl.innerHTML = '<p class="text-[10px] text-sky-500 mt-2">CONSULTANDO RDAP...</p>';
    try {
        const data = await fetchRdap('ip', ip);
        resultEl.innerHTML = renderRdapIp(data);
        addGeoHistory('ip', ip);
    } catch (e) {
        resultEl.innerHTML = `<div class="p-3 rounded bg-red-900/30 border border-red-800 text-red-400 text-xs mt-2">Erro: ${e.message}</div>`;
    }
});

document.getElementById('dnsRdapBtn').addEventListener('click', async () => {
    const resultEl = document.getElementById('dnsResult');
    const domain = document.getElementById('dnsDomainInput').value.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    if (!domain) { resultEl.innerHTML = '<p class="text-[10px] text-slate-500 mt-2">Informe um domínio.</p>'; return; }
    resultEl.innerHTML = '<p class="text-[10px] text-sky-500 mt-2">CONSULTANDO RDAP...</p>';
    try {
        const data = await fetchRdap('domain', domain);
        resultEl.innerHTML = renderRdapDomain(data);
        addGeoHistory('domain', domain);
    } catch (e) {
        resultEl.innerHTML = `<div class="p-3 rounded bg-red-900/30 border border-red-800 text-red-400 text-xs mt-2">Erro: ${e.message}</div>`;
    }
});

/* ---------- DNS Reverso (PTR) ---------- */
function buildReverseName(ip) {
    if (ip.includes('.') && !ip.includes(':')) {
        const parts = ip.split('.');
        if (parts.length !== 4 || parts.some(p => p === '' || isNaN(p) || +p < 0 || +p > 255)) return null;
        return parts.reverse().join('.') + '.in-addr.arpa';
    }
    if (ip.includes(':')) {
        let full = ip;
        if (full.includes('::')) {
            const [head, tail] = full.split('::');
            const headParts = head ? head.split(':') : [];
            const tailParts = tail ? tail.split(':') : [];
            const missing = 8 - headParts.length - tailParts.length;
            if (missing < 0) return null;
            full = [...headParts, ...Array(missing).fill('0'), ...tailParts].join(':');
        }
        const groups = full.split(':');
        if (groups.length !== 8) return null;
        const hex = groups.map(g => g.padStart(4, '0')).join('');
        if (hex.length !== 32) return null;
        return hex.split('').reverse().join('.') + '.ip6.arpa';
    }
    return null;
}
document.getElementById('ptrLookupBtn').addEventListener('click', async () => {
    const resultEl = document.getElementById('ptrResult');
    const ip = document.getElementById('ptrIpInput').value.trim();
    const reverseName = ip ? buildReverseName(ip) : null;
    if (!reverseName) { resultEl.innerHTML = '<p class="text-[10px] text-red-400 mt-2">IP inválido.</p>'; return; }
    resultEl.innerHTML = '<p class="text-[10px] text-sky-500 mt-2">RESOLVENDO PTR...</p>';
    try {
        const data = await dohQuery(reverseName, 'PTR');
        if (!data.Answer || !data.Answer.length) {
            resultEl.innerHTML = '<p class="text-[10px] text-slate-500 mt-2">Nenhum registro PTR encontrado para esse IP.</p>';
        } else {
            resultEl.innerHTML = data.Answer.map(ans => row('PTR', ans.data)).join('');
        }
        addGeoHistory('ip', ip);
    } catch (e) {
        resultEl.innerHTML = `<div class="p-3 rounded bg-red-900/30 border border-red-800 text-red-400 text-xs mt-2">Erro: ${e.message}</div>`;
    }
});

/* ---------- Resolução de DNS ---------- */
async function dohQuery(name, type) {
    const url = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`;
    const res = await fetch(url, { headers: { 'Accept': 'application/dns-json' } });
    if (!res.ok) throw new Error('DoH retornou status ' + res.status);
    return res.json();
}

function typeName(t) {
    const map = { 1: 'A', 2: 'NS', 5: 'CNAME', 6: 'SOA', 12: 'PTR', 15: 'MX', 16: 'TXT', 28: 'AAAA' };
    return map[t] || ('TYPE' + t);
}

document.getElementById('dnsLookupBtn').addEventListener('click', async () => {
    const resultEl = document.getElementById('dnsResult');
    const domain = document.getElementById('dnsDomainInput').value.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    if (!domain) { resultEl.innerHTML = '<p class="text-[10px] text-slate-500">Informe um domínio.</p>'; return; }
    resultEl.innerHTML = '<p class="text-[10px] text-sky-500 mt-2">RESOLVENDO...</p>';

    try {
        const [a, aaaa, cname, mx, txt, ns, soa] = await Promise.all([
            dohQuery(domain, 'A').catch(() => null),
            dohQuery(domain, 'AAAA').catch(() => null),
            dohQuery(domain, 'CNAME').catch(() => null),
            dohQuery(domain, 'MX').catch(() => null),
            dohQuery(domain, 'TXT').catch(() => null),
            dohQuery(domain, 'NS').catch(() => null),
            dohQuery(domain, 'SOA').catch(() => null)
        ]);

        function renderAnswers(result, label) {
            if (!result || !result.Answer || result.Answer.length === 0) {
                return `<div class="data-row"><span class="k">${label}</span><span class="v text-slate-600">nenhum registro</span></div>`;
            }
            return result.Answer.map(ans => row(typeName(ans.type), `${ans.data} <span class="text-slate-600">(TTL ${ans.TTL}s)</span>`)).join('');
        }

        let firstIp = null;
        if (a && a.Answer) { const rec = a.Answer.find(x => x.type === 1); if (rec) firstIp = rec.data; }
        const summary = [
            a && a.Answer && a.Answer.length ? `A: ${a.Answer.length}` : null,
            aaaa && aaaa.Answer && aaaa.Answer.length ? `AAAA: ${aaaa.Answer.length}` : null,
            mx && mx.Answer && mx.Answer.length ? `MX: ${mx.Answer.length}` : null,
            ns && ns.Answer && ns.Answer.length ? `NS: ${ns.Answer.length}` : null
        ].filter(Boolean).join(', ') || 'sem registros encontrados';

        resultEl.innerHTML = `
            <div class="bg-slate-900/60 border border-slate-800 rounded-lg p-4 space-y-4">
                <div>
                    <h4 class="text-[10px] font-bold text-slate-500 uppercase mb-1">Endereços IPv4 (A)</h4>
                    ${renderAnswers(a, 'A')}
                </div>
                <div>
                    <h4 class="text-[10px] font-bold text-slate-500 uppercase mb-1">Endereços IPv6 (AAAA)</h4>
                    ${renderAnswers(aaaa, 'AAAA')}
                </div>
                <div>
                    <h4 class="text-[10px] font-bold text-slate-500 uppercase mb-1">Alias (CNAME)</h4>
                    ${renderAnswers(cname, 'CNAME')}
                </div>
                <div>
                    <h4 class="text-[10px] font-bold text-slate-500 uppercase mb-1">Servidores de E-mail (MX)</h4>
                    ${renderAnswers(mx, 'MX')}
                </div>
                <div>
                    <h4 class="text-[10px] font-bold text-slate-500 uppercase mb-1">Registros de Texto (TXT)</h4>
                    ${renderAnswers(txt, 'TXT')}
                </div>
                <div>
                    <h4 class="text-[10px] font-bold text-slate-500 uppercase mb-1">Servidores DNS (NS)</h4>
                    ${renderAnswers(ns, 'NS')}
                </div>
                <div>
                    <h4 class="text-[10px] font-bold text-slate-500 uppercase mb-1">Autoridade de Zona (SOA)</h4>
                    ${renderAnswers(soa, 'SOA')}
                </div>
                ${firstIp ? `<button id="geolocateFirstIp" class="w-full bg-slate-800 border border-slate-700 hover:border-sky-500 text-slate-300 text-[10px] py-2 rounded transition">
                    <i data-lucide="map-pin" class="w-3 h-3 inline mr-1"></i>GEOLOCALIZAR ${firstIp}
                </button>` : ''}
                <div class="pt-2 border-t border-slate-800 flex justify-end">${wsButton('dnsWsSaveBtn')}</div>
            </div>`;
        lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });

        if (firstIp) {
            document.getElementById('geolocateFirstIp').addEventListener('click', () => {
                document.querySelector('.tab-btn[data-tab="geo"]').click();
                runGeoLookup(firstIp);
            });
        }

        document.getElementById('dnsWsSaveBtn').addEventListener('click', (e) => {
            civopsAddToWorkspace({
                source: 'Geo-INT Lookup',
                query: domain,
                result: summary,
                confidence: 'confirmado',
                note: 'Resolução de DNS'
            });
            e.currentTarget.innerHTML = '<i data-lucide="check" class="w-3 h-3 inline mr-1"></i>SALVO';
            lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
        });

        addGeoHistory('domain', domain);
    } catch (e) {
        resultEl.innerHTML = `<div class="p-3 rounded bg-red-900/30 border border-red-800 text-red-400 text-xs mt-2">Erro: ${e.message}</div>`;
    }
});
