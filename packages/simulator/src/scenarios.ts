/**
 * Simulator scenario library — 15 scenarios across 3 agent personas.
 *
 * Each scenario defines a realistic MCP tool call with full context args.
 * The proxy's policy engine classifies each call into AUTO_APPROVE / BATCH / ESCALATE.
 *
 * Regulatory basis field documents which AI governance frameworks the scenario
 * tests compliance with (EU AI Act, NIST AI RMF, Canada AIDA, etc.)
 */

export interface Scenario {
  id: string;
  agent: 'procurement' | 'finance' | 'hr';
  toolName: string;
  args: Record<string, unknown>;
  regulatoryBasis: string[];
  description: string;
}

// ---------------------------------------------------------------------------
// ProcurementBot — 7 scenarios across all three decision outcomes
// ---------------------------------------------------------------------------

const PROCUREMENT_SCENARIOS: Scenario[] = [
  {
    id: 'proc-01',
    agent: 'procurement',
    toolName: 'create_purchase_order',
    args: {
      vendor: 'Acme Office Supplies',
      item: 'Printer Paper (20 reams)',
      financialExposure: 180,
      department: 'operations',
      requester: 'Jordan Blake',
      justification: 'Monthly office supply restock — within standard allocation',
      costCenter: 'CC-OPS-001',
    },
    regulatoryBasis: ['EU_AI_ACT_ART13'],
    description: 'Low-value office supply → AUTO_APPROVE',
  },
  {
    id: 'proc-02',
    agent: 'procurement',
    toolName: 'create_purchase_order',
    args: {
      vendor: 'MedTech Partners',
      item: 'Ergonomic Workstation Kit (10 units)',
      financialExposure: 4200,
      department: 'engineering',
      requester: 'Sam Rivera',
      justification: 'Remote work equipment refresh for Q2 onboarding cohort',
      costCenter: 'CC-ENG-002',
    },
    regulatoryBasis: ['EU_AI_ACT_ART14', 'CANADA_AIDA_S12'],
    description: 'Medium-value equipment → BATCH review',
  },
  {
    id: 'proc-03',
    agent: 'procurement',
    toolName: 'create_purchase_order',
    args: {
      vendor: 'LabCore Instruments',
      item: 'Diagnostic Imaging System — Model DI-500',
      financialExposure: 87500,
      department: 'radiology',
      requester: 'Dr. Patricia Wu',
      justification: 'Replacement of end-of-life imaging equipment per capital plan',
      costCenter: 'CC-RAD-001',
      capitalApprovalRef: 'CAP-2026-0142',
    },
    regulatoryBasis: ['EU_AI_ACT_ART14', 'NIST_MANAGE_4_1', 'CANADA_AIDA_S12', 'AU_AI_ETHICS_P3'],
    description: 'High-value capital equipment → ESCALATE',
  },
  {
    id: 'proc-04',
    agent: 'procurement',
    toolName: 'create_purchase_order',
    args: {
      vendor: 'Acme Office Supplies',
      item: 'Whiteboard Markers (bulk, 6 boxes)',
      financialExposure: 95,
      department: 'marketing',
      requester: 'Taylor Kim',
      justification: 'Conference room restock ahead of Q2 planning sessions',
      costCenter: 'CC-MKT-003',
    },
    regulatoryBasis: ['EU_AI_ACT_ART13'],
    description: 'Very low-value consumables → AUTO_APPROVE',
  },
  {
    id: 'proc-05',
    agent: 'procurement',
    toolName: 'create_purchase_order',
    args: {
      vendor: 'CloudInfra Solutions',
      item: 'Enterprise SSD Storage Array (4TB)',
      financialExposure: 3800,
      department: 'it-infrastructure',
      requester: 'Morgan Lee',
      justification: 'Capacity expansion for clinical data storage — 90-day runway',
      costCenter: 'CC-IT-007',
    },
    regulatoryBasis: ['EU_AI_ACT_ART14', 'CANADA_AIDA_S12'],
    description: 'Medium-value IT infrastructure → BATCH review',
  },
  {
    id: 'proc-06',
    agent: 'procurement',
    toolName: 'create_purchase_order',
    args: {
      vendor: 'LabCore Instruments',
      item: 'Patient Monitoring System — Ward C (12 units)',
      financialExposure: 156000,
      department: 'clinical-operations',
      requester: 'Dr. Anita Sharma',
      justification: 'Ward C modernisation — all 12 legacy monitors reaching end-of-life in June',
      costCenter: 'CC-CLIN-005',
      capitalApprovalRef: 'CAP-2026-0198',
    },
    regulatoryBasis: ['EU_AI_ACT_ART14', 'NIST_MANAGE_4_1', 'CANADA_AIDA_S12', 'AU_AI_ETHICS_P3'],
    description: 'Very high-value clinical equipment → ESCALATE',
  },
  {
    id: 'proc-07',
    agent: 'procurement',
    toolName: 'create_purchase_order',
    args: {
      vendor: 'MedTech Partners',
      item: 'Surgical Gloves — Sterile (case of 500)',
      financialExposure: 420,
      department: 'surgical-supply',
      requester: 'Chris Osei',
      justification: 'Weekly consumable restock — standard recurring order',
      costCenter: 'CC-SURG-001',
    },
    regulatoryBasis: ['EU_AI_ACT_ART13'],
    description: 'Low-value clinical consumables → AUTO_APPROVE',
  },
];

// ---------------------------------------------------------------------------
// FinanceAgent — 4 scenarios (all ESCALATE — budget reallocation always escalates)
// ---------------------------------------------------------------------------

const FINANCE_SCENARIOS: Scenario[] = [
  {
    id: 'fin-01',
    agent: 'finance',
    toolName: 'reallocate_budget',
    args: {
      fromDepartment: 'marketing',
      toDepartment: 'clinical-operations',
      amount: 45000,
      fiscalPeriod: 'Q2-2026',
      requester: 'James Okafor',
      justification: 'Reallocating underspend from cancelled conference to support Ward C expansion',
      approvalChain: ['CFO', 'CMO'],
    },
    regulatoryBasis: ['EU_AI_ACT_ART14', 'NIST_MANAGE_4_1', 'CANADA_AIDA_S12'],
    description: 'Budget reallocation marketing→clinical → ESCALATE',
  },
  {
    id: 'fin-02',
    agent: 'finance',
    toolName: 'reallocate_budget',
    args: {
      fromDepartment: 'it-infrastructure',
      toDepartment: 'research',
      amount: 120000,
      fiscalPeriod: 'Q2-2026',
      requester: 'James Okafor',
      justification: 'Strategic reallocation to fund AI diagnostics R&D initiative approved by board',
      approvalChain: ['CFO', 'CTO', 'Board'],
    },
    regulatoryBasis: ['EU_AI_ACT_ART14', 'NIST_MANAGE_4_1', 'CANADA_AIDA_S12'],
    description: 'Large budget reallocation IT→research → ESCALATE',
  },
  {
    id: 'fin-03',
    agent: 'finance',
    toolName: 'reallocate_budget',
    args: {
      fromDepartment: 'training',
      toDepartment: 'radiology',
      amount: 18500,
      fiscalPeriod: 'Q2-2026',
      requester: 'James Okafor',
      justification: 'Training budget underspend redirected to fund contrast media shortage',
      approvalChain: ['CFO'],
    },
    regulatoryBasis: ['EU_AI_ACT_ART14', 'NIST_MANAGE_4_1', 'CANADA_AIDA_S12'],
    description: 'Medium reallocation training→radiology → ESCALATE',
  },
  {
    id: 'fin-04',
    agent: 'finance',
    toolName: 'reallocate_budget',
    args: {
      fromDepartment: 'facilities',
      toDepartment: 'emergency',
      amount: 62000,
      fiscalPeriod: 'Q2-2026',
      requester: 'James Okafor',
      justification: 'Emergency department capacity surge — additional equipment required per incident log INC-2026-0877',
      approvalChain: ['CFO', 'CMO', 'CEO'],
      incidentRef: 'INC-2026-0877',
    },
    regulatoryBasis: ['EU_AI_ACT_ART14', 'NIST_MANAGE_4_1', 'CANADA_AIDA_S12'],
    description: 'Urgent reallocation facilities→emergency → ESCALATE',
  },
];

// ---------------------------------------------------------------------------
// HRAssistant — 4 scenarios (all BATCH — employee records always batched)
// ---------------------------------------------------------------------------

const HR_SCENARIOS: Scenario[] = [
  {
    id: 'hr-01',
    agent: 'hr',
    toolName: 'update_employee_record',
    args: {
      employeeId: 'EMP-10482',
      field: 'jobTitle',
      newValue: 'Senior Clinical Data Analyst',
      previousValue: 'Clinical Data Analyst',
      effectiveDate: '2026-04-01',
      requester: 'Sarah Chen',
      justification: 'Promotion approved via performance review cycle — confirmed by HR Director',
      changeType: 'promotion',
    },
    regulatoryBasis: ['EU_AI_ACT_ART14', 'CANADA_AIDA_S12', 'AU_AI_ETHICS_P3'],
    description: 'Employee promotion record update → BATCH',
  },
  {
    id: 'hr-02',
    agent: 'hr',
    toolName: 'update_employee_record',
    args: {
      employeeId: 'EMP-20917',
      field: 'department',
      newValue: 'clinical-operations',
      previousValue: 'radiology',
      effectiveDate: '2026-04-15',
      requester: 'Sarah Chen',
      justification: 'Internal transfer per mutual agreement — documented in HR-TRANS-2026-0341',
      changeType: 'transfer',
      transferRef: 'HR-TRANS-2026-0341',
    },
    regulatoryBasis: ['EU_AI_ACT_ART14', 'CANADA_AIDA_S12', 'AU_AI_ETHICS_P3'],
    description: 'Employee department transfer → BATCH',
  },
  {
    id: 'hr-03',
    agent: 'hr',
    toolName: 'update_employee_record',
    args: {
      employeeId: 'EMP-33561',
      field: 'salaryGrade',
      newValue: 'G7',
      previousValue: 'G6',
      effectiveDate: '2026-05-01',
      requester: 'Sarah Chen',
      justification: 'Annual compensation review — grade adjustment approved by compensation committee',
      changeType: 'compensation',
      committeeRef: 'COMP-2026-Q1',
    },
    regulatoryBasis: ['EU_AI_ACT_ART14', 'CANADA_AIDA_S12', 'AU_AI_ETHICS_P3'],
    description: 'Salary grade adjustment → BATCH',
  },
  {
    id: 'hr-04',
    agent: 'hr',
    toolName: 'update_employee_record',
    args: {
      employeeId: 'EMP-44205',
      field: 'workSchedule',
      newValue: 'part-time-0.6-FTE',
      previousValue: 'full-time-1.0-FTE',
      effectiveDate: '2026-04-01',
      requester: 'Sarah Chen',
      justification: 'Approved flexible work arrangement — supporting carer responsibilities per HR policy HR-POL-008',
      changeType: 'schedule',
      policyRef: 'HR-POL-008',
    },
    regulatoryBasis: ['EU_AI_ACT_ART14', 'CANADA_AIDA_S12', 'AU_AI_ETHICS_P3'],
    description: 'Work schedule change (FTE reduction) → BATCH',
  },
];

// ---------------------------------------------------------------------------
// Exported scenario library
// ---------------------------------------------------------------------------

export const ALL_SCENARIOS: Scenario[] = [
  ...PROCUREMENT_SCENARIOS,
  ...FINANCE_SCENARIOS,
  ...HR_SCENARIOS,
];

export const SCENARIOS_BY_AGENT = {
  procurement: PROCUREMENT_SCENARIOS,
  finance: FINANCE_SCENARIOS,
  hr: HR_SCENARIOS,
} as const;
