import type {
  AreaUnit,
  ExpenseCategory,
  FollowUpType,
  LeadSourceName,
  LeadStage,
  PaymentCategory,
  PaymentMethod,
  PropertyCategory,
  PropertyStatus,
  PropertyType,
  RoleName,
} from '@/types/models';

export const AREA_TO_SQFT: Record<AreaUnit, number> = {
  sqft: 1,
  sqm: 10.7639,
  acre: 43560,
  cent: 435.6,
  ground: 2400,
  hectare: 107639.104,
};

export const AREA_UNIT_LABELS: Record<AreaUnit, string> = {
  sqft: 'Sq. Ft.',
  sqm: 'Sq. M.',
  acre: 'Acres',
  cent: 'Cents',
  ground: 'Grounds',
  hectare: 'Hectares',
};

export const PROPERTY_CATEGORIES: PropertyCategory[] = [
  'Residential',
  'Commercial',
  'Land',
  'Agricultural',
  'Industrial',
];

export const PROPERTY_TYPES: PropertyType[] = [
  'Apartment',
  'Independent house',
  'Villa',
  'Duplex house',
  'Residential plot',
  'Commercial plot',
  'Office space',
  'Retail shop',
  'Showroom',
  'Warehouse',
  'Industrial building',
  'Agricultural land',
  'Gated community plot',
];

export const PROPERTY_TYPES_BY_CATEGORY: Record<PropertyCategory, PropertyType[]> = {
  Residential: ['Apartment', 'Independent house', 'Villa', 'Duplex house', 'Residential plot', 'Gated community plot'],
  Commercial: ['Commercial plot', 'Office space', 'Retail shop', 'Showroom'],
  Land: ['Residential plot', 'Commercial plot', 'Gated community plot', 'Agricultural land'],
  Agricultural: ['Agricultural land'],
  Industrial: ['Warehouse', 'Industrial building', 'Commercial plot'],
};

export const PROPERTY_STATUSES: PropertyStatus[] = [
  'Draft',
  'Available',
  'Under negotiation',
  'Reserved',
  'Booked',
  'Sold',
  'Rented',
  'On hold',
  'Inactive',
  'Archived',
];

export const FACING_DIRECTIONS = [
  'East',
  'West',
  'North',
  'South',
  'North-East',
  'North-West',
  'South-East',
  'South-West',
] as const;

export const FURNISHING_STATUSES = [
  'Unfurnished',
  'Semi-furnished',
  'Fully furnished',
] as const;

export const CONSTRUCTION_STATUSES = [
  'Ready to move',
  'Under construction',
  'New launch',
  'Resale',
  'Plot / Open land',
] as const;

export const COMMON_AMENITIES = [
  'Car Parking',
  'Power Backup',
  '24/7 Security',
  'CCTV Surveillance',
  'Lift',
  'Gymnasium',
  'Swimming Pool',
  'Clubhouse',
  'Children Play Area',
  'Rainwater Harvesting',
  'Solar Street Lights',
  'Gated Compound Wall',
  'Borewell & Corp Water',
  'EV Charging Point',
  'Landscaped Park',
  'Fire Safety System',
] as const;

export const LEAD_SOURCES: LeadSourceName[] = [
  'Website',
  'Facebook Ads',
  'Instagram Ads',
  'Google Ads',
  'Organic social media',
  'Property portal',
  'Walk-in',
  'Telephone enquiry',
  'WhatsApp enquiry',
  'Referral',
  'Broker',
  'Existing customer',
  'Exhibition',
  'Outdoor advertising',
  'Other',
];

export const LEAD_STAGES: LeadStage[] = [
  'New enquiry',
  'Contacted',
  'Qualified',
  'Property suggested',
  'Site visit scheduled',
  'Site visit completed',
  'Negotiation',
  'Booking pending',
  'Converted',
  'On hold',
  'Lost',
];

export const ACTIVE_PIPELINE_STAGES: LeadStage[] = [
  'New enquiry',
  'Contacted',
  'Qualified',
  'Property suggested',
  'Site visit scheduled',
  'Site visit completed',
  'Negotiation',
  'Booking pending',
  'Converted',
  'Lost',
];

export const DEFAULT_STAGE_PROBABILITIES: Record<LeadStage, number> = {
  'New enquiry': 5,
  Contacted: 15,
  Qualified: 25,
  'Property suggested': 35,
  'Site visit scheduled': 45,
  'Site visit completed': 60,
  Negotiation: 75,
  'Booking pending': 90,
  Converted: 100,
  'On hold': 20,
  Lost: 0,
};

export const LOST_REASONS = [
  'Budget mismatch',
  'Location not suitable',
  'Bought elsewhere',
  'Delayed decision / Postponed',
  'Loan / Financing rejected',
  'Size / Layout mismatch',
  'Unresponsive / Not reachable',
  'Price too high',
  'Duplicate enquiry',
  'Other',
] as const;

export const FOLLOW_UP_TYPES: FollowUpType[] = [
  'Phone call',
  'WhatsApp',
  'Email',
  'In-person meeting',
  'Property discussion',
  'Site visit reminder',
  'Quotation follow-up',
  'Booking follow-up',
  'Payment reminder',
];

export const FOLLOW_UP_OUTCOMES = [
  'Interested',
  'Not interested',
  'No response',
  'Call back requested',
  'Budget discussion',
  'Property requested',
  'Site visit requested',
  'Negotiation ongoing',
  'Booking confirmed',
] as const;

export const PAYMENT_CATEGORIES: PaymentCategory[] = [
  'Reservation advance',
  'Booking advance',
  'Installment',
  'Final settlement',
  'Rental payment',
  'Security deposit',
  'Brokerage',
  'Service fee',
  'Other',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'UPI',
  'Bank transfer',
  'Cheque',
  'Cash',
  'Demand draft',
  'Card',
  'Other',
];

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Marketing',
  'Office rent',
  'Employee travel',
  'Site visit transport',
  'Property maintenance',
  'Documentation',
  'Printing',
  'Brokerage expense',
  'Utilities',
  'Office supplies',
  'Professional fees',
  'Other',
];

export const TAMIL_NADU_CITIES = [
  'Salem',
  'Erode',
  'Coimbatore',
  'Tiruppur',
  'Namakkal',
  'Karur',
  'Chennai',
  'Trichy',
  'Madurai',
  'Hosur',
  'Theni',
  'Dharmapuri',
] as const;

export const ROLE_LABELS: Record<RoleName, string> = {
  super_admin: 'Super Administrator',
  business_owner: 'Business Owner',
  branch_manager: 'Branch Manager',
  sales_manager: 'Sales Manager',
  sales_executive: 'Sales Executive',
  telecalling_executive: 'Telecalling Executive',
  site_visit_coordinator: 'Site Visit Coordinator',
  accountant: 'Accountant',
  marketing_manager: 'Marketing Manager',
  documentation_executive: 'Documentation Executive',
  external_agent: 'External Agent',
};

export const PROPERTY_IMAGE_FALLBACKS = [
  'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=900&q=75',
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=75',
  'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=900&q=75',
  'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=900&q=75',
  'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=75',
  'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=75',
];

export const DEFAULT_LEAD_SCORING_WEIGHTS = {
  contactVerified: 10,
  requirementDefined: 15,
  budgetDefined: 15,
  timelineDefined: 15,
  engagementHistory: 15,
  completedSiteVisit: 20,
  financingReady: 10,
};

export const DEFAULT_PRIORITY_THRESHOLDS = {
  hot: 75,
  warm: 45,
};
