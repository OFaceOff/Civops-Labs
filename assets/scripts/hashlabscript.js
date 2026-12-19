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
function wsSaveBtnHtml(id) {
    return `<button id="${id}" class="text-[10px] bg-slate-800 border border-slate-700 hover:border-emerald-500 hover:text-emerald-400 text-slate-400 px-3 py-1.5 rounded transition mt-2">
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

function md5Bytes(msg) {
    function rotl(x, c) { return (x << c) | (x >>> (32 - c)); }

    const K = new Uint32Array([
        0xd76aa478,0xe8c7b756,0x242070db,0xc1bdceee,0xf57c0faf,0x4787c62a,0xa8304613,0xfd469501,
        0x698098d8,0x8b44f7af,0xffff5bb1,0x895cd7be,0x6b901122,0xfd987193,0xa679438e,0x49b40821,
        0xf61e2562,0xc040b340,0x265e5a51,0xe9b6c7aa,0xd62f105d,0x02441453,0xd8a1e681,0xe7d3fbc8,
        0x21e1cde6,0xc33707d6,0xf4d50d87,0x455a14ed,0xa9e3e905,0xfcefa3f8,0x676f02d9,0x8d2a4c8a,
        0xfffa3942,0x8771f681,0x6d9d6122,0xfde5380c,0xa4beea44,0x4bdecfa9,0xf6bb4b60,0xbebfbc70,
        0x289b7ec6,0xeaa127fa,0xd4ef3085,0x04881d05,0xd9d4d039,0xe6db99e5,0x1fa27cf8,0xc4ac5665,
        0xf4292244,0x432aff97,0xab9423a7,0xfc93a039,0x655b59c3,0x8f0ccc92,0xffeff47d,0x85845dd1,
        0x6fa87e4f,0xfe2ce6e0,0xa3014314,0x4e0811a1,0xf7537e82,0xbd3af235,0x2ad7d2bb,0xeb86d391
    ]);
    const S = [
        7,12,17,22, 7,12,17,22, 7,12,17,22, 7,12,17,22,
        5, 9,14,20, 5, 9,14,20, 5, 9,14,20, 5, 9,14,20,
        4,11,16,23, 4,11,16,23, 4,11,16,23, 4,11,16,23,
        6,10,15,21, 6,10,15,21, 6,10,15,21, 6,10,15,21
    ];

    const origLenBits = msg.length * 8;
    let padLen = (msg.length % 64 < 56) ? (56 - msg.length % 64) : (120 - msg.length % 64);
    const total = msg.length + padLen + 8;
    const buf = new Uint8Array(total);
    buf.set(msg, 0);
    buf[msg.length] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(total - 8, origLenBits >>> 0, true);
    dv.setUint32(total - 4, Math.floor(origLenBits / 0x100000000), true);

    let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    const chunks = total / 64;
    for (let ch = 0; ch < chunks; ch++) {
        const M = new Uint32Array(16);
        for (let i = 0; i < 16; i++) M[i] = dv.getUint32(ch * 64 + i * 4, true);
        let A = a0, B = b0, C = c0, D = d0;
        for (let i = 0; i < 64; i++) {
            let F, g;
            if (i < 16) { F = (B & C) | (~B & D); g = i; }
            else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
            else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
            else { F = C ^ (B | ~D); g = (7 * i) % 16; }
            F = (F + A + K[i] + M[g]) >>> 0;
            A = D; D = C; C = B;
            B = (B + rotl(F, S[i])) >>> 0;
        }
        a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
    }
    function toHexLE(n) {
        const b = new Uint8Array(4);
        new DataView(b.buffer).setUint32(0, n, true);
        return Array.from(b).map(x => x.toString(16).padStart(2, '0')).join('');
    }
    return toHexLE(a0) + toHexLE(b0) + toHexLE(c0) + toHexLE(d0);
}
function md5(str) { return md5Bytes(new TextEncoder().encode(str)); }

const hasSubtle = !!(window.crypto && window.crypto.subtle);

function bufToHex(buf) {
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function hashBytes(algo, bytes) {
    if (algo === 'MD5') return md5Bytes(bytes);
    if (!hasSubtle) throw new Error('SubtleCrypto indisponível (requer HTTPS ou localhost)');
    const digest = await crypto.subtle.digest(algo, bytes);
    return bufToHex(digest);
}

if (!hasSubtle) document.getElementById('warnBanner').classList.remove('hidden');

document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const tab = btn.dataset.tab;
        document.querySelectorAll('main > div > section').forEach(s => s.classList.add('hidden'));
        document.getElementById('panel-' + tab).classList.remove('hidden');
    });
});

const ALGOS = ['MD5', 'SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'];
let currentMode = 'text';

const modeTextBtn = document.getElementById('modeTextBtn');
const modeFileBtn = document.getElementById('modeFileBtn');
modeTextBtn.addEventListener('click', () => setMode('text'));
modeFileBtn.addEventListener('click', () => setMode('file'));

function setMode(mode) {
    currentMode = mode;
    document.getElementById('textInputWrap').classList.toggle('hidden', mode !== 'text');
    document.getElementById('fileInputWrap').classList.toggle('hidden', mode !== 'file');
    modeTextBtn.className = 'mode-btn px-4 py-1.5 text-xs font-bold rounded ' + (mode === 'text' ? 'bg-sky-700 text-white' : 'text-slate-400');
    modeFileBtn.className = 'mode-btn px-4 py-1.5 text-xs font-bold rounded ' + (mode === 'file' ? 'bg-sky-700 text-white' : 'text-slate-400');
    document.getElementById('hashResults').innerHTML = '';
    document.getElementById('generateStatus').innerText = '';
}

function renderHashResults(results) {
    const wrap = document.getElementById('hashResults');
    wrap.innerHTML = '';
    results.forEach(({ algo, hash, error }) => {
        const row = document.createElement('div');
        row.className = 'hash-row fade-in-up';
        if (error) {
            row.innerHTML = `
                <div class="flex justify-between items-center">
                    <span class="text-[10px] font-bold text-slate-500 uppercase">${algo}</span>
                    <span class="text-[10px] text-red-500">${error}</span>
                </div>`;
        } else {
            row.innerHTML = `
                <div class="flex justify-between items-center gap-3">
                    <span class="text-[10px] font-bold text-sky-400 uppercase w-16 flex-shrink-0">${algo}</span>
                    <span class="text-xs font-mono text-slate-300 break-all flex-1">${hash}</span>
                    <button class="btn-copy text-[10px] bg-slate-800 border border-slate-700 text-slate-400 px-2 py-1 rounded flex-shrink-0">COPIAR</button>
                </div>`;
            row.querySelector('.btn-copy').addEventListener('click', (e) => {
                navigator.clipboard.writeText(hash).then(() => {
                    e.target.innerText = 'COPIADO';
                    e.target.classList.add('copied');
                    setTimeout(() => { e.target.innerText = 'COPIAR'; e.target.classList.remove('copied'); }, 1500);
                });
            });
        }
        wrap.appendChild(row);
    });
}

async function computeAll(bytes) {
    document.getElementById('generateStatus').innerText = 'CALCULANDO...';
    const results = [];
    for (const algo of ALGOS) {
        try {
            const hash = await hashBytes(algo, bytes);
            results.push({ algo, hash });
        } catch (e) {
            results.push({ algo, error: e.message });
        }
    }
    renderHashResults(results);
    document.getElementById('generateStatus').innerText = `PRONTO // ${bytes.length} bytes processados`;

    const wrap = document.getElementById('hashResults');
    const sha256 = results.find(r => r.algo === 'SHA-256' && r.hash);
    const btnWrap = document.createElement('div');
    btnWrap.innerHTML = wsSaveBtnHtml('hashGenWsSaveBtn');
    wrap.appendChild(btnWrap);
    lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
    document.getElementById('hashGenWsSaveBtn').addEventListener('click', (e) => {
        civopsAddToWorkspace({
            source: 'Hash Lab',
            query: currentMode === 'file' ? (document.getElementById('fileNameLabel').innerText || 'arquivo') : 'texto',
            result: sha256 ? `SHA-256: ${sha256.hash}` : `${bytes.length} bytes processados`,
            confidence: 'confirmado',
            note: 'Hashes gerados localmente'
        });
        e.currentTarget.innerHTML = '<i data-lucide="check" class="w-3 h-3 inline mr-1"></i>SALVO';
        lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
    });
}

let textDebounce;
document.getElementById('textInput').addEventListener('input', (e) => {
    clearTimeout(textDebounce);
    const text = e.target.value;
    if (!text) { document.getElementById('hashResults').innerHTML = ''; document.getElementById('generateStatus').innerText = ''; return; }
    textDebounce = setTimeout(() => computeAll(new TextEncoder().encode(text)), 250);
});

const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
dropZone.addEventListener('click', () => fileInput.click());
dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('drag-over'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    if (e.dataTransfer.files[0]) handleGenerateFile(e.dataTransfer.files[0]);
});
fileInput.addEventListener('change', (e) => { if (e.target.files[0]) handleGenerateFile(e.target.files[0]); });

async function handleGenerateFile(file) {
    document.getElementById('fileNameLabel').innerText = `${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
    if (file.size > 300 * 1024 * 1024) {
        document.getElementById('generateStatus').innerText = 'ARQUIVO MUITO GRANDE (limite 300MB para processamento local)';
        return;
    }
    const buf = await file.arrayBuffer();
    await computeAll(new Uint8Array(buf));
}

document.getElementById('compareBtn').addEventListener('click', () => {
    const a = document.getElementById('hashA').value.trim().toLowerCase();
    const b = document.getElementById('hashB').value.trim().toLowerCase();
    const el = document.getElementById('compareResult');
    if (!a || !b) { el.innerHTML = '<p class="text-[10px] text-slate-500 mt-2">Preencha os dois campos.</p>'; return; }
    const match = a === b;
    el.innerHTML = `<div class="mt-2 p-2 rounded text-xs font-bold text-center ${match ? 'bg-emerald-900/30 text-emerald-400 border border-emerald-800' : 'bg-red-900/30 text-red-400 border border-red-800'}">
        ${match ? 'MATCH: hashes idênticos' : 'NO MATCH: hashes diferentes'}
    </div>
    ${wsSaveBtnHtml('compareWsSaveBtn')}`;
    lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
    document.getElementById('compareWsSaveBtn').addEventListener('click', (e) => {
        civopsAddToWorkspace({ source: 'Hash Lab', query: `${a} vs ${b}`, result: match ? 'Hashes idênticos (MATCH)' : 'Hashes diferentes (NO MATCH)', confidence: 'confirmado', note: 'Comparação de dois hashes' });
        e.currentTarget.innerHTML = '<i data-lucide="check" class="w-3 h-3 inline mr-1"></i>SALVO';
        lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
    });
});

const verifyDropZone = document.getElementById('verifyDropZone');
const verifyFileInput = document.getElementById('verifyFileInput');
let verifyFile = null;
verifyDropZone.addEventListener('click', () => verifyFileInput.click());
verifyDropZone.addEventListener('dragover', (e) => { e.preventDefault(); verifyDropZone.classList.add('drag-over'); });
verifyDropZone.addEventListener('dragleave', () => verifyDropZone.classList.remove('drag-over'));
verifyDropZone.addEventListener('drop', (e) => {
    e.preventDefault(); verifyDropZone.classList.remove('drag-over');
    if (e.dataTransfer.files[0]) setVerifyFile(e.dataTransfer.files[0]);
});
verifyFileInput.addEventListener('change', (e) => { if (e.target.files[0]) setVerifyFile(e.target.files[0]); });
function setVerifyFile(file) {
    verifyFile = file;
    document.getElementById('verifyFileNameLabel').innerText = `${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
}

document.getElementById('verifyFileBtn').addEventListener('click', async () => {
    const resEl = document.getElementById('verifyFileResult');
    if (!verifyFile) { resEl.innerHTML = '<p class="text-[10px] text-slate-500 mt-2">Selecione um arquivo primeiro.</p>'; return; }
    const expected = document.getElementById('verifyExpected').value.trim().toLowerCase();
    if (!expected) { resEl.innerHTML = '<p class="text-[10px] text-slate-500 mt-2">Informe o hash esperado.</p>'; return; }
    const algo = document.getElementById('verifyAlgo').value;
    resEl.innerHTML = '<p class="text-[10px] text-sky-500 mt-2">CALCULANDO...</p>';
    try {
        const buf = await verifyFile.arrayBuffer();
        const hash = await hashBytes(algo, new Uint8Array(buf));
        const match = hash === expected;
        resEl.innerHTML = `
            <div class="mt-2 space-y-1">
                <p class="text-[10px] text-slate-500">Calculado (${algo}): <span class="font-mono text-slate-300 break-all">${hash}</span></p>
                <div class="p-2 rounded text-xs font-bold text-center ${match ? 'bg-emerald-900/30 text-emerald-400 border border-emerald-800' : 'bg-red-900/30 text-red-400 border border-red-800'}">
                    ${match ? 'ÍNTEGRO: hash confere' : 'ALERTA: hash não confere, arquivo pode estar corrompido ou alterado'}
                </div>
                ${wsSaveBtnHtml('verifyWsSaveBtn')}
            </div>`;
        lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
        document.getElementById('verifyWsSaveBtn').addEventListener('click', (e) => {
            civopsAddToWorkspace({ source: 'Hash Lab', query: verifyFile.name, result: match ? `Íntegro (${algo} confere)` : `Alerta: ${algo} não confere`, confidence: 'confirmado', note: 'Verificação de integridade de arquivo' });
            e.currentTarget.innerHTML = '<i data-lucide="check" class="w-3 h-3 inline mr-1"></i>SALVO';
            lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
        });
    } catch (e) {
        resEl.innerHTML = `<p class="text-[10px] text-red-500 mt-2">${e.message}</p>`;
    }
});

const HASH_PATTERNS = [
    { len: 32, name: 'MD5 / MD4 / NTLM', note: '32 caracteres hex' },
    { len: 40, name: 'SHA-1', note: '40 caracteres hex' },
    { len: 56, name: 'SHA-224 / SHA3-224', note: '56 caracteres hex' },
    { len: 64, name: 'SHA-256 / SHA3-256', note: '64 caracteres hex' },
    { len: 96, name: 'SHA-384 / SHA3-384', note: '96 caracteres hex' },
    { len: 128, name: 'SHA-512 / SHA3-512 / Whirlpool', note: '128 caracteres hex' }
];
document.getElementById('identifyBtn').addEventListener('click', () => {
    const val = document.getElementById('identifyInput').value.trim();
    const el = document.getElementById('identifyResult');
    el.innerHTML = '';
    if (!val) return;
    const isHex = /^[a-fA-F0-9]+$/.test(val);
    const isBase64ish = /^[A-Za-z0-9+/=]+$/.test(val) && !isHex;
    let found = null;
    if (isHex) found = HASH_PATTERNS.find(p => p.len === val.length);

    const rows = [];
    rows.push(`<div class="data-row"><span class="k">Comprimento</span><span class="v">${val.length} caracteres</span></div>`);
    rows.push(`<div class="data-row"><span class="k">Formato</span><span class="v">${isHex ? 'Hexadecimal' : (isBase64ish ? 'Possível Base64' : 'Desconhecido / misto')}</span></div>`);
    if (found) {
        rows.push(`<div class="data-row"><span class="k">Algoritmo provável</span><span class="v text-emerald-400 font-bold">${found.name}</span></div>`);
    } else if (isHex) {
        rows.push(`<div class="data-row"><span class="k">Algoritmo provável</span><span class="v text-amber-400">Comprimento não reconhecido (${val.length} chars)</span></div>`);
    } else {
        rows.push(`<div class="data-row"><span class="k">Algoritmo provável</span><span class="v text-slate-500">Não é um hash hexadecimal padrão; pode ser bcrypt/argon2/base64 encoded</span></div>`);
    }
    el.innerHTML = `<div class="bg-slate-950/50 border border-slate-800 rounded-lg p-3 mt-2">${rows.join('')}${wsSaveBtnHtml('identifyWsSaveBtn')}</div>`;
    lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
    document.getElementById('identifyWsSaveBtn').addEventListener('click', (e) => {
        civopsAddToWorkspace({ source: 'Hash Lab', query: val, result: found ? `Provável ${found.name}` : (isHex ? 'Formato hex não reconhecido' : 'Não é hex padrão'), confidence: 'possivel', note: 'Identificação de algoritmo por formato' });
        e.currentTarget.innerHTML = '<i data-lucide="check" class="w-3 h-3 inline mr-1"></i>SALVO';
        lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
    });
});

const DEFAULT_WORDLIST = [
"123456","123456789","12345678","password","qwerty","12345","111111","1234567","1234567890","123123",
"abc123","1234","password1","iloveyou","1q2w3e4r","000000","qwerty123","zaq12wsx","dragon","sunshine",
"princess","letmein","monkey","654321","2000000","welcome","login","admin","solo","master",
"666666","photoshop","1qaz2wsx","qazwsx","trustno1","superman","batman","hello","freedom","whatever",
"qwertyuiop","shadow","121212","charlie","aa123456","donald","password123","hunter2","football","baseball",
"liverpool","jennifer","jordan23","michael","daniel","thomas","robert","matthew","andrew","joshua",
"george","hannah","samsung","summer","winter","spring","autumn","flower","tigger","chelsea",
"ranger","harley","buster","george1","cookie","maggie","ginger","peanut","sophie","hockey",
"corvette","mercedes","marlboro","andrea","nicole","rachel","jessica","ashley","amanda","melissa",
"lauren","danielle","stephanie","jasmine","natasha","mustang","yankees","tigers","eagles","cowboys",
"raiders","packers","steelers","dolphin","cheese","banana","orange","purple","yellow","silver",
"golden","diamond","ferrari","porsche","bmw123","toyota","honda123","nissan","chevy","truck123",
"guitar","music123","dance","soccer","tennis","hockey123","basket","volley","swim123","runner",
"ninja","dragon123","phoenix","falcon","eagle1","wolf123","tiger123","lion123","shark123","panther",
"cobra123","viper","scorpion","spider","snake123","rabbit","turtle","dolphin1","penguin","koala",
"panda123","zebra123","giraffe","elephant","monkey1","gorilla","lemon","grape","cherry","peach",
"mango123","kiwi123","melon","berry","apple123","pizza123","burger","coffee","chocolate","candy",
"cookie1","cupcake","vanilla","honey123","sugar123","salt123","pepper","garlic","onion123","tomato",
"potato","carrot","lettuce","spinach","broccoli","cabbage","pumpkin","squash","beans123","rice123",
"bread123","butter","cheese1","milk123","water123","juice123","soda123","beer123","wine123","vodka",
"whiskey","tequila","rum123","gin123","cocktail","martini","sunrise","sunset","moonlight","starlight",
"rainbow","thunder","lightning","hurricane","tornado","volcano","mountain","valley","river123","ocean123",
"island","forest","desert","jungle","meadow","canyon","glacier","iceberg","tsunami","earthquake",
"asdfgh","asdf1234","zxcvbn","zxcvbnm","qwaszx","poiuyt","mnbvcx","lkjhgf","1a2b3c4d","abcd1234",
"a1b2c3","q1w2e3","p@ssw0rd","P@ssword1","Passw0rd!","admin123","root123","toor","test123","guest",
"demo123","user123","temp123","changeme","letmein123","access123","welcome1","default","public123","private1",
"secret123","hidden123","unknown1","nobody1","anyone1","somebody","everyone","whoever","whatever1","forever1",
"always123","never123","maybe123","perhaps1","certain1","possible1","probably","actually","definitely","absolutely",
"computer","internet","network","server123","client123","database","software","hardware","keyboard","monitor1",
"printer1","scanner1","speaker1","headset1","camera123","webcam1","router123","firewall","gateway1","hostname",
"username","email123","mailbox1","inbox123","outbox1","sendmail","receive1","download","upload1","transfer",
"security","protect1","defend123","attack123","hacker1","cracker1","exploit1","payload1","malware1","virus123",
"trojan123","worm1234","rootkit1","backdoor","bypass1","breach123","intrusion","firewall1","encrypt1","decrypt1",
"cipher123","cryptography","forensic1","evidence1","analysis1","investigation","detective","agent007","mission1","operation1"
];

document.getElementById('loadDefaultList').addEventListener('click', () => {
    document.getElementById('wordlist').value = DEFAULT_WORDLIST.join('\n');
});

let crackAbort = false;
document.getElementById('crackStopBtn').addEventListener('click', () => { crackAbort = true; });

document.getElementById('crackStartBtn').addEventListener('click', async () => {
    const algo = document.getElementById('crackAlgo').value;
    const target = document.getElementById('crackTarget').value.trim().toLowerCase();
    const resultEl = document.getElementById('crackResult');
    resultEl.innerHTML = '';
    if (!target) { resultEl.innerHTML = '<p class="text-[10px] text-slate-500">Informe o hash alvo.</p>'; return; }

    let words = document.getElementById('wordlist').value.split('\n').map(w => w.trim()).filter(Boolean);
    if (words.length === 0) words = DEFAULT_WORDLIST;

    crackAbort = false;
    document.getElementById('crackStartBtn').disabled = true;
    document.getElementById('crackStopBtn').disabled = false;
    document.getElementById('crackProgress').classList.remove('hidden');

    const total = words.length;
    const startTime = performance.now();
    let found = null;

    const CHUNK = 25;
    for (let i = 0; i < total; i += CHUNK) {
        if (crackAbort) break;
        const chunk = words.slice(i, i + CHUNK);
        for (const word of chunk) {
            const bytes = new TextEncoder().encode(word);
            let hash;
            try {
                hash = await hashBytes(algo, bytes);
            } catch (e) {
                document.getElementById('crackStatus').innerText = 'ERRO: ' + e.message;
                crackAbort = true;
                break;
            }
            if (hash === target) { found = word; break; }
        }
        const done = Math.min(i + CHUNK, total);
        const pct = Math.round((done / total) * 100);
        document.getElementById('crackProgressBar').style.width = pct + '%';
        document.getElementById('crackStatus').innerText = found ? 'SENHA ENCONTRADA' : `TESTANDO... (${done}/${total})`;
        document.getElementById('crackStats').innerText = `${((performance.now() - startTime) / 1000).toFixed(1)}s`;
        if (found) break;
        await new Promise(r => setTimeout(r, 0));
    }

    document.getElementById('crackStartBtn').disabled = false;
    document.getElementById('crackStopBtn').disabled = true;

    const elapsed = ((performance.now() - startTime) / 1000).toFixed(2);
    if (found) {
        resultEl.innerHTML = `<div class="p-3 rounded bg-emerald-900/30 border border-emerald-800 text-emerald-400 text-xs font-bold">
            SENHA ENCONTRADA: <span class="font-mono text-emerald-300">${found}</span> em ${elapsed}s</div>
            ${wsSaveBtnHtml('crackWsSaveBtn')}`;
        lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
        document.getElementById('crackWsSaveBtn').addEventListener('click', (e) => {
            civopsAddToWorkspace({ source: 'Hash Lab', query: target, result: `Senha: ${found} (via dicionário, ${algo})`, confidence: 'confirmado', note: 'Resultado de ataque de dicionário local' });
            e.currentTarget.innerHTML = '<i data-lucide="check" class="w-3 h-3 inline mr-1"></i>SALVO';
            lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
        });
    } else if (crackAbort) {
        resultEl.innerHTML = `<div class="p-3 rounded bg-slate-800 border border-slate-700 text-slate-400 text-xs">Ataque interrompido pelo operador.</div>`;
    } else {
        resultEl.innerHTML = `<div class="p-3 rounded bg-red-900/30 border border-red-800 text-red-400 text-xs">
            Não encontrada na lista de ${total} palavras (${elapsed}s). Tente uma lista maior.</div>`;
    }
});
