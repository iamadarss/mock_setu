require('dotenv').config();
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'changeme123';
const JWT_SECRET = process.env.JWT_SECRET || 'mock_setu_dev_secret';

const DATA_DIR = path.join(__dirname, 'data');
const QUESTIONS_DIR = path.join(DATA_DIR, 'questions');
const CATALOG_FILE = path.join(DATA_DIR, 'catalog.json');
const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_KEY = process.env.SUPABASE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '';
const USE_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_KEY);

async function supabaseFetch(endpoint, options = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${endpoint}`, {
    ...options,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  if (!res.ok) throw new Error(`Supabase error (${res.status})`);
  return res.status === 204 ? null : res.json();
}

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Resolve a relative question file path safely inside data/questions/
function resolveQuestionFile(relPath) {
  if (!relPath || typeof relPath !== 'string' || !relPath.endsWith('.json')) return null;
  const resolved = path.resolve(QUESTIONS_DIR, relPath);
  if (!resolved.startsWith(QUESTIONS_DIR + path.sep)) return null;
  return resolved;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function requireAdmin(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    req.admin = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function validateQuestion(q) {
  return (
    q &&
    typeof q.question_en === 'string' && q.question_en.trim() &&
    typeof q.question_hi === 'string' && q.question_hi.trim() &&
    Array.isArray(q.options_en) && q.options_en.length === 4 &&
    Array.isArray(q.options_hi) && q.options_hi.length === 4 &&
    typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex <= 3
  );
}

// ==================== PUBLIC ENDPOINTS ====================
app.get('/api/config', (req, res) => {
  res.json({
    supabaseUrl: SUPABASE_URL,
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || ''
  });
});

app.get('/api/catalog', (req, res) => {
  try {
    res.json(readJson(CATALOG_FILE));
  } catch (err) {
    res.status(500).json({ error: 'Failed to load catalog' });
  }
});

app.get('/api/questions', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const relFile = req.query.file;
  const filePath = resolveQuestionFile(relFile);
  if (!filePath) return res.status(400).json({ error: 'Invalid question file' });

  try {
    let list = [];
    if (USE_SUPABASE) {
      const rows = await supabaseFetch(`questions?file_path=eq.${encodeURIComponent(relFile)}&select=*`);
      if (rows && rows.length > 0) {
        list = rows.map((r) => ({
          id: r.id,
          question_en: r.question_en,
          question_hi: r.question_hi,
          options_en: r.options_en,
          options_hi: r.options_hi,
          correctIndex: r.correct_index,
          difficulty: r.difficulty || 'medium'
        }));
      }
    }
    if (list.length === 0 && fs.existsSync(filePath)) {
      list = readJson(filePath).map((q) => ({ ...q, difficulty: q.difficulty || 'medium' }));
    }
    const diff = (req.query.difficulty || '').toLowerCase();
    if (diff === 'easy' || diff === 'medium' || diff === 'hard') {
      list = list.filter((q) => q.difficulty === diff);
    }
    res.json(list);
  } catch {
    res.status(500).json({ error: 'Failed to read questions' });
  }
});

app.get('/api/daily-practice', (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const catalog = readJson(CATALOG_FILE);
    const catFilter = req.query.category || '';
    const diffFilter = (req.query.difficulty || '').toLowerCase();

    const files = new Set();
    for (const cat of catalog) {
      if (catFilter && cat.id !== catFilter) continue;
      for (const exam of cat.exams) {
        for (const sub of exam.subjects) {
          if (sub.dataFile) files.add(sub.dataFile);
        }
      }
    }

    let pool = [];
    for (const rel of files) {
      const fp = resolveQuestionFile(rel);
      if (!fp || !fs.existsSync(fp)) continue;
      const qs = readJson(fp);
      for (const q of qs) {
        const d = q.difficulty || 'medium';
        if (diffFilter && (diffFilter === 'easy' || diffFilter === 'medium' || diffFilter === 'hard') && d !== diffFilter) {
          continue;
        }
        pool.push({ ...q, difficulty: d, dataFile: rel });
      }
    }

    // Fisher-Yates shuffle and pick 10
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    res.json(pool.slice(0, 10));
  } catch {
    res.status(500).json({ error: 'Failed to generate daily practice' });
  }
});

app.get('/api/pyq', (req, res) => {
  try {
    res.json(readJson(path.join(DATA_DIR, 'pyq_catalog.json')));
  } catch {
    res.status(500).json({ error: 'Failed to load PYQ catalog' });
  }
});

app.get('/api/study-material', (req, res) => {
  try {
    res.json(readJson(path.join(DATA_DIR, 'study_material.json')));
  } catch {
    res.status(500).json({ error: 'Failed to load study material' });
  }
});

// ==================== ADMIN AUTH ====================
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body || {};
  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    const token = jwt.sign({ username, role: 'admin' }, JWT_SECRET, { expiresIn: '12h' });
    return res.json({ token });
  }
  res.status(401).json({ error: 'Invalid credentials' });
});

app.get('/api/admin/verify', requireAdmin, (req, res) => {
  res.json({ valid: true, username: req.admin.username });
});

// ==================== PROTECTED ADMIN CRUD ====================
app.post('/api/admin/questions', requireAdmin, async (req, res) => {
  const { file, question } = req.body || {};
  const filePath = resolveQuestionFile(file);
  if (!filePath) return res.status(400).json({ error: 'Invalid question file' });
  if (!validateQuestion(question)) return res.status(400).json({ error: 'Invalid question payload' });

  const diff = ['easy', 'medium', 'hard'].includes(question.difficulty) ? question.difficulty : 'medium';
  const created = {
    id: `q_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    question_en: question.question_en.trim(),
    question_hi: question.question_hi.trim(),
    options_en: question.options_en.map((o) => String(o).trim()),
    options_hi: question.options_hi.map((o) => String(o).trim()),
    correctIndex: question.correctIndex,
    difficulty: diff
  };

  if (USE_SUPABASE) {
    try {
      await supabaseFetch('questions', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({
          id: created.id,
          file_path: file,
          question_en: created.question_en,
          question_hi: created.question_hi,
          options_en: created.options_en,
          options_hi: created.options_hi,
          correct_index: created.correctIndex,
          difficulty: created.difficulty
        })
      });
      return res.status(201).json(created);
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  const list = fs.existsSync(filePath) ? readJson(filePath) : [];
  list.push(created);
  writeJson(filePath, list);
  res.status(201).json(created);
});

app.put('/api/admin/questions/:id', requireAdmin, async (req, res) => {
  const { file, question } = req.body || {};
  const filePath = resolveQuestionFile(file);
  if (!filePath) return res.status(400).json({ error: 'Invalid question file' });
  if (!validateQuestion(question)) return res.status(400).json({ error: 'Invalid question payload' });

  const diff = ['easy', 'medium', 'hard'].includes(question.difficulty) ? question.difficulty : 'medium';
  const updated = {
    id: req.params.id,
    question_en: question.question_en.trim(),
    question_hi: question.question_hi.trim(),
    options_en: question.options_en.map((o) => String(o).trim()),
    options_hi: question.options_hi.map((o) => String(o).trim()),
    correctIndex: question.correctIndex,
    difficulty: diff
  };

  if (USE_SUPABASE) {
    try {
      await supabaseFetch(`questions?id=eq.${encodeURIComponent(req.params.id)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({
          question_en: updated.question_en,
          question_hi: updated.question_hi,
          options_en: updated.options_en,
          options_hi: updated.options_hi,
          correct_index: updated.correctIndex,
          difficulty: updated.difficulty
        })
      });
      return res.json(updated);
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  if (!fs.existsSync(filePath)) return res.status(400).json({ error: 'Invalid question file' });
  const list = readJson(filePath);
  const idx = list.findIndex((q) => q.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Question not found' });

  list[idx] = updated;
  writeJson(filePath, list);
  res.json(list[idx]);
});

app.delete('/api/admin/questions/:id', requireAdmin, async (req, res) => {
  const filePath = resolveQuestionFile(req.query.file);
  if (!filePath) return res.status(400).json({ error: 'Invalid question file' });

  if (USE_SUPABASE) {
    try {
      await supabaseFetch(`questions?id=eq.${encodeURIComponent(req.params.id)}`, { method: 'DELETE' });
      return res.json({ deleted: true });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  if (!fs.existsSync(filePath)) return res.status(400).json({ error: 'Invalid question file' });
  const list = readJson(filePath);
  const next = list.filter((q) => q.id !== req.params.id);
  if (next.length === list.length) return res.status(404).json({ error: 'Question not found' });

  writeJson(filePath, next);
  res.json({ deleted: true });
});

app.post('/api/admin/questions/bulk', requireAdmin, (req, res) => {
  const { file, questions } = req.body || {};
  const filePath = resolveQuestionFile(file);
  if (!filePath) return res.status(400).json({ error: 'Invalid question file' });
  if (!Array.isArray(questions) || questions.length === 0) {
    return res.status(400).json({ error: 'Questions must be a non-empty array' });
  }

  for (let i = 0; i < questions.length; i += 1) {
    if (!validateQuestion(questions[i])) {
      return res.status(400).json({ error: `Invalid question schema at index ${i}` });
    }
  }

  const list = fs.existsSync(filePath) ? readJson(filePath) : [];
  const baseTs = Date.now();
  const added = questions.map((q, i) => ({
    id: `q_${baseTs}_${i}`,
    question_en: q.question_en.trim(),
    question_hi: q.question_hi.trim(),
    options_en: q.options_en.map((o) => String(o).trim()),
    options_hi: q.options_hi.map((o) => String(o).trim()),
    correctIndex: q.correctIndex
  }));
  list.push(...added);
  writeJson(filePath, list);
  res.status(201).json({ addedCount: added.length });
});

app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API route not found' });
  }
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Mock Setu server running at http://localhost:${PORT}`);
});
