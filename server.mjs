import { createServer } from 'node:http';
import { readFile, readFileSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('.', import.meta.url)));
const port = Number(process.env.PORT || 8000);
const recipient = 'brighamparks@gmail.com';
const rateLimits = new Map();

// Read optional local configuration without adding a dependency. The .env file is never served.
try {
  const envText = readFileSync(resolve(root, '.env'), 'utf8');
  for (const line of envText.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match || match[1] in process.env) continue;
    let value = match[2];
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    process.env[match[1]] = value;
  }
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

function sendJson(response, status, data) {
  const body = JSON.stringify(data);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  response.end(body);
}

function mountainToday() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Denver', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(new Date());
  const value = type => parts.find(part => part.type === type).value;
  return `${value('year')}-${value('month')}-${value('day')}`;
}

function readableDate(isoDate) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
  }).format(new Date(`${isoDate}T12:00:00Z`));
}

function readableTime(hhmm) {
  const [hour, minute] = hhmm.split(':').map(Number);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${String(minute).padStart(2, '0')} ${suffix}`;
}

function validTime(value) {
  if (!/^\d{2}:\d{2}$/.test(value || '')) return false;
  const [hour, minute] = value.split(':').map(Number);
  return hour >= 7 && hour <= 20 && (minute === 0 || minute === 30) && !(hour === 20 && minute > 30);
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const parsed = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

async function readJson(request) {
  let raw = '';
  for await (const chunk of request) {
    raw += chunk;
    if (raw.length > 12_000) throw Object.assign(new Error('Request is too large.'), { status: 413 });
  }
  try { return JSON.parse(raw); }
  catch { throw Object.assign(new Error('Please submit a valid request.'), { status: 400 }); }
}

async function handleAppointment(request, response) {
  const ip = request.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const recent = (rateLimits.get(ip) || []).filter(timestamp => now - timestamp < 60 * 60 * 1000);
  if (recent.length >= 3) return sendJson(response, 429, { error: 'Too many requests. Please try again later.' });
  recent.push(now);
  rateLimits.set(ip, recent);

  const data = await readJson(request);
  if (!data || typeof data !== 'object' || Array.isArray(data)) return sendJson(response, 400, { error: 'Please submit a valid request.' });
  // Quietly accept honeypot submissions without sending email.
  if (typeof data.website === 'string' && data.website.trim()) return sendJson(response, 200, { ok: true });

  const name = typeof data.name === 'string' ? data.name.trim() : '';
  const email = typeof data.email === 'string' ? data.email.trim() : '';
  const date = typeof data.date === 'string' ? data.date : '';
  const time = typeof data.time === 'string' ? data.time : '';
  const note = typeof data.note === 'string' ? data.note.trim() : '';
  if (!name || name.length > 100) return sendJson(response, 400, { error: 'Enter a name of 100 characters or fewer.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return sendJson(response, 400, { error: 'Enter a valid email address.' });
  if (!validDate(date) || date < mountainToday()) {
    return sendJson(response, 400, { error: 'Choose a valid date today or later in Mountain Time.' });
  }
  if (!validTime(time)) return sendJson(response, 400, { error: 'Choose a start time between 7:00 AM and 8:30 PM in 30-minute steps.' });
  if (note.length > 1000) return sendJson(response, 400, { error: 'Keep your note under 1,000 characters.' });

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  if (!apiKey || !from) return sendJson(response, 503, { error: 'Appointment email is not configured.' });

  const dateLabel = readableDate(date);
  const timeLabel = readableTime(time);
  const message = [
    'New appointment request',
    '',
    `Requested date: ${dateLabel}`,
    `Requested start time: ${timeLabel} Mountain Time (America/Denver)`,
    'Duration: 30 minutes',
    '',
    `Name: ${name}`,
    `Email: ${email}`,
    `Note: ${note || '(No note provided)'}`,
    '',
    'This is a request only. No calendar availability was checked and the appointment is not confirmed.'
  ].join('\n');

  let result;
  try {
    result = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [recipient],
        reply_to: email,
        subject: `Appointment request — ${dateLabel} at ${timeLabel} Mountain Time`,
        text: message
      })
    });
  } catch {
    return sendJson(response, 502, { error: 'The email service could not be reached. Please try again later.' });
  }
  if (!result.ok) {
    console.error(`Email provider returned status ${result.status}.`);
    return sendJson(response, 502, { error: 'The request could not be emailed. Please try again later.' });
  }
  return sendJson(response, 200, { ok: true });
}

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
};

const server = createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
  if (url.pathname === '/api/appointment' && request.method === 'POST') {
    try { return await handleAppointment(request, response); }
    catch (error) {
      return sendJson(response, error.status || 500, { error: error.status ? error.message : 'Something went wrong. Please try again.' });
    }
  }
  if (!['GET', 'HEAD'].includes(request.method)) return sendJson(response, 405, { error: 'Method not allowed.' });

  let pathname;
  try { pathname = decodeURIComponent(url.pathname); }
  catch { response.writeHead(400).end(); return; }
  if (pathname === '/') pathname = '/index.html';
  const target = resolve(root, `.${pathname}`);
  if (!target.startsWith(root + sep) || pathname === '/.env' || pathname.endsWith('/.env')) {
    response.writeHead(404).end('Not found');
    return;
  }
  readFile(target, (error, content) => {
    if (error) {
      response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
      return;
    }
    response.writeHead(200, {
      'Content-Type': types[extname(target).toLowerCase()] || 'application/octet-stream',
      'Content-Length': content.length,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin'
    });
    response.end(request.method === 'HEAD' ? undefined : content);
  });
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Personal website is running at http://127.0.0.1:${port}`);
  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM) {
    console.log('Appointment email is not configured. See README.md before enabling the form.');
  }
});
