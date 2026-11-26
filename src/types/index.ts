import type { Timestamp } from 'firebase/firestore';

export type Language = 'en' | 'sw';

export type PageId =
  | 'home'
  | 'about'
  | 'recognition'
  | 'assessment'
  | 'courses'
  | 'scholarships'
  | 'mentorship'
  | 'auth'
  | 'dashboard'
  | 'admin';

export type CommunityRole = 'refugee' | 'host_community' | 'partner' | 'mentor';

export type EducationLevel =
  | 'primary'
  | 'secondary'
  | 'tvet_certificate'
  | 'diploma'
  | 'bachelors'
  | 'masters'
  | 'professional';

export type VerificationStage =
  | 'submitted'
  | 'under_review'
  | 'needs_info'
  | 'preliminary_assessed'
  | 'officially_verified'
  | 'rejected';

export type SelfRatedLevel =
  | 'beginner'
  | 'intermediate'
  | 'advanced'
  | 'master_craftsperson';

export type AssessmentStage =
  | 'self_assessed'
  | 'mentor_reviewed'
  | 'officially_verified';

export type CourseCategory =
  | 'digital_tech'
  | 'solar_energy'
  | 'healthcare'
  | 'business_trades'
  | 'languages'
  | 'teacher_training';

export type CourseLevel = 'beginner' | 'intermediate' | 'certificate';
export type DeliveryMode = 'in_person_kakuma' | 'hybrid' | 'online_offline_kit';
export type EnrollmentStatus = 'enrolled' | 'in_progress' | 'completed' | 'withdrawn';
export type StudyLevel = 'tvet' | 'undergraduate' | 'postgraduate' | 'fellowship';
export type ScholarshipAppStatus = 'submitted' | 'shortlisted' | 'awarded' | 'declined';
export type MentorAvailability = 'open' | 'limited';
export type MentorshipStatus = 'requested' | 'matched' | 'completed' | 'declined';

export interface UserProfile {
  id: string;
  displayName: string;
  communityRole: CommunityRole;
  preferredLanguage: Language;
  campLocation: string;
  headline: string;
  bio: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface UserPrivateInfo {
  email: string;
  phone: string;
  idLast4: string;
  birthYear: string;
  updatedAt?: Timestamp;
}

export interface QualificationApplication {
  id: string;
  userId: string;
  applicantName: string;
  qualificationTitle: string;
  issuingInstitution: string;
  countryOfOrigin: string;
  yearCompleted: string;
  educationLevel: EducationLevel;
  documentName: string;
  documentType: string;
  documentSizeBytes: number;
  documentSha256: string;
  documentDataUrl: string;
  notes: string;
  verificationStage: VerificationStage;
  isOfficiallyVerified: boolean;
  authorizedInstitution: string;
  verifierNotes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SkillsAssessment {
  id: string;
  userId: string;
  applicantName: string;
  primaryTrade: string;
  yearsExperience: number;
  languagesSpoken: string[];
  coreSkills: string[];
  workHistorySummary: string;
  practicalEvidenceUrl: string;
  selfRatedLevel: SelfRatedLevel;
  assessmentScore: number;
  rubricAnswers: number[];
  verificationStage: AssessmentStage;
  isOfficiallyVerified: boolean;
  authorizedInstitution: string;
  reviewerNotes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Course {
  id: string;
  title: string;
  titleSw: string;
  provider: string;
  category: CourseCategory;
  level: CourseLevel;
  durationWeeks: number;
  deliveryMode: DeliveryMode;
  location: string;
  description: string;
  descriptionSw: string;
  seatsAvailable: number;
  isDemoData: boolean;
  active: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  courseTitle: string;
  applicantName: string;
  motivation: string;
  status: EnrollmentStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Scholarship {
  id: string;
  title: string;
  titleSw: string;
  sponsor: string;
  studyLevel: StudyLevel;
  coverage: string;
  deadlineDate: string;
  eligibilitySummary: string;
  eligibilitySummarySw: string;
  applicationUrl: string;
  isDemoData: boolean;
  active: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ScholarshipApplication {
  id: string;
  userId: string;
  scholarshipId: string;
  scholarshipTitle: string;
  applicantName: string;
  statement: string;
  status: ScholarshipAppStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Mentor {
  id: string;
  fullName: string;
  roleTitle: string;
  roleTitleSw: string;
  organization: string;
  expertiseAreas: string[];
  languages: string[];
  availability: MentorAvailability;
  bio: string;
  bioSw: string;
  isDemoData: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MentorshipRequest {
  id: string;
  userId: string;
  mentorId: string;
  mentorName: string;
  learnerName: string;
  goal: string;
  preferredLanguage: Language;
  status: MentorshipStatus;
  mentorReply: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

// Blueprint-synchronized constants
export const BLUEPRINT_LIMITS = {
  DISPLAY_NAME_MIN: 2,
  DISPLAY_NAME_MAX: 80,
  CAMP_LOCATION_MIN: 2,
  CAMP_LOCATION_MAX: 60,
  HEADLINE_MAX: 120,
  BIO_MAX: 600,
  EMAIL_MAX: 160,
  PHONE_MAX: 32,
  ID_LAST4_MAX: 8,
  BIRTH_YEAR_MAX: 4,
  TITLE_MIN: 3,
  TITLE_MAX: 140,
  INSTITUTION_MIN: 2,
  INSTITUTION_MAX: 140,
  COUNTRY_MIN: 2,
  COUNTRY_MAX: 80,
  DOC_NAME_MAX: 180,
  DOC_TYPE_MAX: 80,
  DOC_DATA_URL_MAX: 350000,
  NOTES_MAX: 1000,
  TRADE_MIN: 2,
  TRADE_MAX: 100,
  WORK_SUMMARY_MIN: 10,
  WORK_SUMMARY_MAX: 2000,
  URL_MAX: 300,
  MOTIVATION_MAX: 600,
  STATEMENT_MIN: 10,
  STATEMENT_MAX: 1500,
  GOAL_MIN: 10,
  GOAL_MAX: 800,
  DESC_MIN: 10,
  DESC_MAX: 1200,
  MENTOR_BIO_MAX: 1000,
} as const;

export const BLUEPRINT_PATTERNS = {
  ID: /^[a-zA-Z0-9_-]+$/,
  YEAR_4: /^[0-9]{4}$/,
  SHA256: /^[a-fA-F0-9]{64}$/,
  ISO_DATE: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  ID_LAST4: /^[a-zA-Z0-9]*$/,
  BIRTH_YEAR: /^[0-9]{0,4}$/,
} as const;
