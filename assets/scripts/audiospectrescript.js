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

function fft(real, imag) {
    const n = real.length;
    if (n <= 1) return;
    for (let i = 1, j = 0; i < n; i++) {
        let bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) {
            let tr = real[i]; real[i] = real[j]; real[j] = tr;
            let ti = imag[i]; imag[i] = imag[j]; imag[j] = ti;
        }
    }
    for (let len = 2; len <= n; len <<= 1) {
        const ang = (-2 * Math.PI) / len;
        const wr = Math.cos(ang), wi = Math.sin(ang);
        for (let i = 0; i < n; i += len) {
            let curWr = 1, curWi = 0;
            for (let k = 0; k < len / 2; k++) {
                const uR = real[i + k], uI = imag[i + k];
                const vR = real[i + k + len/2] * curWr - imag[i + k + len/2] * curWi;
                const vI = real[i + k + len/2] * curWi + imag[i + k + len/2] * curWr;
                real[i + k] = uR + vR; imag[i + k] = uI + vI;
                real[i + k + len/2] = uR - vR; imag[i + k + len/2] = uI - vI;
                const nextWr = curWr * wr - curWi * wi;
                const nextWi = curWr * wi + curWi * wr;
                curWr = nextWr; curWi = nextWi;
            }
        }
    }
}

function hannWindow(n) {
    const w = new Float32Array(n);
    for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1));
    return w;
}

const COLOR_STOPS = [
    [0.00, [2, 6, 23]],
    [0.25, [7, 37, 79]],
    [0.50, [8, 94, 130]],
    [0.70, [14, 165, 233]],
    [0.85, [250, 204, 21]],
    [1.00, [255, 255, 255]]
];
function magnitudeToColor(v) {
    v = Math.max(0, Math.min(1, v));
    for (let i = 0; i < COLOR_STOPS.length - 1; i++) {
        const [p0, c0] = COLOR_STOPS[i];
        const [p1, c1] = COLOR_STOPS[i + 1];
        if (v >= p0 && v <= p1) {
            const t = (p1 === p0) ? 0 : (v - p0) / (p1 - p0);
            return [
                Math.round(c0[0] + (c1[0] - c0[0]) * t),
                Math.round(c0[1] + (c1[1] - c0[1]) * t),
                Math.round(c0[2] + (c1[2] - c0[2]) * t)
            ];
        }
    }
    return COLOR_STOPS[COLOR_STOPS.length - 1][1];
}

const state = {
    audioBuffer: null,
    sampleRate: 0,
    duration: 0,
    mono: null,
    fftSize: 2048,
    spectrogramData: null,
    cols: 0,
    bins: 0,
    objectUrl: null
};

const els = {
    fileInput: document.getElementById('fileInput'),
    audioEl: document.getElementById('audioEl'),
    emptyState: document.getElementById('emptyState'),
    playerWrap: document.getElementById('playerWrap'),
    waveformCanvas: document.getElementById('waveformCanvas'),
    spectrogramCanvas: document.getElementById('spectrogramCanvas'),
    waveformPlayhead: document.getElementById('waveformPlayhead'),
    spectroPlayhead: document.getElementById('spectroPlayhead'),
    playBtn: document.getElementById('playBtn'),
    timeDisplay: document.getElementById('timeDisplay'),
    seekSlider: document.getElementById('seekSlider'),
    volumeSlider: document.getElementById('volumeSlider'),
    fftSizeSelect: document.getElementById('fftSizeSelect'),
    fileInfo: document.getElementById('fileInfo'),
    cursorInfo: document.getElementById('cursorInfo'),
    statusText: document.getElementById('statusText'),
    rebuildBtn: document.getElementById('rebuildBtn'),
    downloadSpecBtn: document.getElementById('downloadSpecBtn')
};

els.fileInput.addEventListener('change', (e) => { if (e.target.files[0]) handleFile(e.target.files[0]); });

let currentAudioFileName = null;

async function handleFile(file) {
    currentAudioFileName = file.name;
    els.statusText.innerText = 'DECODIFICANDO...';
    if (state.objectUrl) URL.revokeObjectURL(state.objectUrl);
    state.objectUrl = URL.createObjectURL(file);
    els.audioEl.src = state.objectUrl;

    const arrayBuffer = await file.arrayBuffer();
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = new AC();
    let audioBuffer;
    try {
        audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
    } catch (e) {
        els.statusText.innerText = 'ERRO AO DECODIFICAR';
        alert('Não foi possível decodificar este arquivo de áudio: ' + e.message);
        return;
    }

    state.audioBuffer = audioBuffer;
    state.sampleRate = audioBuffer.sampleRate;
    state.duration = audioBuffer.duration;

    const channels = [];
    for (let c = 0; c < audioBuffer.numberOfChannels; c++) channels.push(audioBuffer.getChannelData(c));
    const mono = new Float32Array(audioBuffer.length);
    for (let i = 0; i < audioBuffer.length; i++) {
        let s = 0;
        for (let c = 0; c < channels.length; c++) s += channels[c][i];
        mono[i] = s / channels.length;
    }
    state.mono = mono;

    els.fileInfo.innerHTML = `
        <p>Nome: <span class="text-slate-400">${file.name}</span></p>
        <p>Duração: <span class="text-slate-400">${formatTime(audioBuffer.duration)}</span></p>
        <p>Sample Rate: <span class="text-slate-400">${audioBuffer.sampleRate} Hz</span></p>
        <p>Canais: <span class="text-slate-400">${audioBuffer.numberOfChannels}</span></p>
        <p>Nyquist: <span class="text-slate-400">${(audioBuffer.sampleRate/2/1000).toFixed(1)} kHz</span></p>`;

    els.emptyState.classList.add('hidden');
    els.playerWrap.classList.remove('hidden');
    els.rebuildBtn.disabled = false;
    els.downloadSpecBtn.disabled = false;
    document.getElementById('audioWsSaveBtn').disabled = false;

    drawWaveform();
    await buildSpectrogram();
    els.statusText.innerText = 'PRONTO';
}

function formatTime(sec) {
    if (!isFinite(sec)) return '00:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}

function drawWaveform() {
    const canvas = els.waveformCanvas;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width; canvas.height = rect.height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const data = state.mono;
    const w = canvas.width, h = canvas.height;
    const mid = h / 2;
    const samplesPerPixel = Math.max(1, Math.floor(data.length / w));

    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x < w; x++) {
        const start = x * samplesPerPixel;
        let min = 1, max = -1;
        for (let i = 0; i < samplesPerPixel; i++) {
            const v = data[start + i] || 0;
            if (v < min) min = v;
            if (v > max) max = v;
        }
        ctx.moveTo(x, mid + min * mid * 0.95);
        ctx.lineTo(x, mid + max * mid * 0.95);
    }
    ctx.stroke();
    ctx.strokeStyle = '#1e293b';
    ctx.beginPath(); ctx.moveTo(0, mid); ctx.lineTo(w, mid); ctx.stroke();
}

async function buildSpectrogram() {
    els.statusText.innerText = 'CALCULANDO FFT...';
    state.fftSize = parseInt(els.fftSizeSelect.value, 10);
    const N = state.fftSize;
    const data = state.mono;
    const canvas = els.spectrogramCanvas;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width; canvas.height = rect.height;
    const ctx = canvas.getContext('2d');

    const targetCols = Math.min(Math.max(Math.floor(rect.width), 200), 2000);
    const hop = Math.max(1, Math.floor(data.length / targetCols));
    const cols = Math.floor((data.length - N) / hop) + 1;
    const bins = N / 2;

    state.cols = Math.max(cols, 1);
    state.bins = bins;
    state.spectrogramData = new Float32Array(state.cols * bins);

    const window_ = hannWindow(N);

    const minDb = -90, maxDb = -10;

    let col = 0;
    async function processChunk() {
        const chunkEnd = Math.min(col + 20, state.cols);
        for (; col < chunkEnd; col++) {
            const start = col * hop;
            const real = new Float32Array(N);
            const imag = new Float32Array(N);
            for (let i = 0; i < N; i++) {
                const s = (start + i < data.length) ? data[start + i] : 0;
                real[i] = s * window_[i];
            }
            fft(real, imag);
            for (let b = 0; b < bins; b++) {
                const mag = Math.sqrt(real[b]*real[b] + imag[b]*imag[b]) / N;
                const db = 20 * Math.log10(mag + 1e-12);
                const norm = Math.max(0, Math.min(1, (db - minDb) / (maxDb - minDb)));
                state.spectrogramData[col * bins + b] = norm;
            }
        }
        els.statusText.innerText = `CALCULANDO FFT... ${Math.round((col/state.cols)*100)}%`;
        if (col < state.cols) {
            await new Promise(r => setTimeout(r, 0));
            await processChunk();
        } else {
            renderSpectrogram();
        }
    }
    await processChunk();
}

function renderSpectrogram() {
    const canvas = els.spectrogramCanvas;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const imgData = ctx.createImageData(w, h);
    const px = imgData.data;
    const cols = state.cols, bins = state.bins;

    for (let x = 0; x < w; x++) {
        const col = Math.min(cols - 1, Math.floor((x / w) * cols));
        for (let y = 0; y < h; y++) {
            const binF = ((h - 1 - y) / (h - 1)) * (bins - 1);
            const bin = Math.round(binF);
            const v = state.spectrogramData[col * bins + bin] || 0;
            const [r, g, b] = magnitudeToColor(v);
            const idx = (y * w + x) * 4;
            px[idx] = r; px[idx+1] = g; px[idx+2] = b; px[idx+3] = 255;
        }
    }
    ctx.putImageData(imgData, 0, 0);

    ctx.font = '9px monospace';
    ctx.fillStyle = 'rgba(148,163,184,0.7)';
    ctx.strokeStyle = 'rgba(51,65,85,0.5)';
    const nyquist = state.sampleRate / 2;
    for (let f = 0; f <= 4; f++) {
        const freq = (nyquist / 4) * f;
        const y = h - (f / 4) * h;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        ctx.fillText((freq/1000).toFixed(1) + 'k', 4, Math.max(10, y - 2));
    }
    els.statusText.innerText = 'PRONTO';
}

els.rebuildBtn.addEventListener('click', () => { if (state.mono) buildSpectrogram(); });
els.downloadSpecBtn.addEventListener('click', () => {
    if (!state.spectrogramData) return;
    const link = document.createElement('a');
    link.download = 'CIVOPS_SPECTROGRAM_' + Date.now() + '.png';
    link.href = els.spectrogramCanvas.toDataURL();
    link.click();
});

els.spectrogramCanvas.addEventListener('mousemove', (e) => {
    if (!state.mono) return;
    const rect = els.spectrogramCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    const t = (x / rect.width) * state.duration;
    const freq = ((rect.height - y) / rect.height) * (state.sampleRate / 2);
    els.cursorInfo.innerHTML = `<p>Tempo: <span class="text-sky-400">${formatTime(t)}</span></p><p>Freq: <span class="text-sky-400">${freq.toFixed(0)} Hz</span></p>`;
});

function seekToX(clientX, canvas) {
    const rect = canvas.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    els.audioEl.currentTime = frac * state.duration;
}
els.waveformCanvas.addEventListener('click', (e) => seekToX(e.clientX, els.waveformCanvas));
els.spectrogramCanvas.addEventListener('click', (e) => seekToX(e.clientX, els.spectrogramCanvas));

els.playBtn.addEventListener('click', () => {
    if (els.audioEl.paused) { els.audioEl.play(); } else { els.audioEl.pause(); }
});
els.audioEl.addEventListener('play', () => { els.playBtn.innerHTML = '<i data-lucide="pause" class="w-4 h-4"></i>'; lucide.createIcons({ attrs: { 'aria-hidden': 'true' } }); });
els.audioEl.addEventListener('pause', () => { els.playBtn.innerHTML = '<i data-lucide="play" class="w-4 h-4"></i>'; lucide.createIcons({ attrs: { 'aria-hidden': 'true' } }); });

els.volumeSlider.addEventListener('input', (e) => { els.audioEl.volume = e.target.value / 100; });

els.seekSlider.addEventListener('input', (e) => {
    if (!state.duration) return;
    els.audioEl.currentTime = (e.target.value / 1000) * state.duration;
});

function updatePlayheadLoop() {
    if (state.duration) {
        const frac = els.audioEl.currentTime / state.duration;
        els.waveformPlayhead.style.left = (frac * 100) + '%';
        els.spectroPlayhead.style.left = (frac * 100) + '%';
        els.timeDisplay.innerText = `${formatTime(els.audioEl.currentTime)} / ${formatTime(state.duration)}`;
        if (!els.seekSlider.matches(':active')) els.seekSlider.value = frac * 1000;
    }
    requestAnimationFrame(updatePlayheadLoop);
}
requestAnimationFrame(updatePlayheadLoop);

window.addEventListener('resize', () => {
    if (state.mono) { drawWaveform(); renderSpectrogram(); }
});

document.getElementById('audioWsSaveBtn').addEventListener('click', (e) => {
    civopsAddToWorkspace({
        source: 'Audio Spectre',
        query: currentAudioFileName || 'arquivo de áudio',
        result: `Duração ${formatTime(state.duration)}, ${state.sampleRate} Hz, espectrograma gerado`,
        confidence: 'confirmado',
        note: 'Análise espectral de áudio'
    });
    e.currentTarget.innerHTML = '<i data-lucide="check" class="w-3 h-3 inline mr-1"></i>SALVO';
    lucide.createIcons({ attrs: { 'aria-hidden': 'true' } });
});
