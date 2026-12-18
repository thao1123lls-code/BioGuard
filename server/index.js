import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'scores.json');
const DIST = path.join(__dirname, '..', 'dist');

// Tổng số mầm bệnh xuất hiện ở mỗi màn (khớp cấu hình LEVELS trong game)
const LEVEL_ENEMIES = [62, 96, 113];

// ---------- Lưu trữ JSON (ghi nguyên tử, không cần cài database) ----------
function load() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return {};
  }
}
function save(db) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  const tmp = DATA_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}

// db: { "<tên viết thường>": { name, levels: { "0": {score,stars,hp,kills,seconds,at} } } }
let db = load();

const totalScore = (p) => Object.values(p.levels).reduce((s, l) => s + l.score, 0);
const totalStars = (p) => Object.values(p.levels).reduce((s, l) => s + l.stars, 0);

function ranking() {
  return Object.values(db)
    .map((p) => ({ name: p.name, score: totalScore(p), stars: totalStars(p), levels: Object.keys(p.levels).length }))
    .sort((a, b) => b.score - a.score || b.stars - a.stars);
}

// ---------- Chống spam đơn giản theo IP ----------
const hits = new Map();
function rateLimit(max, windowMs) {
  return (req, res, next) => {
    const now = Date.now();
    const arr = (hits.get(req.ip) || []).filter((t) => now - t < windowMs);
    if (arr.length >= max) return res.status(429).json({ error: 'Gửi quá nhanh, thử lại sau ít phút.' });
    arr.push(now);
    hits.set(req.ip, arr);
    next();
  };
}

const app = express();
app.use(express.json({ limit: '2kb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.get('/api/leaderboard', (_req, res) => {
  res.json({ rows: ranking().slice(0, 20) });
});

app.post('/api/scores', rateLimit(20, 60_000), (req, res) => {
  const { name, level, hp, kills, seconds } = req.body || {};
  const cleanName = String(name ?? '').replace(/[<>]/g, '').trim().slice(0, 20);
  if (cleanName.length < 2) return res.status(400).json({ error: 'Tên phải từ 2 ký tự.' });
  if (!Number.isInteger(level) || level < 0 || level >= LEVEL_ENEMIES.length)
    return res.status(400).json({ error: 'Màn chơi không hợp lệ.' });
  if (!Number.isInteger(hp) || hp < 1 || hp > 20) return res.status(400).json({ error: 'HP không hợp lệ.' });
  if (!Number.isInteger(kills) || kills < 1 || kills > LEVEL_ENEMIES[level])
    return res.status(400).json({ error: 'Số mầm bệnh không hợp lệ.' });
  if (typeof seconds !== 'number' || !(seconds >= 30 && seconds <= 7200))
    return res.status(400).json({ error: 'Thời gian không hợp lệ.' });

  // Điểm tính ở server: client không tự quyết định điểm
  const stars = hp >= 17 ? 3 : hp >= 10 ? 2 : 1;
  const speedBonus = Math.max(0, 600 - Math.round(seconds)) * 2;
  const score = kills * 10 + hp * 50 + stars * 300 + speedBonus + (level + 1) * 200;

  const key = cleanName.toLowerCase();
  const p = (db[key] ||= { name: cleanName, levels: {} });
  const old = p.levels[level];
  if (!old || score > old.score) {
    p.levels[level] = { score, stars, hp, kills, seconds: Math.round(seconds), at: new Date().toISOString() };
    save(db);
  }

  const rows = ranking();
  const idx = rows.findIndex((r) => r.name.toLowerCase() === key);
  res.json({ score, stars, rank: idx >= 0 ? idx + 1 : null, total: rows.length });
});

// ---------- Phục vụ bản build của React ----------
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get('*', (_req, res) => res.sendFile(path.join(DIST, 'index.html')));
} else {
  app.get('/', (_req, res) => res.send('Chạy "npm run build" rồi "npm start", hoặc dùng "npm run dev".'));
}

app.listen(PORT, () => console.log(`BioGuard server chạy tại http://localhost:${PORT}`));
