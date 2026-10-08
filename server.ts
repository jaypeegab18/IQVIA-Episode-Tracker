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

const DEFAULT_SEED_PACKAGES = [
  {
    id: 'pkg_male_executive_ecu',
    name: 'Male Executive Check Up',
    packageName: 'Male Executive Check Up',
    alias: 'ECU-MALE',
    packagePrice: 15000,
    defaultPrice: 15000,
    mappedHeaders: ['Male Executive Check Up', 'ECU Male', 'Executive Check Up Male'],
    departmentConfigs: [
      { department: 'Laboratory', episodesPerPatient: 1, revenueAmount: 5000, isActive: true },
      { department: 'Radiology', episodesPerPatient: 1, revenueAmount: 3500, isActive: true },
      { department: 'NICIS', episodesPerPatient: 1, revenueAmount: 4000, isActive: true },
      { department: 'Ultrasound', episodesPerPatient: 1, revenueAmount: 2500, isActive: true },
    ],
    departmentMappings: ['Laboratory', 'Radiology', 'NICIS', 'Ultrasound'],
    episodeMultiplier: { Laboratory: 1, Radiology: 1, NICIS: 1, Ultrasound: 1 },
    departmentRevenueConfig: { Laboratory: 5000, Radiology: 3500, NICIS: 4000, Ultrasound: 2500 },
    description: 'Comprehensive Male Executive Health Screening Package',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: 'pkg_female_executive_ecu',
    name: 'Female Executive Check Up',
    packageName: 'Female Executive Check Up',
    alias: 'ECU-FEMALE',
    packagePrice: 16500,
    defaultPrice: 16500,
    mappedHeaders: ['Female Executive Check Up', 'ECU Female', 'Executive Check Up Female'],
    departmentConfigs: [
      { department: 'Laboratory', episodesPerPatient: 1, revenueAmount: 5500, isActive: true },
      { department: 'Radiology', episodesPerPatient: 1, revenueAmount: 4000, isActive: true },
      { department: 'NICIS', episodesPerPatient: 1, revenueAmount: 4000, isActive: true },
      { department: 'Ultrasound', episodesPerPatient: 1, revenueAmount: 3000, isActive: true },
    ],
    departmentMappings: ['Laboratory', 'Radiology', 'NICIS', 'Ultrasound'],
    episodeMultiplier: { Laboratory: 1, Radiology: 1, NICIS: 1, Ultrasound: 1 },
    departmentRevenueConfig: { Laboratory: 5500, Radiology: 4000, NICIS: 4000, Ultrasound: 3000 },
    description: 'Comprehensive Female Executive Health Screening Package',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: 'pkg_basic_wellness',
    name: 'Basic Health Screening',
    packageName: 'Basic Health Screening',
    alias: 'BASIC-WELLNESS',
    packagePrice: 8500,
    defaultPrice: 8500,
    mappedHeaders: ['Basic Health Screening', 'Basic Checkup', 'Wellness Basic'],
    departmentConfigs: [
      { department: 'Laboratory', episodesPerPatient: 1, revenueAmount: 3500, isActive: true },
      { department: 'Radiology', episodesPerPatient: 1, revenueAmount: 2500, isActive: true },
      { department: 'Cardiology / ECG', episodesPerPatient: 1, revenueAmount: 2500, isActive: true },
    ],
    departmentMappings: ['Laboratory', 'Radiology', 'Cardiology / ECG'],
    episodeMultiplier: { Laboratory: 1, Radiology: 1, 'Cardiology / ECG': 1 },
    departmentRevenueConfig: { Laboratory: 3500, Radiology: 2500, 'Cardiology / ECG': 2500 },
    description: 'Essential OPD Health Screening Package',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
];

function readDb(): DatabaseSchema {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(data);
      const pkgs = Array.isArray(parsed.packages) && parsed.packages.length > 0 ? parsed.packages : DEFAULT_SEED_PACKAGES;
      return {
        packages: pkgs,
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
    packages: DEFAULT_SEED_PACKAGES,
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
