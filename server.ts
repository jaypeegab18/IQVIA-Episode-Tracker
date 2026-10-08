import express from 'express';
import { createServer as createViteServer } from 'vite';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '100mb' }));

const DATA_DIR = path.join(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_FILE = path.join(DATA_DIR, 'db.json');

interface DatabaseSchema {
  packages: any[];
  settings: any;
  commonDepartments: string[];
  activeSession: {
    parsedExcelData: any | null;
    selectedPackageHeaders: string[];
    updatedAt: number;
  } | null;
}

function readDb(): DatabaseSchema {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(data);
      return {
        packages: Array.isArray(parsed.packages) ? parsed.packages : [],
        settings: parsed.settings || {
          currencySymbol: '₱',
          defaultEpisodeCount: 1,
          dateFormat: 'YYYY-MM-DD',
          theme: 'light',
        },
        commonDepartments: Array.isArray(parsed.commonDepartments) ? parsed.commonDepartments : [
          'Laboratory',
          'Radiology',
          'NICIS',
          'Ultrasound',
          'X-Ray',
          'Cardiology / ECG',
          'Endoscopy',
          'Physical Therapy',
          'Nuclear Medicine',
          'Dental',
          'Ophthalmology',
          'Pulmonology',
        ],
        activeSession: parsed.activeSession || null,
      };
    }
  } catch (err) {
    console.error('Error reading central database file:', err);
  }

  return {
    packages: [],
    settings: {
      currencySymbol: '₱',
      defaultEpisodeCount: 1,
      dateFormat: 'YYYY-MM-DD',
      theme: 'light',
    },
    commonDepartments: [
      'Laboratory',
      'Radiology',
      'NICIS',
      'Ultrasound',
      'X-Ray',
      'Cardiology / ECG',
      'Endoscopy',
      'Physical Therapy',
      'Nuclear Medicine',
      'Dental',
      'Ophthalmology',
      'Pulmonology',
    ],
    activeSession: null,
  };
}

function writeDb(db: DatabaseSchema) {
  try {
    const tempFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(db, null, 2), 'utf-8');
    fs.renameSync(tempFile, DB_FILE);
  } catch (err) {
    console.error('Error writing to central database file:', err);
  }
}

// API Routes
app.get('/api/packages', (_req, res) => {
  const db = readDb();
  res.json(db.packages);
});

app.post('/api/packages', (req, res) => {
  const packages = req.body;
  if (!Array.isArray(packages)) {
    res.status(400).json({ error: 'Packages must be an array' });
    return;
  }
  const db = readDb();
  db.packages = packages;
  writeDb(db);
  res.json({ success: true, count: packages.length });
});

app.post('/api/packages/upsert', (req, res) => {
  const pkg = req.body;
  if (!pkg || !pkg.id || !pkg.name) {
    res.status(400).json({ error: 'Package must have id and name' });
    return;
  }
  const db = readDb();
  const existingIndex = db.packages.findIndex((p) => p.id === pkg.id);
  if (existingIndex >= 0) {
    db.packages[existingIndex] = pkg;
  } else {
    db.packages.push(pkg);
  }
  writeDb(db);
  res.json({ success: true, package: pkg });
});

app.delete('/api/packages/:id', (req, res) => {
  const { id } = req.params;
  const db = readDb();
  db.packages = db.packages.filter((p) => p.id !== id);
  writeDb(db);
  res.json({ success: true });
});

app.get('/api/settings', (_req, res) => {
  const db = readDb();
  res.json(db.settings);
});

app.post('/api/settings', (req, res) => {
  const settings = req.body;
  const db = readDb();
  db.settings = { ...db.settings, ...settings };
  writeDb(db);
  res.json({ success: true, settings: db.settings });
});

app.get('/api/departments', (_req, res) => {
  const db = readDb();
  res.json(db.commonDepartments);
});

app.post('/api/departments', (req, res) => {
  const depts = req.body;
  if (!Array.isArray(depts)) {
    res.status(400).json({ error: 'Departments must be an array' });
    return;
  }
  const db = readDb();
  db.commonDepartments = depts;
  writeDb(db);
  res.json({ success: true, departments: db.commonDepartments });
});

app.get('/api/session', (_req, res) => {
  const db = readDb();
  res.json(db.activeSession || { parsedExcelData: null, selectedPackageHeaders: [] });
});

app.post('/api/session', (req, res) => {
  const { parsedExcelData, selectedPackageHeaders } = req.body;
  const db = readDb();
  db.activeSession = {
    parsedExcelData: parsedExcelData || null,
    selectedPackageHeaders: Array.isArray(selectedPackageHeaders) ? selectedPackageHeaders : [],
    updatedAt: Date.now(),
  };
  writeDb(db);
  res.json({ success: true });
});

app.delete('/api/session', (_req, res) => {
  const db = readDb();
  db.activeSession = null;
  writeDb(db);
  res.json({ success: true });
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
