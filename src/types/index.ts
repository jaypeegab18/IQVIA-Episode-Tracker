export interface ExcelHeaderMeta {
  header: string;
  normalized: string;
  isPatientField: boolean;
  isPackageCandidate: boolean;
  sampleValues: any[];
  nonEmptyCount: number;
  numericCount: number;
}

export interface PackageDepartmentConfig {
  department: string;
  episodesPerPatient: number; // Episode trigger per patient (default 1)
  revenueAmount: number; // Configured Department Amount / Rate (e.g. ₱5,000)
  isActive: boolean; // Active/Inactive status (default true)
}

export interface ConfiguredPackage {
  id: string;
  name: string;
  packageName?: string;
  alias: string;
  mappedHeaders: string[]; // Exact or alias header names from Excel
  departmentMappings: string[]; // List of department names: e.g. ['Laboratory', 'Radiology', 'NICIS', 'Ultrasound']
  departmentConfigs?: PackageDepartmentConfig[]; // Structured department configuration list
  episodeMultiplier?: Record<string, number>; // Backward-compat episode counts
  departmentRevenueConfig?: Record<string, number>; // Backward-compat revenue amount per dept
  description?: string;
  packagePrice?: number; // Configured package selling price
  defaultPrice?: number;
  price?: number; // Alias for packagePrice for generated JSON export compatibility
  color?: string;
  createdAt: number;
  updatedAt: number;
}

export interface PatientPackageRecord {
  id: string;
  rowIndex: number;
  patientName: string;
  mrn: string;
  visitId: string;
  rawPackageHeader: string;
  mappedPackageId: string;
  mappedPackageName: string;
  packageRevenue: number; // Gross package price from Excel
  rawValue: any;
  isRevenueValid: boolean;
  departmentEpisodes: Record<string, number>; // e.g. { Laboratory: 1, Radiology: 1 }
  departmentRevenues: Record<string, number>; // e.g. { Laboratory: 5000, Radiology: 3500 }
  departmentRates: Record<string, number>; // e.g. { Laboratory: 5000, Radiology: 3500 }
  totalEpisodes: number;
  totalDepartmentRevenue: number; // Sum of department revenues for this patient
  metadata: {
    station?: string;
    roomNo?: string;
    dob?: string;
    classification?: string;
    memberFullname?: string;
    memberPin?: string;
    memberType?: string;
    admissionDate?: string;
    dischargeDate?: string;
    primaryCareprovider?: string;
    primaryDepartment?: string;
    gender?: string;
    age?: string;
    [key: string]: any;
  };
  validationErrors: string[];
  validationWarnings: string[];
}

export interface PackageDeptValidationDetail {
  department: string;
  episodesPerPatient: number;
  revenueAmount: number;
  isActive: boolean;
  hasEpisodeRule: boolean;
  hasRevenueAmount: boolean;
  status: 'valid' | 'warning' | 'error';
  message?: string;
}

export interface PackageValidationStatus {
  rawHeader: string;
  isMapped: boolean;
  mappedPackage?: ConfiguredPackage;
  suggestedPackage?: {
    pkg: ConfiguredPackage;
    similarity: number;
  };
  hasDepartmentConfig: boolean;
  departmentCount: number;
  activeDepartmentCount: number;
  hasEpisodeConfig: boolean;
  hasRevenueConfig: boolean;
  missingRevenueDepartments: string[];
  departmentValidations: PackageDeptValidationDetail[];
  patientCount: number;
  totalPackageRevenue: number;
  totalDepartmentRevenue: number;
  invalidRevenueCount: number;
  status: 'valid' | 'warning' | 'error';
  messages: string[];
}

export interface ValidationSummary {
  selectedPackagesCount: number;
  validPackagesCount: number;
  issuesCount: number;
  packages: PackageValidationStatus[];
  totalPatientRecords: number;
  validPatientRecords: number;
  invalidPatientRecords: number;
  isReadyToProcess: boolean;
}

export interface AppSettings {
  currencySymbol: string;
  defaultEpisodeCount: number;
  dateFormat: string;
  theme: 'light' | 'dark' | 'system';
}

export interface ConfigurationExport {
  version: string;
  exportedAt: string;
  appName: string;
  packages: ConfiguredPackage[];
  settings: AppSettings;
  commonDepartments: string[];
}

export type ActiveTab = 'dashboard' | 'revenue-dept' | 'patients' | 'validation' | 'packages' | 'upload';
