import {
  COMMON_AMENITIES,
  DEFAULT_LEAD_SCORING_WEIGHTS,
  DEFAULT_PRIORITY_THRESHOLDS,
  DEFAULT_STAGE_PROBABILITIES,
  EXPENSE_CATEGORIES,
  FACING_DIRECTIONS,
  FOLLOW_UP_TYPES,
  FURNISHING_STATUSES,
  LEAD_SOURCES,
  LOST_REASONS,
  PAYMENT_METHODS,
  PROPERTY_IMAGE_FALLBACKS,
} from '@/config/constants';
import { BRANDING } from '@/config/branding';
import { db } from '@/database/db';
import { calculateLeadScore } from '@/services/business/calculations';
import type {
  ActivityLog,
  Agent,
  ApplicationSettings,
  Booking,
  Branch,
  BusinessProfile,
  CancellationRequest,
  Commission,
  Customer,
  DocumentRecord,
  Employee,
  Expense,
  FollowUp,
  Installment,
  Lead,
  LeadInteraction,
  LeadStage,
  MarketingCampaign,
  NotificationItem,
  NumberSequence,
  Payment,
  ProjectBlock,
  Property,
  PropertyCategory,
  PropertyOwner,
  PropertyProject,
  PropertyStatus,
  PropertyType,
  Quotation,
  Refund,
  RentalTransaction,
  Reservation,
  RoleName,
  SalesTarget,
  SiteVisit,
  Task,
  Team,
  User,
} from '@/types/models';
import { addDays, subDays, format } from 'date-fns';
import { allocateInstallments, percentOfPaise, rupeesToPaise } from '@/utils/money';

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261221);
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)];
const randInt = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min;
const isoDate = (d: Date) => format(d, 'yyyy-MM-dd');
const isoTs = (d: Date) => d.toISOString();
const pad = (n: number, len = 4) => String(n).padStart(len, '0');

const FIRST_NAMES = [
  'Karthik', 'Priya', 'Senthil', 'Anitha', 'Arjun', 'Divya', 'Vignesh', 'Meenakshi',
  'Saravanan', 'Kavitha', 'Murugan', 'Revathi', 'Dinesh', 'Lakshmi', 'Balaji', 'Deepa',
  'Ramesh', 'Nithya', 'Prakash', 'Sangeetha', 'Gokul', 'Janani', 'Harish', 'Sharmila',
  'Suresh', 'Padma', 'Manoj', 'Bhavani', 'Rajesh', 'Aishwarya', 'Kavin', 'Keerthana',
  'Naveen', 'Gayathri', 'Ashwin', 'Swathi', 'Vinoth', 'Lavanya', 'Mohan', 'Suganya',
];

const LAST_NAMES = [
  'Subramanian', 'Krishnan', 'Natarajan', 'Sundaram', 'Venkatesh', 'Rajan', 'Pillai',
  'Selvam', 'Muthu', 'Murugesan', 'Gopal', 'Narayanan', 'Iyer', 'Balasubramanian',
  'Perumal', 'Shanmugam', 'Sivakumar', 'Thiagarajan', 'Palanisamy', 'Chandrasekar',
];

const AREAS_BY_CITY: Record<string, string[]> = {
  Salem: ['Fairlands', 'Hasthampatti', 'Alagapuram', 'Kondalampatti', 'Suramangalam', 'Yercaud Main Rd'],
  Erode: ['Perundurai Rd', 'Thindal', 'Brough Rd', 'Sampath Nagar', 'Bhavani Rd', 'Veerappanchatram'],
  Coimbatore: ['Saravanampatti', 'Race Course', 'Peelamedu', 'RS Puram', 'Vadavalli', 'Avinashi Rd'],
  Tiruppur: ['Avinashi', 'Kangeyam Rd', 'Palladam Rd', 'PN Road'],
  Namakkal: ['Mohanur Rd', 'Trichy Rd', 'Thuraiyur Rd'],
  Karur: ['Kovai Rd', 'Sengunthapuram', 'Thanthonimalai'],
  Chennai: ['OMR Sholinganallur', 'Velachery', 'Porur', 'Anna Nagar'],
  Trichy: ['Thillai Nagar', 'Srirangam', 'Woraiyur'],
  Madurai: ['KK Nagar', 'Anna Nagar', 'Mattuthavani'],
  Hosur: ['Bagalur Rd', 'SIPCOT Phase II', 'Mathigiri'],
};

const CITY_DISTRICTS: Record<string, string> = {
  Salem: 'Salem',
  Erode: 'Erode',
  Coimbatore: 'Coimbatore',
  Tiruppur: 'Tiruppur',
  Namakkal: 'Namakkal',
  Karur: 'Karur',
  Chennai: 'Chennai',
  Trichy: 'Tiruchirappalli',
  Madurai: 'Madurai',
  Hosur: 'Krishnagiri',
};

function fakeName(idx: number) {
  return `${FIRST_NAMES[idx % FIRST_NAMES.length]} ${LAST_NAMES[(idx * 7 + 3) % LAST_NAMES.length]}`;
}

function fakePhone(idx: number) {
  const num = 9000000000 + ((idx * 13759 + 42117) % 899999999);
  return String(num);
}

export async function ensureDatabaseSeeded(): Promise<void> {
  const branchCount = await db.branches.count();
  if (branchCount > 0) return;
  await seedDemoDatabase();
}

export async function seedDemoDatabase(): Promise<void> {
  const now = new Date();
  const year = now.getFullYear();

  const businessProfile: BusinessProfile = {
    id: 'default',
    businessName: 'LEO Real Estate Property & Lead Management CRM',
    logoUrl: BRANDING.logoUrl,
    address: 'No. 42, Five Roads Commercial Tower, Omalur Main Road',
    city: 'Salem',
    state: 'Tamil Nadu',
    pincode: '636004',
    phone: '+91 427 400 0199',
    email: 'info@legendaryone.in',
    website: BRANDING.websiteUrl,
    gstinRef: '33AAACL0000A1Z5 (Demo)',
    reraRef: 'TN/RERA/DEMO/2026/001',
    businessType: 'Real Estate Developer & Advisory',
    authorizedSignatory: 'Arun Prakash — Managing Director',
    receiptFooter: 'This is a computer-generated demonstration receipt. Not a legal tax invoice.',
    quotationTerms:
      '1. Quotation validity is 15 days from issue date.\n2. Government registration, stamp duty, and statutory charges are indicative estimates.\n3. Availability of property unit is subject to confirmation at the time of booking.',
    updatedAt: isoTs(now),
  };

  const settings: ApplicationSettings = {
    id: 'default',
    groundToSqft: 2400,
    reservationValidityDays: 7,
    bookingApprovalRequired: true,
    defaultBookingAmountPaise: rupeesToPaise(200000),
    defaultTaxPct: 5,
    defaultBrokeragePct: 2,
    cancellationChargePct: 10,
    documentExpiryReminderDays: 30,
    currencyCode: 'INR',
    dateFormat: 'dd MMM yyyy',
    financialYearStartMonth: 4,
    leadScoringWeights: { ...DEFAULT_LEAD_SCORING_WEIGHTS },
    priorityThresholds: { ...DEFAULT_PRIORITY_THRESHOLDS },
    stageProbabilities: { ...DEFAULT_STAGE_PROBABILITIES },
    notificationPrefs: {
      followUps: true,
      siteVisits: true,
      payments: true,
      tasks: true,
      reservations: true,
      documents: true,
    },
    updatedAt: isoTs(now),
  };

  const branches: Branch[] = [
    {
      id: 'br-salem',
      code: 'SLM',
      name: 'Salem Head Office',
      address: 'No. 42, Five Roads Commercial Tower, Omalur Main Road',
      city: 'Salem',
      phone: '0427-4000101',
      email: 'salem@leocrm.demo',
      managerId: 'emp-002',
      status: 'Active',
      createdAt: isoTs(subDays(now, 360)),
      updatedAt: isoTs(now),
      createdBy: 'emp-001',
      updatedBy: 'emp-001',
    },
    {
      id: 'br-cbe',
      code: 'CBE',
      name: 'Coimbatore Regional Branch',
      address: 'No. 18, Race Course Business Suites',
      city: 'Coimbatore',
      phone: '0422-4000202',
      email: 'coimbatore@leocrm.demo',
      managerId: 'emp-003',
      status: 'Active',
      createdAt: isoTs(subDays(now, 320)),
      updatedAt: isoTs(now),
      createdBy: 'emp-001',
      updatedBy: 'emp-001',
    },
    {
      id: 'br-erd',
      code: 'ERD',
      name: 'Erode Sales Hub',
      address: 'No. 91, Perundurai Road Plaza',
      city: 'Erode',
      phone: '0424-4000303',
      email: 'erode@leocrm.demo',
      managerId: 'emp-004',
      status: 'Active',
      createdAt: isoTs(subDays(now, 280)),
      updatedAt: isoTs(now),
      createdBy: 'emp-001',
      updatedBy: 'emp-001',
    },
  ];

  const empConfigs: Array<{ id: string; name: string; role: RoleName; dept: string; branch: string; targetLakh: number }> = [
    { id: 'emp-001', name: 'Arun Prakash', role: 'super_admin', dept: 'Executive', branch: 'br-salem', targetLakh: 250 },
    { id: 'emp-002', name: 'Meera Sundaram', role: 'business_owner', dept: 'Leadership', branch: 'br-salem', targetLakh: 200 },
    { id: 'emp-003', name: 'Senthil Kumar', role: 'branch_manager', dept: 'Operations', branch: 'br-cbe', targetLakh: 180 },
    { id: 'emp-004', name: 'Kavitha Rajan', role: 'branch_manager', dept: 'Operations', branch: 'br-erd', targetLakh: 140 },
    { id: 'emp-005', name: 'Vignesh Balaji', role: 'sales_manager', dept: 'Sales', branch: 'br-salem', targetLakh: 150 },
    { id: 'emp-006', name: 'Priya Dharshini', role: 'sales_executive', dept: 'Sales', branch: 'br-salem', targetLakh: 75 },
    { id: 'emp-007', name: 'Karthik Natarajan', role: 'sales_executive', dept: 'Sales', branch: 'br-cbe', targetLakh: 85 },
    { id: 'emp-008', name: 'Divya Krishnan', role: 'sales_executive', dept: 'Sales', branch: 'br-cbe', targetLakh: 70 },
    { id: 'emp-009', name: 'Ramesh Selvam', role: 'sales_executive', dept: 'Sales', branch: 'br-erd', targetLakh: 65 },
    { id: 'emp-010', name: 'Nithya Perumal', role: 'sales_executive', dept: 'Sales', branch: 'br-salem', targetLakh: 60 },
    { id: 'emp-011', name: 'Sangeetha Gopal', role: 'telecalling_executive', dept: 'Inside Sales', branch: 'br-salem', targetLakh: 25 },
    { id: 'emp-012', name: 'Dinesh Murugan', role: 'site_visit_coordinator', dept: 'Field Ops', branch: 'br-cbe', targetLakh: 0 },
    { id: 'emp-013', name: 'Lakshmi Narayanan', role: 'accountant', dept: 'Finance', branch: 'br-salem', targetLakh: 0 },
    { id: 'emp-014', name: 'Harish Venkatesh', role: 'marketing_manager', dept: 'Marketing', branch: 'br-salem', targetLakh: 0 },
    { id: 'emp-015', name: 'Anitha Sivakumar', role: 'documentation_executive', dept: 'Legal & Docs', branch: 'br-salem', targetLakh: 0 },
  ];

  const employees: Employee[] = empConfigs.map((cfg, i) => ({
    id: cfg.id,
    employeeCode: `EMP-${pad(i + 1, 3)}`,
    name: cfg.name,
    role: cfg.role,
    department: cfg.dept,
    branchId: cfg.branch,
    teamId: cfg.branch === 'br-cbe' ? 'team-2' : cfg.branch === 'br-erd' ? 'team-3' : 'team-1',
    phone: fakePhone(100 + i),
    email: `${cfg.name.toLowerCase().replace(/\s+/g, '.')}@leocrm.demo`,
    joiningDate: isoDate(subDays(now, 180 + i * 35)),
    territory: cfg.branch === 'br-cbe' ? 'Coimbatore & Tiruppur' : cfg.branch === 'br-erd' ? 'Erode & Karur' : 'Salem & Namakkal',
    monthlySalesTargetPaise: rupeesToPaise(cfg.targetLakh * 100000),
    monthlyLeadTarget: cfg.role.includes('sales') ? 25 : 0,
    monthlyVisitTarget: cfg.role.includes('sales') || cfg.role === 'site_visit_coordinator' ? 12 : 0,
    status: 'Active',
    createdAt: isoTs(subDays(now, 300)),
    updatedAt: isoTs(now),
    createdBy: 'emp-001',
    updatedBy: 'emp-001',
  }));

  const users: User[] = employees.map((e) => ({
    id: e.id,
    employeeId: e.id,
    name: e.name,
    email: e.email,
    phone: e.phone,
    role: e.role,
    department: e.department,
    designation: e.role.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    avatarInitials: e.name.split(' ').map((n) => n[0]).join('').slice(0, 2),
    branchId: e.branchId,
    status: 'Active',
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
    createdBy: 'emp-001',
    updatedBy: 'emp-001',
  }));

  const salesExecIds = ['emp-005', 'emp-006', 'emp-007', 'emp-008', 'emp-009', 'emp-010'];

  const teams: Team[] = [
    {
      id: 'team-1',
      name: 'Salem Residential Force',
      leaderId: 'emp-005',
      memberIds: ['emp-005', 'emp-006', 'emp-010', 'emp-011'],
      branchId: 'br-salem',
      territory: 'Salem & Namakkal',
      projectIds: ['prj-1', 'prj-2', 'prj-7'],
      monthlyTargetPaise: rupeesToPaise(30000000),
      status: 'Active',
      createdAt: isoTs(subDays(now, 240)),
      updatedAt: isoTs(now),
      createdBy: 'emp-001',
      updatedBy: 'emp-001',
    },
    {
      id: 'team-2',
      name: 'Coimbatore Luxury & Villas',
      leaderId: 'emp-003',
      memberIds: ['emp-003', 'emp-007', 'emp-008', 'emp-012'],
      branchId: 'br-cbe',
      territory: 'Coimbatore & Tiruppur',
      projectIds: ['prj-3', 'prj-4', 'prj-6'],
      monthlyTargetPaise: rupeesToPaise(35000000),
      status: 'Active',
      createdAt: isoTs(subDays(now, 220)),
      updatedAt: isoTs(now),
      createdBy: 'emp-001',
      updatedBy: 'emp-001',
    },
    {
      id: 'team-3',
      name: 'Erode Plots & Commercial',
      leaderId: 'emp-004',
      memberIds: ['emp-004', 'emp-009'],
      branchId: 'br-erd',
      territory: 'Erode & Karur',
      projectIds: ['prj-5', 'prj-8'],
      monthlyTargetPaise: rupeesToPaise(20000000),
      status: 'Active',
      createdAt: isoTs(subDays(now, 200)),
      updatedAt: isoTs(now),
      createdBy: 'emp-001',
      updatedBy: 'emp-001',
    },
    {
      id: 'team-4',
      name: 'Channel Partner Alliance',
      leaderId: 'emp-005',
      memberIds: ['emp-005', 'emp-007', 'emp-009'],
      branchId: 'br-salem',
      territory: 'Tamil Nadu Wide',
      projectIds: ['prj-1', 'prj-3', 'prj-4', 'prj-8'],
      monthlyTargetPaise: rupeesToPaise(25000000),
      status: 'Active',
      createdAt: isoTs(subDays(now, 180)),
      updatedAt: isoTs(now),
      createdBy: 'emp-001',
      updatedBy: 'emp-001',
    },
  ];

  const agentTypes = [
    'External broker',
    'Channel partner',
    'Referral partner',
    'Property consultant',
  ] as const;

  const agents: Agent[] = Array.from({ length: 12 }, (_, i) => {
    const city = ['Salem', 'Coimbatore', 'Erode', 'Tiruppur', 'Namakkal', 'Karur'][i % 6];
    return {
      id: `agt-${pad(i + 1, 3)}`,
      refNo: `AGT-${year}-${pad(i + 1)}`,
      name: fakeName(20 + i),
      agentType: agentTypes[i % agentTypes.length],
      companyName: i % 2 === 0 ? `${city} Realty Associates` : `${city} Estates Group`,
      phone: fakePhone(200 + i),
      email: `agent${i + 1}@broker.demo`,
      address: `${randInt(10, 120)}, Main Road, ${city}`,
      territory: city,
      branchId: branches[i % 3].id,
      commissionType: 'Percentage',
      commissionPct: [1.5, 2, 2.5, 2][i % 4],
      fixedCommissionPaise: 0,
      agreementStart: isoDate(subDays(now, 240 - i * 10)),
      agreementExpiry: isoDate(addDays(now, i === 2 ? 15 : 180 + i * 20)),
      reraRef: `TN/AGENT/DEMO/${pad(i + 1, 3)}`,
      status: i === 11 ? 'Inactive' : 'Active',
      createdAt: isoTs(subDays(now, 240)),
      updatedAt: isoTs(now),
      createdBy: 'emp-001',
      updatedBy: 'emp-001',
    };
  });

  const owners: PropertyOwner[] = Array.from({ length: 20 }, (_, i) => {
    const city = ['Salem', 'Coimbatore', 'Erode', 'Tiruppur', 'Namakkal', 'Karur', 'Trichy', 'Madurai'][i % 8];
    return {
      id: `own-${pad(i + 1, 3)}`,
      refNo: `OWN-${year}-${pad(i + 1)}`,
      name: i % 5 === 0 ? `${city} Infra Ventures Pvt Ltd` : fakeName(40 + i),
      ownerType: i % 5 === 0 ? 'Company' : 'Individual',
      contactPerson: i % 5 === 0 ? fakeName(60 + i) : undefined,
      phone: fakePhone(300 + i),
      email: `owner${i + 1}@demo.in`,
      address: `${randInt(1, 95)}, ${pick(AREAS_BY_CITY[city] ?? ['Main Road'])}, ${city}`,
      city,
      district: CITY_DISTRICTS[city] ?? city,
      panRef: `AAAPX${pad(1000 + i)}K (Demo)`,
      preferredComm: pick(['Phone', 'WhatsApp', 'Email'] as const),
      brokeragePct: [1.5, 2, 2.5][i % 3],
      agreementStart: isoDate(subDays(now, 200)),
      agreementExpiry: isoDate(addDays(now, 160)),
      bankDetailsMasked: `HDFC XXXX-${pad(4000 + i)} (Demo)`,
      status: 'Active',
      createdAt: isoTs(subDays(now, 250)),
      updatedAt: isoTs(now),
      createdBy: 'emp-001',
      updatedBy: 'emp-001',
    };
  });

  const projectDefs: Array<{
    id: string; name: string; dev: string; type: PropertyProject['projectType'];
    city: string; branch: string; blocks: number; floors: number; status: PropertyProject['status'];
  }> = [
    { id: 'prj-1', name: 'LEO Emerald Residency', dev: 'LEO Developers', type: 'Apartment Development', city: 'Salem', branch: 'br-salem', blocks: 3, floors: 6, status: 'Under development' },
    { id: 'prj-2', name: 'Greenfield Avenue', dev: 'LEO Promoters', type: 'Plotted Layout', city: 'Salem', branch: 'br-salem', blocks: 2, floors: 1, status: 'Ready for possession' },
    { id: 'prj-3', name: 'Kongu Grand Villas', dev: 'Kongu Estates', type: 'Villa Project', city: 'Coimbatore', branch: 'br-cbe', blocks: 2, floors: 2, status: 'Launched' },
    { id: 'prj-4', name: 'Horizon Business Park', dev: 'LEO Commercial', type: 'Commercial Complex', city: 'Coimbatore', branch: 'br-cbe', blocks: 2, floors: 5, status: 'Under development' },
    { id: 'prj-5', name: 'Pearl Garden Enclave', dev: 'LEO Promoters', type: 'Gated Community', city: 'Erode', branch: 'br-erd', blocks: 2, floors: 1, status: 'Ready for possession' },
    { id: 'prj-6', name: 'Silver Oak Apartments', dev: 'Oakline Builders', type: 'Apartment Development', city: 'Coimbatore', branch: 'br-cbe', blocks: 2, floors: 8, status: 'Pre-launch' },
    { id: 'prj-7', name: 'Riverstone Plots', dev: 'Riverstone Infra', type: 'Plotted Layout', city: 'Namakkal', branch: 'br-salem', blocks: 1, floors: 1, status: 'Completed' },
    { id: 'prj-8', name: 'Skyline Commercial Centre', dev: 'Skyline Holdings', type: 'Commercial Complex', city: 'Erode', branch: 'br-erd', blocks: 2, floors: 4, status: 'Launched' },
  ];

  const projects: PropertyProject[] = projectDefs.map((d, i) => ({
    id: d.id,
    refNo: `PRJ-${year}-${pad(i + 1)}`,
    name: d.name,
    developerName: d.dev,
    description: `${d.name} is a premier ${d.type.toLowerCase()} in ${d.city}, thoughtfully planned with modern infrastructure, wide roads, and clear legal approvals.`,
    projectType: d.type,
    address: `${AREAS_BY_CITY[d.city][0]}, ${d.city}`,
    city: d.city,
    district: CITY_DISTRICTS[d.city] ?? d.city,
    totalLandAreaSqft: (i + 3) * 43560,
    areaUnit: 'acre',
    numberOfBlocks: d.blocks,
    numberOfFloors: d.floors,
    launchDate: isoDate(subDays(now, 300 - i * 25)),
    expectedCompletionDate: isoDate(addDays(now, 180 + i * 60)),
    possessionDate: isoDate(addDays(now, 210 + i * 60)),
    reraRef: `TN/RERA/PRJ/${year}/${pad(100 + i)} (Demo)`,
    approvalRefs: `DTCP/${d.city.slice(0, 3).toUpperCase()}/${year}/${pad(20 + i)}`,
    amenities: COMMON_AMENITIES.slice(0, 8),
    managerId: salesExecIds[i % salesExecIds.length],
    branchId: d.branch,
    status: d.status,
    coverImage: PROPERTY_IMAGE_FALLBACKS[i % PROPERTY_IMAGE_FALLBACKS.length],
    gallery: PROPERTY_IMAGE_FALLBACKS.slice(0, 4),
    createdAt: isoTs(subDays(now, 300)),
    updatedAt: isoTs(now),
    createdBy: 'emp-001',
    updatedBy: 'emp-001',
  }));

  const projectBlocks: ProjectBlock[] = [];
  projects.forEach((p) => {
    for (let b = 0; b < p.numberOfBlocks; b++) {
      projectBlocks.push({
        id: `blk-${p.id}-${b + 1}`,
        projectId: p.id,
        name: p.projectType === 'Plotted Layout' || p.projectType === 'Gated Community' ? `Phase ${b + 1}` : `Block ${String.fromCharCode(65 + b)}`,
        floors: p.numberOfFloors,
        unitsPerFloor: p.projectType === 'Plotted Layout' ? 8 : 4,
        branchId: p.branchId,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
        createdBy: 'emp-001',
        updatedBy: 'emp-001',
      });
    }
  });

  // 120 Properties across projects & independent listings
  const properties: Property[] = [];
  const statusPool: PropertyStatus[] = [
    'Available', 'Available', 'Available', 'Available', 'Available',
    'Under negotiation', 'Reserved', 'Booked', 'Sold', 'Sold',
    'Rented', 'On hold', 'Archived',
  ];

  for (let i = 0; i < 120; i++) {
    const project = i < 96 ? projects[i % projects.length] : undefined;
    const city = project ? project.city : pick(['Salem', 'Coimbatore', 'Erode', 'Tiruppur', 'Namakkal', 'Karur', 'Chennai', 'Trichy', 'Madurai', 'Hosur']);
    const areaName = pick(AREAS_BY_CITY[city] ?? ['Main Road']);

    let category: PropertyCategory = 'Residential';
    let type: PropertyType = 'Apartment';
    let transactionType: Property['transactionType'] = 'sale';

    if (project) {
      if (project.projectType === 'Apartment Development') {
        category = 'Residential';
        type = 'Apartment';
      } else if (project.projectType === 'Villa Project') {
        category = 'Residential';
        type = 'Villa';
      } else if (project.projectType === 'Plotted Layout' || project.projectType === 'Gated Community') {
        category = 'Land';
        type = 'Gated community plot';
      } else if (project.projectType === 'Commercial Complex') {
        category = 'Commercial';
        type = i % 2 === 0 ? 'Office space' : 'Retail shop';
      }
    } else {
      const mod = i % 6;
      if (mod === 0) { category = 'Residential'; type = 'Independent house'; }
      else if (mod === 1) { category = 'Residential'; type = 'Duplex house'; transactionType = i % 12 === 1 ? 'rent' : 'sale'; }
      else if (mod === 2) { category = 'Commercial'; type = 'Showroom'; transactionType = 'rent'; }
      else if (mod === 3) { category = 'Industrial'; type = 'Warehouse'; transactionType = 'lease'; }
      else if (mod === 4) { category = 'Agricultural'; type = 'Agricultural land'; }
      else { category = 'Land'; type = 'Residential plot'; }
    }

    const landSqft =
      category === 'Agricultural'
        ? randInt(1, 5) * 43560
        : category === 'Land'
        ? randInt(1200, 3200)
        : type === 'Villa'
        ? randInt(1800, 3500)
        : type === 'Warehouse'
        ? randInt(4000, 12000)
        : randInt(950, 2200);

    const builtUpSqft = category === 'Land' || category === 'Agricultural' ? 0 : Math.round(landSqft * (type === 'Villa' ? 1.3 : 1));
    const rateRupees =
      category === 'Agricultural' ? randInt(150, 450)
      : category === 'Land' ? randInt(1200, 3400)
      : category === 'Commercial' ? randInt(4500, 8500)
      : category === 'Industrial' ? randInt(2200, 3800)
      : type === 'Villa' ? randInt(4800, 7200)
      : randInt(3800, 6200);

    const pricingArea = builtUpSqft || landSqft;
    const askingRupees = pricingArea * rateRupees;
    const status = i < 40 ? 'Available' : i < 50 ? 'Available' : statusPool[i % statusPool.length];
    const block = project ? projectBlocks.find((b) => b.projectId === project.id) : undefined;
    const unitNum = project ? `${block?.name.includes('Phase') ? 'P' : 'U'}-${100 + Math.floor(i / projects.length) + 1}` : undefined;
    const bhk = category === 'Residential' ? pick([2, 3, 3, 4]) : 0;

    properties.push({
      id: `prop-${pad(i + 1, 3)}`,
      refNo: `PROP-${year}-${pad(i + 1)}`,
      title: project ? `${project.name} — ${type} ${unitNum}` : `${bhk ? `${bhk} BHK ` : ''}${type} at ${areaName}`,
      description: `Well-located ${type.toLowerCase()} in ${areaName}, ${city} with clear title, good road connectivity, and strong appreciation potential.`,
      category,
      type,
      transactionType,
      ownershipType: project ? 'developer' : 'individual',
      ownerId: owners[i % owners.length].id,
      assignedAgentId: i % 3 === 0 ? agents[i % agents.length].id : undefined,
      assignedEmployeeId: salesExecIds[i % salesExecIds.length],
      projectId: project?.id,
      blockId: block?.id,
      unitNumber: unitNum,
      branchId: project?.branchId ?? branches[i % 3].id,
      areaName,
      district: CITY_DISTRICTS[city] ?? city,
      city,
      state: 'Tamil Nadu',
      pincode: String(600000 + randInt(1, 45000)),
      landmark: `Near ${areaName} Main Junction`,
      landAreaSqft: landSqft,
      builtUpAreaSqft: builtUpSqft,
      carpetAreaSqft: builtUpSqft ? Math.round(builtUpSqft * 0.82) : undefined,
      displayAreaUnit: category === 'Agricultural' ? 'acre' : 'sqft',
      bedrooms: bhk,
      bathrooms: bhk ? Math.max(2, bhk) : category === 'Commercial' ? 2 : 0,
      balconies: bhk ? 2 : 0,
      floors: type === 'Villa' || type === 'Duplex house' ? 2 : 1,
      floorNumber: type === 'Apartment' ? randInt(1, 6) : undefined,
      facing: pick(FACING_DIRECTIONS),
      furnishing: category === 'Land' || category === 'Agricultural' ? 'Unfurnished' : pick(FURNISHING_STATUSES),
      parking: bhk ? '1 Covered Car Park' : 'Open Parking',
      constructionStatus: category === 'Land' || category === 'Agricultural' ? 'Plot / Open land' : 'Under construction',
      roadWidth: '30 ft Tar Road',
      plotDimensions: category === 'Land' ? '30 × 40 ft' : undefined,
      waterAvailability: 'Borewell & Corp Water',
      electricityAvailability: '3-Phase EB Available',
      amenities: COMMON_AMENITIES.slice(0, 6),
      askingPricePaise: rupeesToPaise(askingRupees),
      minNegotiablePricePaise: rupeesToPaise(Math.round(askingRupees * 0.94)),
      pricePerSqftPaise: rupeesToPaise(rateRupees),
      monthlyRentPaise: transactionType !== 'sale' ? rupeesToPaise(randInt(18000, 120000)) : undefined,
      securityDepositPaise: transactionType !== 'sale' ? rupeesToPaise(randInt(100000, 600000)) : undefined,
      maintenanceChargePaise: rupeesToPaise(category === 'Residential' ? 2500 : 5000),
      brokeragePct: 2,
      registrationEstimatePaise: rupeesToPaise(Math.round(askingRupees * 0.08)),
      negotiable: true,
      surveyNumber: `SF No. ${randInt(10, 450)}/${randInt(1, 9)}`,
      pattaNumber: `PATTA-${pad(1000 + i)}`,
      reraNumber: project?.reraRef,
      approvalStatus: 'Approved',
      ecStatus: 'Clear',
      verificationStatus: i % 5 === 0 ? 'Pending' : 'Verified in demo',
      coverImage: PROPERTY_IMAGE_FALLBACKS[i % PROPERTY_IMAGE_FALLBACKS.length],
      gallery: PROPERTY_IMAGE_FALLBACKS.slice(0, 3),
      listingDate: isoDate(subDays(now, randInt(10, 210))),
      status,
      featured: i % 10 === 0,
      tags: i % 4 === 0 ? ['Hot Deal', 'Corner'] : ['Verified'],
      createdAt: isoTs(subDays(now, randInt(15, 220))),
      updatedAt: isoTs(subDays(now, randInt(0, 14))),
      createdBy: 'emp-001',
      updatedBy: 'emp-001',
    });
  }

  // 12 Marketing Campaigns
  const campaignPlatforms = ['Facebook', 'Instagram', 'Google', 'YouTube', 'Property portal', 'Outdoor advertising', 'Exhibition', 'Referral'] as const;
  const campaigns: MarketingCampaign[] = Array.from({ length: 12 }, (_, i) => {
    const start = subDays(now, 150 - i * 10);
    const budget = randInt(80000, 450000);
    const spend = Math.round(budget * (0.55 + rand() * 0.42));
    return {
      id: `cmp-${pad(i + 1, 3)}`,
      refNo: `CMP-${year}-${pad(i + 1)}`,
      name: `${projects[i % projects.length].name} — ${campaignPlatforms[i % campaignPlatforms.length]} Campaign`,
      platform: campaignPlatforms[i % campaignPlatforms.length],
      objective: i % 2 === 0 ? 'Lead Generation' : 'Site Visit Drive',
      projectId: projects[i % projects.length].id,
      targetLocation: projects[i % projects.length].city,
      audienceDescription: 'Homebuyers & investors aged 28–55 in Tamil Nadu',
      startDate: isoDate(start),
      endDate: isoDate(addDays(start, 45)),
      budgetPaise: rupeesToPaise(budget),
      actualSpendPaise: rupeesToPaise(spend),
      managerId: 'emp-014',
      utmSource: campaignPlatforms[i % campaignPlatforms.length].toLowerCase().replace(/\s+/g, '_'),
      utmMedium: 'paid',
      utmCampaign: `leo_${year}_${i + 1}`,
      branchId: projects[i % projects.length].branchId,
      status: i < 3 ? 'Completed' : i < 10 ? 'Active' : 'Planned',
      createdAt: isoTs(start),
      updatedAt: isoTs(now),
      createdBy: 'emp-014',
      updatedBy: 'emp-014',
    };
  });

  // 100 Customers
  const customers: Customer[] = Array.from({ length: 100 }, (_, i) => {
    const city = pick(['Salem', 'Coimbatore', 'Erode', 'Tiruppur', 'Namakkal', 'Karur', 'Chennai', 'Trichy']);
    const emp = employees[salesExecIds.length ? 5 + (i % 5) : 0];
    return {
      id: `cust-${pad(i + 1, 3)}`,
      refNo: `CUST-${year}-${pad(i + 1)}`,
      fullName: fakeName(100 + i),
      phone: fakePhone(500 + i),
      normalizedPhone: fakePhone(500 + i),
      email: `customer${i + 1}@mail.demo`,
      address: `${randInt(1, 200)}, ${pick(AREAS_BY_CITY[city] ?? ['Main Road'])}, ${city}`,
      city,
      district: CITY_DISTRICTS[city] ?? city,
      pincode: String(600001 + randInt(1, 40000)),
      occupation: pick(['IT Professional', 'Business Owner', 'Doctor', 'Textile Exporter', 'Government Officer', 'Engineer', 'NRI Investor']),
      customerType: i < 70 ? 'Buyer' : i < 82 ? 'Investor' : i < 94 ? 'Tenant' : 'Landlord',
      preferredComm: pick(['Phone', 'WhatsApp', 'Email'] as const),
      preferredCategory: pick(['Residential', 'Commercial', 'Land'] as const),
      budgetMinPaise: rupeesToPaise(randInt(20, 60) * 100000),
      budgetMaxPaise: rupeesToPaise(randInt(65, 180) * 100000),
      requirementSummary: `Looking for property in ${city}`,
      assignedEmployeeId: emp.id,
      branchId: emp.branchId,
      shortlistedPropertyIds: [properties[i % properties.length].id],
      tags: i % 5 === 0 ? ['VIP', 'Repeat'] : ['Active'],
      status: 'Active',
      createdAt: isoTs(subDays(now, randInt(10, 220))),
      updatedAt: isoTs(subDays(now, randInt(0, 10))),
      createdBy: emp.id,
      updatedBy: emp.id,
    };
  });

  // 200 Leads
  const stagePool: LeadStage[] = [
    'New enquiry', 'New enquiry', 'Contacted', 'Contacted', 'Qualified',
    'Property suggested', 'Site visit scheduled', 'Site visit completed',
    'Negotiation', 'Booking pending', 'Converted', 'Converted', 'On hold', 'Lost',
  ];

  const leads: Lead[] = Array.from({ length: 200 }, (_, i) => {
    const stage = stagePool[i % stagePool.length];
    const city = pick(['Salem', 'Coimbatore', 'Erode', 'Tiruppur', 'Namakkal', 'Karur']);
    const empId = salesExecIds[i % salesExecIds.length];
    const emp = employees.find((e) => e.id === empId)!;
    const minB = rupeesToPaise(randInt(18, 55) * 100000);
    const maxB = minB + rupeesToPaise(randInt(15, 65) * 100000);
    const enquiryDate = isoDate(subDays(now, randInt(0, 180)));
    const nextFollowUpDate = stage !== 'Lost' && stage !== 'Converted' ? isoDate(addDays(now, randInt(-3, 7))) : undefined;
    const baseLead: Partial<Lead> = {
      phone: fakePhone(700 + i),
      email: i % 3 === 0 ? undefined : `lead${i + 1}@mail.demo`,
      preferredCategory: pick(['Residential', 'Land', 'Commercial'] as const),
      preferredType: pick(['Apartment', 'Villa', 'Gated community plot', 'Office space'] as const),
      preferredLocations: [city],
      minBudgetPaise: minB,
      maxBudgetPaise: maxB,
      purchaseTimeline: pick(['Immediate', 'Within 30 days', '1-3 months', '3-6 months', '6+ months'] as const),
      financingNeeded: i % 2 === 0,
      loanReady: i % 3 === 0,
      stage,
    };
    const score = calculateLeadScore(baseLead, { interactionCount: randInt(0, 5) });

    return {
      id: `lead-${pad(i + 1, 3)}`,
      refNo: `LEAD-${year}-${pad(i + 1)}`,
      fullName: fakeName(200 + i),
      phone: baseLead.phone!,
      normalizedPhone: baseLead.phone!,
      email: baseLead.email,
      city,
      preferredComm: pick(['Phone', 'WhatsApp', 'Email'] as const),
      requirementType: pick(['Buy', 'Buy', 'Buy', 'Invest', 'Rent'] as const),
      preferredCategory: baseLead.preferredCategory!,
      preferredType: baseLead.preferredType,
      preferredProjectId: projects[i % projects.length].id,
      preferredLocations: [city],
      minBudgetPaise: minB,
      maxBudgetPaise: maxB,
      bedrooms: baseLead.preferredCategory === 'Residential' ? pick([2, 3, 4]) : undefined,
      facingPreference: pick(FACING_DIRECTIONS),
      purchaseTimeline: baseLead.purchaseTimeline!,
      financingNeeded: Boolean(baseLead.financingNeeded),
      loanReady: Boolean(baseLead.loanReady),
      source: pick(LEAD_SOURCES),
      campaignId: i < 140 ? campaigns[i % campaigns.length].id : undefined,
      assignedEmployeeId: empId,
      agentId: i % 4 === 0 ? agents[i % agents.length].id : undefined,
      teamId: emp.teamId,
      branchId: emp.branchId,
      stage,
      priority: score.priority,
      leadScore: score.total,
      estimatedDealValuePaise: Math.round((minB + maxB) / 2),
      enquiryDate,
      lastContactedAt: isoTs(subDays(now, randInt(0, 15))),
      nextFollowUpDate,
      nextFollowUpTime: nextFollowUpDate ? pick(['10:00', '11:30', '14:30', '16:00', '17:30']) : undefined,
      lostReason: stage === 'Lost' ? pick(LOST_REASONS) : undefined,
      convertedCustomerId: stage === 'Converted' ? customers[i % customers.length].id : undefined,
      shortlistedPropertyIds: [properties[i % properties.length].id],
      tags: score.priority === 'Hot' ? ['Hot', 'Priority'] : ['Enquiry'],
      notes: 'Demo lead record generated for testing pipeline and scoring workflows.',
      createdAt: isoTs(new Date(enquiryDate)),
      updatedAt: isoTs(subDays(now, randInt(0, 7))),
      createdBy: empId,
      updatedBy: empId,
    };
  });

  // 150 Follow-ups
  const followUps: FollowUp[] = Array.from({ length: 150 }, (_, i) => {
    const lead = leads[i % leads.length];
    const dayOffset = i < 20 ? 0 : i < 40 ? -randInt(1, 7) : randInt(1, 14);
    const status = i < 20 ? 'Pending' : i < 40 ? 'Overdue' : i < 95 ? 'Completed' : 'Pending';
    return {
      id: `fup-${pad(i + 1, 3)}`,
      refNo: `FUP-${year}-${pad(i + 1)}`,
      leadId: lead.id,
      contactName: lead.fullName,
      contactPhone: lead.phone,
      type: pick(FOLLOW_UP_TYPES),
      assignedEmployeeId: lead.assignedEmployeeId,
      branchId: lead.branchId,
      scheduledDate: isoDate(addDays(now, dayOffset)),
      scheduledTime: pick(['09:30', '10:30', '12:00', '14:00', '15:30', '17:00']),
      priority: lead.priority,
      status,
      subject: `${pick(['Discuss pricing for', 'Share brochure for', 'Confirm site visit for', 'Follow up on quote for'])} ${lead.preferredType ?? 'property'}`,
      outcome: status === 'Completed' ? pick(['Interested', 'Call back requested', 'Site visit requested', 'Budget discussion']) : undefined,
      completedAt: status === 'Completed' ? isoTs(subDays(now, randInt(0, 10))) : undefined,
      reminderEnabled: true,
      createdAt: isoTs(subDays(now, randInt(1, 30))),
      updatedAt: isoTs(now),
      createdBy: lead.assignedEmployeeId,
      updatedBy: lead.assignedEmployeeId,
    };
  });

  // 75 Site Visits
  const siteVisits: SiteVisit[] = Array.from({ length: 75 }, (_, i) => {
    const lead = leads[i % leads.length];
    const prop = properties[i % 96];
    const dayOffset = i < 15 ? randInt(0, 3) : i < 45 ? -randInt(1, 45) : randInt(4, 25);
    const status = i < 15 ? 'Scheduled' : i < 45 ? 'Completed' : i < 55 ? 'Cancelled' : 'Confirmed';
    return {
      id: `vis-${pad(i + 1, 3)}`,
      refNo: `VIS-${year}-${pad(i + 1)}`,
      leadId: lead.id,
      visitorName: lead.fullName,
      visitorPhone: lead.phone,
      propertyId: prop.id,
      projectId: prop.projectId,
      assignedEmployeeId: lead.assignedEmployeeId,
      coordinatorId: 'emp-012',
      branchId: prop.branchId,
      visitDate: isoDate(addDays(now, dayOffset)),
      startTime: pick(['10:00', '11:30', '14:00', '16:00']),
      endTime: pick(['11:00', '12:30', '15:00', '17:00']),
      meetingLocation: `${prop.areaName}, ${prop.city}`,
      visitorsCount: randInt(1, 4),
      transportRequired: i % 3 === 0,
      pickupLocation: i % 3 === 0 ? `${lead.city} Bus Stand` : undefined,
      status,
      feedback: status === 'Completed' ? {
        interestLevel: pick(['High', 'High', 'Medium', 'Low'] as const),
        rating: randInt(3, 5),
        locationFeedback: 'Good connectivity and clean surroundings',
        budgetFeedback: 'Slightly negotiable range works',
        nextAction: 'Send revised quotation',
        followUpDate: isoDate(addDays(now, 3)),
        recordedAt: isoTs(subDays(now, 1)),
      } : undefined,
      createdAt: isoTs(subDays(now, randInt(1, 45))),
      updatedAt: isoTs(now),
      createdBy: lead.assignedEmployeeId,
      updatedBy: lead.assignedEmployeeId,
    };
  });

  // 50 Quotations
  const quotations: Quotation[] = Array.from({ length: 50 }, (_, i) => {
    const cust = customers[i % customers.length];
    const prop = properties[i % 90];
    const area = prop.builtUpAreaSqft || prop.landAreaSqft;
    const base = prop.askingPricePaise;
    const disc = percentOfPaise(base, i % 3 === 0 ? 3 : 2);
    const discounted = base - disc;
    const tax = percentOfPaise(discounted, 5);
    const reg = prop.registrationEstimatePaise ?? percentOfPaise(base, 7);
    const parking = rupeesToPaise(prop.category === 'Residential' ? 150000 : 0);
    const total = discounted + tax + reg + parking;
    const qDate = subDays(now, randInt(2, 90));
    return {
      id: `qt-${pad(i + 1, 3)}`,
      refNo: `QT-${year}-${pad(i + 1)}`,
      customerId: cust.id,
      customerName: cust.fullName,
      customerPhone: cust.phone,
      propertyId: prop.id,
      projectId: prop.projectId,
      branchId: prop.branchId,
      quotationDate: isoDate(qDate),
      validUntil: isoDate(addDays(qDate, 15)),
      pricingAreaSqft: area,
      ratePerSqftPaise: Math.round(base / Math.max(1, area)),
      basePricePaise: base,
      discountType: 'Fixed',
      discountValue: disc,
      discountAmountPaise: disc,
      registrationEstimatePaise: reg,
      maintenanceChargePaise: 0,
      parkingChargePaise: parking,
      developmentChargePaise: 0,
      brokeragePaise: 0,
      taxPct: 5,
      taxAmountPaise: tax,
      lineItems: [],
      totalAmountPaise: total,
      status: pick(['Draft', 'Issued', 'Accepted', 'Converted', 'Expired'] as const),
      assignedEmployeeId: cust.assignedEmployeeId,
      terms: businessProfile.quotationTerms,
      createdAt: isoTs(qDate),
      updatedAt: isoTs(qDate),
      createdBy: cust.assignedEmployeeId,
      updatedBy: cust.assignedEmployeeId,
    };
  });

  // 15 Reservations (including 2 expired)
  const reservations: Reservation[] = Array.from({ length: 15 }, (_, i) => {
    const cust = customers[i % customers.length];
    const prop = properties[50 + i];
    const rDate = subDays(now, i < 2 ? 12 : randInt(1, 5));
    const status = i < 2 ? 'Expired' : i < 10 ? 'Active' : 'Converted';
    return {
      id: `res-${pad(i + 1, 3)}`,
      refNo: `RES-${year}-${pad(i + 1)}`,
      customerId: cust.id,
      propertyId: prop.id,
      quotationId: quotations[i % quotations.length].id,
      reservationDate: isoDate(rDate),
      expiryDate: isoDate(addDays(rDate, 7)),
      agreedValuePaise: prop.askingPricePaise,
      reservationAmountPaise: rupeesToPaise(100000),
      paymentRef: `UPI-${pad(80000 + i)}`,
      assignedEmployeeId: cust.assignedEmployeeId,
      branchId: prop.branchId,
      status,
      createdAt: isoTs(rDate),
      updatedAt: isoTs(now),
      createdBy: cust.assignedEmployeeId,
      updatedBy: cust.assignedEmployeeId,
    };
  });

  // 40 Bookings + Installments + 100 Payments + Commissions (Reconciled!)
  const bookings: Booking[] = [];
  const installments: Installment[] = [];
  const payments: Payment[] = [];
  const commissions: Commission[] = [];
  const refunds: Refund[] = [];
  const cancellations: CancellationRequest[] = [];

  let instCounter = 0;
  let payCounter = 0;

  for (let i = 0; i < 40; i++) {
    const cust = customers[i % customers.length];
    const prop = properties[65 + (i % 50)];
    const bDate = subDays(now, randInt(5, 175));
    const agreed = prop.askingPricePaise;
    const disc = percentOfPaise(agreed, 2);
    const addl = rupeesToPaise(150000);
    const tax = percentOfPaise(agreed - disc, 5);
    const finalValue = agreed - disc + addl + tax;
    const bookingAdvance = Math.round(finalValue * 0.2);
    const status: Booking['status'] =
      i < 4 ? 'Pending approval'
      : i < 18 ? 'Confirmed'
      : i < 26 ? 'Agreement completed'
      : i < 34 ? 'Completed'
      : i < 37 ? 'Registered'
      : 'Cancelled';

    const agentId = i % 2 === 0 ? agents[i % agents.length].id : undefined;
    const bkgId = `bkg-${pad(i + 1, 3)}`;

    bookings.push({
      id: bkgId,
      refNo: `BKG-${year}-${pad(i + 1)}`,
      customerId: cust.id,
      sourceLeadId: leads[i % leads.length].id,
      propertyId: prop.id,
      projectId: prop.projectId,
      quotationId: quotations[i % quotations.length].id,
      bookingDate: isoDate(bDate),
      agreedPricePaise: agreed,
      discountPaise: disc,
      additionalChargesPaise: addl,
      taxPct: 5,
      taxAmountPaise: tax,
      finalValuePaise: finalValue,
      bookingAmountPaise: bookingAdvance,
      assignedEmployeeId: salesExecIds[i % salesExecIds.length],
      agentId,
      commissionPct: agentId ? 2 : 0,
      branchId: prop.branchId,
      expectedRegistrationDate: isoDate(addDays(bDate, 90)),
      actualRegistrationDate: status === 'Completed' || status === 'Registered' ? isoDate(addDays(bDate, 60)) : undefined,
      agreementDate: status !== 'Pending approval' && status !== 'Cancelled' ? isoDate(addDays(bDate, 15)) : undefined,
      status,
      registrationStatus: status === 'Completed' || status === 'Registered' ? 'Registered' : status === 'Agreement completed' ? 'Scheduled' : 'Documents pending',
      cancellationReason: status === 'Cancelled' ? 'Personal financing delay' : undefined,
      createdAt: isoTs(bDate),
      updatedAt: isoTs(now),
      createdBy: salesExecIds[i % salesExecIds.length],
      updatedBy: 'emp-001',
    });

    // Installments: 3 per booking (120 total)
    const remainingAfterAdvance = finalValue - bookingAdvance;
    const instAmounts = allocateInstallments(remainingAfterAdvance, 3);
    const bookingPaidTarget =
      status === 'Completed' || status === 'Registered' ? finalValue
      : status === 'Cancelled' ? bookingAdvance
      : bookingAdvance + instAmounts[0];

    let paidSoFar = bookingAdvance;
    // Record booking advance payment
    payCounter += 1;
    payments.push({
      id: `pay-${pad(payCounter, 3)}`,
      refNo: `PAY-${year}-${pad(payCounter)}`,
      receiptNo: `REC-${year}-${pad(payCounter)}`,
      customerId: cust.id,
      bookingId: bkgId,
      propertyId: prop.id,
      category: 'Booking advance',
      amountPaise: bookingAdvance,
      paymentDate: isoDate(bDate),
      method: pick(PAYMENT_METHODS),
      transactionRef: `TXN-${pad(100000 + payCounter)}`,
      receivedById: 'emp-013',
      branchId: prop.branchId,
      status: 'Confirmed',
      createdAt: isoTs(bDate),
      updatedAt: isoTs(bDate),
      createdBy: 'emp-013',
      updatedBy: 'emp-013',
    });

    for (let k = 0; k < 3; k++) {
      instCounter += 1;
      const dueDate = addDays(bDate, (k + 1) * 35);
      const dueAmt = instAmounts[k];
      const willPay = status !== 'Cancelled' && (paidSoFar < bookingPaidTarget);
      const paidAmt = willPay ? Math.min(dueAmt, bookingPaidTarget - paidSoFar) : 0;
      paidSoFar += paidAmt;
      const isOverdue = dueDate < now && paidAmt < dueAmt && status !== 'Cancelled';
      const instId = `inst-${pad(instCounter, 3)}`;

      installments.push({
        id: instId,
        bookingId: bkgId,
        customerId: cust.id,
        installmentNumber: k + 1,
        name: `Milestone ${k + 1} (${k === 0 ? 'Agreement' : k === 1 ? 'Structure' : 'Possession'})`,
        dueDate: isoDate(dueDate),
        dueAmountPaise: dueAmt,
        paidAmountPaise: paidAmt,
        milestone: k === 0 ? 'Sale Agreement' : k === 1 ? 'Construction Progress' : 'Handover / Registration',
        status:
          status === 'Cancelled' ? 'Cancelled'
          : paidAmt >= dueAmt ? 'Paid'
          : paidAmt > 0 ? 'Partially paid'
          : isOverdue ? 'Overdue'
          : 'Upcoming',
        branchId: prop.branchId,
        createdAt: isoTs(bDate),
        updatedAt: isoTs(now),
        createdBy: 'emp-013',
        updatedBy: 'emp-013',
      });

      if (paidAmt > 0 && payCounter < 100) {
        payCounter += 1;
        const pDate = dueDate < now ? dueDate : subDays(now, 2);
        payments.push({
          id: `pay-${pad(payCounter, 3)}`,
          refNo: `PAY-${year}-${pad(payCounter)}`,
          receiptNo: `REC-${year}-${pad(payCounter)}`,
          customerId: cust.id,
          bookingId: bkgId,
          propertyId: prop.id,
          installmentId: instId,
          category: 'Installment',
          amountPaise: paidAmt,
          paymentDate: isoDate(pDate),
          method: pick(PAYMENT_METHODS),
          transactionRef: `TXN-${pad(100000 + payCounter)}`,
          receivedById: 'emp-013',
          branchId: prop.branchId,
          status: 'Confirmed',
          createdAt: isoTs(pDate),
          updatedAt: isoTs(pDate),
          createdBy: 'emp-013',
          updatedBy: 'emp-013',
        });
      }
    }

    if (agentId && commissions.length < 25) {
      const amt = percentOfPaise(agreed - disc, 2);
      const isPaid = status === 'Completed' && i % 2 === 0;
      commissions.push({
        id: `com-${pad(commissions.length + 1, 3)}`,
        refNo: `COM-${year}-${pad(commissions.length + 1)}`,
        agentId,
        bookingId: bkgId,
        propertyId: prop.id,
        eligibleBasePaise: agreed - disc,
        ratePct: 2,
        splitPct: 100,
        amountPaise: amt,
        paidAmountPaise: isPaid ? amt : 0,
        triggerType: 'Booking',
        status: status === 'Cancelled' ? 'Reversed' : isPaid ? 'Paid' : status === 'Completed' ? 'Approved' : 'Eligible',
        branchId: prop.branchId,
        createdAt: isoTs(bDate),
        updatedAt: isoTs(now),
        createdBy: 'emp-013',
        updatedBy: 'emp-013',
      });
    }

    if (status === 'Cancelled') {
      const charge = percentOfPaise(bookingAdvance, 10);
      cancellations.push({
        id: `can-${pad(cancellations.length + 1, 3)}`,
        refNo: `CAN-${year}-${pad(cancellations.length + 1)}`,
        bookingId: bkgId,
        customerId: cust.id,
        propertyId: prop.id,
        reason: 'Personal financing delay',
        requestedDate: isoDate(subDays(now, 10)),
        totalPaidPaise: bookingAdvance,
        cancellationChargePaise: charge,
        eligibleRefundPaise: bookingAdvance - charge,
        status: 'Approved',
        approvedBy: 'emp-002',
        branchId: prop.branchId,
        createdAt: isoTs(subDays(now, 10)),
        updatedAt: isoTs(now),
        createdBy: 'emp-005',
        updatedBy: 'emp-002',
      });
      refunds.push({
        id: `ref-${pad(refunds.length + 1, 3)}`,
        refNo: `REF-${year}-${pad(refunds.length + 1)}`,
        customerId: cust.id,
        bookingId: bkgId,
        amountPaise: bookingAdvance - charge,
        cancellationChargePaise: charge,
        reason: 'Booking cancellation refund (demo)',
        refundDate: isoDate(subDays(now, 5)),
        method: 'Bank transfer',
        status: 'Recorded as refunded',
        approvedBy: 'emp-002',
        branchId: prop.branchId,
        createdAt: isoTs(subDays(now, 5)),
        updatedAt: isoTs(now),
        createdBy: 'emp-013',
        updatedBy: 'emp-002',
      });
    }
  }

  // 10 Rental Transactions
  const rentals: RentalTransaction[] = Array.from({ length: 10 }, (_, i) => {
    const start = subDays(now, randInt(30, 300));
    const end = addDays(start, 335);
    const rentProp = properties[96 + i];
    const monthly = rentProp.monthlyRentPaise ?? rupeesToPaise(randInt(20000, 85000));
    return {
      id: `rnt-${pad(i + 1, 3)}`,
      refNo: `RNT-${year}-${pad(i + 1)}`,
      tenantId: customers[82 + i].id,
      ownerId: rentProp.ownerId,
      propertyId: rentProp.id,
      startDate: isoDate(start),
      endDate: isoDate(end),
      monthlyRentPaise: monthly,
      securityDepositPaise: monthly * 5,
      maintenancePaise: rupeesToPaise(3500),
      rentDueDay: 5,
      brokeragePaise: monthly,
      renewalDate: isoDate(subDays(end, 30)),
      noticePeriodDays: 60,
      assignedEmployeeId: salesExecIds[i % salesExecIds.length],
      branchId: rentProp.branchId,
      status: end < addDays(now, 30) ? 'Expiring soon' : 'Active',
      createdAt: isoTs(start),
      updatedAt: isoTs(now),
      createdBy: 'emp-005',
      updatedBy: 'emp-005',
    };
  });

  // 40 Business Expenses
  const expenses: Expense[] = Array.from({ length: 40 }, (_, i) => {
    const eDate = subDays(now, randInt(1, 160));
    const category = EXPENSE_CATEGORIES[i % EXPENSE_CATEGORIES.length];
    const amount = category === 'Office rent' ? randInt(45000, 95000) : category === 'Marketing' ? randInt(25000, 85000) : randInt(2500, 28000);
    return {
      id: `exp-${pad(i + 1, 3)}`,
      refNo: `EXP-${year}-${pad(i + 1)}`,
      expenseDate: isoDate(eDate),
      category,
      description: `${category} expense — ${pick(['Monthly operational', 'Project promotion', 'Site visit fuel', 'Client meeting', 'Registry stationery'])}`,
      branchId: branches[i % 3].id,
      projectId: projects[i % projects.length].id,
      campaignId: category === 'Marketing' ? campaigns[i % campaigns.length].id : undefined,
      vendor: `${pick(['Shree', 'Murugan', 'Sri Lakshmi', 'Kaveri', 'Apex'])} Services`,
      amountPaise: rupeesToPaise(amount),
      method: pick(PAYMENT_METHODS),
      referenceNo: `INV-${pad(3000 + i)}`,
      recordedById: 'emp-013',
      status: i < 6 ? 'Pending approval' : 'Paid',
      approvedBy: i < 6 ? undefined : 'emp-002',
      createdAt: isoTs(eDate),
      updatedAt: isoTs(now),
      createdBy: 'emp-013',
      updatedBy: 'emp-013',
    };
  });

  // 60 Documents
  const docTypes = ['Sale deed', 'Patta', 'Encumbrance certificate', 'Approved layout', 'RERA registration', 'Identity document', 'Booking form', 'Sale agreement', 'Floor plan'];
  const documents: DocumentRecord[] = Array.from({ length: 60 }, (_, i) => {
    const isProp = i < 30;
    const isBkg = i >= 30 && i < 45;
    const prop = properties[i % properties.length];
    const bkg = bookings[i % bookings.length];
    const cust = customers[i % customers.length];
    const expiry = addDays(now, i < 5 ? -5 : i < 12 ? randInt(5, 25) : randInt(60, 400));
    return {
      id: `doc-${pad(i + 1, 3)}`,
      refNo: `DOC-${year}-${pad(i + 1)}`,
      title: `${docTypes[i % docTypes.length]} — ${isProp ? prop.refNo : isBkg ? bkg.refNo : cust.refNo}`,
      category: isProp ? 'Property' : isBkg ? 'Booking' : 'Customer',
      documentType: docTypes[i % docTypes.length],
      entityType: isProp ? 'property' : isBkg ? 'booking' : 'customer',
      entityId: isProp ? prop.id : isBkg ? bkg.id : cust.id,
      entityLabel: isProp ? prop.refNo : isBkg ? bkg.refNo : cust.fullName,
      fileName: `${docTypes[i % docTypes.length].toLowerCase().replace(/\s+/g, '_')}_${i + 1}.pdf`,
      fileSize: randInt(120000, 1800000),
      mimeType: 'application/pdf',
      referenceNumber: `REF/${year}/${pad(i + 1)}`,
      issueDate: isoDate(subDays(now, randInt(30, 300))),
      expiryDate: isoDate(expiry),
      verificationStatus: i < 5 ? 'Expired' : i % 4 === 0 ? 'Pending' : 'Verified in demo',
      uploadedById: 'emp-015',
      branchId: branches[i % 3].id,
      notes: 'Demo metadata record — not a legally verified document.',
      createdAt: isoTs(subDays(now, randInt(10, 120))),
      updatedAt: isoTs(now),
      createdBy: 'emp-015',
      updatedBy: 'emp-015',
    };
  });

  // 50 Tasks
  const tasks: Task[] = Array.from({ length: 50 }, (_, i) => {
    const due = addDays(now, i < 10 ? -randInt(1, 5) : i < 25 ? 0 : randInt(1, 21));
    const status: Task['status'] = i < 10 ? 'Overdue' : i < 25 ? 'Pending' : i < 38 ? 'Completed' : 'In progress';
    const userId = salesExecIds[i % salesExecIds.length];
    return {
      id: `tsk-${pad(i + 1, 3)}`,
      refNo: `TSK-${year}-${pad(i + 1)}`,
      title: pick([
        'Prepare updated quotation sheet',
        'Verify Patta & EC copy in demo',
        'Confirm weekend site visit transport',
        'Call pending installment customer',
        'Upload signed booking form',
        'Follow up on hot portal enquiry',
      ]),
      relatedEntityType: i % 2 === 0 ? 'lead' : 'booking',
      relatedEntityId: i % 2 === 0 ? leads[i % leads.length].id : bookings[i % bookings.length].id,
      relatedEntityLabel: i % 2 === 0 ? leads[i % leads.length].refNo : bookings[i % bookings.length].refNo,
      assignedUserId: i < 8 ? 'emp-001' : userId,
      branchId: branches[i % 3].id,
      startDate: isoDate(subDays(due, 2)),
      dueDate: isoDate(due),
      priority: pick(['Hot', 'Warm', 'Cold'] as const),
      status,
      completedAt: status === 'Completed' ? isoTs(now) : undefined,
      createdAt: isoTs(subDays(now, randInt(1, 30))),
      updatedAt: isoTs(now),
      createdBy: 'emp-001',
      updatedBy: 'emp-001',
    };
  });

  // Targets
  const targets: SalesTarget[] = salesExecIds.map((id, idx) => {
    const emp = employees.find((e) => e.id === id)!;
    return {
      id: `tgt-${pad(idx + 1, 3)}`,
      targetType: 'Monthly',
      periodLabel: format(now, 'MMM yyyy'),
      startDate: isoDate(new Date(now.getFullYear(), now.getMonth(), 1)),
      endDate: isoDate(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
      assigneeType: 'Employee',
      assigneeId: emp.id,
      assigneeName: emp.name,
      salesValueTargetPaise: emp.monthlySalesTargetPaise || rupeesToPaise(8000000),
      bookingTarget: 4,
      leadConversionTarget: 5,
      siteVisitTarget: 12,
      collectionTargetPaise: rupeesToPaise(5000000),
      branchId: emp.branchId,
      createdAt: isoTs(subDays(now, 20)),
      updatedAt: isoTs(now),
      createdBy: 'emp-001',
      updatedBy: 'emp-001',
    };
  });

  // Lead interactions
  const leadInteractions: LeadInteraction[] = leads.slice(0, 60).map((lead, i) => ({
    id: `int-${pad(i + 1, 3)}`,
    leadId: lead.id,
    type: pick(['Call', 'WhatsApp', 'Email', 'Meeting'] as const),
    summary: `Initial qualification call regarding ${lead.preferredType ?? 'property'} in ${lead.city}.`,
    outcome: 'Interested',
    employeeId: lead.assignedEmployeeId,
    interactionDate: isoTs(subDays(now, randInt(0, 20))),
    branchId: lead.branchId,
    createdAt: isoTs(subDays(now, randInt(0, 20))),
    updatedAt: isoTs(now),
    createdBy: lead.assignedEmployeeId,
    updatedBy: lead.assignedEmployeeId,
  }));

  // 40 Notifications
  const notifications: NotificationItem[] = Array.from({ length: 40 }, (_, i) => {
    const cats: NotificationItem['category'][] = ['Lead', 'Follow-up', 'Site visit', 'Booking', 'Payment', 'Reservation', 'Document', 'Task'];
    const cat = cats[i % cats.length];
    return {
      id: `ntf-${pad(i + 1, 3)}`,
      eventKey: `seed-notif-${i + 1}`,
      title: `${cat} Alert #${i + 1}`,
      description:
        cat === 'Follow-up' ? `Follow-up scheduled with ${leads[i % leads.length].fullName}.`
        : cat === 'Payment' ? `Payment ${payments[i % payments.length].receiptNo} recorded.`
        : cat === 'Booking' ? `Booking ${bookings[i % bookings.length].refNo} updated.`
        : cat === 'Reservation' ? `Reservation ${reservations[i % reservations.length].refNo} needs attention.`
        : cat === 'Document' ? `Document ${documents[i % documents.length].refNo} approaching expiry.`
        : `New ${cat.toLowerCase()} activity requires review.`,
      category: cat,
      relatedRoute:
        cat === 'Lead' ? '/leads'
        : cat === 'Follow-up' ? '/followups'
        : cat === 'Site visit' ? '/site-visits'
        : cat === 'Booking' ? '/bookings'
        : cat === 'Payment' ? '/finance/payments'
        : cat === 'Reservation' ? '/reservations'
        : cat === 'Document' ? '/documents/expiry'
        : '/tasks',
      isRead: i >= 12,
      createdAt: isoTs(subDays(now, Math.floor(i / 3))),
      updatedAt: isoTs(now),
      createdBy: 'system',
      updatedBy: 'system',
    };
  });

  // Activity Logs
  const activityLogs: ActivityLog[] = [
    ...bookings.slice(0, 12).map((b, i) => ({
      id: `act-b-${i + 1}`,
      userId: b.assignedEmployeeId,
      userName: employees.find((e) => e.id === b.assignedEmployeeId)?.name ?? 'Admin',
      action: 'BOOKING_CREATED',
      entityType: 'booking',
      entityId: b.id,
      entityRef: b.refNo,
      description: `Created booking ${b.refNo} (${b.status})`,
      branchId: b.branchId,
      createdAt: b.createdAt,
      updatedAt: b.createdAt,
      createdBy: b.assignedEmployeeId,
      updatedBy: b.assignedEmployeeId,
    })),
    ...leads.slice(0, 12).map((l, i) => ({
      id: `act-l-${i + 1}`,
      userId: l.assignedEmployeeId,
      userName: employees.find((e) => e.id === l.assignedEmployeeId)?.name ?? 'Admin',
      action: 'LEAD_CREATED',
      entityType: 'lead',
      entityId: l.id,
      entityRef: l.refNo,
      description: `New enquiry ${l.refNo} from ${l.source} for ${l.city}`,
      branchId: l.branchId,
      createdAt: l.createdAt,
      updatedAt: l.createdAt,
      createdBy: l.assignedEmployeeId,
      updatedBy: l.assignedEmployeeId,
    })),
  ];

  // Sequences initialized above seeded counts
  const sequences: NumberSequence[] = [
    { id: `PROP-${year}`, prefix: 'PROP', year, counter: properties.length },
    { id: `PRJ-${year}`, prefix: 'PRJ', year, counter: projects.length },
    { id: `OWN-${year}`, prefix: 'OWN', year, counter: owners.length },
    { id: `LEAD-${year}`, prefix: 'LEAD', year, counter: leads.length },
    { id: `CUST-${year}`, prefix: 'CUST', year, counter: customers.length },
    { id: `FUP-${year}`, prefix: 'FUP', year, counter: followUps.length },
    { id: `VIS-${year}`, prefix: 'VIS', year, counter: siteVisits.length },
    { id: `QT-${year}`, prefix: 'QT', year, counter: quotations.length },
    { id: `RES-${year}`, prefix: 'RES', year, counter: reservations.length },
    { id: `BKG-${year}`, prefix: 'BKG', year, counter: bookings.length },
    { id: `RNT-${year}`, prefix: 'RNT', year, counter: rentals.length },
    { id: `PAY-${year}`, prefix: 'PAY', year, counter: payments.length },
    { id: `REC-${year}`, prefix: 'REC', year, counter: payments.length },
    { id: `EXP-${year}`, prefix: 'EXP', year, counter: expenses.length },
    { id: `AGT-${year}`, prefix: 'AGT', year, counter: agents.length },
    { id: `COM-${year}`, prefix: 'COM', year, counter: commissions.length },
    { id: `CMP-${year}`, prefix: 'CMP', year, counter: campaigns.length },
    { id: `DOC-${year}`, prefix: 'DOC', year, counter: documents.length },
    { id: `TSK-${year}`, prefix: 'TSK', year, counter: tasks.length },
    { id: `REF-${year}`, prefix: 'REF', year, counter: refunds.length },
    { id: `CAN-${year}`, prefix: 'CAN', year, counter: cancellations.length },
  ];

  await db.transaction(
    'rw',
    [
      db.businessProfile, db.settings, db.sequences, db.branches, db.users,
      db.employees, db.teams, db.targets, db.agents, db.owners,
      db.projects, db.projectBlocks, db.properties, db.leads, db.leadInteractions,
      db.customers, db.followUps, db.siteVisits, db.quotations, db.reservations,
      db.bookings, db.rentals, db.installments, db.payments, db.refunds,
      db.cancellations, db.expenses, db.commissions, db.campaigns, db.documents,
      db.tasks, db.notifications, db.activityLogs,
    ],
    async () => {
      await db.businessProfile.put(businessProfile);
      await db.settings.put(settings);
      await db.sequences.bulkPut(sequences);
      await db.branches.bulkPut(branches);
      await db.users.bulkPut(users);
      await db.employees.bulkPut(employees);
      await db.teams.bulkPut(teams);
      await db.targets.bulkPut(targets);
      await db.agents.bulkPut(agents);
      await db.owners.bulkPut(owners);
      await db.projects.bulkPut(projects);
      await db.projectBlocks.bulkPut(projectBlocks);
      await db.properties.bulkPut(properties);
      await db.leads.bulkPut(leads);
      await db.leadInteractions.bulkPut(leadInteractions);
      await db.customers.bulkPut(customers);
      await db.followUps.bulkPut(followUps);
      await db.siteVisits.bulkPut(siteVisits);
      await db.quotations.bulkPut(quotations);
      await db.reservations.bulkPut(reservations);
      await db.bookings.bulkPut(bookings);
      await db.rentals.bulkPut(rentals);
      await db.installments.bulkPut(installments);
      await db.payments.bulkPut(payments);
      await db.refunds.bulkPut(refunds);
      await db.cancellations.bulkPut(cancellations);
      await db.expenses.bulkPut(expenses);
      await db.commissions.bulkPut(commissions);
      await db.campaigns.bulkPut(campaigns);
      await db.documents.bulkPut(documents);
      await db.tasks.bulkPut(tasks);
      await db.notifications.bulkPut(notifications);
      await db.activityLogs.bulkPut(activityLogs);
    }
  );
}
