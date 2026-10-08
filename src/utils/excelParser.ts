import * as XLSX from 'xlsx';
import { ConfiguredPackage, ExcelHeaderMeta, PatientPackageRecord } from '../types';
import { normalizeText } from './fuzzyMatch';
import { getPackageDepartmentConfigs } from './packageHelper';

export interface ParsedExcelData {
  fileName: string;
  sheetNames: string[];
  selectedSheet: string;
  rawHeaders: string[];
  headerMetaList: ExcelHeaderMeta[];
  detectedPatientFields: string[];
  detectedPackageHeaders: string[];
  rawRows: Record<string, any>[];
  totalRawRows: number;
}

// Known patient metadata header keywords to categorize standard patient columns
const KNOWN_PATIENT_FIELD_PATTERNS = [
  /^mrn$/i,
  /^visit\s*id$/i,
  /^patient\s*id$/i,
  /^pin$/i,
  /^full\s*name$/i,
  /^patient\s*name$/i,
  /^name$/i,
  /^member\s*fullname$/i,
  /^member\s*name$/i,
  /^member\s*pin$/i,
  /^member\s*type$/i,
  /^station$/i,
  /^nursing\s*station$/i,
  /^ward$/i,
  /^bed$/i,
  /^room(\s*no|\s*number)?$/i,
  /^date\s*of\s*birth$/i,
  /^dob$/i,
  /^birth\s*date$/i,
  /^classification$/i,
  /^patient\s*class$/i,
  /^admission\s*date$/i,
  /^admit\s*date$/i,
  /^discharge\s*date$/i,
  /^discharged\s*date$/i,
  /^primary\s*care\s*provider$/i,
  /^care\s*provider$/i,
  /^primary\s*doctor$/i,
  /^doctor$/i,
  /^physician$/i,
  /^attending\s*doctor$/i,
  /^primary\s*department$/i,
  /^gender$/i,
  /^sex$/i,
  /^age$/i,
  /^account\s*no$/i,
  /^patient\s*type$/i,
  /^hmo$/i,
  /^guarantor$/i,
  /^remarks$/i,
  /^status$/i,
  /^civil\s*status$/i,
  /^contact\s*no$/i,
  /^address$/i,
  /^total\s*(amount|bill|gross|net)?$/i,
  /^net\s*amount$/i,
  /^gross\s*amount$/i,
  /^discount$/i,
  /^philhealth$/i,
  /^vat$/i,
  /^balance$/i,
  /^payment$/i,
  /^invoice(\s*no|\s*number)?$/i,
  /^bill(\s*no|\s*number)?$/i,
  /^case\s*no$/i,
  /^transaction(\s*no|\s*id)?$/i,
  /^date$/i,
  /^time$/i,
];

/**
 * Checks if a header string is likely a standard patient info column
 */
export function isLikelyPatientField(header: string): boolean {
  if (!header || typeof header !== 'string') return false;
  const clean = header.trim();
  return KNOWN_PATIENT_FIELD_PATTERNS.some((pattern) => pattern.test(clean));
}

/**
 * Cleans numeric values from Excel cells (handling ₱, $, commas, string numbers, etc.)
 */
export function cleanNumericValue(val: any): {
  isValid: boolean;
  value: number;
  rawText: string;
  isEmpty: boolean;
} {
  if (val === null || val === undefined || val === '') {
    return { isValid: false, value: 0, rawText: '', isEmpty: true };
  }

  // Boolean cell handling (e.g. checkbox column in Excel)
  if (typeof val === 'boolean') {
    return {
      isValid: val,
      value: val ? 1 : 0,
      rawText: val ? 'TRUE' : 'FALSE',
      isEmpty: !val,
    };
  }

  // Date cell handling
  if (val instanceof Date) {
    return {
      isValid: false,
      value: 0,
      rawText: val.toLocaleDateString(),
      isEmpty: false,
    };
  }

  if (typeof val === 'number') {
    if (isNaN(val)) {
      return { isValid: false, value: 0, rawText: 'NaN', isEmpty: false };
    }
    return {
      isValid: val > 0,
      value: val,
      rawText: String(val),
      isEmpty: val === 0,
    };
  }

  const str = String(val).trim();
  if (str === '' || str === '-' || str === '--') {
    return { isValid: false, value: 0, rawText: str, isEmpty: true };
  }

  // Common checkmarks or Yes indicators
  const lower = str.toLowerCase();
  if (lower === 'true' || lower === 'yes' || lower === 'y' || lower === '✓' || lower === '✔') {
    return { isValid: true, value: 1, rawText: str, isEmpty: false };
  }
  if (lower === 'false' || lower === 'no' || lower === 'n') {
    return { isValid: false, value: 0, rawText: str, isEmpty: true };
  }

  // Clean currency symbols, commas, spaces
  const cleanedStr = str.replace(/[₱$,\s]/g, '');
  const parsed = Number(cleanedStr);

  if (isNaN(parsed)) {
    return { isValid: false, value: 0, rawText: str, isEmpty: false };
  }

  return {
    isValid: parsed > 0,
    value: parsed,
    rawText: str,
    isEmpty: parsed === 0,
  };
}

/**
 * Parses an uploaded Excel file (works for xlsx, xls, csv)
 */
export async function parseExcelWorkbook(
  file: File,
  targetSheetName?: string
): Promise<ParsedExcelData> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, {
          type: 'array',
          cellDates: true,
          raw: false,
        });

        if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
          throw new Error('The uploaded Excel file contains no worksheets.');
        }

        const sheetName = targetSheetName && workbook.SheetNames.includes(targetSheetName)
          ? targetSheetName
          : workbook.SheetNames[0];

        const worksheet = workbook.Sheets[sheetName];
        if (!worksheet) {
          throw new Error(`Sheet "${sheetName}" not found.`);
        }

        // Parse to 2D array first to preserve exact row 1 headers
        const rawJson: any[][] = XLSX.utils.sheet_to_json(worksheet, {
          header: 1,
          blankrows: false,
          defval: '',
        });

        if (rawJson.length === 0) {
          throw new Error('The selected sheet is completely empty.');
        }

        // Row 1 contains headers
        const rawHeaderRow = rawJson[0];
        const headers: string[] = rawHeaderRow
          .map((h: any, idx: number) => {
            const str = String(h ?? '').trim();
            return str.length > 0 ? str : `Column_${idx + 1}`;
          })
          .filter(Boolean);

        // Convert data rows into objects
        const dataRows: Record<string, any>[] = [];
        for (let r = 1; r < rawJson.length; r++) {
          const rowArray = rawJson[r];
          if (!rowArray || rowArray.length === 0) continue;

          // Check if row has any non-empty cell
          const hasData = rowArray.some((cell) => cell !== '' && cell !== null && cell !== undefined);
          if (!hasData) continue;

          const rowObj: Record<string, any> = {};
          headers.forEach((hdr, colIdx) => {
            rowObj[hdr] = rowArray[colIdx] ?? '';
          });
          dataRows.push(rowObj);
        }

        // Analyze each header
        const headerMetaList: ExcelHeaderMeta[] = headers.map((hdr) => {
          const sampleValues: any[] = [];
          let nonEmptyCount = 0;
          let numericCount = 0;

          for (const row of dataRows) {
            const cellVal = row[hdr];
            if (cellVal !== '' && cellVal !== null && cellVal !== undefined) {
              nonEmptyCount++;
              if (sampleValues.length < 5) {
                sampleValues.push(cellVal instanceof Date ? cellVal.toLocaleDateString() : String(cellVal));
              }
              const numCheck = cleanNumericValue(cellVal);
              if (numCheck.isValid) {
                numericCount++;
              }
            }
          }

          const isPatient = isLikelyPatientField(hdr);
          // A column is a package candidate if it's not a patient field
          const isPackage = !isPatient;

          return {
            header: hdr,
            normalized: normalizeText(hdr),
            isPatientField: isPatient,
            isPackageCandidate: isPackage,
            sampleValues,
            nonEmptyCount,
            numericCount,
          };
        });

        const detectedPatientFields = headerMetaList
          .filter((m) => m.isPatientField)
          .map((m) => m.header);

        const detectedPackageHeaders = headerMetaList
          .filter((m) => m.isPackageCandidate)
          .map((m) => m.header);

        resolve({
          fileName: file.name,
          sheetNames: workbook.SheetNames,
          selectedSheet: sheetName,
          rawHeaders: headers,
          headerMetaList,
          detectedPatientFields,
          detectedPackageHeaders,
          rawRows: dataRows,
          totalRawRows: dataRows.length,
        });
      } catch (err: any) {
        reject(new Error(err?.message || 'Failed to parse Excel file.'));
      }
    };

    reader.onerror = () => {
      reject(new Error('Failed to read file from disk.'));
    };

    reader.readAsArrayBuffer(file);
  });
}

/**
 * Finds the patient's full name from available columns
 */
export function extractPatientName(row: Record<string, any>, headers: string[]): string {
  if (!row || !Array.isArray(headers)) return 'UNKNOWN PATIENT';
  const nameKeys = [
    'fullname',
    'full name',
    'patient name',
    'patient fullname',
    'name',
    'member fullname',
    'member name',
  ];

  for (const key of nameKeys) {
    const foundHdr = headers.find((h) => h && typeof h === 'string' && h.toLowerCase().trim() === key);
    if (foundHdr && row[foundHdr] !== undefined && row[foundHdr] !== null && String(row[foundHdr]).trim().length > 0) {
      return String(row[foundHdr]).trim();
    }
  }

  // Fallback: check if header includes name
  for (const hdr of headers) {
    if (hdr && typeof hdr === 'string') {
      const lower = hdr.toLowerCase();
      if (lower.includes('fullname') || lower.includes('patient name')) {
        if (row[hdr] !== undefined && row[hdr] !== null && String(row[hdr]).trim().length > 0) {
          return String(row[hdr]).trim();
        }
      }
    }
  }

  return 'UNKNOWN PATIENT';
}

/**
 * Finds MRN from row
 */
export function extractMRN(row: Record<string, any>, headers: string[]): string {
  if (!row || !Array.isArray(headers)) return '';
  const mrnKeys = ['mrn', 'pin', 'patient id', 'patient no', 'member pin', 'account no'];
  for (const key of mrnKeys) {
    const foundHdr = headers.find((h) => h && typeof h === 'string' && h.toLowerCase().trim() === key);
    if (foundHdr && row[foundHdr] !== undefined && row[foundHdr] !== null && String(row[foundHdr]).trim().length > 0) {
      return String(row[foundHdr]).trim();
    }
  }
  return '';
}

/**
 * Finds Visit ID from row
 */
export function extractVisitId(row: Record<string, any>, headers: string[]): string {
  if (!row || !Array.isArray(headers)) return '';
  const visitKeys = ['visit id', 'visitid', 'visit no', 'admission no', 'encounter id', 'case no'];
  for (const key of visitKeys) {
    const foundHdr = headers.find((h) => h && typeof h === 'string' && h.toLowerCase().trim() === key);
    if (foundHdr && row[foundHdr] !== undefined && row[foundHdr] !== null && String(row[foundHdr]).trim().length > 0) {
      return String(row[foundHdr]).trim();
    }
  }
  return '';
}

/**
 * Finds standard metadata from row
 */
export function extractPatientMetadata(row: Record<string, any>, headers: string[]) {
  if (!row || !Array.isArray(headers)) {
    return {
      station: '',
      roomNo: '',
      dob: '',
      classification: '',
      memberFullname: '',
      memberPin: '',
      memberType: '',
      admissionDate: '',
      dischargeDate: '',
      primaryCareprovider: '',
      primaryDepartment: '',
      gender: '',
      age: '',
    };
  }

  const findValue = (keys: string[]): string => {
    for (const key of keys) {
      const foundHdr = headers.find((h) => h && typeof h === 'string' && h.toLowerCase().trim() === key);
      if (foundHdr && row[foundHdr] !== undefined && row[foundHdr] !== null && String(row[foundHdr]).trim().length > 0) {
        return String(row[foundHdr]).trim();
      }
    }
    return '';
  };

  return {
    station: findValue(['station', 'nursing station', 'ward']),
    roomNo: findValue(['room no', 'room', 'room number', 'bed']),
    dob: findValue(['date of birth', 'dob', 'birth date']),
    classification: findValue(['classification', 'patient class', 'class', 'patient type']),
    memberFullname: findValue(['member fullname', 'member name', 'guarantor name']),
    memberPin: findValue(['member pin', 'pin', 'member id']),
    memberType: findValue(['member type', 'type', 'membership']),
    admissionDate: findValue(['admission date', 'admit date', 'date admitted']),
    dischargeDate: findValue(['discharge date', 'discharged date']),
    primaryCareprovider: findValue(['primary careprovider', 'care provider', 'doctor', 'physician', 'attending doctor']),
    primaryDepartment: findValue(['primary department', 'department', 'service']),
    gender: findValue(['gender', 'sex']),
    age: findValue(['age']),
  };
}

/**
 * Processes Excel rows into PatientPackageRecords based on SELECTED package headers and configured packages.
 * Core Logic:
 * Patient -> Package with Numeric Amount > 0 -> Package Count = 1, Package Revenue = Cell Value
 * Package -> Configured Departments -> 1 Episode per department per patient
 */
export function processRawRowsToPackageRecords(
  rawRows: Record<string, any>[],
  rawHeaders: string[],
  selectedPackageHeaders: string[],
  configuredPackages: ConfiguredPackage[]
): PatientPackageRecord[] {
  if (!Array.isArray(rawRows) || !Array.isArray(selectedPackageHeaders) || selectedPackageHeaders.length === 0) {
    return [];
  }

  const safeHeaders = Array.isArray(rawHeaders) ? rawHeaders : [];
  const safeConfiguredPkgs = Array.isArray(configuredPackages) ? configuredPackages : [];
  const records: PatientPackageRecord[] = [];

  // Map configured packages by header & name & alias for O(1) lookup
  const packageByHeaderMap = new Map<string, ConfiguredPackage>();
  for (const pkg of safeConfiguredPkgs) {
    if (!pkg || !pkg.name) continue;
    
    if (Array.isArray(pkg.mappedHeaders)) {
      for (const h of pkg.mappedHeaders) {
        if (h) packageByHeaderMap.set(normalizeText(h), pkg);
      }
    }
    packageByHeaderMap.set(normalizeText(pkg.name), pkg);
    if (pkg.alias) {
      packageByHeaderMap.set(normalizeText(pkg.alias), pkg);
    }
  }

  rawRows.forEach((row, rowIndex) => {
    if (!row || typeof row !== 'object') return;

    try {
      const patientName = extractPatientName(row, safeHeaders);
      const mrn = extractMRN(row, safeHeaders);
      const visitId = extractVisitId(row, safeHeaders);
      const metadata = extractPatientMetadata(row, safeHeaders);

      // Check every selected package column
      for (const rawPackageHeader of selectedPackageHeaders) {
        if (!rawPackageHeader) continue;
        const cellVal = row[rawPackageHeader];
        const numResult = cleanNumericValue(cellVal);

        // If empty or 0, patient did not avail this package
        if (numResult.isEmpty) {
          continue;
        }

        // Check if mapped
        const mappedPkg = packageByHeaderMap.get(normalizeText(rawPackageHeader));

        const validationErrors: string[] = [];
        const validationWarnings: string[] = [];

        if (!mappedPkg) {
          validationErrors.push(`Unmapped package: "${rawPackageHeader}"`);
        } else {
          if (!mappedPkg.departmentMappings || mappedPkg.departmentMappings.length === 0) {
            validationWarnings.push(`Package "${mappedPkg.name}" has no departments configured.`);
          }
        }

        if (!numResult.isValid) {
          validationErrors.push(`Invalid package amount "${numResult.rawText}" (must be a positive number).`);
        }

        // Build department episodes and department revenue based purely on Settings package department configuration
        const departmentEpisodes: Record<string, number> = {};
        const departmentRevenues: Record<string, number> = {};
        const departmentRates: Record<string, number> = {};
        let totalEpisodes = 0;
        let totalDepartmentRevenue = 0;

        if (mappedPkg) {
          const deptConfigs = getPackageDepartmentConfigs(mappedPkg);
          const activeConfigs = (deptConfigs || []).filter((c) => c && c.isActive);

          if (activeConfigs.length === 0) {
            validationWarnings.push(`Package "${mappedPkg.name}" has no active departments configured.`);
          }

          for (const cfg of activeConfigs) {
            if (!cfg || !cfg.department) continue;
            const dept = cfg.department;
            const episodes = typeof cfg.episodesPerPatient === 'number' && cfg.episodesPerPatient > 0 ? cfg.episodesPerPatient : 1;
            const rate = typeof cfg.revenueAmount === 'number' && cfg.revenueAmount >= 0 ? cfg.revenueAmount : 0;
            const deptRev = episodes * rate;

            departmentEpisodes[dept] = episodes;
            departmentRevenues[dept] = deptRev;
            departmentRates[dept] = rate;

            totalEpisodes += episodes;
            totalDepartmentRevenue += deptRev;

            if (rate === 0) {
              validationWarnings.push(
                `Department "${dept}" under "${mappedPkg.name}" has no revenue amount rate configured.`
              );
            }
          }
        }

        const safeHdrKey = String(rawPackageHeader).replace(/[^\w]/g, '_').substring(0, 30);
        const recordId = `rec_${rowIndex}_${safeHdrKey}_${Math.random().toString(36).substring(2, 7)}`;

        const record: PatientPackageRecord = {
          id: recordId,
          rowIndex: rowIndex + 2, // 1-based, skipping header row
          patientName,
          mrn,
          visitId,
          rawPackageHeader,
          mappedPackageId: mappedPkg?.id || '',
          mappedPackageName: mappedPkg?.name || rawPackageHeader,
          packageRevenue: numResult.isValid ? numResult.value : 0,
          rawValue: cellVal,
          isRevenueValid: numResult.isValid,
          departmentEpisodes,
          departmentRevenues,
          departmentRates,
          totalEpisodes,
          totalDepartmentRevenue,
          metadata,
          validationErrors,
          validationWarnings,
        };

        records.push(record);
      }
    } catch (rowErr) {
      console.warn(`Error processing row ${rowIndex}:`, rowErr);
    }
  });

  return records;
}
