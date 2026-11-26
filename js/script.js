/* WordSearch — grade gerada a cada jogo, seleção arrastando, cronômetro e recordes */

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const escapar = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const banco = {
  ler(k, padrao) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? padrao; } catch { return padrao; } },
  salvar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem storage */ } }
};

const TEMAS = {
  frutas: { nome: 'Frutas', palavras: ['BANANA', 'MORANGO', 'ABACAXI', 'MELANCIA', 'LARANJA', 'UVA', 'MANGA', 'KIWI', 'GOIABA', 'CAJU', 'PERA', 'LIMAO', 'AMORA', 'COCO'] },
  animais: { nome: 'Animais', palavras: ['GIRAFA', 'ELEFANTE', 'TUCANO', 'JACARE', 'CAPIVARA', 'ONCA', 'LOBO', 'PANDA', 'ZEBRA', 'GOLFINHO', 'COELHO', 'TATU', 'ARARA', 'PREGUICA'] },
  paises: { nome: 'Países', palavras: ['BRASIL', 'CANADA', 'JAPAO', 'EGITO', 'PORTUGAL', 'MEXICO', 'CHILE', 'ITALIA', 'GRECIA', 'PERU', 'INDIA', 'NORUEGA', 'CUBA', 'FRANCA'] },
  tecnologia: { nome: 'Tecnologia', palavras: ['TECLADO', 'MOUSE', 'MONITOR', 'INTERNET', 'CODIGO', 'SERVIDOR', 'NUVEM', 'PIXEL', 'SENHA', 'ROTEADOR', 'BACKUP', 'WIFI', 'BYTE', 'SITE'] },
  esportes: { nome: 'Esportes', palavras: ['FUTEBOL', 'VOLEI', 'BASQUETE', 'NATACAO', 'TENIS', 'SURFE', 'JUDO', 'XADREZ', 'CICLISMO', 'HANDEBOL', 'REMO', 'GOLFE', 'BOXE', 'SKATE'] },
  cozinha: { nome: 'Cozinha', palavras: ['PANELA', 'FOGAO', 'GARFO', 'COLHER', 'TALHER', 'FORNO', 'CHALEIRA', 'PRATO', 'TIGELA', 'ESCUMADEIRA', 'TAMPA', 'FACA', 'COPO', 'JARRA'] }
};
const DIFS = {
  facil: { n: 10, qtd: 8, dirs: [[0, 1], [1, 0]], regra: 'Palavras na horizontal e na vertical.' },
  medio: { n: 12, qtd: 10, dirs: [[0, 1], [1, 0], [1, 1], [-1, 1]], regra: 'Horizontal, vertical e diagonal.' },
  dificil: { n: 14, qtd: 12, dirs: [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]], regra: 'Em todas as direções, inclusive de trás para frente.' }
};
const CORES = ['#ff6b6b', '#4dabf7', '#51cf66', '#fcc419', '#cc5de8', '#ff922b', '#20c997', '#f06595', '#5c7cfa', '#94d82d', '#22b8cf', '#e64980'];
const LETRAS = 'AAAABCCDEEEEFGHIIIJLMMNOOOOPQRRSSTTUUVXZ';

let estado, timer = null, segundos = 0;
let recordes = banco.ler('ws_recordes', {});

const sortear = (n) => Math.floor(Math.random() * n);
const embaralhar = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = sortear(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/* ---------- Geração da grade ---------- */
function gerar(temaId, difId) {
  const dif = DIFS[difId];
  const n = dif.n;
  for (let tentativa = 0; tentativa < 30; tentativa++) {
    const grade = Array.from({ length: n }, () => Array(n).fill(''));
    const colocadas = [];
    const candidatas = embaralhar(TEMAS[temaId].palavras.filter((p) => p.length <= n)).sort((a, b) => b.length - a.length);
    for (const palavra of candidatas) {
      if (colocadas.length >= dif.qtd) break;
      const pos = posicionar(grade, palavra, dif.dirs, n);
      if (pos) colocadas.push({ palavra, ...pos });
    }
    if (colocadas.length >= Math.min(dif.qtd, candidatas.length)) {
      for (let l = 0; l < n; l++) for (let c = 0; c < n; c++) if (!grade[l][c]) grade[l][c] = LETRAS[sortear(LETRAS.length)];
      return { n, grade, palavras: colocadas.sort((a, b) => a.palavra.localeCompare(b.palavra)), achadas: [], tema: temaId, dif: difId, dicas: 0 };
    }
  }
}
function posicionar(grade, palavra, dirs, n) {
  const opcoes = [];
  for (const [dl, dc] of dirs) for (let l = 0; l < n; l++) for (let c = 0; c < n; c++) {
    const lf = l + dl * (palavra.length - 1), cf = c + dc * (palavra.length - 1);
    if (lf < 0 || lf >= n || cf < 0 || cf >= n) continue;
    let ok = true, cruzam = 0;
    for (let i = 0; i < palavra.length; i++) {
      const v = grade[l + dl * i][c + dc * i];
      if (v && v !== palavra[i]) { ok = false; break; }
      if (v) cruzam++;
    }
    if (ok && cruzam < palavra.length) opcoes.push({ l, c, dl, dc, cruzam });
  }
  if (!opcoes.length) return null;
  // prefere posições que cruzam outras palavras, para a grade ficar mais "trançada"
  const melhores = opcoes.filter((o) => o.cruzam > 0);
  const pool = melhores.length && Math.random() < 0.5 ? melhores : opcoes;
  const o = pool[sortear(pool.length)];
  for (let i = 0; i < palavra.length; i++) grade[o.l + o.dl * i][o.c + o.dc * i] = palavra[i];
  return { l: o.l, c: o.c, dl: o.dl, dc: o.dc };
}

/* ---------- Desenho ---------- */
function desenhar() {
  const { n, grade } = estado;
  const tab = $('#tabuleiro');
  tab.style.setProperty('--n', n);
  tab.innerHTML = grade.map((linha, l) => linha.map((letra, c) => `<div class="cel" role="gridcell" data-l="${l}" data-c="${c}">${letra}</div>`).join('')).join('');
  $('#nome-tema').textContent = TEMAS[estado.tema].nome;
  $('#regra').textContent = DIFS[estado.dif].regra;
  desenharLista(); desenharMarcas(); atualizarPlacar();
}
function desenharLista() {
  $('#palavras').innerHTML = estado.palavras.map((p, i) => {
    const k = estado.achadas.indexOf(p.palavra);
    return `<li class="${k >= 0 ? 'ok' : ''}" style="--c:${CORES[k % CORES.length]}">${p.palavra}</li>`;
  }).join('');
}
function centro(l, c) {
  const passo = 100 / estado.n;
  return [c * passo + passo / 2, l * passo + passo / 2];
}
function desenharMarcas() {
  const svg = $('#marcas');
  svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none');
  const largura = (100 / estado.n) * 0.78;
  svg.innerHTML = estado.achadas.map((nome, k) => {
    const p = estado.palavras.find((x) => x.palavra === nome);
    const [x1, y1] = centro(p.l, p.c), [x2, y2] = centro(p.l + p.dl * (nome.length - 1), p.c + p.dc * (nome.length - 1));
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${CORES[k % CORES.length]}" stroke-width="${largura}"/>`;
  }).join('');
}
function atualizarPlacar() {
  $('#tempo').textContent = mmss(segundos);
  $('#achadas').textContent = `${estado.achadas.length}/${estado.palavras.length}`;
  const rec = (recordes[`${estado.tema}-${estado.dif}`] || [])[0];
  $('#recorde').textContent = rec ? mmss(rec.t) : '—';
}

/* ---------- Jogo ---------- */
function novoJogo() {
  estado = gerar($('#tema').value, document.querySelector('[name=dif]:checked').value);
  segundos = 0; clearInterval(timer); timer = null;
  desenhar();
}
function iniciarTimer() {
  if (timer || estado.achadas.length === estado.palavras.length) return;
  timer = setInterval(() => { segundos++; $('#tempo').textContent = mmss(segundos); }, 1000);
}

// seleção: só linhas retas (horizontal, vertical ou diagonal perfeita)
let inicio = null, atual = [];
function celulasEntre(a, b) {
  const dl = Math.sign(b.l - a.l), dc = Math.sign(b.c - a.c);
  const dL = Math.abs(b.l - a.l), dC = Math.abs(b.c - a.c);
  if (dL && dC && dL !== dC) {
    // força a direção mais próxima
    if (dL > dC * 2) return celulasEntre(a, { l: b.l, c: a.c });
    if (dC > dL * 2) return celulasEntre(a, { l: a.l, c: b.c });
    const m = Math.min(dL, dC); return celulasEntre(a, { l: a.l + dl * m, c: a.c + dc * m });
  }
  const len = Math.max(dL, dC) + 1;
  return Array.from({ length: len }, (_, i) => ({ l: a.l + dl * i, c: a.c + dc * i }));
}
function celDoPonto(x, y) {
  const el = document.elementFromPoint(x, y)?.closest('.cel');
  return el ? { l: +el.dataset.l, c: +el.dataset.c } : null;
}
function marcarSelecao() {
  $$('.cel.sel').forEach((e) => e.classList.remove('sel'));
  atual.forEach(({ l, c }) => document.querySelector(`.cel[data-l="${l}"][data-c="${c}"]`)?.classList.add('sel'));
  $('#selecao').textContent = atual.map(({ l, c }) => estado.grade[l][c]).join('');
}
const tab = $('#tabuleiro');
tab.addEventListener('pointerdown', (e) => {
  const cel = celDoPonto(e.clientX, e.clientY);
  if (!cel) return;
  e.preventDefault();
  inicio = cel; atual = [cel]; marcarSelecao(); iniciarTimer();
});
window.addEventListener('pointermove', (e) => {
  if (!inicio) return;
  const cel = celDoPonto(e.clientX, e.clientY);
  if (cel) { atual = celulasEntre(inicio, cel); marcarSelecao(); }
});
window.addEventListener('pointerup', () => {
  if (!inicio) return;
  conferir();
  inicio = null; atual = []; marcarSelecao();
});
function conferir() {
  if (atual.length < 2) return;
  const texto = atual.map(({ l, c }) => estado.grade[l][c]).join('');
  const a = atual[0], b = atual[atual.length - 1];
  const achou = estado.palavras.find((p) => {
    if (estado.achadas.includes(p.palavra)) return false;
    const fl = p.l + p.dl * (p.palavra.length - 1), fc = p.c + p.dc * (p.palavra.length - 1);
    return (p.l === a.l && p.c === a.c && fl === b.l && fc === b.c) || (p.l === b.l && p.c === b.c && fl === a.l && fc === a.c);
  }) || estado.palavras.find((p) => !estado.achadas.includes(p.palavra) && (p.palavra === texto || p.palavra === [...texto].reverse().join('')));
  if (achou) {
    estado.achadas.push(achou.palavra);
    desenharLista(); desenharMarcas(); atualizarPlacar();
    if (estado.achadas.length === estado.palavras.length) terminar();
  } else if (atual.length > 2) {
    const w = $('.tabuleiro-wrap'); w.classList.remove('erro'); void w.offsetWidth; w.classList.add('erro');
  }
}
function terminar() {
  clearInterval(timer); timer = null;
  const chave = `${estado.tema}-${estado.dif}`;
  const lista = recordes[chave] || [];
  const novo = { t: segundos, data: Date.now(), dicas: estado.dicas };
  lista.push(novo); lista.sort((a, b) => a.t - b.t);
  recordes[chave] = lista.slice(0, 5); banco.salvar('ws_recordes', recordes);
  const pos = recordes[chave].indexOf(novo);
  $('#fim-texto').textContent = `${TEMAS[estado.tema].nome} · ${{ facil: 'Fácil', medio: 'Médio', dificil: 'Difícil' }[estado.dif]} em ${mmss(segundos)}${estado.dicas ? ` (${estado.dicas} ${estado.dicas === 1 ? 'dica' : 'dicas'})` : ''}${pos === 0 ? ' — novo recorde!' : ''}`;
  $('#ranking').innerHTML = recordes[chave].map((r) => `<li class="${r === novo ? 'novo' : ''}"><span>${new Date(r.data).toLocaleDateString('pt-BR')}${r.dicas ? ` · ${r.dicas} 💡` : ''}</span><b>${mmss(r.t)}</b></li>`).join('');
  atualizarPlacar();
  setTimeout(() => $('#dlg-fim').showModal(), 500);
}

$('#dica').addEventListener('click', () => {
  const falta = estado.palavras.filter((p) => !estado.achadas.includes(p.palavra));
  if (!falta.length) return;
  const p = falta[sortear(falta.length)];
  const el = document.querySelector(`.cel[data-l="${p.l}"][data-c="${p.c}"]`);
  el.classList.remove('dica'); void el.offsetWidth; el.classList.add('dica');
  estado.dicas++; segundos += 10; iniciarTimer(); atualizarPlacar();
  toast(`Começa aqui uma palavra… (+10 s)`);
});
$('#novo').addEventListener('click', novoJogo);
$('#tema').addEventListener('change', novoJogo);
$$('[name=dif]').forEach((r) => r.addEventListener('change', novoJogo));
$('#dlg-fim').addEventListener('close', () => { if ($('#dlg-fim').returnValue === 'novo') novoJogo(); });

let timerToast;
function toast(msg) { const t = $('#toast'); (document.querySelector('dialog[open]') || document.body).append(t); t.textContent = msg; t.hidden = false; clearTimeout(timerToast); timerToast = setTimeout(() => { t.hidden = true; }, 2400); }

$('#tema').innerHTML = Object.entries(TEMAS).map(([id, t]) => `<option value="${id}">${escapar(t.nome)}</option>`).join('');
novoJogo();
