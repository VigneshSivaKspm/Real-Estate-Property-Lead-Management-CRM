export type RoleName =
  | 'super_admin'
  | 'business_owner'
  | 'branch_manager'
  | 'sales_manager'
  | 'sales_executive'
  | 'telecalling_executive'
  | 'site_visit_coordinator'
  | 'accountant'
  | 'marketing_manager'
  | 'documentation_executive'
  | 'external_agent';

export type PermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'archive'
  | 'delete'
  | 'assign'
  | 'approve'
  | 'reject'
  | 'export'
  | 'manage_settings';

export type ModuleKey =
  | 'dashboard'
  | 'workspace'
  | 'properties'
  | 'projects'
  | 'inventory'
  | 'owners'
  | 'leads'
  | 'pipeline'
  | 'customers'
  | 'followups'
  | 'site_visits'
  | 'quotations'
  | 'reservations'
  | 'bookings'
  | 'sales'
  | 'rentals'
  | 'finance'
  | 'payments'
  | 'installments'
  | 'refunds'
  | 'expenses'
  | 'agents'
  | 'commissions'
  | 'employees'
  | 'teams'
  | 'targets'
  | 'marketing'
  | 'documents'
  | 'tasks'
  | 'calendar'
  | 'notifications'
  | 'reports'
  | 'settings'
  | 'activity';

export type AreaUnit = 'sqft' | 'sqm' | 'acre' | 'cent' | 'ground' | 'hectare';

export type PropertyCategory =
  | 'Residential'
  | 'Commercial'
  | 'Land'
  | 'Agricultural'
  | 'Industrial';

export type PropertyType =
  | 'Apartment'
  | 'Independent house'
  | 'Villa'
  | 'Duplex house'
  | 'Residential plot'
  | 'Commercial plot'
  | 'Office space'
  | 'Retail shop'
  | 'Showroom'
  | 'Warehouse'
  | 'Industrial building'
  | 'Agricultural land'
  | 'Gated community plot';

export type TransactionType = 'sale' | 'rent' | 'lease';

export type OwnershipType = 'individual' | 'builder' | 'developer' | 'company';

export type PropertyStatus =
  | 'Draft'
  | 'Available'
  | 'Under negotiation'
  | 'Reserved'
  | 'Booked'
  | 'Sold'
  | 'Rented'
  | 'On hold'
  | 'Inactive'
  | 'Archived';

export type ProjectType =
  | 'Apartment Development'
  | 'Gated Community'
  | 'Plotted Layout'
  | 'Villa Project'
  | 'Commercial Complex'
  | 'Mixed Use';

export type ProjectStatus =
  | 'Planning'
  | 'Pre-launch'
  | 'Launched'
  | 'Under development'
  | 'Ready for possession'
  | 'Completed'
  | 'On hold'
  | 'Archived';

export type LeadSourceName =
  | 'Website'
  | 'Facebook Ads'
  | 'Instagram Ads'
  | 'Google Ads'
  | 'Organic social media'
  | 'Property portal'
  | 'Walk-in'
  | 'Telephone enquiry'
  | 'WhatsApp enquiry'
  | 'Referral'
  | 'Broker'
  | 'Existing customer'
  | 'Exhibition'
  | 'Outdoor advertising'
  | 'Other';

export type LeadStage =
  | 'New enquiry'
  | 'Contacted'
  | 'Qualified'
  | 'Property suggested'
  | 'Site visit scheduled'
  | 'Site visit completed'
  | 'Negotiation'
  | 'Booking pending'
  | 'Converted'
  | 'On hold'
  | 'Lost';

export type LeadPriority = 'Hot' | 'Warm' | 'Cold';

export type CustomerType =
  | 'Buyer'
  | 'Seller'
  | 'Tenant'
  | 'Landlord'
  | 'Investor'
  | 'Existing customer';

export type FollowUpType =
  | 'Phone call'
  | 'WhatsApp'
  | 'Email'
  | 'In-person meeting'
  | 'Property discussion'
  | 'Site visit reminder'
  | 'Quotation follow-up'
  | 'Booking follow-up'
  | 'Payment reminder';

export type FollowUpStatus =
  | 'Pending'
  | 'Completed'
  | 'Rescheduled'
  | 'Cancelled'
  | 'Overdue';

export type SiteVisitStatus =
  | 'Scheduled'
  | 'Confirmed'
  | 'In progress'
  | 'Completed'
  | 'Rescheduled'
  | 'Cancelled'
  | 'No-show';

export type QuotationStatus =
  | 'Draft'
  | 'Issued'
  | 'Accepted'
  | 'Rejected'
  | 'Expired'
  | 'Converted'
  | 'Cancelled';

export type ReservationStatus = 'Active' | 'Converted' | 'Expired' | 'Cancelled';

export type BookingStatus =
  | 'Draft'
  | 'Pending approval'
  | 'Confirmed'
  | 'Agreement pending'
  | 'Agreement completed'
  | 'Registration pending'
  | 'Registered'
  | 'Completed'
  | 'Cancellation requested'
  | 'Cancelled';

export type RegistrationStatus =
  | 'Not started'
  | 'Documents pending'
  | 'Scheduled'
  | 'Registered';

export type RentalStatus =
  | 'Pending'
  | 'Active'
  | 'Expiring soon'
  | 'Renewal pending'
  | 'Completed'
  | 'Terminated';

export type PaymentCategory =
  | 'Reservation advance'
  | 'Booking advance'
  | 'Installment'
  | 'Final settlement'
  | 'Rental payment'
  | 'Security deposit'
  | 'Brokerage'
  | 'Service fee'
  | 'Other';

export type PaymentMethod =
  | 'Cash'
  | 'UPI'
  | 'Bank transfer'
  | 'Cheque'
  | 'Demand draft'
  | 'Card'
  | 'Other';

export type PaymentStatus =
  | 'Pending verification'
  | 'Confirmed'
  | 'Failed'
  | 'Reversed';

export type InstallmentStatus =
  | 'Upcoming'
  | 'Due'
  | 'Partially paid'
  | 'Paid'
  | 'Overdue'
  | 'Cancelled';

export type RefundStatus =
  | 'Requested'
  | 'Under review'
  | 'Approved'
  | 'Rejected'
  | 'Recorded as refunded';

export type ExpenseCategory =
  | 'Marketing'
  | 'Office rent'
  | 'Employee travel'
  | 'Site visit transport'
  | 'Property maintenance'
  | 'Documentation'
  | 'Printing'
  | 'Brokerage expense'
  | 'Utilities'
  | 'Office supplies'
  | 'Professional fees'
  | 'Other';

export type ExpenseStatus =
  | 'Draft'
  | 'Pending approval'
  | 'Approved'
  | 'Rejected'
  | 'Paid';

export type AgentType =
  | 'Internal sales executive'
  | 'External broker'
  | 'Channel partner'
  | 'Referral partner'
  | 'Property consultant';

export type CommissionStatus =
  | 'Estimated'
  | 'Pending eligibility'
  | 'Eligible'
  | 'Approved'
  | 'Partially paid'
  | 'Paid'
  | 'Reversed';

export type CampaignPlatform =
  | 'Facebook'
  | 'Instagram'
  | 'Google'
  | 'YouTube'
  | 'Property portal'
  | 'Outdoor advertising'
  | 'Referral'
  | 'Exhibition'
  | 'Other';

export type CampaignStatus =
  | 'Planned'
  | 'Active'
  | 'Paused'
  | 'Completed'
  | 'Cancelled';

export type DocumentCategory = 'Property' | 'Customer' | 'Booking' | 'Owner' | 'Agent' | 'Expense';

export type DocumentVerificationStatus =
  | 'Pending'
  | 'Under review'
  | 'Verified in demo'
  | 'Rejected'
  | 'Expired';

export type TaskStatus = 'Pending' | 'In progress' | 'Completed' | 'Overdue' | 'Cancelled';

export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  branchId?: string;
  archivedAt?: string;
}

export interface BusinessProfile {
  id: string;
  businessName: string;
  logoUrl: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  email: string;
  website: string;
  gstinRef: string;
  reraRef: string;
  businessType: string;
  authorizedSignatory: string;
  receiptFooter: string;
  quotationTerms: string;
  updatedAt: string;
}

export interface Branch extends BaseEntity {
  code: string;
  name: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  managerId?: string;
  status: 'Active' | 'Inactive';
}

export interface User extends BaseEntity {
  employeeId?: string;
  agentId?: string;
  name: string;
  email: string;
  phone: string;
  role: RoleName;
  department: string;
  designation: string;
  avatarInitials: string;
  status: 'Active' | 'Inactive';
}

export interface Team extends BaseEntity {
  name: string;
  leaderId: string;
  memberIds: string[];
  territory: string;
  projectIds: string[];
  monthlyTargetPaise: number;
  status: 'Active' | 'Inactive';
}

export interface Employee extends BaseEntity {
  employeeCode: string;
  name: string;
  role: RoleName;
  department: string;
  teamId?: string;
  managerId?: string;
  phone: string;
  email: string;
  joiningDate: string;
  territory: string;
  monthlySalesTargetPaise: number;
  monthlyLeadTarget: number;
  monthlyVisitTarget: number;
  status: 'Active' | 'Inactive';
  notes?: string;
}

export interface SalesTarget extends BaseEntity {
  targetType: 'Monthly' | 'Quarterly';
  periodLabel: string;
  startDate: string;
  endDate: string;
  assigneeType: 'Employee' | 'Team' | 'Branch' | 'Project';
  assigneeId: string;
  assigneeName: string;
  salesValueTargetPaise: number;
  bookingTarget: number;
  leadConversionTarget: number;
  siteVisitTarget: number;
  collectionTargetPaise: number;
}

export interface PropertyOwner extends BaseEntity {
  refNo: string;
  name: string;
  ownerType: 'Individual' | 'Company';
  contactPerson?: string;
  phone: string;
  alternatePhone?: string;
  email?: string;
  address: string;
  city: string;
  district: string;
  panRef?: string;
  preferredComm: 'Phone' | 'WhatsApp' | 'Email';
  brokeragePct: number;
  agreementStart?: string;
  agreementExpiry?: string;
  bankDetailsMasked?: string;
  notes?: string;
  status: 'Active' | 'Inactive' | 'Archived';
}

export interface PropertyProject extends BaseEntity {
  refNo: string;
  name: string;
  developerName: string;
  description: string;
  projectType: ProjectType;
  address: string;
  city: string;
  district: string;
  totalLandAreaSqft: number;
  areaUnit: AreaUnit;
  numberOfBlocks: number;
  numberOfFloors: number;
  launchDate: string;
  expectedCompletionDate: string;
  possessionDate: string;
  reraRef?: string;
  approvalRefs?: string;
  amenities: string[];
  managerId: string;
  status: ProjectStatus;
  coverImage: string;
  gallery: string[];
  notes?: string;
}

export interface ProjectBlock extends BaseEntity {
  projectId: string;
  name: string;
  floors: number;
  unitsPerFloor: number;
  notes?: string;
}

export interface Property extends BaseEntity {
  refNo: string;
  title: string;
  description: string;
  category: PropertyCategory;
  type: PropertyType;
  transactionType: TransactionType;
  ownershipType: OwnershipType;
  ownerId?: string;
  assignedAgentId?: string;
  assignedEmployeeId?: string;
  projectId?: string;
  blockId?: string;
  unitNumber?: string;
  // Location
  doorNo?: string;
  street?: string;
  areaName: string;
  village?: string;
  taluk?: string;
  district: string;
  city: string;
  state: string;
  pincode: string;
  landmark?: string;
  latitude?: number;
  longitude?: number;
  mapUrl?: string;
  // Specs
  landAreaSqft: number;
  builtUpAreaSqft: number;
  carpetAreaSqft?: number;
  superBuiltUpAreaSqft?: number;
  displayAreaUnit: AreaUnit;
  bedrooms: number;
  bathrooms: number;
  balconies: number;
  floors: number;
  floorNumber?: number;
  facing: string;
  furnishing: string;
  parking: string;
  propertyAge?: string;
  constructionStatus: string;
  roadWidth?: string;
  frontage?: string;
  plotDimensions?: string;
  waterAvailability?: string;
  electricityAvailability?: string;
  amenities: string[];
  nearbyFacilities?: string;
  // Financials (all stored in integer paise)
  askingPricePaise: number;
  minNegotiablePricePaise: number;
  pricePerSqftPaise: number;
  monthlyRentPaise?: number;
  securityDepositPaise?: number;
  maintenanceChargePaise?: number;
  brokeragePct: number;
  fixedBrokeragePaise?: number;
  registrationEstimatePaise?: number;
  additionalChargesPaise?: number;
  negotiable: boolean;
  // Legal
  surveyNumber?: string;
  pattaNumber?: string;
  documentNumber?: string;
  reraNumber?: string;
  dtcpRef?: string;
  cmdaRef?: string;
  approvalStatus: 'Approved' | 'Pending' | 'In review' | 'Not applicable';
  ecStatus: 'Clear' | 'Pending' | 'Not checked';
  verificationStatus: 'Verified in demo' | 'Pending' | 'Rejected';
  legalNotes?: string;
  // Media & listing
  coverImage: string;
  gallery: string[];
  videoUrl?: string;
  listingDate: string;
  listingExpiryDate?: string;
  status: PropertyStatus;
  featured: boolean;
  tags: string[];
  internalNotes?: string;
}

export interface Lead extends BaseEntity {
  refNo: string;
  fullName: string;
  phone: string;
  normalizedPhone: string;
  alternatePhone?: string;
  email?: string;
  city: string;
  preferredComm: 'Phone' | 'WhatsApp' | 'Email';
  // Requirement
  requirementType: 'Buy' | 'Rent' | 'Lease' | 'Invest';
  preferredCategory: PropertyCategory;
  preferredType?: PropertyType;
  preferredProjectId?: string;
  preferredLocations: string[];
  minBudgetPaise: number;
  maxBudgetPaise: number;
  minAreaSqft?: number;
  maxAreaSqft?: number;
  bedrooms?: number;
  facingPreference?: string;
  furnishingPreference?: string;
  purchaseTimeline: 'Immediate' | 'Within 30 days' | '1-3 months' | '3-6 months' | '6+ months';
  financingNeeded: boolean;
  loanReady: boolean;
  additionalRequirements?: string;
  // Lead metadata
  source: LeadSourceName;
  campaignId?: string;
  assignedEmployeeId: string;
  agentId?: string;
  teamId?: string;
  stage: LeadStage;
  priority: LeadPriority;
  priorityOverrideReason?: string;
  leadScore: number;
  estimatedDealValuePaise: number;
  enquiryDate: string;
  lastContactedAt?: string;
  nextFollowUpDate?: string;
  nextFollowUpTime?: string;
  lostReason?: string;
  convertedCustomerId?: string;
  shortlistedPropertyIds: string[];
  tags: string[];
  notes?: string;
}

export interface LeadInteraction extends BaseEntity {
  leadId: string;
  customerId?: string;
  type: 'Call' | 'WhatsApp' | 'Email' | 'Meeting' | 'Note' | 'Site visit' | 'Stage change';
  summary: string;
  outcome?: string;
  employeeId: string;
  interactionDate: string;
}

export interface Customer extends BaseEntity {
  refNo: string;
  fullName: string;
  phone: string;
  normalizedPhone: string;
  alternatePhone?: string;
  email?: string;
  address: string;
  city: string;
  district: string;
  pincode?: string;
  occupation?: string;
  customerType: CustomerType;
  preferredComm: 'Phone' | 'WhatsApp' | 'Email';
  preferredCategory?: PropertyCategory;
  budgetMinPaise?: number;
  budgetMaxPaise?: number;
  requirementSummary?: string;
  assignedEmployeeId: string;
  sourceLeadId?: string;
  shortlistedPropertyIds: string[];
  tags: string[];
  notes?: string;
  status: 'Active' | 'Inactive' | 'Archived';
}

export interface FollowUp extends BaseEntity {
  refNo: string;
  leadId?: string;
  customerId?: string;
  contactName: string;
  contactPhone: string;
  type: FollowUpType;
  assignedEmployeeId: string;
  scheduledDate: string;
  scheduledTime: string;
  priority: LeadPriority;
  status: FollowUpStatus;
  subject: string;
  outcome?: string;
  notes?: string;
  completedAt?: string;
  reminderEnabled: boolean;
}

export interface SiteVisit extends BaseEntity {
  refNo: string;
  leadId?: string;
  customerId?: string;
  visitorName: string;
  visitorPhone: string;
  propertyId: string;
  projectId?: string;
  assignedEmployeeId: string;
  coordinatorId?: string;
  visitDate: string;
  startTime: string;
  endTime: string;
  meetingLocation: string;
  visitorsCount: number;
  transportRequired: boolean;
  pickupLocation?: string;
  specialInstructions?: string;
  status: SiteVisitStatus;
  notes?: string;
  feedback?: {
    interestLevel: 'High' | 'Medium' | 'Low' | 'Not interested';
    rating: number;
    locationFeedback?: string;
    budgetFeedback?: string;
    conditionFeedback?: string;
    objections?: string;
    alternativeRequirement?: string;
    nextAction?: string;
    followUpDate?: string;
    executiveNotes?: string;
    recordedAt: string;
  };
}

export interface QuotationLineItem {
  id: string;
  label: string;
  amountPaise: number;
}

export interface Quotation extends BaseEntity {
  refNo: string;
  leadId?: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  propertyId: string;
  projectId?: string;
  quotationDate: string;
  validUntil: string;
  pricingAreaSqft: number;
  ratePerSqftPaise: number;
  basePricePaise: number;
  discountType: 'Fixed' | 'Percentage';
  discountValue: number;
  discountAmountPaise: number;
  registrationEstimatePaise: number;
  maintenanceChargePaise: number;
  parkingChargePaise: number;
  developmentChargePaise: number;
  brokeragePaise: number;
  taxPct: number;
  taxAmountPaise: number;
  lineItems: QuotationLineItem[];
  totalAmountPaise: number;
  status: QuotationStatus;
  assignedEmployeeId: string;
  terms?: string;
  notes?: string;
}

export interface Reservation extends BaseEntity {
  refNo: string;
  customerId: string;
  propertyId: string;
  quotationId?: string;
  reservationDate: string;
  expiryDate: string;
  agreedValuePaise: number;
  reservationAmountPaise: number;
  paymentRef?: string;
  assignedEmployeeId: string;
  status: ReservationStatus;
  convertedBookingId?: string;
  terms?: string;
  notes?: string;
}

export interface Booking extends BaseEntity {
  refNo: string;
  customerId: string;
  sourceLeadId?: string;
  propertyId: string;
  projectId?: string;
  quotationId?: string;
  reservationId?: string;
  bookingDate: string;
  agreedPricePaise: number;
  discountPaise: number;
  additionalChargesPaise: number;
  taxPct: number;
  taxAmountPaise: number;
  finalValuePaise: number;
  bookingAmountPaise: number;
  assignedEmployeeId: string;
  agentId?: string;
  commissionPct: number;
  expectedRegistrationDate?: string;
  actualRegistrationDate?: string;
  agreementDate?: string;
  possessionDate?: string;
  status: BookingStatus;
  registrationStatus: RegistrationStatus;
  terms?: string;
  notes?: string;
  cancellationReason?: string;
}

export interface RentalTransaction extends BaseEntity {
  refNo: string;
  tenantId: string;
  ownerId?: string;
  propertyId: string;
  startDate: string;
  endDate: string;
  monthlyRentPaise: number;
  securityDepositPaise: number;
  maintenancePaise: number;
  rentDueDay: number;
  brokeragePaise: number;
  renewalDate: string;
  noticePeriodDays: number;
  assignedEmployeeId: string;
  status: RentalStatus;
  notes?: string;
}

export interface Installment extends BaseEntity {
  bookingId: string;
  customerId: string;
  installmentNumber: number;
  name: string;
  dueDate: string;
  dueAmountPaise: number;
  paidAmountPaise: number;
  milestone?: string;
  status: InstallmentStatus;
  notes?: string;
}

export interface Payment extends BaseEntity {
  refNo: string;
  receiptNo: string;
  customerId: string;
  bookingId?: string;
  rentalId?: string;
  reservationId?: string;
  propertyId: string;
  installmentId?: string;
  category: PaymentCategory;
  amountPaise: number;
  paymentDate: string;
  method: PaymentMethod;
  transactionRef?: string;
  bankName?: string;
  chequeNumber?: string;
  chequeDate?: string;
  receivedById: string;
  status: PaymentStatus;
  reversalReason?: string;
  notes?: string;
}

export interface Refund extends BaseEntity {
  refNo: string;
  customerId: string;
  bookingId?: string;
  rentalId?: string;
  paymentId?: string;
  amountPaise: number;
  cancellationChargePaise: number;
  reason: string;
  refundDate: string;
  method: PaymentMethod;
  status: RefundStatus;
  approvedBy?: string;
  notes?: string;
}

export interface CancellationRequest extends BaseEntity {
  refNo: string;
  bookingId: string;
  customerId: string;
  propertyId: string;
  reason: string;
  requestedDate: string;
  totalPaidPaise: number;
  cancellationChargePaise: number;
  eligibleRefundPaise: number;
  status: 'Requested' | 'Under review' | 'Approved' | 'Rejected' | 'Completed';
  approvedBy?: string;
  notes?: string;
}

export interface Expense extends BaseEntity {
  refNo: string;
  expenseDate: string;
  category: ExpenseCategory;
  description: string;
  projectId?: string;
  campaignId?: string;
  vendor?: string;
  amountPaise: number;
  method: PaymentMethod;
  referenceNo?: string;
  recordedById: string;
  status: ExpenseStatus;
  approvedBy?: string;
  notes?: string;
}

export interface Agent extends BaseEntity {
  refNo: string;
  name: string;
  agentType: AgentType;
  companyName?: string;
  phone: string;
  alternatePhone?: string;
  email?: string;
  address?: string;
  territory: string;
  commissionType: 'Percentage' | 'Fixed';
  commissionPct: number;
  fixedCommissionPaise: number;
  agreementStart?: string;
  agreementExpiry?: string;
  reraRef?: string;
  status: 'Active' | 'Inactive' | 'Archived';
  notes?: string;
}

export interface Commission extends BaseEntity {
  refNo: string;
  agentId: string;
  bookingId: string;
  propertyId: string;
  eligibleBasePaise: number;
  ratePct: number;
  splitPct: number;
  amountPaise: number;
  paidAmountPaise: number;
  triggerType: 'Booking' | 'Collection' | 'Registration';
  status: CommissionStatus;
  notes?: string;
}

export interface MarketingCampaign extends BaseEntity {
  refNo: string;
  name: string;
  platform: CampaignPlatform;
  objective: string;
  projectId?: string;
  targetLocation: string;
  audienceDescription?: string;
  startDate: string;
  endDate: string;
  budgetPaise: number;
  actualSpendPaise: number;
  managerId: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  status: CampaignStatus;
  notes?: string;
}

export interface DocumentRecord extends BaseEntity {
  refNo: string;
  title: string;
  category: DocumentCategory;
  documentType: string;
  entityType: 'property' | 'customer' | 'booking' | 'owner' | 'agent' | 'expense';
  entityId: string;
  entityLabel: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  fileDataUrl?: string;
  referenceNumber?: string;
  issueDate?: string;
  expiryDate?: string;
  verificationStatus: DocumentVerificationStatus;
  uploadedById: string;
  notes?: string;
}

export interface Task extends BaseEntity {
  refNo: string;
  title: string;
  description?: string;
  relatedEntityType?: 'lead' | 'property' | 'customer' | 'booking';
  relatedEntityId?: string;
  relatedEntityLabel?: string;
  assignedUserId: string;
  startDate: string;
  dueDate: string;
  priority: LeadPriority;
  status: TaskStatus;
  completedAt?: string;
  checklist?: { id: string; label: string; done: boolean }[];
  notes?: string;
}

export interface NotificationItem extends BaseEntity {
  eventKey?: string;
  title: string;
  description: string;
  category:
    | 'Lead'
    | 'Follow-up'
    | 'Site visit'
    | 'Booking'
    | 'Payment'
    | 'Reservation'
    | 'Document'
    | 'Commission'
    | 'Task'
    | 'Target';
  relatedRoute?: string;
  isRead: boolean;
  dismissed?: boolean;
}

export interface ActivityLog extends BaseEntity {
  userId: string;
  userName: string;
  action: string;
  entityType: string;
  entityId: string;
  entityRef: string;
  description: string;
  previousValue?: string;
  newValue?: string;
}

export interface SavedReport extends BaseEntity {
  name: string;
  dataset: 'properties' | 'leads' | 'bookings' | 'payments' | 'expenses' | 'commissions' | 'visits';
  columns: string[];
  filters: Record<string, string>;
  groupBy?: string;
  sortBy?: string;
}

export interface ApplicationSettings {
  id: string;
  groundToSqft: number;
  reservationValidityDays: number;
  bookingApprovalRequired: boolean;
  defaultBookingAmountPaise: number;
  defaultTaxPct: number;
  defaultBrokeragePct: number;
  cancellationChargePct: number;
  documentExpiryReminderDays: number;
  currencyCode: string;
  dateFormat: string;
  financialYearStartMonth: number;
  leadScoringWeights: {
    contactVerified: number;
    requirementDefined: number;
    budgetDefined: number;
    timelineDefined: number;
    engagementHistory: number;
    completedSiteVisit: number;
    financingReady: number;
  };
  priorityThresholds: {
    hot: number;
    warm: number;
  };
  stageProbabilities: Record<LeadStage, number>;
  notificationPrefs: {
    followUps: boolean;
    siteVisits: boolean;
    payments: boolean;
    tasks: boolean;
    reservations: boolean;
    documents: boolean;
  };
  updatedAt: string;
}

export interface NumberSequence {
  id: string;
  prefix: string;
  year: number;
  counter: number;
}
