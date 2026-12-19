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

const helpBtn = document.getElementById('helpBtn');
const helpModal = document.getElementById('helpModal');
const helpCloseBtn = document.getElementById('helpCloseBtn');
if (helpBtn && helpModal) {
    helpBtn.addEventListener('click', () => { helpModal.classList.remove('hidden'); helpModal.classList.add('flex'); });
    const closeHelp = () => { helpModal.classList.add('hidden'); helpModal.classList.remove('flex'); };
    helpCloseBtn.addEventListener('click', closeHelp);
    helpModal.addEventListener('click', (e) => { if (e.target === helpModal) closeHelp(); });
}

const hasSubtle = !!(window.crypto && window.crypto.subtle);
function bufToHex(buf) { return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,'0')).join(''); }
async function sha256(str) {
    if (!hasSubtle) return null;
    return bufToHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)));
}
function row(k, v) { return `<div class="data-row"><span class="k">${k}</span><span class="v">${v}</span></div>`; }

const browserRows = [];
browserRows.push(row('User-Agent', navigator.userAgent));
browserRows.push(row('Plataforma', navigator.platform || 'n/d'));
browserRows.push(row('Vendor', navigator.vendor || 'n/d'));
browserRows.push(row('Idiomas', (navigator.languages || [navigator.language]).join(', ')));
browserRows.push(row('Cookies habilitados', navigator.cookieEnabled ? 'Sim' : 'Não'));
browserRows.push(row('Do Not Track', navigator.doNotTrack || 'não definido'));
browserRows.push(row('PDF Viewer nativo', navigator.pdfViewerEnabled != null ? (navigator.pdfViewerEnabled ? 'Sim' : 'Não') : 'n/d'));
document.getElementById('browserInfo').innerHTML = browserRows.join('');

const deviceRows = [];
deviceRows.push(row('Resolução da Tela', `${screen.width} x ${screen.height}`));
deviceRows.push(row('Área Útil', `${screen.availWidth} x ${screen.availHeight}`));
deviceRows.push(row('Profundidade de Cor', screen.colorDepth + ' bits'));
deviceRows.push(row('Pixel Ratio (DPR)', window.devicePixelRatio || 1));
deviceRows.push(row('Núcleos de CPU (lógicos)', navigator.hardwareConcurrency || 'n/d'));
deviceRows.push(row('Memória do Dispositivo', navigator.deviceMemory ? navigator.deviceMemory + ' GB (aprox.)' : 'n/d'));
deviceRows.push(row('Pontos de Toque (Touch)', navigator.maxTouchPoints || 0));
document.getElementById('deviceInfo').innerHTML = deviceRows.join('');

const localeRows = [];
const tz = Intl.DateTimeFormat().resolvedOptions();
localeRows.push(row('Fuso Horário', tz.timeZone));
localeRows.push(row('Locale', tz.locale));
localeRows.push(row('Calendário', tz.calendar));
localeRows.push(row('Offset UTC Atual', `UTC${(-new Date().getTimezoneOffset()/60) >= 0 ? '+' : ''}${(-new Date().getTimezoneOffset()/60)}`));
document.getElementById('localeInfo').innerHTML = localeRows.join('');

const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
const netRows = [];
if (conn) {
    netRows.push(row('Tipo de Conexão', conn.effectiveType || 'n/d'));
    netRows.push(row('Downlink Estimado', conn.downlink ? conn.downlink + ' Mbps' : 'n/d'));
    netRows.push(row('RTT Estimado', conn.rtt ? conn.rtt + ' ms' : 'n/d'));
    netRows.push(row('Economia de Dados', conn.saveData ? 'Ativada' : 'Desativada'));
} else {
    netRows.push(row('API de Conexão', 'indisponível neste navegador'));
}
document.getElementById('networkInfo').innerHTML = netRows.join('');

document.getElementById('ipLookupBtn').addEventListener('click', async () => {
    const el = document.getElementById('ipResult');
    el.innerHTML = '<p class="text-[10px] text-sky-500">Consultando...</p>';
    try {
        const res = await fetch('https://api.ipify.org?format=json');
        const data = await res.json();
        el.innerHTML = `<div class="data-row"><span class="k">IP Público</span><span class="v text-sky-400 font-bold">${data.ip}</span></div>`;
    } catch (e) {
        el.innerHTML = `<p class="text-[10px] text-red-500">Falha ao consultar (${e.message}). Pode estar bloqueado por extensões de privacidade.</p>`;
    }
});

let canvasHash = 'n/d';
let canvasDataUrl = '';
(function canvasFingerprint() {
    const canvas = document.getElementById('fpCanvas');
    const ctx = canvas.getContext('2d');
    ctx.textBaseline = 'top';
    ctx.font = '14px Arial';
    ctx.fillStyle = '#f60';
    ctx.fillRect(0, 0, 60, 20);
    ctx.fillStyle = '#069';
    ctx.fillText('CIVOPS LABS 🔬', 2, 15);
    ctx.fillStyle = 'rgba(102, 204, 0, 0.7)';
    ctx.fillText('CIVOPS LABS 🔬', 4, 17);
    canvasDataUrl = canvas.toDataURL();
})();

function getWebGLInfo() {
    try {
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
        if (!gl) return null;
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        return {
            vendor: dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
            renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
            version: gl.getParameter(gl.VERSION),
            shadingLang: gl.getParameter(gl.SHADING_LANGUAGE_VERSION)
        };
    } catch (e) { return null; }
}
const webgl = getWebGLInfo();
if (webgl) {
    document.getElementById('webglInfo').innerHTML =
        row('Vendor', webgl.vendor) + row('Renderer', webgl.renderer) +
        row('Versão', webgl.version) + row('GLSL', webgl.shadingLang);
} else {
    document.getElementById('webglInfo').innerHTML = '<p class="text-[10px] text-slate-600">WebGL indisponível ou bloqueado.</p>';
}

const CANDIDATE_FONTS = [
    'Arial','Verdana','Times New Roman','Courier New','Georgia','Comic Sans MS','Impact','Tahoma',
    'Trebuchet MS','Segoe UI','Calibri','Cambria','Consolas','Helvetica','Helvetica Neue','Menlo',
    'Monaco','Lucida Console','Lucida Sans Unicode','Palatino Linotype','Garamond','Book Antiqua',
    'Century Gothic','Franklin Gothic Medium','Gill Sans','Rockwell','Baskerville','Didot','Futura',
    'Optima','American Typewriter','Noto Sans','Roboto','Ubuntu','DejaVu Sans','Liberation Sans','Droid Sans'
];
function detectFonts(candidates) {
    const baseFonts = ['monospace', 'sans-serif', 'serif'];
    const testString = 'mmmmmmmmmmlli';
    const testSize = '72px';
    const span = document.createElement('span');
    span.style.fontSize = testSize;
    span.style.position = 'absolute';
    span.style.left = '-9999px';
    span.style.top = '-9999px';
    span.innerText = testString;
    document.body.appendChild(span);

    const baseWidths = {};
    baseFonts.forEach(bf => { span.style.fontFamily = bf; baseWidths[bf] = span.offsetWidth; });

    const detected = [];
    candidates.forEach(font => {
        let isDetected = false;
        for (const bf of baseFonts) {
            span.style.fontFamily = `'${font}', ${bf}`;
            if (span.offsetWidth !== baseWidths[bf]) { isDetected = true; break; }
        }
        if (isDetected) detected.push(font);
    });
    document.body.removeChild(span);
    return detected;
}
const detectedFonts = detectFonts(CANDIDATE_FONTS);
document.getElementById('fontsInfo').innerHTML = detectedFonts.length
    ? detectedFonts.map(f => `<span class="text-[10px] bg-slate-800 border border-slate-700 text-slate-300 px-2 py-1 rounded">${f}</span>`).join('')
    : '<p class="text-[10px] text-slate-600">Nenhuma fonte da lista de testes foi detectada.</p>';

(async () => {
    canvasHash = hasSubtle ? await sha256(canvasDataUrl) : null;
    document.getElementById('canvasInfo').innerHTML =
        row('Hash do Canvas (SHA-256)', canvasHash ? canvasHash.slice(0, 24) + '…' : 'indisponível') +
        '<p class="text-[9px] text-slate-600 mt-2">Se o hash acima for idêntico em dois navegadores diferentes, a renderização de texto/anti-aliasing deles é idêntica, o que reduz sua unicidade individual.</p>';

    const combinedSource = [
        navigator.userAgent, navigator.platform, (navigator.languages||[]).join(','),
        screen.width+'x'+screen.height, screen.colorDepth, window.devicePixelRatio,
        navigator.hardwareConcurrency, navigator.deviceMemory, navigator.maxTouchPoints,
        tz.timeZone, canvasDataUrl,
        webgl ? webgl.vendor + webgl.renderer : '',
        detectedFonts.join(',')
    ].join('|');

    const finalHash = hasSubtle ? await sha256(combinedSource) : null;

    let signalCount = 0;
    if (webgl) signalCount++;
    if (canvasHash) signalCount++;
    if (detectedFonts.length > 15) signalCount++;
    if (navigator.hardwareConcurrency) signalCount++;
    if (navigator.deviceMemory) signalCount++;
    signalCount += Math.min(detectedFonts.length / 10, 2);
    const uniquenessPct = Math.min(100, Math.round((signalCount / 7) * 100));

    let level, color;
    if (uniquenessPct < 35) { level = 'BAIXA'; color = '#10b981'; }
    else if (uniquenessPct < 65) { level = 'MÉDIA'; color = '#f59e0b'; }
    else { level = 'ALTA'; color = '#ef4444'; }

    document.getElementById('fingerprintResult').innerHTML = `
        ${row('Fingerprint Final (SHA-256)', finalHash || 'indisponível (requer HTTPS/localhost)')}
        <div class="mt-3">
            <div class="flex justify-between text-[10px] mb-1"><span>Nível de Unicidade Estimado</span><span style="color:${color}" class="font-bold">${level} (${uniquenessPct}%)</span></div>
            <div class="w-full h-2 bg-slate-800 rounded overflow-hidden"><div class="h-full" style="width:${uniquenessPct}%;background:${color}"></div></div>
            <p class="text-[9px] text-slate-600 mt-2">Estimativa educacional baseada na quantidade de sinais distintivos coletados (canvas, WebGL, fontes, hardware); não é uma métrica formal de entropia.</p>
        </div>
        <div class="pt-3 mt-3 border-t border-emerald-900/40 flex justify-end">
            <button id="fpWsSaveBtn" class="text-[10px] bg-slate-800 border border-slate-700 hover:border-emerald-500 hover:text-emerald-400 text-slate-400 px-3 py-1.5 rounded transition">
                <i data-lucide="save" class="w-3 h-3 inline mr-1"></i>SALVAR NO WORKSPACE
            </button>
        </div>`;
    lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
    document.getElementById('fpWsSaveBtn').addEventListener('click', (e) => {
        civopsAddToWorkspace({
            source: 'Digital Fingerprint',
            query: 'Este navegador',
            result: finalHash ? `Fingerprint SHA-256: ${finalHash} (unicidade ${level.toLowerCase()}, ${uniquenessPct}%)` : `Unicidade estimada ${level.toLowerCase()} (${uniquenessPct}%)`,
            confidence: 'confirmado',
            note: 'Impressão digital do navegador coletada localmente'
        });
        e.currentTarget.innerHTML = '<i data-lucide="check" class="w-3 h-3 inline mr-1"></i>SALVO';
        lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
    });
})();
