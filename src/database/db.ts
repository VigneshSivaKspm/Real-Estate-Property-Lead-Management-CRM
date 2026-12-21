import Dexie, { type Table } from 'dexie';
import { BRANDING } from '@/config/branding';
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
  MarketingCampaign,
  NotificationItem,
  NumberSequence,
  Payment,
  ProjectBlock,
  Property,
  PropertyOwner,
  PropertyProject,
  Quotation,
  Refund,
  RentalTransaction,
  Reservation,
  SalesTarget,
  SavedReport,
  SiteVisit,
  Task,
  Team,
  User,
} from '@/types/models';
import { createId, nowISO } from '@/utils/format';

export class LeoRealEstateDB extends Dexie {
  businessProfile!: Table<BusinessProfile, string>;
  settings!: Table<ApplicationSettings, string>;
  sequences!: Table<NumberSequence, string>;
  branches!: Table<Branch, string>;
  users!: Table<User, string>;
  employees!: Table<Employee, string>;
  teams!: Table<Team, string>;
  targets!: Table<SalesTarget, string>;
  agents!: Table<Agent, string>;
  owners!: Table<PropertyOwner, string>;
  projects!: Table<PropertyProject, string>;
  projectBlocks!: Table<ProjectBlock, string>;
  properties!: Table<Property, string>;
  leads!: Table<Lead, string>;
  leadInteractions!: Table<LeadInteraction, string>;
  customers!: Table<Customer, string>;
  followUps!: Table<FollowUp, string>;
  siteVisits!: Table<SiteVisit, string>;
  quotations!: Table<Quotation, string>;
  reservations!: Table<Reservation, string>;
  bookings!: Table<Booking, string>;
  rentals!: Table<RentalTransaction, string>;
  installments!: Table<Installment, string>;
  payments!: Table<Payment, string>;
  refunds!: Table<Refund, string>;
  cancellations!: Table<CancellationRequest, string>;
  expenses!: Table<Expense, string>;
  commissions!: Table<Commission, string>;
  campaigns!: Table<MarketingCampaign, string>;
  documents!: Table<DocumentRecord, string>;
  tasks!: Table<Task, string>;
  notifications!: Table<NotificationItem, string>;
  activityLogs!: Table<ActivityLog, string>;
  savedReports!: Table<SavedReport, string>;

  constructor() {
    super(BRANDING.dbName);
    this.version(1).stores({
      businessProfile: 'id',
      settings: 'id',
      sequences: 'id, prefix, year',
      branches: 'id, code, status',
      users: 'id, role, branchId, status',
      employees: 'id, employeeCode, role, branchId, teamId, status',
      teams: 'id, branchId, leaderId, status',
      targets: 'id, assigneeType, assigneeId, startDate',
      agents: 'id, refNo, agentType, branchId, status',
      owners: 'id, refNo, city, branchId, status',
      projects: 'id, refNo, city, status, branchId, managerId',
      projectBlocks: 'id, projectId',
      properties: 'id, refNo, category, type, transactionType, status, city, projectId, ownerId, assignedEmployeeId, assignedAgentId, branchId',
      leads: 'id, refNo, normalizedPhone, source, stage, priority, assignedEmployeeId, campaignId, branchId, enquiryDate',
      leadInteractions: 'id, leadId, customerId, employeeId, interactionDate',
      customers: 'id, refNo, normalizedPhone, customerType, assignedEmployeeId, branchId, status',
      followUps: 'id, refNo, leadId, customerId, assignedEmployeeId, scheduledDate, status',
      siteVisits: 'id, refNo, leadId, customerId, propertyId, projectId, assignedEmployeeId, visitDate, status',
      quotations: 'id, refNo, leadId, customerId, propertyId, status, quotationDate',
      reservations: 'id, refNo, customerId, propertyId, status, expiryDate',
      bookings: 'id, refNo, customerId, propertyId, projectId, status, registrationStatus, bookingDate, assignedEmployeeId, agentId, branchId',
      rentals: 'id, refNo, tenantId, propertyId, status, endDate',
      installments: 'id, bookingId, customerId, dueDate, status',
      payments: 'id, refNo, receiptNo, customerId, bookingId, rentalId, propertyId, paymentDate, status, category',
      refunds: 'id, refNo, customerId, bookingId, status',
      cancellations: 'id, refNo, bookingId, customerId, status',
      expenses: 'id, refNo, expenseDate, category, branchId, projectId, campaignId, status',
      commissions: 'id, refNo, agentId, bookingId, status',
      campaigns: 'id, refNo, platform, projectId, status, startDate',
      documents: 'id, refNo, category, entityType, entityId, verificationStatus, expiryDate',
      tasks: 'id, refNo, assignedUserId, dueDate, status, priority',
      notifications: 'id, eventKey, category, isRead, createdAt',
      activityLogs: 'id, entityType, entityId, action, createdAt',
      savedReports: 'id, dataset',
    });
  }
}

export const db = new LeoRealEstateDB();

export async function nextRefNumber(prefix: string): Promise<string> {
  const year = new Date().getFullYear();
  const id = `${prefix}-${year}`;
  return db.transaction('rw', db.sequences, async () => {
    const existing = await db.sequences.get(id);
    const next = (existing?.counter ?? 0) + 1;
    await db.sequences.put({ id, prefix, year, counter: next });
    return `${prefix}-${year}-${String(next).padStart(4, '0')}`;
  });
}

export async function logActivity(params: {
  userId: string;
  userName: string;
  action: string;
  entityType: string;
  entityId: string;
  entityRef: string;
  description: string;
  previousValue?: string;
  newValue?: string;
  branchId?: string;
}): Promise<void> {
  const ts = nowISO();
  await db.activityLogs.add({
    id: createId(),
    createdAt: ts,
    updatedAt: ts,
    createdBy: params.userId,
    updatedBy: params.userId,
    branchId: params.branchId,
    userId: params.userId,
    userName: params.userName,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId,
    entityRef: params.entityRef,
    description: params.description,
    previousValue: params.previousValue,
    newValue: params.newValue,
  });
}

export async function detectAndExpireReservations(): Promise<number> {
  const today = new Date().toISOString().slice(0, 10);
  const active = await db.reservations.where('status').equals('Active').toArray();
  let expiredCount = 0;

  for (const res of active) {
    if (res.expiryDate.slice(0, 10) < today) {
      await db.transaction('rw', db.reservations, db.properties, db.activityLogs, db.notifications, async () => {
        await db.reservations.update(res.id, { status: 'Expired', updatedAt: nowISO() });
        const prop = await db.properties.get(res.propertyId);
        if (prop && prop.status === 'Reserved') {
          await db.properties.update(prop.id, { status: 'Available', updatedAt: nowISO() });
        }
        await db.activityLogs.add({
          id: createId(),
          createdAt: nowISO(),
          updatedAt: nowISO(),
          createdBy: 'system',
          updatedBy: 'system',
          userId: 'system',
          userName: 'System',
          action: 'RESERVATION_EXPIRED',
          entityType: 'reservation',
          entityId: res.id,
          entityRef: res.refNo,
          description: `Reservation ${res.refNo} expired automatically and released property inventory.`,
        });
        const eventKey = `res-expired-${res.id}`;
        const existingNotif = await db.notifications.where('eventKey').equals(eventKey).first();
        if (!existingNotif) {
          await db.notifications.add({
            id: createId(),
            eventKey,
            title: 'Reservation Expired',
            description: `Reservation ${res.refNo} has expired and the property is now Available.`,
            category: 'Reservation',
            relatedRoute: '/reservations',
            isRead: false,
            createdAt: nowISO(),
            updatedAt: nowISO(),
            createdBy: 'system',
            updatedBy: 'system',
          });
        }
      });
      expiredCount += 1;
    }
  }
  return expiredCount;
}

export async function exportFullBackup(): Promise<Record<string, unknown>> {
  const payload: Record<string, unknown> = {
    meta: {
      app: BRANDING.productName,
      company: BRANDING.companyName,
      version: 1,
      exportedAt: nowISO(),
    },
    tables: {},
  };
  const tablesObj: Record<string, unknown[]> = {};
  for (const table of db.tables) {
    tablesObj[table.name] = await table.toArray();
  }
  payload.tables = tablesObj;
  return payload;
}

export async function restoreFullBackup(payload: {
  meta?: { version?: number };
  tables?: Record<string, unknown[]>;
}): Promise<Record<string, number>> {
  if (!payload || typeof payload !== 'object' || !payload.tables || typeof payload.tables !== 'object') {
    throw new Error('Invalid backup format: missing tables object.');
  }
  const counts: Record<string, number> = {};
  const validNames = new Set(db.tables.map((t) => t.name));

  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      if (table.name in payload.tables! && Array.isArray(payload.tables![table.name])) {
        await table.clear();
        const rows = payload.tables![table.name] as unknown[];
        if (rows.length > 0 && validNames.has(table.name)) {
          await table.bulkPut(rows as never[]);
        }
        counts[table.name] = rows.length;
      }
    }
  });
  return counts;
}

export async function clearAllDatabaseTables(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear();
    }
  });
}
