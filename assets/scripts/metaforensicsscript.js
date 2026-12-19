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
    const S = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,
               4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
    const origLenBits = msg.length * 8;
    let padLen = (msg.length % 64 < 56) ? (56 - msg.length % 64) : (120 - msg.length % 64);
    const total = msg.length + padLen + 8;
    const buf = new Uint8Array(total);
    buf.set(msg, 0); buf[msg.length] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(total - 8, origLenBits >>> 0, true);
    dv.setUint32(total - 4, Math.floor(origLenBits / 0x100000000), true);
    let a0=0x67452301,b0=0xefcdab89,c0=0x98badcfe,d0=0x10325476;
    for (let ch = 0; ch < total / 64; ch++) {
        const M = new Uint32Array(16);
        for (let i = 0; i < 16; i++) M[i] = dv.getUint32(ch*64 + i*4, true);
        let A=a0,B=b0,C=c0,D=d0;
        for (let i = 0; i < 64; i++) {
            let F,g;
            if (i<16){F=(B&C)|(~B&D);g=i;} else if(i<32){F=(D&B)|(~D&C);g=(5*i+1)%16;}
            else if(i<48){F=B^C^D;g=(3*i+5)%16;} else {F=C^(B|~D);g=(7*i)%16;}
            F=(F+A+K[i]+M[g])>>>0; A=D;D=C;C=B; B=(B+rotl(F,S[i]))>>>0;
        }
        a0=(a0+A)>>>0; b0=(b0+B)>>>0; c0=(c0+C)>>>0; d0=(d0+D)>>>0;
    }
    function toHexLE(n){const b=new Uint8Array(4);new DataView(b.buffer).setUint32(0,n,true);return Array.from(b).map(x=>x.toString(16).padStart(2,'0')).join('');}
    return toHexLE(a0)+toHexLE(b0)+toHexLE(c0)+toHexLE(d0);
}
const hasSubtle = !!(window.crypto && window.crypto.subtle);
function bufToHex(buf){ return Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,'0')).join(''); }
async function sha(algo, bytes){
    if (!hasSubtle) throw new Error('indisponível (requer HTTPS/localhost)');
    return bufToHex(await crypto.subtle.digest(algo, bytes));
}

const SIGNATURES = [
    { name: 'JPEG',  mime: 'image/jpeg',           exts: ['jpg','jpeg'],      bytes: [0xFF,0xD8,0xFF] },
    { name: 'PNG',   mime: 'image/png',            exts: ['png'],            bytes: [0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A] },
    { name: 'GIF',   mime: 'image/gif',            exts: ['gif'],            bytes: [0x47,0x49,0x46,0x38] },
    { name: 'BMP',   mime: 'image/bmp',            exts: ['bmp'],            bytes: [0x42,0x4D] },
    { name: 'PDF',   mime: 'application/pdf',      exts: ['pdf'],            bytes: [0x25,0x50,0x44,0x46] },
    { name: 'GZIP',  mime: 'application/gzip',     exts: ['gz','tgz'],       bytes: [0x1F,0x8B] },
    { name: 'RAR',   mime: 'application/x-rar',    exts: ['rar'],            bytes: [0x52,0x61,0x72,0x21,0x1A,0x07] },
    { name: 'FLAC',  mime: 'audio/flac',           exts: ['flac'],           bytes: [0x66,0x4C,0x61,0x43] },
    { name: 'OGG',   mime: 'audio/ogg',            exts: ['ogg','oga'],      bytes: [0x4F,0x67,0x67,0x53] },
    { name: 'EBML/WebM/MKV', mime: 'video/webm',   exts: ['webm','mkv'],     bytes: [0x1A,0x45,0xDF,0xA3] },
    { name: 'ELF (executável Linux)', mime: 'application/x-elf', exts: [],   bytes: [0x7F,0x45,0x4C,0x46] },
    { name: 'PE/EXE (executável Windows)', mime: 'application/x-msdownload', exts: ['exe','dll'], bytes: [0x4D,0x5A] },
    { name: 'OLE Compound (doc/xls/ppt antigo)', mime: 'application/x-ole-storage', exts: ['doc','xls','ppt'], bytes: [0xD0,0xCF,0x11,0xE0,0xA1,0xB1,0x1A,0xE1] },
    { name: 'ZIP (ou DOCX/XLSX/PPTX/JAR/APK)', mime: 'application/zip', exts: ['zip','docx','xlsx','pptx','jar','apk'], bytes: [0x50,0x4B,0x03,0x04] },
    { name: 'ID3/MP3', mime: 'audio/mpeg',         exts: ['mp3'],            bytes: [0x49,0x44,0x33] },
];

function checkSpecialSignatures(bytes) {
    if (bytes.length >= 12 && bytes[0]===0x52&&bytes[1]===0x49&&bytes[2]===0x46&&bytes[3]===0x46 &&
        bytes[8]===0x57&&bytes[9]===0x41&&bytes[10]===0x56&&bytes[11]===0x45) {
        return { name: 'WAV', mime: 'audio/wav', exts: ['wav'] };
    }
    if (bytes.length >= 8 && bytes[4]===0x66&&bytes[5]===0x74&&bytes[6]===0x79&&bytes[7]===0x70) {
        return { name: 'MP4/M4A/MOV (ftyp box)', mime: 'video/mp4', exts: ['mp4','m4a','mov','m4v'] };
    }
    if (bytes.length >= 2 && bytes[0]===0xFF && (bytes[1]&0xE0)===0xE0 && (bytes[1]&0x06)!==0) {
        return { name: 'MPEG Audio (sem tag ID3)', mime: 'audio/mpeg', exts: ['mp3'] };
    }
    return null;
}

function detectSignature(bytes) {
    const special = checkSpecialSignatures(bytes);
    if (special) return special;
    for (const sig of SIGNATURES) {
        if (bytes.length < sig.bytes.length) continue;
        let match = true;
        for (let i = 0; i < sig.bytes.length; i++) if (bytes[i] !== sig.bytes[i]) { match = false; break; }
        if (match) return sig;
    }
    let printable = 0;
    const sampleLen = Math.min(bytes.length, 512);
    for (let i = 0; i < sampleLen; i++) {
        const b = bytes[i];
        if (b === 9 || b === 10 || b === 13 || (b >= 32 && b <= 126) || b >= 128) printable++;
    }
    if (sampleLen > 0 && printable / sampleLen > 0.95) {
        return { name: 'Texto plano (UTF-8/ASCII)', mime: 'text/plain', exts: ['txt','md','json','xml','csv','html','js','css'] };
    }
    return null;
}

const TYPE_SIZES = {1:1,2:1,3:2,4:4,5:8,6:1,7:1,8:2,9:4,10:8,11:4,12:8};
function readExifValue(dv, type, numValues, valueOffset, little) {
    const out = [];
    const sz = TYPE_SIZES[type] || 1;
    for (let i = 0; i < numValues; i++) {
        const off = valueOffset + i * sz;
        switch (type) {
            case 1: case 7: out.push(dv.getUint8(off)); break;
            case 2: out.push(dv.getUint8(off)); break;
            case 3: out.push(dv.getUint16(off, little)); break;
            case 4: out.push(dv.getUint32(off, little)); break;
            case 5: { const n=dv.getUint32(off,little), d=dv.getUint32(off+4,little); out.push(d===0?0:n/d); break; }
            case 9: out.push(dv.getInt32(off, little)); break;
            case 10: { const n=dv.getInt32(off,little), d=dv.getInt32(off+4,little); out.push(d===0?0:n/d); break; }
            default: out.push(null);
        }
    }
    if (type === 2) return out.map(c => String.fromCharCode(c)).join('').replace(/\0+$/, '');
    return out.length === 1 ? out[0] : out;
}
function readIFD(dv, tiffStart, ifdOffset, little) {
    if (ifdOffset + 2 > dv.byteLength) return { tags: {} };
    const count = dv.getUint16(ifdOffset, little);
    const tags = {};
    for (let i = 0; i < count; i++) {
        const entryOffset = ifdOffset + 2 + i * 12;
        if (entryOffset + 12 > dv.byteLength) break;
        const tag = dv.getUint16(entryOffset, little);
        const type = dv.getUint16(entryOffset + 2, little);
        const numValues = dv.getUint32(entryOffset + 4, little);
        const typeSize = TYPE_SIZES[type] || 1;
        const totalSize = typeSize * numValues;
        let valueOffset = (totalSize > 4) ? (tiffStart + dv.getUint32(entryOffset + 8, little)) : (entryOffset + 8);
        try { tags[tag] = readExifValue(dv, type, numValues, valueOffset, little); } catch (e) { tags[tag] = null; }
    }
    return { tags };
}
function dmsToDecimal(dms, ref) {
    if (!Array.isArray(dms) || dms.length < 3) return null;
    let dec = dms[0] + dms[1] / 60 + dms[2] / 3600;
    if (ref === 'S' || ref === 'W') dec = -dec;
    return dec;
}
function parseTiff(dv, tiffStart) {
    if (tiffStart + 8 > dv.byteLength) return null;
    const bom = dv.getUint16(tiffStart);
    const little = bom === 0x4949;
    if (bom !== 0x4949 && bom !== 0x4D4D) return null;
    if (dv.getUint16(tiffStart + 2, little) !== 42) return null;
    const ifd0Offset = dv.getUint32(tiffStart + 4, little);
    const ifd0 = readIFD(dv, tiffStart, tiffStart + ifd0Offset, little);
    const result = { ifd0: ifd0.tags, exif: null, gps: null };
    if (ifd0.tags[0x8769] != null) result.exif = readIFD(dv, tiffStart, tiffStart + ifd0.tags[0x8769], little).tags;
    if (ifd0.tags[0x8825] != null) result.gps = readIFD(dv, tiffStart, tiffStart + ifd0.tags[0x8825], little).tags;
    return result;
}
function parseExif(arrayBuffer) {
    const dv = new DataView(arrayBuffer);
    if (dv.byteLength < 4 || dv.getUint16(0) !== 0xFFD8) return null;
    let offset = 2;
    while (offset < dv.byteLength - 1) {
        const marker = dv.getUint16(offset);
        if ((marker & 0xFF00) !== 0xFF00) break;
        if (marker === 0xFFD9 || marker === 0xFFDA) break;
        if (offset + 4 > dv.byteLength) break;
        const size = dv.getUint16(offset + 2);
        if (marker === 0xFFE1 && offset + 8 <= dv.byteLength) {
            const h = String.fromCharCode(dv.getUint8(offset+4),dv.getUint8(offset+5),dv.getUint8(offset+6),dv.getUint8(offset+7));
            if (h === 'Exif') return parseTiff(dv, offset + 4 + 6);
        }
        offset += 2 + size;
        if (size === 0) break;
    }
    return null;
}

function hexDumpChunk(bytes, start, len) {
    let out = '';
    const end = Math.min(start + len, bytes.length);
    for (let i = start; i < end; i += 16) {
        const row = bytes.slice(i, Math.min(i + 16, end));
        let hex = '', ascii = '';
        for (let j = 0; j < 16; j++) {
            if (j < row.length) {
                hex += row[j].toString(16).padStart(2, '0') + ' ';
                ascii += (row[j] >= 32 && row[j] <= 126) ? String.fromCharCode(row[j]) : '.';
            } else {
                hex += '   ';
            }
            if (j === 7) hex += ' ';
        }
        out += i.toString(16).padStart(8, '0') + '  ' + hex + ' |' + ascii + '|\n';
    }
    return out;
}

let currentBytes = null;
let hexLoaded = 0;
const HEX_CHUNK = 512;

const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
dropZone.addEventListener('click', () => fileInput.click());
dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('drag-over'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
dropZone.addEventListener('drop', (e) => { e.preventDefault(); dropZone.classList.remove('drag-over'); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); });
fileInput.addEventListener('change', (e) => { if (e.target.files[0]) handleFile(e.target.files[0]); });

let currentFileName = null;
let currentSha256 = null;

async function handleFile(file) {
    document.getElementById('resultsWrap').classList.remove('hidden');
    document.getElementById('exifCard').classList.add('hidden');
    document.getElementById('hashInfo').innerHTML = '<p class="text-[10px] text-slate-600">Calculando...</p>';
    currentFileName = file.name;
    currentSha256 = null;
    const wsBtn = document.getElementById('metaWsSaveBtn');
    wsBtn.innerHTML = '<i data-lucide="save" class="w-3 h-3 inline mr-1"></i>SALVAR NO WORKSPACE';
    lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });

    const buf = await file.arrayBuffer();
    currentBytes = new Uint8Array(buf);
    hexLoaded = 0;

    const ext = (file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : '');
    document.getElementById('basicInfo').innerHTML = `
        <div class="data-row"><span class="k">Nome</span><span class="v">${escapeHtml(file.name)}</span></div>
        <div class="data-row"><span class="k">Tamanho</span><span class="v">${file.size.toLocaleString('pt-BR')} bytes (${(file.size/1024).toFixed(1)} KB)</span></div>
        <div class="data-row"><span class="k">Tipo (MIME do navegador)</span><span class="v">${file.type || 'não informado'}</span></div>
        <div class="data-row"><span class="k">Última modificação</span><span class="v">${new Date(file.lastModified).toLocaleString('pt-BR')}</span></div>
        <div class="data-row"><span class="k">Extensão declarada</span><span class="v">.${ext || '(nenhuma)'}</span></div>`;

    const sig = detectSignature(currentBytes);
    const sigEl = document.getElementById('signatureInfo');
    if (!sig) {
        sigEl.innerHTML = `<div class="p-2 rounded bg-slate-800 border border-slate-700 text-slate-400 text-xs">Assinatura não reconhecida pela base local; não foi possível verificar o tipo real.</div>`;
    } else {
        const mismatch = sig.exts.length > 0 && ext && !sig.exts.includes(ext);
        sigEl.innerHTML = `
            <div class="data-row"><span class="k">Tipo detectado (bytes)</span><span class="v text-sky-400 font-bold">${sig.name}</span></div>
            <div class="data-row"><span class="k">MIME real</span><span class="v">${sig.mime}</span></div>
            <div class="mt-2 p-2 rounded text-xs font-bold text-center ${mismatch ? 'bg-red-900/30 text-red-400 border border-red-800' : 'bg-emerald-900/30 text-emerald-400 border border-emerald-800'}">
                ${mismatch ? `ALERTA: extensão .${ext} não condiz com o tipo real (${sig.name})` : 'Extensão condiz com a assinatura detectada'}
            </div>`;
    }

    (async () => {
        const md5hex = md5Bytes(currentBytes);
        let sha256hex = 'indisponível';
        try { sha256hex = await sha('SHA-256', currentBytes); currentSha256 = sha256hex; } catch (e) { sha256hex = e.message; }
        document.getElementById('hashInfo').innerHTML = `
            <div class="hash-row"><div class="flex justify-between items-center gap-3">
                <span class="text-[10px] font-bold text-sky-400 uppercase w-16 flex-shrink-0">MD5</span>
                <span class="text-xs font-mono text-slate-300 break-all flex-1">${md5hex}</span>
                <button class="btn-copy text-[10px] bg-slate-800 border border-slate-700 text-slate-400 px-2 py-1 rounded flex-shrink-0" data-copy="${md5hex}">COPIAR</button>
            </div></div>
            <div class="hash-row"><div class="flex justify-between items-center gap-3">
                <span class="text-[10px] font-bold text-sky-400 uppercase w-16 flex-shrink-0">SHA-256</span>
                <span class="text-xs font-mono text-slate-300 break-all flex-1">${sha256hex}</span>
                <button class="btn-copy text-[10px] bg-slate-800 border border-slate-700 text-slate-400 px-2 py-1 rounded flex-shrink-0" data-copy="${sha256hex}">COPIAR</button>
            </div></div>`;
        document.querySelectorAll('.btn-copy[data-copy]').forEach(btn => {
            btn.addEventListener('click', () => {
                navigator.clipboard.writeText(btn.dataset.copy).then(() => {
                    btn.innerText = 'COPIADO'; btn.classList.add('copied');
                    setTimeout(() => { btn.innerText = 'COPIAR'; btn.classList.remove('copied'); }, 1500);
                });
            });
        });
    })();

    if (sig && sig.name === 'JPEG') {
        try {
            const exif = parseExif(buf);
            if (exif) renderExif(exif);
        } catch (e) {}
    }

    document.getElementById('hexDump').innerText = hexDumpChunk(currentBytes, 0, HEX_CHUNK);
    hexLoaded = HEX_CHUNK;
}

const TAG_NAMES = {
    0x010F: 'Fabricante (Make)', 0x0110: 'Modelo (Model)', 0x0112: 'Orientação',
    0x0131: 'Software', 0x9003: 'Data/Hora Original', 0x8769: 'Exif IFD', 0x8825: 'GPS IFD'
};
function renderExif(exif) {
    const rows = [];
    const ifd0 = exif.ifd0 || {}, exifTags = exif.exif || {};
    if (ifd0[0x010F]) rows.push(row('Fabricante', ifd0[0x010F]));
    if (ifd0[0x0110]) rows.push(row('Modelo', ifd0[0x0110]));
    if (ifd0[0x0131]) rows.push(row('Software', ifd0[0x0131]));
    if (ifd0[0x0112] != null) rows.push(row('Orientação', String(ifd0[0x0112])));
    if (exifTags[0x9003]) rows.push(row('Data/Hora Original', exifTags[0x9003]));

    let gpsLink = '';
    if (exif.gps) {
        const g = exif.gps;
        const lat = dmsToDecimal(g[0x0002], g[0x0001]);
        const lon = dmsToDecimal(g[0x0004], g[0x0003]);
        if (lat != null && lon != null) {
            rows.push(row('GPS Latitude', lat.toFixed(6) + '°'));
            rows.push(row('GPS Longitude', lon.toFixed(6) + '°'));
            gpsLink = `<a href="https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=15/${lat}/${lon}" target="_blank" rel="noopener" class="inline-flex items-center gap-1 mt-2 text-[10px] text-sky-400 hover:text-sky-300 underline"><i data-lucide="external-link" class="w-3 h-3"></i>Ver localização no mapa</a>`;
        }
    }

    if (rows.length === 0) return;
    document.getElementById('exifCard').classList.remove('hidden');
    document.getElementById('exifInfo').innerHTML = rows.join('') + gpsLink;
    lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });

    function row(k, v) { return `<div class="data-row"><span class="k">${k}</span><span class="v">${escapeHtml(String(v))}</span></div>`; }
}

document.getElementById('loadMoreHex').addEventListener('click', () => {
    if (!currentBytes) return;
    document.getElementById('hexDump').innerText += hexDumpChunk(currentBytes, hexLoaded, HEX_CHUNK);
    hexLoaded += HEX_CHUNK;
    if (hexLoaded >= currentBytes.length) document.getElementById('loadMoreHex').classList.add('hidden');
});

function escapeHtml(s) {
    return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

document.getElementById('metaWsSaveBtn').addEventListener('click', (e) => {
    const exifVisible = !document.getElementById('exifCard').classList.contains('hidden');
    const gpsNote = exifVisible ? document.getElementById('exifInfo').innerText.includes('GPS') ? ' (possui metadados EXIF/GPS)' : ' (possui metadados EXIF)' : '';
    civopsAddToWorkspace({
        source: 'Metadata Forensics',
        query: currentFileName || 'arquivo',
        result: currentSha256 ? `SHA-256: ${currentSha256}${gpsNote}` : `Analisado${gpsNote}`,
        confidence: 'confirmado',
        note: 'Análise de metadados de arquivo'
    });
    e.currentTarget.innerHTML = '<i data-lucide="check" class="w-3 h-3 inline mr-1"></i>SALVO';
    lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
});
