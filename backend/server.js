const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const port = Number(process.env.PORT) || 3000;
const frontendDirectory = path.join(__dirname, '..', 'frontend');

const profile = {
  name: 'SMA Quran Albadar 2',
  organization: 'Yayasan Al-Badar Dangdeur',
  level: 'Sekolah Menengah Atas',
  npsn: '70052226',
  tagline: 'SMA Qur’an, Sains, Qur’ani, Dedikasi',
  summary:
    'SMA Quran Albadar 2 merupakan bagian dari Yayasan Al-Badar Dangdeur. Identitas sekolah mengangkat pendidikan yang dekat dengan nilai Al-Qur’an, rasa ingin tahu terhadap sains, dan dedikasi dalam belajar.',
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
    {
      label: 'Yayasan Al-Badar Dangdeur',
      detail: 'Informasi pesantren di lingkungan yayasan',
      url: 'https://yayasanalbadardangdeur.wordpress.com/pon-pes-al-badar/',
    },
  ],
};

const frontendFiles = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/index.html': ['index.html', 'text/html; charset=utf-8'],
  '/styles.css': ['styles.css', 'text/css; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
};

const server = http.createServer((request, response) => {
  const requestUrl = new URL(request.url, `http://${request.headers.host || 'localhost'}`);

  if (request.method === 'GET' && requestUrl.pathname === '/api/profile') {
    response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    response.end(JSON.stringify(profile));
    return;
  }

  const file = frontendFiles[requestUrl.pathname];
  if (request.method !== 'GET' || !file) {
    response.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
    response.end(JSON.stringify({ error: 'Halaman tidak ditemukan.' }));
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

server.listen(port, () => {
  console.log(`SMA Quran Albadar 2 tersedia di http://localhost:${port}`);
});