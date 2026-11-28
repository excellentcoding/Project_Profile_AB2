const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const port = Number(process.env.PORT) || 3000;
const frontendDirectory = path.join(__dirname, '..', 'frontend');
const newsFile = process.env.NEWS_FILE
  ? path.resolve(process.env.NEWS_FILE)
  : path.join(__dirname, 'news.json');
const sessionDuration = 8 * 60 * 60 * 1000;
const sessions = new Map();
const accounts = [
  { role: 'admin', username: process.env.ADMIN_USERNAME, password: process.env.ADMIN_PASSWORD },
  {
    role: 'contributor',
    username: process.env.CONTRIBUTOR_USERNAME,
    password: process.env.CONTRIBUTOR_PASSWORD,
  },
].filter((account) => account.username && account.password);

if (accounts.length === 0) {
  console.warn('Login pengelola belum aktif: atur kredensial ADMIN_* atau CONTRIBUTOR_*.');
}

const profile = {
  name: 'SMA Quran Albadar 2',
  organization: 'Yayasan Al-Badar Dangdeur',
  level: 'Sekolah Menengah Atas',
  npsn: '70052226',
  tagline: 'SMA Qur’an · Sains, Qur’ani, Dedikasi',
  summary:
    'SMA Quran Albadar 2 merupakan sekolah jenjang SMA di bawah naungan Yayasan Al-Badar Dangdeur. Identitas publik sekolah menyebut SMA Qur’an dengan fokus Sains, Qur’ani, dan Dedikasi.',
  foundationAddress:
    'Jl. Gembong-Cariu, Kp. Dangdeur, Kec. Jayanti, Kabupaten Tangerang, Banten',
  foundationEmail: 'albadarjayanti@gmail.com',
  sources: [
    {
      label: 'Data sekolah Kemendikdasmen',
      detail: 'Nama sekolah dan NPSN',
      url: 'https://dapo.kemendikdasmen.go.id/sekolah?npsn=70052226',
    },
    {
      label: 'Verval Yayasan Kemendikdasmen',
      detail: 'Data resmi yayasan dan alamat yayasan',
      url: 'https://vervalyayasan.data.kemendikdasmen.go.id/index.php/Chome/profil?yayasan_id=4F4FA9E0-A773-11F1-A3C5-1D98A46C32B7',
    },
    {
      label: 'Instagram SMA Quran Al Badar 2',
      detail: 'Identitas publik sekolah',
      url: 'https://www.instagram.com/sma_albadar2/',
    },
  ],
};

const frontendFiles = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/index.html': ['index.html', 'text/html; charset=utf-8'],
  '/styles.css': ['styles.css', 'text/css; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
};

function readNews() {
  try {
    return JSON.parse(fs.readFileSync(newsFile, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    fs.writeFileSync(newsFile, '[]\n', { flag: 'wx' });
    return [];
  }
}

function writeNews(news) {
  const temporaryFile = `${newsFile}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(temporaryFile, `${JSON.stringify(news, null, 2)}\n`);
  fs.renameSync(temporaryFile, newsFile);
}

function sendJson(response, status, value, headers = {}) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...headers });
  response.end(JSON.stringify(value));
}

function getSession(request) {
  const cookie = request.headers.cookie || '';
  const token = cookie.match(/(?:^|;\s*)session=([a-f0-9]+)/)?.[1];
  if (!token) return null;
  const session = sessions.get(token);
  if (!session || session.expiresAt <= Date.now()) {
    sessions.delete(token);
    return null;
  }
  return session;
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    let tooLarge = false;
    request.on('data', (chunk) => {
      if (tooLarge) return;
      body += chunk;
      if (Buffer.byteLength(body) > 1024 * 1024) {
        tooLarge = true;
      }
    });
    request.on('end', () => {
      if (tooLarge) {
        reject(Object.assign(new Error('Ukuran permintaan terlalu besar.'), { status: 413 }));
        return;
      }
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(Object.assign(new Error('Format JSON tidak valid.'), { status: 400 }));
      }
    });
    request.on('error', reject);
  });
}

function hasExpectedOrigin(request) {
  if (!request.headers.origin) return true;
  const host = request.headers.host;
  const protocol = request.socket.encrypted ? 'https:' : 'http:';
  return request.headers.origin === `${protocol}//${host}`;
}

async function handleApi(request, response, requestUrl) {
  const session = getSession(request);

  if (request.method === 'GET' && requestUrl.pathname === '/api/profile') {
    sendJson(response, 200, profile);
    return true;
  }

  if (request.method === 'GET' && requestUrl.pathname === '/api/news') {
    sendJson(response, 200, readNews().filter((item) => item.status === 'published'));
    return true;
  }

  if (request.method === 'GET' && requestUrl.pathname === '/api/auth/me') {
    if (!session) sendJson(response, 401, { error: 'Silakan masuk terlebih dahulu.' });
    else sendJson(response, 200, { username: session.username, role: session.role });
    return true;
  }

  if (request.method === 'POST' && requestUrl.pathname.startsWith('/api/')) {
    if (!hasExpectedOrigin(request)) {
      sendJson(response, 403, { error: 'Asal permintaan tidak diizinkan.' });
      return true;
    }

    if (requestUrl.pathname === '/api/auth/login') {
      const body = await readJsonBody(request);
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        sendJson(response, 400, { error: 'Data login tidak valid.' });
        return true;
      }
      const account = accounts.find(
        (item) => item.username === body.username
          && crypto.timingSafeEqual(
            crypto.createHash('sha256').update(String(body.password)).digest(),
            crypto.createHash('sha256').update(item.password).digest(),
          ),
      );
      if (!account) {
        sendJson(response, 401, { error: 'Nama pengguna atau kata sandi salah.' });
        return true;
      }
      for (const [existingToken, existingSession] of sessions) {
        if (existingSession.expiresAt <= Date.now()) sessions.delete(existingToken);
      }
      const token = crypto.randomBytes(32).toString('hex');
      sessions.set(token, {
        username: account.username,
        role: account.role,
        expiresAt: Date.now() + sessionDuration,
      });
      const secure = request.socket.encrypted ? '; Secure' : '';
      sendJson(
        response,
        200,
        { user: { username: account.username, role: account.role } },
        { 'Set-Cookie': `session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${secure}` },
      );
      return true;
    }

    if (requestUrl.pathname === '/api/auth/logout') {
      const token = (request.headers.cookie || '').match(/(?:^|;\s*)session=([a-f0-9]+)/)?.[1];
      if (token) sessions.delete(token);
      sendJson(response, 200, { message: 'Berhasil keluar.' }, {
        'Set-Cookie': 'session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0',
      });
      return true;
    }

    if (requestUrl.pathname === '/api/news') {
      if (!session) {
        sendJson(response, 401, { error: 'Silakan masuk untuk menulis berita.' });
        return true;
      }
      const body = await readJsonBody(request);
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        sendJson(response, 400, { error: 'Data berita tidak valid.' });
        return true;
      }
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      const summary = typeof body.summary === 'string' ? body.summary.trim() : '';
      const category = typeof body.category === 'string' ? body.category.trim() : '';
      const content = typeof body.content === 'string' ? body.content.trim() : '';
      if (title.length < 5 || title.length > 120 || summary.length < 10 || summary.length > 240
        || category.length < 2 || category.length > 50 || content.length < 20 || content.length > 10000) {
        sendJson(response, 400, { error: 'Periksa judul, ringkasan, kategori, dan isi berita.' });
        return true;
      }
      const news = readNews();
      const item = {
        id: crypto.randomUUID(),
        title,
        summary,
        category,
        content,
        author: session.username,
        status: 'draft',
        createdAt: new Date().toISOString(),
      };
      news.unshift(item);
      writeNews(news);
      sendJson(response, 201, item);
      return true;
    }

    const publishMatch = requestUrl.pathname.match(/^\/api\/news\/([a-f0-9-]+)\/publish$/);
    if (publishMatch) {
      if (!session || session.role !== 'admin') {
        sendJson(response, session ? 403 : 401, { error: 'Hanya admin yang dapat menerbitkan berita.' });
        return true;
      }
      const news = readNews();
      const item = news.find((entry) => entry.id === publishMatch[1]);
      if (!item) {
        sendJson(response, 404, { error: 'Berita tidak ditemukan.' });
        return true;
      }
      item.status = 'published';
      item.publishedBy = session.username;
      item.publishedAt = new Date().toISOString();
      writeNews(news);
      sendJson(response, 200, item);
      return true;
    }
  }

  if (request.method === 'GET' && requestUrl.pathname === '/api/manage/news') {
    if (!session) sendJson(response, 401, { error: 'Silakan masuk terlebih dahulu.' });
    else sendJson(response, 200, readNews());
    return true;
  }

  return false;
}

const server = http.createServer(async (request, response) => {
  const requestUrl = new URL(request.url, `http://${request.headers.host || 'localhost'}`);

  try {
    if (await handleApi(request, response, requestUrl)) return;
  } catch (error) {
    if (response.headersSent) {
      response.destroy(error);
      return;
    }
    sendJson(response, error.status || 500, {
      error: error.status ? error.message : 'Terjadi kesalahan pada server.',
    });
    if (!error.status) console.error(error);
    return;
  }

  const file = frontendFiles[requestUrl.pathname];
  if (request.method !== 'GET' || !file) {
    sendJson(response, 404, { error: 'Halaman tidak ditemukan.' });
    return;
  }

  fs.readFile(path.join(frontendDirectory, file[0]), (error, content) => {
    if (error) {
      response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('Frontend tidak dapat dimuat.');
      return;
    }

    response.writeHead(200, { 'Content-Type': file[1] });
    response.end(content);
  });
});

if (require.main === module) {
  server.listen(port, () => {
    console.log(`SMA Quran Albadar 2 tersedia di http://localhost:${port}`);
  });
}

module.exports = server;