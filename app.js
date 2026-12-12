const ORDEN_SECCIONES = ["Niño", "Adolescente", "Universidad", "Trabajo", "Familia"];
let catalogo = [];
let historiaActualId = null;

// Registrar Service Worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(console.error);
}

// Control de tamaño de letra persistente
let fontSize = parseInt(localStorage.getItem('memorias_font')) || 19;
document.documentElement.style.setProperty('--font-size', fontSize + 'px');

function cambiarLetra(delta) {
  fontSize = Math.min(26, Math.max(15, fontSize + delta));
  document.documentElement.style.setProperty('--font-size', fontSize + 'px');
  localStorage.setItem('memorias_font', fontSize);
}

['font-inc', 'font-inc-desk'].forEach(id => document.getElementById(id).onclick = () => cambiarLetra(2));
['font-dec', 'font-dec-desk'].forEach(id => document.getElementById(id).onclick = () => cambiarLetra(-2));

// Menú móvil
const sidebar = document.getElementById('sidebar');
document.getElementById('btn-menu').onclick = () => sidebar.classList.add('open');
document.getElementById('btn-close').onclick = () => sidebar.classList.remove('open');

// Cargar índice
async function iniciar() {
  try {
    const res = await fetch('./indice.json?v=' + Date.now());
    catalogo = await res.json();
    renderizarMenu(catalogo);

    const hashId = window.location.hash.replace('#', '');
    const inicial = catalogo.find(h => h.id === hashId) || catalogo[0];
    if (inicial) cargarHistoria(inicial.id);
  } catch (err) {
    document.getElementById('article-content').innerHTML =
      '<p>Abre esta carpeta mediante un servidor local (por ejemplo VS Code Live Server o Python) para probar la PWA.</p>';
  }
}

function renderizarMenu(lista) {
  const nav = document.getElementById('sections-nav');
  nav.innerHTML = '';

  const seccionesPresentes = [...new Set([
    ...ORDEN_SECCIONES,
    ...lista.map(h => h.seccion)
  ])];

  seccionesPresentes.forEach(sec => {
    const items = lista.filter(h => h.seccion.toLowerCase() === sec.toLowerCase());
    if (items.length === 0) return;

    const group = document.createElement('div');
    group.className = 'section-group';
    group.innerHTML = `<div class="section-title">${sec}</div>`;

    items.forEach(item => {
      const btn = document.createElement('button');
      btn.className = 'story-link' + (item.id === historiaActualId ? ' active' : '');
      btn.textContent = item.titulo;
      btn.onclick = () => {
        cargarHistoria(item.id);
        sidebar.classList.remove('open');
      };
      group.appendChild(btn);
    });

    nav.appendChild(group);
  });
}

async function cargarHistoria(id) {
  const meta = catalogo.find(h => h.id === id);
  if (!meta) return;

  historiaActualId = id;
  window.location.hash = id;
  renderizarMenu(filtrarLista(document.getElementById('search-input').value));

  const res = await fetch(meta.archivo + '?v=' + Date.now());
  const mdTexto = await res.text();
  const htmlCuerpo = marked.parse(mdTexto);

  const imgHtml = meta.imagen
    ? `<img class="article-hero" src="${meta.imagen}" alt="${meta.titulo}">`
    : '';

  document.getElementById('article-content').innerHTML = `
    <div class="article-section-tag">${meta.seccion}</div>
    <h1 class="article-title">${meta.titulo}</h1>
    <p class="article-subtitle">${meta.bajada}</p>
    ${imgHtml}
    <div class="article-body">${htmlCuerpo}</div>
  `;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function filtrarLista(texto) {
  const q = texto.trim().toLowerCase();
  if (!q) return catalogo;
  return catalogo.filter(h =>
    h.titulo.toLowerCase().includes(q) ||
    h.bajada.toLowerCase().includes(q) ||
    h.seccion.toLowerCase().includes(q)
  );
}

document.getElementById('search-input').addEventListener('input', e => {
  renderizarMenu(filtrarLista(e.target.value));
});

iniciar();