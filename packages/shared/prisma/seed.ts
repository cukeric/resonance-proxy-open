/**
 * Resonance Proxy — Development Seed
 *
 * Organization: Meridian Healthcare Solutions (fictional)
 * Vendors: Acme Office Supplies, MedTech Partners, LabCore Instruments, CloudInfra Solutions (all fictional)
 *
 * # DEV ONLY — never use these credentials in production
 * Password:  SEED_PASSWORD if set (12+ characters), otherwise a new random one, printed at the end
 * API keys:  rp_test_procurement_key_01 | rp_test_finance_key_01 | rp_test_hr_key_01
 */

import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import { hashApiKey } from '../src/auth/api-key.js';

const prisma = new PrismaClient();

// ---------------------------------------------------------------------------
// CLI flags
// ---------------------------------------------------------------------------

const args = process.argv.slice(2);
const KEEP_EXISTING = args.includes('--keep');

// ---------------------------------------------------------------------------
// Deterministic IDs — test code can reference these directly
// ---------------------------------------------------------------------------

const IDS = {
  org: 'clorg000000meridian00001',

  userAdmin:    'clusr000000admin000001',
  userReviewer: 'clusr000000reviewer001',
  userFinance:  'clusr000000finance0001',

  agentProcurement: 'clagt000000procure0001',
  agentFinance:     'clagt000000finance0001',
  agentHR:          'clagt000000hr000000001',

  batchProcOpen: 'clbtc000000procopen001',
  batchHROpen:   'clbtc000000hropen00001',
  batchReviewed: 'clbtc000000reviewed001',

  aa:  (n: number) => `cldec000000aa${String(n).padStart(8, '0')}`,
  ap:  (n: number) => `cldec000000ap${String(n).padStart(8, '0')}`,
  rj:  (n: number) => `cldec000000rj${String(n).padStart(8, '0')}`,
  pn:  (n: number) => `cldec000000pn${String(n).padStart(8, '0')}`,
  hr:  (n: number) => `cldec000000hr${String(n).padStart(8, '0')}`,

  review: (n: number) => `clrev000000rv${String(n).padStart(8, '0')}`,
  audit:  (n: number) => `claud000000al${String(n).padStart(8, '0')}`,
} as const;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Dev-only HMAC secret for seeding — matches simulator defaults */
const API_KEY_HMAC_SECRET = 'rp_hmac_secret_for_dev_only';

function hashKey(rawKey: string): string {
  return hashApiKey(rawKey, API_KEY_HMAC_SECRET);
}

function offset(base: Date, minutes: number): Date {
  return new Date(base.getTime() + minutes * 60_000);
}

/** One password for the sample users. Never stored in the repository. */
function seedPassword(): string {
  const chosen = process.env['SEED_PASSWORD'];
  if (!chosen) return randomBytes(12).toString('base64url');
  if (chosen.length < 12) throw new Error('SEED_PASSWORD must be at least 12 characters');
  return chosen;
}

async function hashPassword(plain: string): Promise<string> {
  return argon2.hash(plain, { type: argon2.argon2id, memoryCost: 65536, timeCost: 3, parallelism: 4 });
}

// ---------------------------------------------------------------------------
// Main seed
// ---------------------------------------------------------------------------

async function seed(): Promise<void> {
  if (process.env['NODE_ENV'] === 'production') {
    throw new Error('The sample data is for local development. Refusing to run with NODE_ENV=production.');
  }
  const password = seedPassword();

  console.log('Seeding Meridian Healthcare Solutions...\n');

  if (!KEEP_EXISTING) {
    console.log('  Clearing existing data (use --keep to preserve)...');
    await prisma.review.deleteMany();
    await prisma.auditLog.deleteMany();
    await prisma.decision.deleteMany();
    await prisma.batch.deleteMany();
    await prisma.agent.deleteMany();
    await prisma.user.deleteMany();
    await prisma.organization.deleteMany();
  }

  const now = new Date();
  const yesterday = offset(now, -1440);
  const twoHoursAgo = offset(now, -120);

  // ── Organization ────────────────────────────────────────────────────────
  const org = await prisma.organization.upsert({
    where: { id: IDS.org },
    update: {},
    create: { id: IDS.org, name: 'Meridian Healthcare Solutions', batchIntervalMin: 60 },
  });
  console.log(`  Org: ${org.name}`);

  // ── Users ────────────────────────────────────────────────────────────────
  // # DEV ONLY — never use these credentials in production
  const pw = await hashPassword(password);

  const admin = await prisma.user.upsert({
    where: { id: IDS.userAdmin },
    update: { passwordHash: pw },
    create: { id: IDS.userAdmin, email: 'admin@meridian.health', passwordHash: pw,
              name: 'Alex Meridian', role: 'ADMIN', orgId: org.id },
  });
  const reviewer = await prisma.user.upsert({
    where: { id: IDS.userReviewer },
    update: { passwordHash: pw },
    create: { id: IDS.userReviewer, email: 'sarah.chen@meridian.health', passwordHash: pw,
              name: 'Sarah Chen', role: 'REVIEWER', orgId: org.id },
  });
  const finance = await prisma.user.upsert({
    where: { id: IDS.userFinance },
    update: { passwordHash: pw },
    create: { id: IDS.userFinance, email: 'james.okafor@meridian.health', passwordHash: pw,
              name: 'James Okafor', role: 'REVIEWER', orgId: org.id },
  });
  console.log(`  Users: ${admin.email} (ADMIN), ${reviewer.email} (REVIEWER), ${finance.email} (REVIEWER)`);

  // ── Agents ───────────────────────────────────────────────────────────────
  // # DEV ONLY — rp_test_* keys match simulator defaults
  const agentProc = await prisma.agent.upsert({
    where: { id: IDS.agentProcurement },
    update: {},
    create: { id: IDS.agentProcurement, name: 'ProcurementBot', agentType: 'procurement',
              apiKeyHash: hashKey('rp_test_procurement_key_01'), orgId: org.id, isActive: true },
  });
  const agentFin = await prisma.agent.upsert({
    where: { id: IDS.agentFinance },
    update: {},
    create: { id: IDS.agentFinance, name: 'FinanceAgent', agentType: 'finance',
              apiKeyHash: hashKey('rp_test_finance_key_01'), orgId: org.id, isActive: true },
  });
  const agentHR = await prisma.agent.upsert({
    where: { id: IDS.agentHR },
    update: {},
    create: { id: IDS.agentHR, name: 'HRAssistant', agentType: 'hr',
              apiKeyHash: hashKey('rp_test_hr_key_01'), orgId: org.id, isActive: true },
  });
  console.log(`  Agents: ${agentProc.name}, ${agentFin.name}, ${agentHR.name}`);

  // ── Batches ──────────────────────────────────────────────────────────────
  // Reviewed batch from yesterday (closed + reviewed)
  const batchReviewed = await prisma.batch.upsert({
    where: { id: IDS.batchReviewed },
    update: {},
    create: { id: IDS.batchReviewed, orgId: org.id, domain: 'procurement',
              windowStart: yesterday, windowEnd: offset(yesterday, 60),
              status: 'REVIEWED', closedAt: offset(yesterday, 60) },
  });
  // Open procurement batch — 4 pending decisions
  const batchProcOpen = await prisma.batch.upsert({
    where: { id: IDS.batchProcOpen },
    update: {},
    create: { id: IDS.batchProcOpen, orgId: org.id, domain: 'procurement',
              windowStart: offset(now, -30), windowEnd: offset(now, 30), status: 'OPEN' },
  });
  // Open HR batch — 3 pending decisions
  const batchHROpen = await prisma.batch.upsert({
    where: { id: IDS.batchHROpen },
    update: {},
    create: { id: IDS.batchHROpen, orgId: org.id, domain: 'hr',
              windowStart: offset(now, -20), windowEnd: offset(now, 40), status: 'OPEN' },
  });
  console.log(`  Batches: 1 reviewed, 2 open (procurement + hr)`);

  // ── Historical decisions (10 AUTO_APPROVED, 8 APPROVED, 3 REJECTED, 9 DEFERRED) ────
  let decCount = 0;
  const reviews: Array<{ id: string; decisionId: string; userId: string;
                          action: string; note: string | null; createdAt: Date }> = [];

  const REGULATORY_REFS_LOW = ['EU_AI_ACT_ART13'];
  const REGULATORY_REFS_MED = ['EU_AI_ACT_ART14', 'CANADA_AIDA_S12', 'UK_AI_SAFETY_P4'];
  const REGULATORY_REFS_HIGH = ['EU_AI_ACT_ART14', 'NIST_MANAGE_4_1', 'CANADA_AIDA_S12', 'UK_AI_SAFETY_P4', 'AU_AI_ETHICS_P3'];

  // 10 AUTO_APPROVED (low-value procurement, spread over past 24h)
  const autoItems = [
    { item: 'Printer Paper (20 reams)', vendor: 'Acme Office Supplies', amount: 180 },
    { item: 'Surgical Gloves Sterile (case)', vendor: 'MedTech Partners', amount: 420 },
    { item: 'Whiteboard Markers (bulk)', vendor: 'Acme Office Supplies', amount: 95 },
    { item: 'Hand Sanitiser (case of 24)', vendor: 'Acme Office Supplies', amount: 310 },
    { item: 'USB-C Hubs (5-pack)', vendor: 'CloudInfra Solutions', amount: 245 },
    { item: 'Desk Cable Management Kit', vendor: 'Acme Office Supplies', amount: 88 },
    { item: 'Latex Exam Gloves (box 200)', vendor: 'MedTech Partners', amount: 135 },
    { item: 'Post-It Notes Bulk Pack', vendor: 'Acme Office Supplies', amount: 72 },
    { item: 'HDMI Cables 6-pack', vendor: 'CloudInfra Solutions', amount: 190 },
    { item: 'Sterile Swabs (pack of 500)', vendor: 'MedTech Partners', amount: 290 },
  ];
  for (let i = 0; i < autoItems.length; i++) {
    const d = autoItems[i]!;
    const createdAt = offset(yesterday, Math.floor((i / autoItems.length) * 1440));
    await prisma.decision.upsert({
      where: { id: IDS.aa(i + 1) },
      update: {},
      create: {
        id: IDS.aa(i + 1), correlationId: `corr-aa-${String(i + 1).padStart(4, '0')}`,
        agentId: agentProc.id, orgId: org.id, domain: 'procurement',
        priority: 'LOW', riskLevel: 'LOW', financialExposure: d.amount,
        action: 'AUTO_APPROVE', policyRef: 'procurement.low-value-purchase',
        explanation: 'Purchase under $1,000 — auto-approved per policy',
        regulatoryRefs: REGULATORY_REFS_LOW,
        toolName: 'create_purchase_order',
        summary: `${d.item} from ${d.vendor} — $${d.amount}`,
        vendor: d.vendor, status: 'AUTO_APPROVED', batchId: null,
        version: 1, createdAt, resolvedAt: createdAt,
      },
    });
    decCount++;
  }

  // 8 APPROVED (medium-value, in reviewed batch)
  const approvedItems = [
    { item: 'Ergonomic Workstation Kit (10 units)', vendor: 'MedTech Partners', amount: 4200 },
    { item: 'Enterprise SSD Storage Array 4TB', vendor: 'CloudInfra Solutions', amount: 3800 },
    { item: 'Conference Room Webcam System', vendor: 'CloudInfra Solutions', amount: 2900 },
    { item: 'Standing Desk Converter (8 units)', vendor: 'Acme Office Supplies', amount: 1850 },
    { item: 'Network Switch 48-Port', vendor: 'CloudInfra Solutions', amount: 3200 },
    { item: 'Portable Ultrasound Probe Cover (50pk)', vendor: 'MedTech Partners', amount: 2100 },
    { item: 'Laser Printer Colour (2 units)', vendor: 'Acme Office Supplies', amount: 1600 },
    { item: 'UPS Battery Backup 1500VA (4 units)', vendor: 'CloudInfra Solutions', amount: 4700 },
  ];
  for (let i = 0; i < approvedItems.length; i++) {
    const d = approvedItems[i]!;
    const createdAt = offset(yesterday, i * 7);
    const resolvedAt = offset(yesterday, 70 + i * 4);
    await prisma.decision.upsert({
      where: { id: IDS.ap(i + 1) },
      update: {},
      create: {
        id: IDS.ap(i + 1), correlationId: `corr-ap-${String(i + 1).padStart(4, '0')}`,
        agentId: agentProc.id, orgId: org.id, domain: 'procurement',
        priority: 'STANDARD', riskLevel: 'MEDIUM', financialExposure: d.amount,
        action: 'BATCH', policyRef: 'procurement.medium-value-purchase',
        explanation: 'Purchase $1,000–$5,000 — batched for review',
        regulatoryRefs: REGULATORY_REFS_MED,
        toolName: 'create_purchase_order',
        summary: `${d.item} from ${d.vendor} — $${d.amount.toLocaleString()}`,
        vendor: d.vendor, status: 'APPROVED', batchId: batchReviewed.id,
        version: 2, createdAt, resolvedAt,
      },
    });
    reviews.push({
      id: IDS.review(i + 1), decisionId: IDS.ap(i + 1), userId: reviewer.id,
      action: 'APPROVED',
      note: i % 3 === 0 ? 'Verified with department head — within quarterly allocation.' : null,
      createdAt: resolvedAt,
    });
    decCount++;
  }

  // 3 REJECTED (medium-value, in reviewed batch)
  const rejectedItems = [
    { item: 'Surgical Robot Maintenance Contract', vendor: 'MedTech Partners', amount: 2800,
      note: 'Duplicate — same contract renewed last month. Refer to PROC-2026-0441.' },
    { item: 'External Marketing Agency Retainer', vendor: 'Acme Office Supplies', amount: 4500,
      note: 'Exceeds department quarterly budget. Requires VP sign-off first.' },
    { item: 'Catering for Annual Staff Event', vendor: 'Acme Office Supplies', amount: 3100,
      note: 'Vendor not on approved supplier list. Route to procurement manager.' },
  ];
  for (let i = 0; i < rejectedItems.length; i++) {
    const d = rejectedItems[i]!;
    const createdAt = offset(yesterday, 30 + i * 10);
    const resolvedAt = offset(yesterday, 80 + i * 6);
    await prisma.decision.upsert({
      where: { id: IDS.rj(i + 1) },
      update: {},
      create: {
        id: IDS.rj(i + 1), correlationId: `corr-rj-${String(i + 1).padStart(4, '0')}`,
        agentId: agentProc.id, orgId: org.id, domain: 'procurement',
        priority: 'STANDARD', riskLevel: 'MEDIUM', financialExposure: d.amount,
        action: 'BATCH', policyRef: 'procurement.medium-value-purchase',
        explanation: 'Purchase $1,000–$5,000 — batched for review',
        regulatoryRefs: REGULATORY_REFS_MED,
        toolName: 'create_purchase_order',
        summary: `${d.item} from ${d.vendor} — $${d.amount.toLocaleString()}`,
        vendor: d.vendor, status: 'REJECTED', batchId: batchReviewed.id,
        version: 2, createdAt, resolvedAt,
      },
    });
    reviews.push({
      id: IDS.review(9 + i), decisionId: IDS.rj(i + 1), userId: admin.id,
      action: 'REJECTED', note: d.note ?? null, createdAt: resolvedAt,
    });
    decCount++;
  }

  // 4 PENDING procurement decisions in the open batch
  const pendingProc = [
    { item: 'Laptop Docking Station (5-pack)', vendor: 'CloudInfra Solutions', amount: 2500,
      priority: 'STANDARD', risk: 'MEDIUM', action: 'BATCH', refs: REGULATORY_REFS_MED,
      policyRef: 'procurement.medium-value-purchase', explanation: 'Purchase $1,000–$5,000 — batched for review' },
    { item: 'Diagnostic Imaging System DI-500', vendor: 'LabCore Instruments', amount: 87500,
      priority: 'CRITICAL', risk: 'HIGH', action: 'ESCALATE', refs: REGULATORY_REFS_HIGH,
      policyRef: 'procurement.high-value-purchase', explanation: 'Purchase exceeds $5,000 — requires immediate human approval' },
    { item: 'Network Switch 24-Port Managed (2)', vendor: 'CloudInfra Solutions', amount: 3200,
      priority: 'STANDARD', risk: 'MEDIUM', action: 'BATCH', refs: REGULATORY_REFS_MED,
      policyRef: 'procurement.medium-value-purchase', explanation: 'Purchase $1,000–$5,000 — batched for review' },
    { item: 'Patient Monitor Ward C (12 units)', vendor: 'LabCore Instruments', amount: 156000,
      priority: 'CRITICAL', risk: 'HIGH', action: 'ESCALATE', refs: REGULATORY_REFS_HIGH,
      policyRef: 'procurement.high-value-purchase', explanation: 'Purchase exceeds $5,000 — requires immediate human approval' },
  ];
  for (let i = 0; i < pendingProc.length; i++) {
    const d = pendingProc[i]!;
    const createdAt = offset(now, -25 + i * 5);
    await prisma.decision.upsert({
      where: { id: IDS.pn(i + 1) },
      update: {},
      create: {
        id: IDS.pn(i + 1), correlationId: `corr-pn-${String(i + 1).padStart(4, '0')}`,
        agentId: agentProc.id, orgId: org.id, domain: 'procurement',
        priority: d.priority, riskLevel: d.risk, financialExposure: d.amount,
        action: d.action, policyRef: d.policyRef, explanation: d.explanation,
        regulatoryRefs: d.refs,
        toolName: 'create_purchase_order',
        summary: `${d.item} from ${d.vendor} — $${d.amount.toLocaleString()}`,
        vendor: d.vendor, status: 'PENDING', batchId: batchProcOpen.id,
        version: 1, createdAt, resolvedAt: null,
      },
    });
    decCount++;
  }

  // 3 PENDING HR decisions in the open HR batch
  const pendingHR = [
    { emp: 'EMP-10482', field: 'jobTitle', change: 'promotion', newVal: 'Senior Clinical Data Analyst',
      summary: 'Promotion: EMP-10482 to Senior Clinical Data Analyst — effective 2026-04-01' },
    { emp: 'EMP-20917', field: 'department', change: 'transfer', newVal: 'clinical-operations',
      summary: 'Transfer: EMP-20917 from radiology to clinical-operations — ref HR-TRANS-2026-0341' },
    { emp: 'EMP-33561', field: 'salaryGrade', change: 'compensation', newVal: 'G7',
      summary: 'Compensation: EMP-33561 grade G6→G7 — compensation committee ref COMP-2026-Q1' },
  ];
  for (let i = 0; i < pendingHR.length; i++) {
    const d = pendingHR[i]!;
    const createdAt = offset(now, -18 + i * 6);
    await prisma.decision.upsert({
      where: { id: IDS.hr(i + 1) },
      update: {},
      create: {
        id: IDS.hr(i + 1), correlationId: `corr-hr-${String(i + 1).padStart(4, '0')}`,
        agentId: agentHR.id, orgId: org.id, domain: 'hr',
        priority: 'STANDARD', riskLevel: 'MEDIUM', financialExposure: null,
        action: 'BATCH', policyRef: 'hr.employee-record-update',
        explanation: 'Employee record updates batched for review',
        regulatoryRefs: ['EU_AI_ACT_ART14', 'CANADA_AIDA_S12', 'UK_AI_SAFETY_P4', 'AU_AI_ETHICS_P3'],
        toolName: 'update_employee_record',
        summary: d.summary,
        vendor: null, status: 'PENDING', batchId: batchHROpen.id,
        version: 1, createdAt, resolvedAt: null,
      },
    });
    decCount++;
  }

  // Finance escalation (historical — timed out)
  await prisma.decision.upsert({
    where: { id: IDS.pn(10) },
    update: {},
    create: {
      id: IDS.pn(10), correlationId: 'corr-fin-hist-001',
      agentId: agentFin.id, orgId: org.id, domain: 'finance',
      priority: 'CRITICAL', riskLevel: 'HIGH', financialExposure: 45000,
      action: 'ESCALATE', policyRef: 'finance.budget-reallocation',
      explanation: 'Budget reallocation requires human approval',
      regulatoryRefs: REGULATORY_REFS_HIGH,
      toolName: 'reallocate_budget',
      summary: 'Budget reallocation: marketing → clinical-operations — $45,000',
      vendor: null, status: 'APPROVED', batchId: batchReviewed.id,
      version: 2, createdAt: offset(yesterday, 45), resolvedAt: offset(yesterday, 90),
    },
  });
  reviews.push({
    id: IDS.review(15), decisionId: IDS.pn(10), userId: finance.id,
    action: 'APPROVED',
    note: 'Confirmed with CFO. Approved for Q2 reallocation.',
    createdAt: offset(yesterday, 90),
  });
  decCount++;

  console.log(`  Decisions: ${decCount} total (10 auto-approved, 8 approved, 3 rejected, 7 pending, 1 escalated+approved)`);

  // ── Reviews ───────────────────────────────────────────────────────────────
  for (const r of reviews) {
    await prisma.review.upsert({ where: { id: r.id }, update: {}, create: r });
  }
  console.log(`  Reviews: ${reviews.length}`);

  // ── Audit logs ─────────────────────────────────────────────────────────────
  const auditEntries = [
    { id: IDS.audit(1), correlationId: null, eventType: 'agent.connected', actor: agentProc.id,
      details: JSON.stringify({ agentName: 'ProcurementBot', agentType: 'procurement' }),
      createdAt: offset(yesterday, -5) },
    { id: IDS.audit(2), correlationId: null, eventType: 'agent.connected', actor: agentFin.id,
      details: JSON.stringify({ agentName: 'FinanceAgent', agentType: 'finance' }),
      createdAt: offset(now, -35) },
    { id: IDS.audit(3), correlationId: null, eventType: 'agent.connected', actor: agentHR.id,
      details: JSON.stringify({ agentName: 'HRAssistant', agentType: 'hr' }),
      createdAt: offset(now, -20) },
    { id: IDS.audit(4), correlationId: 'corr-aa-0001', eventType: 'decision.created', actor: agentProc.id,
      details: JSON.stringify({ toolName: 'create_purchase_order', action: 'AUTO_APPROVE', financialExposure: 180 }),
      createdAt: yesterday },
    { id: IDS.audit(5), correlationId: null, eventType: 'batch.closed', actor: 'system',
      details: JSON.stringify({ batchId: batchReviewed.id, decisionCount: 12 }),
      createdAt: offset(yesterday, 60) },
    { id: IDS.audit(6), correlationId: 'corr-ap-0001', eventType: 'decision.reviewed', actor: reviewer.id,
      details: JSON.stringify({ reviewAction: 'APPROVED', decisionId: IDS.ap(1) }),
      createdAt: offset(yesterday, 73) },
    { id: IDS.audit(7), correlationId: 'corr-rj-0001', eventType: 'decision.reviewed', actor: admin.id,
      details: JSON.stringify({ reviewAction: 'REJECTED', decisionId: IDS.rj(1),
        note: 'Duplicate — same contract renewed last month.' }),
      createdAt: offset(yesterday, 80) },
    { id: IDS.audit(8), correlationId: null, eventType: 'batch.reviewed', actor: reviewer.id,
      details: JSON.stringify({ batchId: batchReviewed.id, approved: 9, rejected: 3, total: 12 }),
      createdAt: offset(yesterday, 85) },
    { id: IDS.audit(9), correlationId: 'corr-pn-0001', eventType: 'decision.created', actor: agentProc.id,
      details: JSON.stringify({ toolName: 'create_purchase_order', action: 'BATCH', financialExposure: 2500, batchId: batchProcOpen.id }),
      createdAt: offset(now, -25) },
    { id: IDS.audit(10), correlationId: 'corr-pn-0002', eventType: 'decision.created', actor: agentProc.id,
      details: JSON.stringify({ toolName: 'create_purchase_order', action: 'ESCALATE', financialExposure: 87500, priority: 'CRITICAL' }),
      createdAt: offset(now, -20) },
  ];

  for (const entry of auditEntries) {
    await prisma.auditLog.upsert({ where: { id: entry.id }, update: {}, create: entry });
  }
  console.log(`  Audit logs: ${auditEntries.length}`);

  console.log('\n✓ Seed complete — Meridian Healthcare Solutions ready.\n');
  console.log('  Sample logins (local development only):');
  console.log('    admin@meridian.health        (ADMIN)');
  console.log('    sarah.chen@meridian.health   (REVIEWER — procurement)');
  console.log('    james.okafor@meridian.health (REVIEWER — finance)');
  console.log(`    Password for all three: ${password}`);
}

seed()
  .catch((err: unknown) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
