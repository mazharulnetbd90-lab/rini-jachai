import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import {fileURLToPath} from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '.data');
const DB_FILE = path.join(DATA_DIR, 'branches.json');

interface BranchInfo {
  orgName: string;
  branchName: string;
  branchCode: string;
  managerName: string;
  orgLogo?: string;
  updatedAt: string;
}

interface CustomFieldDef {
  id: string;
  label: string;
  type: 'text' | 'number' | 'yesno' | 'date';
  enabled: boolean;
  createdAt: string;
}

interface SamityEntry {
  id: string;
  name: string;
  code: string;
  createdAt: string;
}

interface OfficerEntry {
  id: string;
  name: string;
  pin: string;
  createdAt: string;
}

interface FieldSettings {
  disabledStandardFields: string[];
  customFields: CustomFieldDef[];
  samities?: SamityEntry[];
  officers?: OfficerEntry[];
}

interface LoanVisitRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  approved: boolean;
  deleted?: boolean;
  orgName: string;
  branchName: string;
  date: string;
  officerNamePin: string;
  samityName: string;
  samityCode: string;
  clientName: string;
  clientCode: string;
  clientMobile?: string;
  husbandOrFatherName: string;
  husbandMobile?: string;
  guardianType?: '' | 'স্বামী' | 'অন্যান্য';
  guardianName?: string;
  isLocal: '' | 'হ্যাঁ' | 'না';
  rentAmount: string;
  hasElectricityBill: '' | 'হ্যাঁ' | 'না';
  electricityBillOwnerName: string;
  electricityBillRelation: string;
  loanDemand: string;
  childrenSon: string;
  childrenDaughter: string;
  marriedChildrenSon: string;
  marriedChildrenDaughter: string;
  studyingChildrenSon: string;
  studyingChildrenDaughter: string;
  professionCategory: '' | 'বাংলাদেশ' | 'প্রবাসী';
  bdProfession: string;
  hasTradeLicense: '' | 'হ্যাঁ' | 'না';
  hasAgreement: '' | 'হ্যাঁ' | 'না';
  hasPaySlip: '' | 'হ্যাঁ' | 'না';
  hasBankStatement: '' | 'হ্যাঁ' | 'না';
  incomePeriod: 'দৈনিক' | 'মাসিক';
  incomeAmount: string;
  projectName: string;
  hasAqama: '' | 'হ্যাঁ' | 'না';
  hasPassport: '' | 'হ্যাঁ' | 'না';
  expatMonthlyIncome: string;
  hasBkashStatement: '' | 'হ্যাঁ' | 'না';
  clientBankAccount: string;
  husbandBankAccount: string;
  guarantor1Name: string;
  guarantor1Mobile: string;
  guarantor1Profession: string;
  guarantor1Relation: string;
  guarantor1BankAccount: string;
  guarantor2Name: string;
  guarantor2Mobile: string;
  guarantor2Profession: string;
  guarantor2Relation: string;
  guarantor2BankAccount: string;
  relativeHasLoan: '' | 'হ্যাঁ' | 'না';
  relativeName: string;
  relativeLoanAmount: string;
  relativeRelation: string;
  customValues: Record<string, string>;
}

interface BranchPayload {
  key: string;
  branchInfo: BranchInfo;
  fieldSettings: FieldSettings;
  visits: LoanVisitRecord[];
  updatedAt: string;
}

type DatabaseShape = Record<string, BranchPayload>;

function makeBranchKey(orgName: string, branchCode: string): string {
  return `${orgName.trim().toLowerCase()}::${branchCode.trim().toLowerCase()}`;
}

function ensureDb(): DatabaseShape {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({}, null, 2), 'utf-8');
    return {};
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as DatabaseShape;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveDb(db: DatabaseShape): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

function mergeVisits(existing: LoanVisitRecord[], incoming: LoanVisitRecord[]): LoanVisitRecord[] {
  const map = new Map<string, LoanVisitRecord>();
  for (const item of existing) {
    if (item && item.id) {
      map.set(item.id, item);
    }
  }
  for (const item of incoming) {
    if (!item || !item.id) continue;
    const prev = map.get(item.id);
    if (!prev) {
      map.set(item.id, item);
    } else {
      const prevTime = Date.parse(prev.updatedAt || prev.createdAt || '0') || 0;
      const nextTime = Date.parse(item.updatedAt || item.createdAt || '0') || 0;
      if (nextTime >= prevTime) {
        map.set(item.id, item);
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => {
    const tA = Date.parse(a.createdAt || '0') || 0;
    const tB = Date.parse(b.createdAt || '0') || 0;
    return tB - tA;
  });
}

function computeBuildVersion(): string {
  const distIndex = path.resolve(__dirname, 'dist', 'index.html');
  try {
    if (fs.existsSync(distIndex)) {
      const stat = fs.statSync(distIndex);
      return `${stat.size}-${Math.round(stat.mtimeMs)}`;
    }
  } catch {
    // fallback to process start timestamp
  }
  return String(SERVER_BOOT_ID);
}

const SERVER_BOOT_ID = Date.now();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({limit: '10mb'}));

  app.get('/api/health', (_req, res) => {
    res.json({ok: true});
  });

  app.get('/api/version', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.json({version: computeBuildVersion()});
  });

  app.get('/api/branch', (req, res) => {
    const org = typeof req.query.org === 'string' ? req.query.org.trim() : '';
    const code = typeof req.query.code === 'string' ? req.query.code.trim() : '';
    if (!org || !code) {
      res.status(400).json({error: 'সংস্থার নাম ও শাখা কোড প্রয়োজন।'});
      return;
    }
    const key = makeBranchKey(org, code);
    const db = ensureDb();
    const record = db[key] || null;
    res.json({found: Boolean(record), key, data: record});
  });

  app.post('/api/branch/sync', (req, res) => {
    const body = req.body as Partial<BranchPayload> | undefined;
    if (!body || !body.branchInfo) {
      res.status(400).json({error: 'সঠিক শাখার তথ্য প্রদান করুন।'});
      return;
    }
    const org = (body.branchInfo.orgName || '').trim();
    const code = (body.branchInfo.branchCode || '').trim();
    if (!org || !code) {
      res.status(400).json({error: 'সংস্থার নাম ও শাখা কোড প্রয়োজন।'});
      return;
    }

    const key = makeBranchKey(org, code);
    const db = ensureDb();
    const existing = db[key];
    const now = new Date().toISOString();

    const mergedVisits = mergeVisits(
      existing ? existing.visits : [],
      Array.isArray(body.visits) ? body.visits : []
    );

    const existingSettings: FieldSettings = existing?.fieldSettings || {
      disabledStandardFields: [],
      customFields: [],
      samities: [],
      officers: [],
    };
    const incomingSettings: FieldSettings = body.fieldSettings || existingSettings;

    const merged: BranchPayload = {
      key,
      branchInfo: {
        orgName: body.branchInfo.orgName || existing?.branchInfo.orgName || org,
        branchName: body.branchInfo.branchName || existing?.branchInfo.branchName || '',
        branchCode: body.branchInfo.branchCode || existing?.branchInfo.branchCode || code,
        managerName: body.branchInfo.managerName || existing?.branchInfo.managerName || '',
        orgLogo:
          body.branchInfo.orgLogo !== undefined
            ? body.branchInfo.orgLogo
            : existing?.branchInfo.orgLogo,
        updatedAt: now,
      },
      fieldSettings: {
        disabledStandardFields: Array.isArray(incomingSettings.disabledStandardFields)
          ? incomingSettings.disabledStandardFields
          : existingSettings.disabledStandardFields,
        customFields: Array.isArray(incomingSettings.customFields)
          ? incomingSettings.customFields
          : existingSettings.customFields,
        samities: Array.isArray(incomingSettings.samities)
          ? incomingSettings.samities
          : existingSettings.samities || [],
        officers: Array.isArray(incomingSettings.officers)
          ? incomingSettings.officers
          : existingSettings.officers || [],
      },
      visits: mergedVisits,
      updatedAt: now,
    };

    db[key] = merged;
    saveDb(db);
    res.json({ok: true, key, data: merged});
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          const base = path.basename(filePath);
          if (
            base === 'index.html' ||
            base === 'sw.js' ||
            base === 'registerSW.js' ||
            base === 'manifest.webmanifest'
          ) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    process.env.DISABLE_HMR = 'true';
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) {
  return url;
}
export class ErrorOverlay extends HTMLElement {}
`);
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
