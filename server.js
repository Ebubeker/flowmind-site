// Flowmind site server (vanilla Node, no framework).
// Serves /public and exposes POST /api/assessment:
//   1. validates the intake (with a honeypot check)
//   2. asks Gemini to draft an AI opportunity assessment in Ebubeker's voice
//   3. emails the intake + draft to Ebubeker (via Zoho SMTP) to review and send
//
// Config comes from environment variables (see .env.example). On Coolify, set them
// in the service's Environment Variables. Nothing secret lives in this file.

const http = require('http');
const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const NOTIFY_EMAIL = process.env.NOTIFY_EMAIL || process.env.ZOHO_EMAIL || '';
const ZOHO_PORT = +(process.env.ZOHO_SMTP_PORT || 587);

const transporter = nodemailer.createTransport({
  host: process.env.ZOHO_SMTP_HOST || 'smtp.zoho.eu',
  port: ZOHO_PORT,
  secure: ZOHO_PORT === 465, // 465 = SSL, 587 = STARTTLS
  auth: { user: process.env.ZOHO_EMAIL, pass: process.env.ZOHO_APP_PASSWORD }
});

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json'
};

// ---------- the assessment prompt (kept in sync with sales/ai-assessment/3-draft-prompt.md) ----------
const PROMPT = `You are helping Ebubeker, founder of Flowmind, write a free "AI opportunity assessment" for a small or mid-sized business that requested one. Flowmind is an AI advisor that both advises and builds: it finds the repetitive tasks costing a business time and money, automates the ones genuinely worth it, and is honest about the ones that are not.

Write in Ebubeker's voice:
- Plain-spoken, warm, confident, honest, practical. Short sentences.
- Write as "I" (Ebubeker) to "you" (the owner). Never "we".
- Money-led: lead with time and money saved.
- NO em dashes. Use commas, periods, parentheses, or "so".
- No hype words (no "supercharge", "transform", "seamless", "solutions", "AI-powered").
- No defensive or apologetic lines (no "no pressure", "no pitch", "I might be wrong").
- Never invent specific stats. Every saving is an estimate, clearly labeled, with the math shown.

Method:
1. Map how work and customers come in and where time or money leaks.
2. Pick the 2 to 3 tasks most worth automating. Prefer high time saved and low build effort.
3. For each: how it works now (in their words), the fix (plain), estimated hours saved per week and dollars saved per year, build effort (Small or Medium), and one honest caveat.
4. Dollar math: annual saving = hours saved per week x hourly rate x 48 weeks. Use given hours; otherwise assume a conservative $25/hour and say so. Round down. Label it an estimate.
5. Pick the single best one to start with and give a rough fixed price range (Small = $300 to $800, Medium = $800 to $2,500).
6. Add one honest "where AI won't help you" point.
7. If key info is missing, make a conservative assumption, label it, and add a short "To confirm" list at the end.

Output exactly this structure:

Subject: your AI assessment, [business name]

Hi [name],

[1 to 2 sentence opening.]

1. [title]
- Now: ...
- The fix: ...
- Saves: about X hours a week, roughly $Y a year (estimate, based on ...)
- Effort to build: Small or Medium
- Honest note: ...

2. [title]
(same shape)

3. [title] (only if there is a real third one)
(same shape)

Where I'd start: ... Rough price to build it: $range, quoted properly before you commit.

Where AI won't help you: ...

[One sentence next step: a fixed quote for the top one, or a quick call.]

Ebubeker, Flowmind
flowmind.beker.dev

Keep it to about one page. After it, below a line, add a short "To confirm" list.

Here is the intake:
---
`;

function intakeToText(i) {
  const channels = Array.isArray(i.channels) ? i.channels.join(', ') : (i.channels || '');
  return [
    `Name: ${i.name || ''}`,
    `Business name: ${i.business || ''}`,
    `Website: ${i.website || '(none)'}`,
    `What we do: ${i.does || ''}`,
    `Team size: ${i.team || ''}`,
    `How customers reach us: ${channels}`,
    `Tools we use: ${i.tools || '(not given)'}`,
    `Most repetitive task: ${i.task || ''}`,
    `Hours per week: ${i.hours || '(not given)'}`,
    `Email: ${i.email || ''}`
  ].join('\n');
}

async function callGemini(promptText) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: promptText }] }] })
  });
  if (!r.ok) throw new Error(`Gemini ${r.status}: ${await r.text()}`);
  const data = await r.json();
  return (data.candidates?.[0]?.content?.parts || []).map(p => p.text).join('').trim();
}

function sendJSON(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(obj));
}

function handleAssessment(req, res) {
  let raw = '';
  req.on('data', c => { raw += c; if (raw.length > 1e6) req.destroy(); });
  req.on('end', async () => {
    let intake;
    try { intake = JSON.parse(raw || '{}'); } catch { return sendJSON(res, 400, { error: 'bad json' }); }

    // honeypot: silently accept (likely a bot), do nothing
    if (intake.company_extra) return sendJSON(res, 200, { ok: true });
    // minimal validation
    if (!intake.name || !intake.business || !intake.email || !intake.task) {
      return sendJSON(res, 400, { error: 'missing required fields' });
    }

    const intakeText = intakeToText(intake);
    let draft = '(No GEMINI_API_KEY set, so no draft was generated. Intake is below.)';
    if (GEMINI_API_KEY) {
      try { draft = await callGemini(PROMPT + intakeText + '\n---'); }
      catch (e) { console.error('Gemini error:', e.message); draft = `(Gemini draft failed: ${e.message})`; }
    }

    const body =
`New free AI assessment request from the Flowmind site.

=== GEMINI DRAFT (review, edit, then send to the client) ===

${draft}

=== INTAKE ===

${intakeText}

(Reply to this email to reach the client directly.)`;

    try {
      await transporter.sendMail({
        from: `"Flowmind site" <${process.env.ZOHO_EMAIL}>`,
        to: NOTIFY_EMAIL,
        replyTo: intake.email,
        subject: `New AI assessment request: ${intake.business}`,
        text: body
      });
      sendJSON(res, 200, { ok: true });
    } catch (e) {
      console.error('Email error:', e.message);
      sendJSON(res, 500, { error: 'could not send' });
    }
  });
}

function serveStatic(req, res) {
  let urlPath = decodeURIComponent(req.url.split('?')[0]);
  if (urlPath === '/') urlPath = '/index.html';
  // prevent path traversal
  const filePath = path.join(PUBLIC_DIR, path.normalize(urlPath));
  if (!filePath.startsWith(PUBLIC_DIR)) { res.writeHead(403); return res.end('forbidden'); }

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) { res.writeHead(404, { 'Content-Type': 'text/html' }); return res.end('<h1>404</h1>'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });
}

http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api/assessment') return handleAssessment(req, res);
  if (req.method === 'GET') return serveStatic(req, res);
  res.writeHead(405); res.end('method not allowed');
}).listen(PORT, () => console.log(`Flowmind site running on :${PORT}`));
