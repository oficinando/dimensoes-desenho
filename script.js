const tamanhoFontePadrao = 16;
const tamanhoMinimo = 13;
const tamanhoMaximo = 32;
const chaveFonte = 'siteDimensoesTamanhoFonte';

const _DB_NAME = 'dimensoes-espaciais-db';
const _DB_VER = 3;
const _STORE_ZONAS = 'zonas';
const _STORE_INLINE = 'inlineMidias';
const _LAYOUT_KEY = 'siteDimensoesLayoutFiguras';
const _LAYOUT_CONTENT_KEY = 'siteDimensoesLayoutConteudo';

let _db = null;

function aplicarTamanhoFonte(valor) {
    document.documentElement.style.fontSize = `${valor}px`;
}

function obterTamanhoSalvo() {
    const valor = Number(localStorage.getItem(chaveFonte));
    if (Number.isNaN(valor) || valor < tamanhoMinimo || valor > tamanhoMaximo) {
        return tamanhoFontePadrao;
    }
    return valor;
}

function salvarTamanhoFonte(valor) {
    localStorage.setItem(chaveFonte, String(valor));
}

let tamanhoAtual = obterTamanhoSalvo();
aplicarTamanhoFonte(tamanhoAtual);

const botaoAumentar = document.getElementById('aumentarFonte');
const botaoDiminuir = document.getElementById('diminuirFonte');
const botaoResetar = document.getElementById('resetarFonte');

if (botaoAumentar) {
    botaoAumentar.addEventListener('click', () => {
        if (tamanhoAtual < tamanhoMaximo) {
            tamanhoAtual += 1;
            aplicarTamanhoFonte(tamanhoAtual);
            salvarTamanhoFonte(tamanhoAtual);
        }
    });
}

if (botaoDiminuir) {
    botaoDiminuir.addEventListener('click', () => {
        if (tamanhoAtual > tamanhoMinimo) {
            tamanhoAtual -= 1;
            aplicarTamanhoFonte(tamanhoAtual);
            salvarTamanhoFonte(tamanhoAtual);
        }
    });
}

if (botaoResetar) {
    botaoResetar.addEventListener('click', () => {
        tamanhoAtual = tamanhoFontePadrao;
        aplicarTamanhoFonte(tamanhoAtual);
        localStorage.removeItem(chaveFonte);
    });
}

const topButton = document.getElementById('topButton');
if (topButton) {
    topButton.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
}

document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (event) => {
        const targetId = anchor.getAttribute('href');
        const target = targetId ? document.querySelector(targetId) : null;
        if (!target) return;
        event.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
});

(function () {
    const barra = document.getElementById('barra-secao');
    const nomeSpan = barra ? barra.querySelector('.barra-secao-nome') : null;
    const topoEl = document.getElementById('topo');
    if (!barra || !nomeSpan || !topoEl) return;

    const secoes = document.querySelectorAll('main section[id]');
    if (!secoes.length) return;

    new IntersectionObserver(([entry]) => {
        barra.classList.toggle('visivel', !entry.isIntersecting);
    }, { threshold: 0 }).observe(topoEl);

    const observerSecao = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const h2 = entry.target.querySelector('h2');
            nomeSpan.textContent = h2 ? h2.textContent.trim() : '';
        });
    }, { rootMargin: '-10% 0px -70% 0px', threshold: 0 });

    secoes.forEach((secao) => observerSecao.observe(secao));
})();

function _abrirDB() {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open(_DB_NAME, _DB_VER);
        req.onupgradeneeded = (e) => {
            const d = e.target.result;
            if (!d.objectStoreNames.contains(_STORE_ZONAS)) d.createObjectStore(_STORE_ZONAS);
            if (!d.objectStoreNames.contains(_STORE_INLINE)) d.createObjectStore(_STORE_INLINE);
        };
        req.onsuccess = (e) => resolve(e.target.result);
        req.onerror = () => reject(req.error);
    });
}

function _idbGet(store, key) {
    return new Promise((resolve, reject) => {
        const tx = _db.transaction(store, 'readonly');
        const req = tx.objectStore(store).get(key);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}

function _idbGetAll(store) {
    return new Promise((resolve, reject) => {
        const tx = _db.transaction(store, 'readonly');
        const req = tx.objectStore(store).getAll();
        req.onsuccess = () => resolve(req.result ?? []);
        req.onerror = () => reject(req.error);
    });
}

function _chaveFigura(figure) {
    const zona = figure.querySelector('.zona-drop')?.dataset?.zona;
    if (zona) return `zona:${zona}`;
    if (figure.dataset.inlineId) return `inline:${figure.dataset.inlineId}`;
    return null;
}

function _normalizarBlocosViewer3D() {
    const idsUnicos = [
        'viewer-3d',
        'seletorPoliedro',
        'toggleRotacaoPoliedro',
        'resetarPoliedro',
        'descricaoPoliedro',
        'viewerPoliedro',
    ];

    idsUnicos.forEach((id) => {
        const itens = Array.from(document.querySelectorAll(`#${id}`));
        if (itens.length <= 1) return;
        for (let i = 1; i < itens.length; i += 1) {
            itens[i].remove();
        }
    });
}

function _normalizarFigcaptions() {
    document.querySelectorAll('figcaption').forEach((cap) => {
        cap.textContent = cap.textContent.replace(/^Imagem sugerida:\s*/i, '').trim();
    });
}

function _definirAnchors() {
    document.querySelectorAll('section').forEach((secao, sIdx) => {
        const filhos = Array.from(secao.children).filter((el) => !el.classList.contains('midia-inline'));
        filhos.forEach((el, idx) => {
            el.dataset.anchorId = `a-${sIdx + 1}-${idx + 1}`;
        });
    });
}

function _aplicarEstruturaConteudoLayoutV1(estado) {
    const mapaFiguras = new Map();
    document.querySelectorAll('.pagina-artigo article section figure').forEach((fig) => {
        const chave = _chaveFigura(fig);
        if (chave) mapaFiguras.set(chave, fig);
    });

    Object.entries(estado.sections).forEach(([sectionId, itens]) => {
        const secao = document.getElementById(sectionId);
        if (!secao || !Array.isArray(itens)) return;

        const novosFilhos = [];
        itens.forEach((item) => {
            if (item?.tipo === 'figure-ref' && item.chave && mapaFiguras.has(item.chave)) {
                novosFilhos.push(mapaFiguras.get(item.chave));
                return;
            }
            if (item?.tipo === 'html' && typeof item.html === 'string' && item.html.trim()) {
                const tpl = document.createElement('template');
                tpl.innerHTML = item.html.trim();
                Array.from(tpl.content.children).forEach((n) => novosFilhos.push(n));
            }
        });

        if (novosFilhos.length) {
            secao.replaceChildren(...novosFilhos);
        }
    });
}

function _aplicarEstruturaConteudoLayout() {
    let estado = null;
    try {
        estado = JSON.parse(localStorage.getItem(_LAYOUT_CONTENT_KEY) || 'null');
    } catch {
        estado = null;
    }
    if (!estado?.sections) return;

    if ((estado.version || 1) < 2) {
        _aplicarEstruturaConteudoLayoutV1(estado);
        return;
    }

    Object.entries(estado.sections).forEach(([sectionId, html]) => {
        const secao = document.getElementById(sectionId);
        if (!secao || typeof html !== 'string' || !html.trim()) return;
        secao.innerHTML = html;
    });
}

function _aplicarEstadoLayout() {
    let estado = {};
    try {
        estado = JSON.parse(localStorage.getItem(_LAYOUT_KEY) || '{}');
    } catch {
        estado = {};
    }

    const items = estado.items || estado;
    const ordem = Array.isArray(estado.ordem) ? estado.ordem : Object.keys(items);

    const mapaFiguras = new Map();
    document.querySelectorAll('.pagina-artigo article section figure').forEach((fig) => {
        const chave = _chaveFigura(fig);
        if (chave) mapaFiguras.set(chave, fig);
    });

    for (let i = ordem.length - 1; i >= 0; i -= 1) {
        const chave = ordem[i];
        const conf = items[chave];
        const fig = mapaFiguras.get(chave);
        if (!conf || !fig) continue;

        const secao = conf.sectionId ? document.getElementById(conf.sectionId) : fig.closest('section');
        if (!secao) continue;

        const referencia = conf.beforeAnchorId
            ? secao.querySelector(`[data-anchor-id="${conf.beforeAnchorId}"]`)
            : null;

        if (referencia) {
            secao.insertBefore(fig, referencia);
        } else {
            secao.appendChild(fig);
        }
    }

    document.querySelectorAll('.pagina-artigo article section figure').forEach((fig) => {
        const chave = _chaveFigura(fig);
        if (!chave || !items[chave]) return;
        const conf = items[chave];
        fig.style.width = conf.width || '';
        fig.classList.toggle('layout-half', !!conf.half);
    });
}

function _exibirMidiaEmZona(zona, blob) {
    const placeholder = zona.querySelector('.zona-placeholder');
    let el = zona.querySelector('.midia-zona');
    const url = URL.createObjectURL(blob);
    const isVideo = blob.type.startsWith('video/');

    if (el) {
        if ((isVideo && el.tagName !== 'VIDEO') || (!isVideo && el.tagName !== 'IMG')) {
            URL.revokeObjectURL(el.src);
            el.remove();
            el = null;
        } else {
            URL.revokeObjectURL(el.src);
        }
    }

    if (!el) {
        if (isVideo) {
            el = document.createElement('video');
            el.controls = true;
            el.loop = true;
        } else {
            el = document.createElement('img');
            el.alt = zona.closest('figure')?.querySelector('figcaption')?.textContent.trim() ?? '';
            el.addEventListener('click', () => _abrirLightbox(el.src, el.alt));
        }
        el.className = 'midia-zona';
        zona.appendChild(el);
    }

    el.src = url;
    if (placeholder) placeholder.style.display = 'none';
    zona.classList.add('preenchida');
}

async function _carregarDoIndexedDB(zonaId) {
    if (!_db) return null;
    const registro = await _idbGet(_STORE_ZONAS, zonaId).catch(() => null);
    if (!registro || !registro.data) return null;
    return new Blob([registro.data], { type: registro.type || 'application/octet-stream' });
}

function _extrairLegendaDoNome(nome) {
    const base = nome.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
    return base || 'Imagem inserida';
}

function _criarFiguraInline(blob, legenda, inlineId) {
    const figure = document.createElement('figure');
    figure.className = 'midia-inline';
    figure.dataset.midiaTipo = 'inline';
    figure.dataset.inlineId = inlineId;

    const isVideo = blob.type.startsWith('video/');
    const media = document.createElement(isVideo ? 'video' : 'img');
    media.className = 'midia-zona';
    const url = URL.createObjectURL(blob);
    media.src = url;

    if (isVideo) {
        media.controls = true;
        media.loop = true;
    } else {
        media.alt = legenda;
        media.addEventListener('click', () => _abrirLightbox(media.src, media.alt));
    }

    const cap = document.createElement('figcaption');
    cap.textContent = legenda;

    figure.appendChild(media);
    figure.appendChild(cap);
    return figure;
}

async function _restaurarMidiasInline() {
    if (!_db) return;
    const registros = await _idbGetAll(_STORE_INLINE).catch(() => []);
    registros
        .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))
        .forEach((registro) => {
            if (!registro?.data) return;
            const parent = registro.sectionId
                ? document.getElementById(registro.sectionId)
                : document.querySelector('.pagina-artigo article');
            if (!parent) return;

            const before = registro.beforeAnchorId
                ? parent.querySelector(`[data-anchor-id="${registro.beforeAnchorId}"]`)
                : null;
            const blob = new Blob([registro.data], { type: registro.type || 'application/octet-stream' });
            const figura = _criarFiguraInline(
                blob,
                registro.legend || _extrairLegendaDoNome(registro.name || ''),
                registro.id,
            );
            parent.insertBefore(figura, before);
        });
}

let _lbEscala = 1;
let _lbPanX = 0;
let _lbPanY = 0;
const _LB_ESCALA_MIN = 1;
const _LB_ESCALA_MAX = 8;
const _LB_PASSO_ZOOM = 0.15;

function _lbAplicarTransform() {
    const c = document.getElementById('lightbox-conteudo');
    if (!c) return;
    c.style.transform = `translate(${_lbPanX}px, ${_lbPanY}px) scale(${_lbEscala})`;
    const lb = document.getElementById('lightbox');
    if (lb) lb.classList.toggle('cursor-move', _lbEscala > 1);
}

function _lbResetar() {
    _lbEscala = 1;
    _lbPanX = 0;
    _lbPanY = 0;
    _lbAplicarTransform();
}

function _abrirLightbox(src, alt) {
    const lb = document.getElementById('lightbox');
    const conteudo = document.getElementById('lightbox-conteudo');
    if (!lb || !conteudo) return;

    conteudo.innerHTML = '';
    const img = document.createElement('img');
    img.src = src;
    img.alt = alt || '';
    conteudo.appendChild(img);

    _lbResetar();
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    document.getElementById('lightbox-fechar')?.focus();
}

function _fecharLightbox() {
    const lb = document.getElementById('lightbox');
    if (!lb) return;
    lb.hidden = true;
    document.getElementById('lightbox-conteudo').innerHTML = '';
    document.body.style.overflow = '';
    _lbResetar();
}

document.getElementById('lightbox')?.addEventListener('wheel', (e) => {
    e.preventDefault();
    const fator = e.deltaY < 0 ? (1 + _LB_PASSO_ZOOM) : (1 - _LB_PASSO_ZOOM);
    _lbEscala = Math.min(_LB_ESCALA_MAX, Math.max(_LB_ESCALA_MIN, _lbEscala * fator));
    if (_lbEscala === _LB_ESCALA_MIN) {
        _lbPanX = 0;
        _lbPanY = 0;
    }
    _lbAplicarTransform();
}, { passive: false });

{
    let _arrastando = false;
    let _inicioX = 0;
    let _inicioY = 0;
    let _panInicioX = 0;
    let _panInicioY = 0;
    const lb = document.getElementById('lightbox');

    lb?.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || _lbEscala <= 1) return;
        _arrastando = true;
        _inicioX = e.clientX;
        _inicioY = e.clientY;
        _panInicioX = _lbPanX;
        _panInicioY = _lbPanY;
        lb.classList.add('cursor-grab');
        lb.setPointerCapture(e.pointerId);
    });

    lb?.addEventListener('pointermove', (e) => {
        if (!_arrastando) return;
        _lbPanX = _panInicioX + (e.clientX - _inicioX);
        _lbPanY = _panInicioY + (e.clientY - _inicioY);
        _lbAplicarTransform();
    });

    lb?.addEventListener('pointerup', () => {
        _arrastando = false;
        lb.classList.remove('cursor-grab');
    });
}

document.getElementById('lightbox')?.addEventListener('dblclick', (e) => {
    if (e.target === document.getElementById('lightbox-fechar')) return;
    if (_lbEscala > 1) {
        _lbResetar();
    } else {
        _lbEscala = 2.5;
        _lbAplicarTransform();
    }
});

document.getElementById('lightbox')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget && _lbEscala === 1) _fecharLightbox();
});

document.getElementById('lightbox-fechar')?.addEventListener('click', _fecharLightbox);

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') _fecharLightbox();
    const lb = document.getElementById('lightbox');
    if (!lb || lb.hidden) return;
    if (e.key === '+' || e.key === '=') {
        _lbEscala = Math.min(_LB_ESCALA_MAX, _lbEscala + 0.5);
        _lbAplicarTransform();
    }
    if (e.key === '-') {
        _lbEscala = Math.max(_LB_ESCALA_MIN, _lbEscala - 0.5);
        if (_lbEscala === 1) {
            _lbPanX = 0;
            _lbPanY = 0;
        }
        _lbAplicarTransform();
    }
    if (e.key === '0') _lbResetar();
});

function _mostrarMensagemViewer3D(container, texto) {
    container.innerHTML = '';
    const msg = document.createElement('p');
    msg.style.margin = '0';
    msg.style.padding = '18px';
    msg.style.fontFamily = 'Arial, Helvetica, sans-serif';
    msg.style.fontSize = '0.95rem';
    msg.style.color = '#5f5a50';
    msg.textContent = texto;
    container.appendChild(msg);
}

function _rotacionarY(v, ang) {
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    return { x: v.x * c + v.z * s, y: v.y, z: -v.x * s + v.z * c };
}

function _rotacionarX(v, ang) {
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    return { x: v.x, y: v.y * c - v.z * s, z: v.y * s + v.z * c };
}

function _normalizarVertices(vertices) {
    let maxAbs = 0;
    vertices.forEach((v) => {
        maxAbs = Math.max(maxAbs, Math.abs(v.x), Math.abs(v.y), Math.abs(v.z));
    });
    if (!maxAbs) return vertices;
    return vertices.map((v) => ({ x: v.x / maxAbs, y: v.y / maxAbs, z: v.z / maxAbs }));
}

function _gerarArestasPorFaces(faces) {
    const set = new Set();
    faces.forEach((face) => {
        for (let i = 0; i < face.length; i += 1) {
            const a = face[i];
            const b = face[(i + 1) % face.length];
            const key = a < b ? `${a}-${b}` : `${b}-${a}`;
            set.add(key);
        }
    });
    return Array.from(set).map((k) => k.split('-').map(Number));
}

function _criarPrismaRegular(lados) {
    const verts = [];
    const faces = [];
    const r = 1;

    for (let i = 0; i < lados; i += 1) {
        const ang = (Math.PI * 2 * i) / lados - Math.PI / 2;
        verts.push({ x: Math.cos(ang) * r, y: Math.sin(ang) * r, z: -1 });
    }
    for (let i = 0; i < lados; i += 1) {
        const ang = (Math.PI * 2 * i) / lados - Math.PI / 2;
        verts.push({ x: Math.cos(ang) * r, y: Math.sin(ang) * r, z: 1 });
    }

    faces.push(Array.from({ length: lados }, (_, i) => i));
    faces.push(Array.from({ length: lados }, (_, i) => lados + (lados - 1 - i)));

    for (let i = 0; i < lados; i += 1) {
        const n = (i + 1) % lados;
        faces.push([i, n, lados + n, lados + i]);
    }

    return { vertices: verts, faces };
}

function _dadosPoliedro(tipo) {
    const phi = (1 + Math.sqrt(5)) / 2;
    let vertices = [];
    let faces = [];
    let nome = '';
    let descricao = '';

    if (tipo === 'tetraedro') {
        nome = 'Tetraedro';
        descricao = '4 faces triangulares, 4 vertices e 6 arestas. E o poliedro regular mais simples.';
        vertices = [
            { x: 1, y: 1, z: 1 }, { x: -1, y: -1, z: 1 }, { x: -1, y: 1, z: -1 }, { x: 1, y: -1, z: -1 },
        ];
        faces = [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]];
    } else if (tipo === 'octaedro') {
        nome = 'Octaedro';
        descricao = '8 faces triangulares, 6 vertices e 12 arestas. Pode ser visto como duas piramides coladas pela base.';
        vertices = [
            { x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: -1, z: 0 },
            { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: -1 },
        ];
        faces = [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [0, 5, 2], [2, 5, 1], [1, 5, 3], [3, 5, 0]];
    } else if (tipo === 'icosaedro') {
        nome = 'Icosaedro';
        descricao = '20 faces triangulares, 12 vertices e 30 arestas. Muito usado para topologias de esfera em 3D.';
        vertices = [
            { x: -1, y: phi, z: 0 }, { x: 1, y: phi, z: 0 }, { x: -1, y: -phi, z: 0 }, { x: 1, y: -phi, z: 0 },
            { x: 0, y: -1, z: phi }, { x: 0, y: 1, z: phi }, { x: 0, y: -1, z: -phi }, { x: 0, y: 1, z: -phi },
            { x: phi, y: 0, z: -1 }, { x: phi, y: 0, z: 1 }, { x: -phi, y: 0, z: -1 }, { x: -phi, y: 0, z: 1 },
        ];
        faces = [
            [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
            [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
            [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
            [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
        ];
    } else if (tipo === 'piramide-quadrada') {
        nome = 'Piramide quadrada';
        descricao = 'Base quadrada com 4 faces triangulares laterais. Total: 5 faces, 5 vertices e 8 arestas.';
        vertices = [
            { x: -1, y: -1, z: -1 }, { x: 1, y: -1, z: -1 }, { x: 1, y: -1, z: 1 }, { x: -1, y: -1, z: 1 },
            { x: 0, y: 1.2, z: 0 },
        ];
        faces = [[0, 1, 2, 3], [0, 4, 1], [1, 4, 2], [2, 4, 3], [3, 4, 0]];
    } else if (tipo === 'prisma-triangular') {
        nome = 'Prisma triangular';
        descricao = 'Duas bases triangulares paralelas ligadas por 3 faces laterais retangulares.';
        ({ vertices, faces } = _criarPrismaRegular(3));
    } else if (tipo === 'prisma-pentagonal') {
        nome = 'Prisma pentagonal';
        descricao = 'Duas bases pentagonais paralelas ligadas por 5 faces laterais retangulares.';
        ({ vertices, faces } = _criarPrismaRegular(5));
    } else {
        nome = 'Hexaedro (Cubo)';
        descricao = '6 faces quadradas, 8 vertices e 12 arestas. E o poliedro regular mais comum no desenho tecnico.';
        vertices = [
            { x: -1, y: -1, z: -1 }, { x: 1, y: -1, z: -1 }, { x: 1, y: 1, z: -1 }, { x: -1, y: 1, z: -1 },
            { x: -1, y: -1, z: 1 }, { x: 1, y: -1, z: 1 }, { x: 1, y: 1, z: 1 }, { x: -1, y: 1, z: 1 },
        ];
        faces = [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]];
    }

    const verticesNorm = _normalizarVertices(vertices);
    const arestas = _gerarArestasPorFaces(faces);
    return { nome, descricao, vertices: verticesNorm, arestas, faces };
}

async function _iniciarVisualizadorPoliedros() {
    const container = document.getElementById('viewerPoliedro');
    const seletor = document.getElementById('seletorPoliedro');
    const btnReset = document.getElementById('resetarPoliedro');
    const btnRotacao = document.getElementById('toggleRotacaoPoliedro');
    const descEl = document.getElementById('descricaoPoliedro');
    if (!container || !seletor) return;

    container.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.cursor = 'grab';
    container.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
        _mostrarMensagemViewer3D(container, 'Nao foi possivel iniciar o canvas 3D neste navegador.');
        return;
    }

    let largura = 0;
    let altura = 0;
    let rotX = -0.35;
    let rotY = 0.45;
    let zoom = 1;
    let rotacaoAtiva = true;
    let modelo = _dadosPoliedro(seletor.value);

    if (descEl) descEl.textContent = `${modelo.nome}: ${modelo.descricao}`;

    function ajustarCanvas() {
        largura = Math.max(1, container.clientWidth);
        altura = Math.max(1, container.clientHeight);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(largura * dpr);
        canvas.height = Math.floor(altura * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function projetar(v) {
        const dist = 3.2;
        const focal = 330 * zoom;
        const k = focal / (dist - v.z);
        return {
            x: largura * 0.5 + v.x * k,
            y: altura * 0.5 - v.y * k,
            z: v.z,
        };
    }

    function _normalFace(face, verts) {
        if (!face || face.length < 3) return { x: 0, y: 0, z: 1 };
        const a = verts[face[0]];
        const b = verts[face[1]];
        const c = verts[face[2]];
        const ux = b.x - a.x;
        const uy = b.y - a.y;
        const uz = b.z - a.z;
        const vx = c.x - a.x;
        const vy = c.y - a.y;
        const vz = c.z - a.z;
        const nx = uy * vz - uz * vy;
        const ny = uz * vx - ux * vz;
        const nz = ux * vy - uy * vx;
        const m = Math.hypot(nx, ny, nz) || 1;
        return { x: nx / m, y: ny / m, z: nz / m };
    }

    function desenhar() {
        ctx.clearRect(0, 0, largura, altura);

        const vertsRot = modelo.vertices.map((v) => _rotacionarX(_rotacionarY(v, rotY), rotX));
        const pontos = vertsRot.map((v) => projetar(v));

        const facesOrdenadas = (modelo.faces || [])
            .map((face) => {
                const z = face.reduce((acc, idx) => acc + vertsRot[idx].z, 0) / face.length;
                const n = _normalFace(face, vertsRot);
                return { face, z, n };
            })
            .sort((a, b) => a.z - b.z);

        const luz = { x: 0.35, y: -0.2, z: 1 };
        const luzMag = Math.hypot(luz.x, luz.y, luz.z);
        luz.x /= luzMag;
        luz.y /= luzMag;
        luz.z /= luzMag;

        facesOrdenadas.forEach(({ face, n }) => {
            const dot = Math.max(0, n.x * luz.x + n.y * luz.y + n.z * luz.z);
            const brilho = 0.2 + (0.75 * dot);
            const r = Math.round(80 + (95 * brilho));
            const g = Math.round(105 + (95 * brilho));
            const b = Math.round(130 + (95 * brilho));

            ctx.beginPath();
            const p0 = pontos[face[0]];
            ctx.moveTo(p0.x, p0.y);
            for (let i = 1; i < face.length; i += 1) {
                const p = pontos[face[i]];
                ctx.lineTo(p.x, p.y);
            }
            ctx.closePath();
            ctx.fillStyle = `rgba(${r},${g},${b},0.9)`;
            ctx.fill();
        });

        const arestasOrdenadas = modelo.arestas
            .map((e) => ({ e, z: (pontos[e[0]].z + pontos[e[1]].z) * 0.5 }))
            .sort((a, b) => a.z - b.z);

        arestasOrdenadas.forEach(({ e, z }) => {
            const a = pontos[e[0]];
            const b = pontos[e[1]];
            const op = Math.max(0.25, Math.min(0.95, 0.64 + z * 0.24));
            ctx.strokeStyle = `rgba(32,51,70,${op})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
        });

        pontos.forEach((p) => {
            ctx.fillStyle = 'rgba(46, 72, 96, 0.9)';
            ctx.beginPath();
            ctx.arc(p.x, p.y, 2.8, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    canvas.addEventListener('pointerdown', (e) => {
        dragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        canvas.style.cursor = 'grabbing';
        canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        rotY += dx * 0.01;
        rotX += dy * 0.01;
        rotX = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, rotX));
        lastX = e.clientX;
        lastY = e.clientY;
    });

    canvas.addEventListener('pointerup', () => {
        dragging = false;
        canvas.style.cursor = 'grab';
    });

    canvas.addEventListener('pointercancel', () => {
        dragging = false;
        canvas.style.cursor = 'grab';
    });

    canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        zoom = Math.min(2.2, Math.max(0.55, zoom + (e.deltaY > 0 ? -0.06 : 0.06)));
    }, { passive: false });

    seletor.addEventListener('change', () => {
        modelo = _dadosPoliedro(seletor.value);
        if (descEl) descEl.textContent = `${modelo.nome}: ${modelo.descricao}`;
    });

    btnRotacao?.addEventListener('click', () => {
        rotacaoAtiva = !rotacaoAtiva;
        btnRotacao.textContent = rotacaoAtiva ? 'Pausar rotação' : 'Continuar rotação';
    });

    btnReset?.addEventListener('click', () => {
        rotX = -0.35;
        rotY = 0.45;
        zoom = 1;
    });

    window.addEventListener('resize', ajustarCanvas);
    ajustarCanvas();

    function animar() {
        requestAnimationFrame(animar);
        if (!dragging && rotacaoAtiva) rotY += 0.004;
        desenhar();
    }
    animar();
}

(async () => {
    try {
        _db = await _abrirDB();
    } catch {
        _db = null;
    }

    _aplicarEstruturaConteudoLayout();
    _normalizarBlocosViewer3D();
    _normalizarFigcaptions();
    _definirAnchors();

    const zonas = document.querySelectorAll('.zona-drop');
    for (const zona of zonas) {
        const blob = await _carregarDoIndexedDB(zona.dataset.zona).catch(() => null);
        if (blob) _exibirMidiaEmZona(zona, blob);
    }

    await _restaurarMidiasInline();
    _aplicarEstadoLayout();
    await _iniciarVisualizadorPoliedros();
})();
