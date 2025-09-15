(function(){
  const loader = document.getElementById('loader');
  const site = document.getElementById('siteContent');


  const TOTAL_MS = 1600 + 1600;

  function start() {

    if (location.hash.startsWith('#post=')) {
      if (loader) loader.remove();
      if (site) site.style.display = '';
      if (typeof loadAll === 'function') loadAll();
      return;
    }


    if (!loader) {
      if (site) site.style.display = '';
      if (typeof loadAll === 'function') loadAll();
      return;
    }

    if (site) site.style.display = 'none';

    setTimeout(() => {
      loader.parentNode && loader.parentNode.removeChild(loader);
      if (site) site.style.display = '';
      if (typeof loadAll === 'function') loadAll();
    }, TOTAL_MS);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();

const INDEX = 'posts/index.json';
let allPosts = [];

const postsContainer = document.getElementById('postsContainer');
const searchEl = document.getElementById('search');
const showAllBtn = document.getElementById('showAllBtn');
const frontPage = document.getElementById('frontPage');
const postView = document.getElementById('postView');
const backBtn = document.getElementById('backBtn');
const postTitle = document.getElementById('postTitle');
const postMeta = document.getElementById('postMeta');
const postBody = document.getElementById('postBody');

let showingAll = false;

searchEl.addEventListener('input', renderPosts);
showAllBtn.addEventListener('click', () => { showingAll = !showingAll; renderPosts(); showAllBtn.textContent = showingAll ? 'Show top 4' : 'Show all'; });
backBtn.addEventListener('click', () => { history.pushState(null, '', location.pathname); showFront(); });

async function loadAll() {
  allPosts = [];
  try {
    const r = await fetch(INDEX, {cache:'no-store'});
    if (!r.ok) throw new Error('index not found');
    const list = await r.json();
    for (const folder of list) {
      try {
        const res = await fetch(`posts/${folder}/post.json`, {cache:'no-store'});
        if (!res.ok) continue;
        const data = await res.json();
        if (!data.title || !data.body || !data.datetime) continue;
        allPosts.push({ folder, title: data.title, body: data.body, datetime: data.datetime });
      } catch(err){
        console.warn('failed to load', folder, err);
      }
    }
    allPosts.sort((a,b) => new Date(b.datetime) - new Date(a.datetime));
    const hash = location.hash;
    if (hash.startsWith('#post=')) {
      const folder = hash.split('=')[1];
      const p = allPosts.find(x => x.folder === folder);
      if (p) return openPost(p, false);
    }
    renderPosts();
  } catch(err) {
    console.error(err);
    postsContainer.innerHTML = '<div style="color:#777">No posts found. Make sure posts/index.json exists and points to folders in /posts/</div>';
  }
}

function renderPosts(){
  const q = searchEl.value.trim().toLowerCase();
  postsContainer.innerHTML = '';
  const filtered = allPosts.filter(p => {
    if (!q) return true;
    return p.title.toLowerCase().includes(q) || p.body.toLowerCase().includes(q);
  });
  const list = showingAll ? filtered : filtered.slice(0,4);
  if (list.length === 0) {
    postsContainer.innerHTML = `<div style="color:#777">No posts match.</div>`;
    return;
  }
  for (const p of list) {
    const el = document.createElement('div');
    el.className = 'card';
    el.innerHTML = `
      <h3>${escapeHtml(p.title)}</h3>
      <p>${formatDate(p.datetime)}</p>
    `;
    el.addEventListener('click', () => openPost(p, true));
    postsContainer.appendChild(el);
  }
}

function openPost(p, push=true){
  postTitle.textContent = p.title;
  postMeta.textContent = formatDate(p.datetime);
  postBody.textContent = p.body;
  frontPage.style.display = 'none';
  postView.style.display = 'block';
  document.querySelector('#postCard').classList.add('post-large');
  if (push) history.pushState(null, '', `#post=${p.folder}`);
}

function showFront(){
  postView.style.display = 'none';
  frontPage.style.display = 'block';
}

function formatDate(dt) {
  const d = new Date(dt);
  if (isNaN(d)) return dt;
  const options = { year: 'numeric', month: 'short', day: 'numeric' };
  return d.toLocaleDateString(undefined, options);
}

function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[m]);
}

document.addEventListener('DOMContentLoaded', () => {
  const homeLink = document.getElementById('homeLink');
  if (homeLink) {
    homeLink.addEventListener('click', (e) => {
      e.preventDefault();
      history.pushState(null, '', location.pathname);
      showFront();
      renderPosts();
      window.scrollTo(0, 0);
    });
  }
});