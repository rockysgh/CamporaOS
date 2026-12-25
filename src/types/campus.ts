// ============================================================================
// Campora OS — Domain Types (Organized by Category)
// ============================================================================

// --- Users, Roles & Student Profiles ---

export type UserRole =
  | 'Student'
  | 'Faculty'
  | 'Admin'
  | 'SuperAdmin'
  | 'Placement Officer'
  | 'Society Head'
  | 'Events Organizer'
  | 'Library Head';

export type PortfolioProject = {
  id: string;
  title: string;
  description: string;
  link?: string;
  techStack: string[];
};

export type Certification = {
  id: string;
  name: string;
  issuer: string;
  date: string;
  credentialUrl?: string;
};

export type SkillEndorsement = {
  skill: string;
  count: number;
  endorsedBy: string[];
};

export type ResumeData = {
  template: 'modern' | 'classic' | 'technical';
  summary?: string;
  experience?: {
    id: string;
    role: string;
    organization: string;
    period: string;
    highlights: string;
  }[];
  education?: {
    degree: string;
    institution: string;
    graduationYear: string;
    gpa?: string;
  };
  resumeFileName?: string;
  resumeFileUrl?: string;
};

export type User = {
  id: string;
  name: string;
  email: string;
  emailKey?: string;
  phone?: string;
  authMethod?: 'email' | 'google' | 'phone' | 'sso';
  ssoProvider?: string;
  role: UserRole;
  status: 'Active' | 'Pending' | 'Denied';
  mustChangePassword?: boolean;
  societyName?: string;
  avatar?: string;
  universityId: string;
  department?: string;
  yearOfStudy?: string;
  studentId?: string;
  batch?: string;
  address?: string;
  headline?: string;
  bio?: string;
  gpa?: string;
  skills?: string[];
  endorsements?: SkillEndorsement[];
  achievements?: string[];
  extracurriculars?: string[];
  portfolioProjects?: PortfolioProject[];
  certifications?: Certification[];
  resumeData?: ResumeData;
  followedTopics?: string[];
  followedSocieties?: string[];
  notificationPrefs?: {
    email: boolean;
    sms: boolean;
    push: boolean;
    eventReminders: boolean;
    deadlineAlerts: boolean;
  };
};

export type RoleAssignment = {
  id?: string;
  email: string;
  emailKey?: string;
  name: string;
  role: UserRole;
  status: 'Active' | 'Pending' | 'Denied';
  mustChangePassword?: boolean;
  societyName?: string;
  universityId: string;
  updatedAt?: any;
};

// --- University & SSO Configuration ---

export type SSOProviderType = 'google' | 'microsoft' | 'custom_saml' | 'custom_oidc';

export type SSOConfig = {
  id?: string;
  universityId: string;
  enabled: boolean;
  providerType?: SSOProviderType;
  providerName: string;
  protocol: 'SAML 2.0' | 'OIDC';
  entityId: string;
  tenantId?: string;
  ssoUrl: string;
  clientId?: string;
  domain: string;
  updatedAt?: any;
};

export type University = {
  id: string;
  name: string;
  shortName?: string;
  logoUrl?: string;
  tagline?: string;
  type?: 'University' | 'College';
  parentUniversityName?: string;
  establishmentYear: string;
  domain: string;
  address: string;
  phone: string;
  email: string;
  status?: 'Active' | 'Inactive';
  updatedAt?: any;
};

// --- Events, Registrations & Feedback ---

export type CustomRegistrationField = {
  id: string;
  label: string;
  type: 'text' | 'select' | 'checkbox';
  required: boolean;
  options?: string[];
};

export type Event = {
  id?: string;
  title: string;
  society: string;
  date: any;
  location: string;
  venue?: string;
  isVirtual: boolean;
  virtualLink?: string;
  streamEmbedUrl?: string;
  isWebinar?: boolean;
  price: number;
  imageUrl: string;
  imageHint: string;
  galleryUrls?: string[];
  promoMaterialUrls?: { label: string; url: string }[];
  description: string;
  category: 'Academic' | 'Cultural' | 'Sports' | 'Social' | 'Workshop' | 'Other';
  tags: string[];
  status: 'Draft' | 'Published' | 'Archived';
  capacity?: number;
  waitlistEnabled?: boolean;
  customFields?: CustomRegistrationField[];
  remindersConfig?: {
    emailConfirm: boolean;
    send24h: boolean;
    send1h: boolean;
  };
  creatorId?: string;
  createdAt?: any;
  universityId?: string;
  registeredCount?: number;
};

export type Registration = {
  id?: string;
  userId: string;
  userName: string;
  userEmail: string;
  eventId: string;
  eventTitle?: string;
  status: 'registered' | 'waitlisted' | 'attended' | 'cancelled';
  ticketCode?: string;
  qrPayload?: string;
  customResponses?: Record<string, string | boolean>;
  paymentStatus?: 'free' | 'paid' | 'pending';
  stripeSessionId?: string;
  amountPaid?: number;
  reminder24hSent?: boolean;
  reminder1hSent?: boolean;
  checkedInAt?: any;
  timestamp?: any;
};

export type Feedback = {
  id?: string;
  userId: string;
  userName: string;
  eventId?: string;
  rating: number;
  comment: string;
  date: any;
};

// --- Societies & Club Recruitment ---

export type SocietyLeadership = {
  name: string;
  role: string;
  email?: string;
};

export type Society = {
  id: string;
  name: string;
  logoUrl: string;
  logoHint: string;
  description: string;
  mission?: string;
  history?: string;
  category?: string;
  memberCount: number;
  members: { [key: string]: 'owner' | 'admin' | 'officer' | 'member' };
  leadership?: SocietyLeadership[];
  galleryUrls?: string[];
  achievements?: string[];
  socialLinks?: {
    website?: string;
    instagram?: string;
    linkedin?: string;
    discord?: string;
  };
  membershipQuestions?: string[];
  recruitmentOpen?: boolean;
};

export type SocietyRole = {
  id?: string;
  societyId: string;
  societyName: string;
  title: string;
  department?: string;
  description: string;
  requirements?: string;
  deadline?: string;
  status: 'Open' | 'Closed';
  createdAt?: any;
};

export type SocietyApplication = {
  id?: string;
  societyId: string;
  societyName: string;
  userId: string;
  userName: string;
  userEmail: string;
  type: 'membership' | 'recruitment';
  roleId?: string;
  roleTitle?: string;
  answers: { question: string; answer: string }[];
  status: 'Pending' | 'Shortlisted' | 'Interview Scheduled' | 'Accepted' | 'Rejected';
  interviewDate?: string;
  interviewLocation?: string;
  notes?: string;
  createdAt?: any;
};

// --- Placements & Career Services ---

export type Placement = {
  id?: string;
  title: string;
  company: string;
  companyLogo?: string;
  companyDescription?: string;
  department?: string;
  location: string;
  type: string;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
  deadline?: string;
  status?: 'Open' | 'Closed' | 'Filled';
  requirements?: string;
  postedDate: any;
  universityId?: string;
};

export type PlacementApplication = {
  id?: string;
  userId: string;
  userName: string;
  userEmail: string;
  placementId: string;
  jobTitle: string;
  company?: string;
  status: 'Applied' | 'Shortlisted' | 'Interview' | 'Offered' | 'Rejected';
  appliedDate: any;
  interviewDate?: string;
  interviewNotes?: string;
  feedback?: string;
  offerSalary?: string;
  offerLetterUrl?: string;
  universityId: string;
};

export type MockInterview = {
  id?: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  interviewerName: string;
  topic: string;
  targetCompany?: string;
  scheduledAt: string;
  durationMinutes: number;
  status: 'Scheduled' | 'Completed' | 'Cancelled';
  feedback?: string;
  rating?: number;
  createdAt?: any;
};

// --- Academics, Support & Notifications ---

export type Resource = {
  id?: string;
  title: string;
  type: 'Study Material' | 'Official Document';
  category:
    | 'Notes'
    | 'Past Papers'
    | 'Presentation'
    | 'Lab Manual'
    | 'Syllabus'
    | 'Academic Calendar'
    | 'Timetable'
    | 'Forms'
    | 'Fee Structure';
  uploadedBy: string;
  uploadDate: any;
  fileUrl: string;
  description: string;
  subject?: string;
  course?: string;
  rating?: number;
};

export type Ticket = {
  id?: string;
  title: string;
  studentName: string;
  studentId: string;
  category: string;
  status: 'Open' | 'In Progress' | 'Closed';
  submitted: any;
  description: string;
};

export type EmergencyContact = {
  label: string;
  phone: string;
  location?: string;
};

export type Announcement = {
  id?: string;
  title: string;
  category: 'Academic' | 'Administrative' | 'Placements' | 'General' | 'Emergency' | 'Urgent';
  date: any;
  publishAt?: any;
  expiresAt?: any;
  targetAudience?: string;
  topics?: string[];
  organizationName?: string;
  content: string;
  pinned?: boolean;
  readBy?: string[];
  bookmarkedBy?: string[];
  acknowledgedBy?: string[];
  emergencyContacts?: EmergencyContact[];
  authorName?: string;
};

export type AppNotification = {
  id?: string;
  userId: string;
  title: string;
  message: string;
  type: 'event' | 'society' | 'placement' | 'announcement' | 'emergency' | 'system';
  link?: string;
  read: boolean;
  channel?: 'in-app' | 'email' | 'push';
  createdAt?: any;
};
