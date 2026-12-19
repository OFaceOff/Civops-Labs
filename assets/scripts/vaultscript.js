lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });

const hasSubtle = !!(window.crypto && window.crypto.subtle);
if (!hasSubtle) document.getElementById('warnBanner').classList.remove('hidden');

const subtle = hasSubtle ? crypto.subtle : null;
const PBKDF2_ITERATIONS = 250000;
const MAGIC = new Uint8Array([0x43, 0x56, 0x4C, 0x54]);
const VERSION = 1;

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
function wsLogButton(id) {
    return `<button id="${id}" class="text-[10px] bg-slate-800 border border-slate-700 hover:border-emerald-500 hover:text-emerald-400 text-slate-400 px-3 py-1.5 rounded transition mt-2">
        <i data-lucide="save" class="w-3 h-3 inline mr-1"></i>REGISTRAR NO WORKSPACE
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
        document.getElementById('panel-encrypt').classList.toggle('hidden', tab !== 'encrypt');
        document.getElementById('panel-decrypt').classList.toggle('hidden', tab !== 'decrypt');
    });
});

function wireModeToggle(prefix) {
    const textBtn = document.getElementById(prefix + 'ModeTextBtn');
    const fileBtn = document.getElementById(prefix + 'ModeFileBtn');
    const textWrap = document.getElementById(prefix + 'TextWrap');
    const fileWrap = document.getElementById(prefix + 'FileWrap');
    function setMode(mode) {
        textWrap.classList.toggle('hidden', mode !== 'text');
        fileWrap.classList.toggle('hidden', mode !== 'file');
        textBtn.className = 'mode-btn px-4 py-1.5 text-xs font-bold rounded ' + (mode === 'text' ? 'bg-sky-700 text-white' : 'text-slate-400');
        fileBtn.className = 'mode-btn px-4 py-1.5 text-xs font-bold rounded ' + (mode === 'file' ? 'bg-sky-700 text-white' : 'text-slate-400');
    }
    textBtn.addEventListener('click', () => setMode('text'));
    fileBtn.addEventListener('click', () => setMode('file'));
    return { getMode: () => (fileWrap.classList.contains('hidden') ? 'text' : 'file') };
}
const encModeCtl = wireModeToggle('enc');
const decModeCtl = wireModeToggle('dec');

function wireTogglePass(btnId, inputId) {
    const btn = document.getElementById(btnId);
    const input = document.getElementById(inputId);
    btn.addEventListener('click', () => {
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.innerHTML = show ? '<i data-lucide="eye-off" class="w-4 h-4"></i>' : '<i data-lucide="eye" class="w-4 h-4"></i>';
        lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
    });
}
wireTogglePass('encTogglePass', 'encPassphrase');
wireTogglePass('decTogglePass', 'decPassphrase');

function generateStrongPassphrase(length = 20) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%^&*()-_=+';
    const bytes = crypto.getRandomValues(new Uint32Array(length));
    let out = '';
    for (let i = 0; i < length; i++) out += chars[bytes[i] % chars.length];
    return out;
}
document.getElementById('encGenPassBtn').addEventListener('click', () => {
    const pass = generateStrongPassphrase();
    const input = document.getElementById('encPassphrase');
    input.type = 'text';
    input.value = pass;
    input.dispatchEvent(new Event('input'));
    document.getElementById('encGenPassNote').classList.remove('hidden');
});

function scorePassphrase(pw) {
    if (!pw) return 0;
    let score = 0;
    score += Math.min(pw.length * 4, 40);
    if (/[a-z]/.test(pw)) score += 10;
    if (/[A-Z]/.test(pw)) score += 10;
    if (/[0-9]/.test(pw)) score += 10;
    if (/[^a-zA-Z0-9]/.test(pw)) score += 15;
    if (pw.length >= 16) score += 15;
    return Math.min(score, 100);
}
document.getElementById('encPassphrase').addEventListener('input', (e) => {
    const score = scorePassphrase(e.target.value);
    const bar = document.getElementById('encStrengthBar');
    const label = document.getElementById('encStrengthLabel');
    bar.style.width = score + '%';
    let color, text;
    if (score === 0) { color = '#1e293b'; text = ''; }
    else if (score < 35) { color = '#ef4444'; text = 'FRACA: use mais caracteres e símbolos'; }
    else if (score < 60) { color = '#f59e0b'; text = 'MÉDIA'; }
    else if (score < 85) { color = '#0ea5e9'; text = 'FORTE'; }
    else { color = '#10b981'; text = 'MUITO FORTE'; }
    bar.style.backgroundColor = color;
    label.innerText = text;
});

async function deriveKey(passphrase, salt) {
    const baseKey = await subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
    return subtle.deriveKey(
        { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
        baseKey,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
    );
}

function bytesToB64(bytes) {
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
}
function b64ToBytes(b64) {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
}

async function encryptPayload(passphrase, payloadBytes) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(passphrase, salt);
    const ciphertext = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, key, payloadBytes));
    const out = new Uint8Array(4 + 1 + 16 + 12 + ciphertext.length);
    let off = 0;
    out.set(MAGIC, off); off += 4;
    out[off] = VERSION; off += 1;
    out.set(salt, off); off += 16;
    out.set(iv, off); off += 12;
    out.set(ciphertext, off);
    return out;
}

async function decryptPayload(passphrase, containerBytes) {
    if (containerBytes.length < 33) throw new Error('Dado corrompido ou formato inválido.');
    const magic = containerBytes.slice(0, 4);
    const magicOk = magic[0] === MAGIC[0] && magic[1] === MAGIC[1] && magic[2] === MAGIC[2] && magic[3] === MAGIC[3];
    if (!magicOk) throw new Error('Formato não reconhecido (esperado container CIVOPS Vault).');
    const salt = containerBytes.slice(5, 21);
    const iv = containerBytes.slice(21, 33);
    const ciphertext = containerBytes.slice(33);
    const key = await deriveKey(passphrase, salt);
    try {
        const plainBuf = await subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
        return new Uint8Array(plainBuf);
    } catch (e) {
        throw new Error('Senha incorreta ou dado corrompido/alterado.');
    }
}

function packFileMeta(name, type, fileBytes) {
    const metaJson = JSON.stringify({ name, type: type || 'application/octet-stream' });
    const metaBytes = new TextEncoder().encode(metaJson);
    const metaLenBuf = new Uint8Array(4);
    new DataView(metaLenBuf.buffer).setUint32(0, metaBytes.length, true);
    const combined = new Uint8Array(4 + metaBytes.length + fileBytes.length);
    combined.set(metaLenBuf, 0);
    combined.set(metaBytes, 4);
    combined.set(fileBytes, 4 + metaBytes.length);
    return combined;
}
function unpackFileMeta(combined) {
    const dv = new DataView(combined.buffer, combined.byteOffset, combined.byteLength);
    const metaLen = dv.getUint32(0, true);
    const metaBytes = combined.slice(4, 4 + metaLen);
    const meta = JSON.parse(new TextDecoder().decode(metaBytes));
    const fileBytes = combined.slice(4 + metaLen);
    return { meta, fileBytes };
}

function triggerDownload(bytes, filename, mime) {
    const blob = new Blob([bytes], { type: mime || 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
}

let encFile = null;
const encDropZone = document.getElementById('encDropZone');
const encFileInput = document.getElementById('encFileInput');
encDropZone.addEventListener('click', () => encFileInput.click());
encDropZone.addEventListener('dragover', (e) => { e.preventDefault(); encDropZone.classList.add('drag-over'); });
encDropZone.addEventListener('dragleave', () => encDropZone.classList.remove('drag-over'));
encDropZone.addEventListener('drop', (e) => { e.preventDefault(); encDropZone.classList.remove('drag-over'); if (e.dataTransfer.files[0]) setEncFile(e.dataTransfer.files[0]); });
encFileInput.addEventListener('change', (e) => { if (e.target.files[0]) setEncFile(e.target.files[0]); });
function setEncFile(file) { encFile = file; document.getElementById('encFileNameLabel').innerText = `${file.name} (${(file.size/1024).toFixed(1)} KB)`; }

let decFile = null;
const decDropZone = document.getElementById('decDropZone');
const decFileInput = document.getElementById('decFileInput');
decDropZone.addEventListener('click', () => decFileInput.click());
decDropZone.addEventListener('dragover', (e) => { e.preventDefault(); decDropZone.classList.add('drag-over'); });
decDropZone.addEventListener('dragleave', () => decDropZone.classList.remove('drag-over'));
decDropZone.addEventListener('drop', (e) => { e.preventDefault(); decDropZone.classList.remove('drag-over'); if (e.dataTransfer.files[0]) setDecFile(e.dataTransfer.files[0]); });
decFileInput.addEventListener('change', (e) => { if (e.target.files[0]) setDecFile(e.target.files[0]); });
function setDecFile(file) { decFile = file; document.getElementById('decFileNameLabel').innerText = `${file.name} (${(file.size/1024).toFixed(1)} KB)`; }

document.getElementById('encryptBtn').addEventListener('click', async () => {
    const resultEl = document.getElementById('encResult');
    resultEl.innerHTML = '';
    if (!hasSubtle) { resultEl.innerHTML = '<p class="text-[10px] text-red-500 mt-2">Web Crypto indisponível neste contexto.</p>'; return; }
    const pass = document.getElementById('encPassphrase').value;
    if (!pass) { resultEl.innerHTML = '<p class="text-[10px] text-slate-500 mt-2">Informe uma senha.</p>'; return; }

    const mode = encModeCtl.getMode();
    resultEl.innerHTML = '<p class="text-[10px] text-sky-500 mt-2">ENCRIPTANDO...</p>';

    try {
        if (mode === 'text') {
            const text = document.getElementById('encTextInput').value;
            if (!text) { resultEl.innerHTML = '<p class="text-[10px] text-slate-500 mt-2">Digite um texto.</p>'; return; }
            const container = await encryptPayload(pass, new TextEncoder().encode(text));
            const b64 = 'CVLT1:' + bytesToB64(container);
            resultEl.innerHTML = `
                <label class="text-[10px] text-slate-500 uppercase tracking-widest mt-2 block">Resultado encriptado</label>
                <textarea id="encOutput" rows="4" readonly class="w-full rounded p-3 text-xs font-mono mt-1 bg-slate-950">${b64}</textarea>
                <div class="flex gap-2 mt-2">
                    <button id="encCopyBtn" class="btn-copy flex-1 bg-slate-800 border border-slate-700 text-slate-300 text-xs py-2 rounded font-bold">COPIAR</button>
                    <button id="encDownloadBtn" class="flex-1 bg-slate-800 border border-slate-700 text-slate-300 text-xs py-2 rounded font-bold">BAIXAR .txt</button>
                </div>
                ${wsLogButton('encWsSaveBtn')}`;
            document.getElementById('encCopyBtn').addEventListener('click', (e) => {
                navigator.clipboard.writeText(b64).then(() => { e.target.innerText = 'COPIADO'; e.target.classList.add('copied'); setTimeout(() => { e.target.innerText = 'COPIAR'; e.target.classList.remove('copied'); }, 1500); });
            });
            document.getElementById('encDownloadBtn').addEventListener('click', () => {
                triggerDownload(new TextEncoder().encode(b64), 'vault_encrypted.txt', 'text/plain');
            });
            document.getElementById('encWsSaveBtn').addEventListener('click', (e) => {
                civopsAddToWorkspace({ source: 'Encrypted Vault', query: 'Texto', result: 'Texto encriptado com sucesso (AES-256-GCM)', confidence: 'confirmado', note: 'Nenhuma senha ou conteúdo foi salvo, apenas o registro da ação.' });
                e.currentTarget.innerHTML = '<i data-lucide="check" class="w-3 h-3 inline mr-1"></i>REGISTRADO';
                lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
            });
        } else {
            if (!encFile) { resultEl.innerHTML = '<p class="text-[10px] text-slate-500 mt-2">Selecione um arquivo.</p>'; return; }
            const fileBytes = new Uint8Array(await encFile.arrayBuffer());
            const combined = packFileMeta(encFile.name, encFile.type, fileBytes);
            const container = await encryptPayload(pass, combined);
            triggerDownload(container, encFile.name + '.cvlt', 'application/octet-stream');
            resultEl.innerHTML = `<div class="p-3 rounded bg-emerald-900/30 border border-emerald-800 text-emerald-400 text-xs mt-2">
                Download iniciado: <span class="font-mono">${encFile.name}.cvlt</span></div>
                ${wsLogButton('encFileWsSaveBtn')}`;
            lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
            document.getElementById('encFileWsSaveBtn').addEventListener('click', (e) => {
                civopsAddToWorkspace({ source: 'Encrypted Vault', query: encFile.name, result: 'Arquivo encriptado com sucesso (AES-256-GCM)', confidence: 'confirmado', note: 'Nenhuma senha ou conteúdo foi salvo, apenas o registro da ação.' });
                e.currentTarget.innerHTML = '<i data-lucide="check" class="w-3 h-3 inline mr-1"></i>REGISTRADO';
                lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
            });
        }
    } catch (e) {
        resultEl.innerHTML = `<p class="text-[10px] text-red-500 mt-2">Erro: ${e.message}</p>`;
    }
});

document.getElementById('decryptBtn').addEventListener('click', async () => {
    const resultEl = document.getElementById('decResult');
    resultEl.innerHTML = '';
    if (!hasSubtle) { resultEl.innerHTML = '<p class="text-[10px] text-red-500 mt-2">Web Crypto indisponível neste contexto.</p>'; return; }
    const pass = document.getElementById('decPassphrase').value;
    if (!pass) { resultEl.innerHTML = '<p class="text-[10px] text-slate-500 mt-2">Informe a senha.</p>'; return; }

    const mode = decModeCtl.getMode();
    resultEl.innerHTML = '<p class="text-[10px] text-sky-500 mt-2">DESCRIPTANDO...</p>';

    try {
        if (mode === 'text') {
            let raw = document.getElementById('decTextInput').value.trim();
            if (!raw) { resultEl.innerHTML = '<p class="text-[10px] text-slate-500 mt-2">Cole o bloco encriptado.</p>'; return; }
            if (raw.startsWith('CVLT1:')) raw = raw.slice(6);
            const container = b64ToBytes(raw);
            const plainBytes = await decryptPayload(pass, container);
            const plainText = new TextDecoder().decode(plainBytes);
            resultEl.innerHTML = `
                <label class="text-[10px] text-emerald-500 uppercase tracking-widest mt-2 block">Texto decriptado</label>
                <textarea rows="5" readonly class="w-full rounded p-3 text-xs font-mono mt-1 bg-slate-950 border-emerald-900">${plainText.replace(/</g,'&lt;')}</textarea>
                ${wsLogButton('decWsSaveBtn')}`;
            lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
            document.getElementById('decWsSaveBtn').addEventListener('click', (e) => {
                civopsAddToWorkspace({ source: 'Encrypted Vault', query: 'Texto', result: 'Texto descriptado com sucesso', confidence: 'confirmado', note: 'Nenhuma senha ou conteúdo foi salvo, apenas o registro da ação.' });
                e.currentTarget.innerHTML = '<i data-lucide="check" class="w-3 h-3 inline mr-1"></i>REGISTRADO';
                lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
            });
        } else {
            if (!decFile) { resultEl.innerHTML = '<p class="text-[10px] text-slate-500 mt-2">Selecione o arquivo .cvlt.</p>'; return; }
            const containerBytes = new Uint8Array(await decFile.arrayBuffer());
            const combined = await decryptPayload(pass, containerBytes);
            const { meta, fileBytes } = unpackFileMeta(combined);
            triggerDownload(fileBytes, meta.name, meta.type);
            resultEl.innerHTML = `<div class="p-3 rounded bg-emerald-900/30 border border-emerald-800 text-emerald-400 text-xs mt-2">
                Arquivo restaurado e baixado: <span class="font-mono">${meta.name}</span></div>
                ${wsLogButton('decFileWsSaveBtn')}`;
            lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
            document.getElementById('decFileWsSaveBtn').addEventListener('click', (e) => {
                civopsAddToWorkspace({ source: 'Encrypted Vault', query: meta.name, result: 'Arquivo descriptado com sucesso', confidence: 'confirmado', note: 'Nenhuma senha ou conteúdo foi salvo, apenas o registro da ação.' });
                e.currentTarget.innerHTML = '<i data-lucide="check" class="w-3 h-3 inline mr-1"></i>REGISTRADO';
                lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
            });
        }
    } catch (e) {
        resultEl.innerHTML = `<div class="p-3 rounded bg-red-900/30 border border-red-800 text-red-400 text-xs mt-2">${e.message}</div>`;
    }
});
