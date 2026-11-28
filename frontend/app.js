async function loadProfile() {
  try {
    const response = await fetch('/api/profile');
    if (!response.ok) throw new Error('Profil sekolah tidak tersedia.');

    const profile = await response.json();
    document.querySelectorAll('[data-summary]').forEach((element) => {
      element.textContent = profile.summary;
    });
    document.querySelector('[data-level]').textContent = 'SMA';
    document.querySelector('[data-npsn]').textContent = profile.npsn;
    document.querySelector('[data-organization]').textContent = profile.organization;
    document.querySelector('[data-tagline]').textContent = profile.tagline;
    document.querySelector('[data-address]').textContent = profile.foundationAddress;

    const emailLink = document.querySelector('[data-email]');
    emailLink.href = `mailto:${profile.foundationEmail}`;
    emailLink.firstChild.textContent = profile.foundationEmail;

    const sourceList = document.querySelector('[data-sources]');
    sourceList.replaceChildren(...profile.sources.map((source) => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = source.url;
      link.target = '_blank';
      link.rel = 'noreferrer';

      const text = document.createElement('span');
      const title = document.createElement('strong');
      const detail = document.createElement('small');
      title.textContent = source.label;
      detail.textContent = source.detail;
      text.append(title, detail);

      const arrow = document.createElement('span');
      arrow.className = 'source-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '↗';
      link.append(text, arrow);
      item.append(link);
      return item;
    }));
  } catch (error) {
    console.error(error);
  }
}

const topbar = document.querySelector('.topbar');
const navToggle = document.querySelector('[data-nav-toggle]');

function closeNavigation() {
  topbar.classList.remove('nav-open');
  navToggle.setAttribute('aria-expanded', 'false');
  navToggle.setAttribute('aria-label', 'Buka navigasi');
}

navToggle.addEventListener('click', () => {
  const isExpanded = navToggle.getAttribute('aria-expanded') === 'true';
  topbar.classList.toggle('nav-open', !isExpanded);
  navToggle.setAttribute('aria-expanded', String(!isExpanded));
  navToggle.setAttribute('aria-label', isExpanded ? 'Buka navigasi' : 'Tutup navigasi');
});

document.querySelectorAll('.main-nav a').forEach((link) => {
  link.addEventListener('click', closeNavigation);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeNavigation();
});

const newsList = document.querySelector('[data-news-list]');
const loginForm = document.querySelector('[data-login-form]');
const editorDashboard = document.querySelector('[data-editor-dashboard]');
const editorMessage = document.querySelector('[data-editor-message]');
let currentRole = null;

function formatDate(value) {
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(new Date(value));
}

function renderNewsItem(news, managed = false) {
  const article = document.createElement('article');
  article.className = 'news-card';

  const category = document.createElement('span');
  category.className = 'news-category';
  category.textContent = news.category;
  const date = document.createElement('time');
  date.className = 'news-date';
  date.dateTime = news.createdAt;
  date.textContent = formatDate(news.createdAt);
  const byline = document.createElement('span');
  byline.className = 'news-byline';
  byline.textContent = news.publishedBy
    ? `Ditulis ${news.author} · diterbitkan ${news.publishedBy}`
    : `Ditulis ${news.author}`;
  const title = document.createElement('h3');
  title.textContent = news.title;
  const summary = document.createElement('p');
  summary.className = 'news-summary';
  summary.textContent = news.summary;

  article.append(category, date, byline, title, summary);

  if (!managed) {
    const details = document.createElement('details');
    const content = document.createElement('p');
    content.className = 'news-full-content';
    content.textContent = news.content;
    const toggle = document.createElement('summary');
    toggle.textContent = 'Baca selengkapnya';
    details.append(toggle, content);
    article.append(details);
    return article;
  }

  const status = document.createElement('span');
  status.className = `news-status news-status-${news.status}`;
  status.textContent = news.status === 'published' ? 'Terbit' : 'Draf';
  article.append(status);

  if (currentRole === 'admin' && news.status === 'draft') {
    const publish = document.createElement('button');
    publish.className = 'editor-button';
    publish.type = 'button';
    publish.textContent = 'Terbitkan';
    publish.addEventListener('click', () => publishNews(news.id));
    article.append(publish);
  }
  return article;
}

async function fetchNews() {
  try {
    const response = await fetch('/api/news');
    if (!response.ok) throw new Error('Berita tidak dapat dimuat.');
    const news = await response.json();
    newsList.replaceChildren();
    if (news.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'news-empty';
      empty.textContent = 'Belum ada berita yang diterbitkan.';
      newsList.append(empty);
      return;
    }
    news.forEach((item) => newsList.append(renderNewsItem(item)));
  } catch (error) {
    newsList.textContent = error.message;
  }
}

async function fetchManagedNews() {
  const response = await fetch('/api/manage/news');
  if (!response.ok) throw new Error('Daftar berita pengelola tidak dapat dimuat.');
  const news = await response.json();
  const container = document.querySelector('[data-managed-news]');
  container.replaceChildren();
  if (news.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'news-empty';
    empty.textContent = 'Belum ada draf berita.';
    container.append(empty);
    return;
  }
  news.forEach((item) => container.append(renderNewsItem(item, true)));
}

async function restoreSession() {
  try {
    const response = await fetch('/api/auth/me');
    if (!response.ok) return;
    const user = await response.json();
    showDashboard(user);
  } catch (error) {
    console.error(error);
  }
}

function showDashboard(user) {
  currentRole = user.role;
  loginForm.hidden = true;
  editorDashboard.hidden = false;
  document.querySelector('[data-editor-identity]').textContent =
    `${user.username} (${user.role === 'admin' ? 'Admin' : 'Kontributor'})`;
  fetchManagedNews().catch((error) => showMessage(error.message, true));
}

function showMessage(message, isError = false) {
  editorMessage.textContent = message;
  editorMessage.classList.toggle('is-error', isError);
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = new FormData(loginForm);
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: formData.get('username'),
        password: formData.get('password'),
      }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Login gagal.');
    loginForm.reset();
    showMessage('Berhasil masuk.');
    showDashboard(result.user);
  } catch (error) {
    showMessage(error.message, true);
  }
});

document.querySelector('[data-logout]').addEventListener('click', async () => {
  try {
    const response = await fetch('/api/auth/logout', { method: 'POST' });
    if (!response.ok) throw new Error('Tidak dapat keluar. Coba lagi.');
    currentRole = null;
    editorDashboard.hidden = true;
    loginForm.hidden = false;
    showMessage('Anda telah keluar.');
  } catch (error) {
    showMessage(error.message, true);
  }
});

document.querySelector('[data-news-form]').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const formData = new FormData(form);
  try {
    const response = await fetch('/api/news', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: formData.get('title'),
        summary: formData.get('summary'),
        category: formData.get('category'),
        content: formData.get('content'),
      }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Berita tidak dapat disimpan.');
    form.reset();
    showMessage('Berita tersimpan sebagai draf. Admin dapat meninjau dan menerbitkannya.');
    await fetchManagedNews();
  } catch (error) {
    showMessage(error.message, true);
  }
});

async function publishNews(id) {
  try {
    const response = await fetch(`/api/news/${encodeURIComponent(id)}/publish`, { method: 'POST' });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Berita tidak dapat diterbitkan.');
    showMessage('Berita berhasil diterbitkan.');
    await Promise.all([fetchManagedNews(), fetchNews()]);
  } catch (error) {
    showMessage(error.message, true);
  }
}

loadProfile();
fetchNews();
restoreSession();