/**
 * Centralized Socket.IO CORS configuration for Game Backend
 */

const defaultOrigins = [
  'http://localhost:3002',
  'http://localhost:3000',
  'http://127.0.0.1:3002',
  'http://127.0.0.1:3000',
  'https://p01--game-app--znbny2j8c2gp.code.run',
  'https://entn.win',
  'https://www.entn.win',
  'https://moviesaw.vercel.app',
  'https://www.enterntn.duckdns.org',
  'https://enterntn.duckdns.org'
];

function buildAllowedOrigins(clientUrlEnv = process.env.CLIENT_URL) {
  const origins = [...defaultOrigins];

  if (clientUrlEnv) {
    const envUrls = String(clientUrlEnv)
      .split(',')
      .map(url => url.trim().replace(/\/+$/, ''))
      .filter(Boolean);

    envUrls.forEach(url => {
      if (!origins.includes(url)) {
        origins.push(url);
      }
    });
  }

  return Array.from(
    new Set([
      ...origins,
      ...origins.map(url => `${url}/`)
    ])
  );
}

const allowedOrigins = buildAllowedOrigins();

const socketCorsOptions = {
  origin: allowedOrigins,
  methods: ['GET', 'POST'],
  credentials: true
};

module.exports = {
  defaultOrigins,
  allowedOrigins,
  buildAllowedOrigins,
  socketCorsOptions
};

