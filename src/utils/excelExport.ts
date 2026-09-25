import * as XLSX from 'xlsx';
import { PatientPackageRecord, ConfiguredPackage, AppSettings } from '../types';

export function exportPatientReportToExcel(
  records: PatientPackageRecord[],
  allConfiguredDepartments: string[],
  settings: AppSettings,
  configuredPackages: ConfiguredPackage[],
  reportFileName?: string
) {
  const wb = XLSX.utils.book_new();

  // 1. Sheet 1: Patient Episodes & Revenue
  const patientDataRows: any[] = [];

  records.forEach((rec, idx) => {
    const row: Record<string, any> = {
      'No.': idx + 1,
      'Patient Name': rec.patientName,
      'MRN': rec.mrn || 'N/A',
      'Visit ID': rec.visitId || 'N/A',
      'Package Name': rec.mappedPackageName,
      'Raw Excel Header': rec.rawPackageHeader,
      [`Excel Package Revenue (${settings.currencySymbol})`]: rec.packageRevenue,
    };

    // Add columns for every configured department (both episodes and calculated revenue)
    for (const dept of allConfiguredDepartments) {
      const episodes = rec.departmentEpisodes[dept] !== undefined ? rec.departmentEpisodes[dept] : 0;
      const deptRev = rec.departmentRevenues?.[dept] ?? (episodes * (rec.departmentRates?.[dept] ?? 0));
      row[`${dept} (Episodes)`] = episodes;
      row[`${dept} Revenue (${settings.currencySymbol})`] = deptRev;
    }

    row['Total Episodes'] = rec.totalEpisodes;
    row[`Total Dept Revenue (${settings.currencySymbol})`] = rec.totalDepartmentRevenue || 0;

    // Optional metadata columns
    if (rec.metadata?.station) row['Station'] = rec.metadata.station;
    if (rec.metadata?.roomNo) row['Room No'] = rec.metadata.roomNo;
    if (rec.metadata?.dob) row['DOB'] = rec.metadata.dob;
    if (rec.metadata?.classification) row['Classification'] = rec.metadata.classification;
    if (rec.metadata?.admissionDate) row['Admission Date'] = rec.metadata.admissionDate;
    if (rec.metadata?.dischargeDate) row['Discharge Date'] = rec.metadata.dischargeDate;
    if (rec.metadata?.primaryCareprovider) row['Care Provider'] = rec.metadata.primaryCareprovider;
    if (rec.metadata?.primaryDepartment) row['Primary Dept'] = rec.metadata.primaryDepartment;

    patientDataRows.push(row);
  });

  const patientWs = XLSX.utils.json_to_sheet(patientDataRows);

  const colWidths = [
    { wch: 6 }, // No.
    { wch: 28 }, // Patient Name
    { wch: 14 }, // MRN
    { wch: 14 }, // Visit ID
    { wch: 32 }, // Package Name
    { wch: 32 }, // Raw Excel Header
    { wch: 22 }, // Excel Package Revenue
    ...allConfiguredDepartments.flatMap(() => [{ wch: 16 }, { wch: 20 }]),
    { wch: 16 }, // Total Episodes
    { wch: 22 }, // Total Dept Revenue
    { wch: 16 }, // Station
    { wch: 14 }, // Room No
    { wch: 14 }, // DOB
    { wch: 16 }, // Classification
    { wch: 16 }, // Admission Date
  ];
  patientWs['!cols'] = colWidths;

  XLSX.utils.book_append_sheet(wb, patientWs, 'Patient Episodes & Revenue');

  // 2. Sheet 2: REVENUE PER DEPARTMENT
  const deptAggregates: Record<
    string,
    {
      episodes: number;
      revenue: number;
      rates: Set<number>;
      packages: Set<string>;
      patients: Set<string>;
    }
  > = {};

  allConfiguredDepartments.forEach((d) => {
    deptAggregates[d] = {
      episodes: 0,
      revenue: 0,
      rates: new Set<number>(),
      packages: new Set<string>(),
      patients: new Set<string>(),
    };
  });

  let grandTotalDeptRevenue = 0;
  let grandTotalEpisodes = 0;

  records.forEach((r) => {
    const patientKey = r.mrn || r.patientName;
    grandTotalEpisodes += r.totalEpisodes;
    grandTotalDeptRevenue += r.totalDepartmentRevenue || 0;

    Object.entries(r.departmentEpisodes || {}).forEach(([dept, count]) => {
      const numCount = Number(count) || 0;
      if (numCount <= 0) return;

      const rate = r.departmentRates?.[dept] ?? 0;
      const rev = r.departmentRevenues?.[dept] ?? numCount * rate;

      if (!deptAggregates[dept]) {
        deptAggregates[dept] = {
          episodes: 0,
          revenue: 0,
          rates: new Set<number>(),
          packages: new Set<string>(),
          patients: new Set<string>(),
        };
      }

      deptAggregates[dept].episodes += numCount;
      deptAggregates[dept].revenue += rev;
      deptAggregates[dept].packages.add(r.mappedPackageName);
      deptAggregates[dept].patients.add(patientKey);
      if (rate > 0) deptAggregates[dept].rates.add(rate);
    });
  });

  const deptRows = Object.entries(deptAggregates)
    .sort((a, b) => b[1].revenue - a[1].revenue)
    .map(([dept, data]) => {
      const ratesArr = Array.from(data.rates);
      let rateStr = '₱0 (Not Configured)';
      if (ratesArr.length === 1) {
        rateStr = `${settings.currencySymbol}${ratesArr[0].toLocaleString()}`;
      } else if (ratesArr.length > 1) {
        rateStr = `${settings.currencySymbol}${Math.min(...ratesArr).toLocaleString()} - ${settings.currencySymbol}${Math.max(...ratesArr).toLocaleString()}`;
      }

      const percent =
        grandTotalDeptRevenue > 0
          ? ((data.revenue / grandTotalDeptRevenue) * 100).toFixed(1) + '%'
          : '0%';

      return {
        'Department': dept,
        'Total Episodes': data.episodes,
        'Configured Unit Rate': rateStr,
        [`Department Revenue (${settings.currencySymbol})`]: data.revenue,
        '% of Dept Revenue': percent,
        'Patient Count': data.patients.size,
        'Triggering Packages': Array.from(data.packages).join('; '),
      };
    });

  const deptWs = XLSX.utils.json_to_sheet(deptRows);
  deptWs['!cols'] = [
    { wch: 24 }, // Department
    { wch: 16 }, // Episodes
    { wch: 22 }, // Rate
    { wch: 24 }, // Revenue
    { wch: 18 }, // % Revenue
    { wch: 16 }, // Patients
    { wch: 45 }, // Packages
  ];
  XLSX.utils.book_append_sheet(wb, deptWs, 'Revenue Per Department');

  // 3. Sheet 3: Executive Summary
  const packageSummaries: Record<
    string,
    { count: number; excelRevenue: number; deptRevenue: number; episodes: number }
  > = {};

  let grandTotalExcelRevenue = 0;
  const uniquePatients = new Set<string>();

  records.forEach((r) => {
    uniquePatients.add(r.mrn || r.patientName);
    grandTotalExcelRevenue += r.packageRevenue;

    const pkgName = r.mappedPackageName;
    if (!packageSummaries[pkgName]) {
      packageSummaries[pkgName] = { count: 0, excelRevenue: 0, deptRevenue: 0, episodes: 0 };
    }
    packageSummaries[pkgName].count += 1;
    packageSummaries[pkgName].excelRevenue += r.packageRevenue;
    packageSummaries[pkgName].deptRevenue += r.totalDepartmentRevenue || 0;
    packageSummaries[pkgName].episodes += r.totalEpisodes;
  });

  const summaryData: any[] = [
    { 'REPORT SUMMARY': 'HOSPITAL PACKAGE REVENUE & DEPARTMENT EPISODE REPORT', 'VALUE': '' },
    { 'REPORT SUMMARY': 'Generated Date', 'VALUE': new Date().toLocaleString() },
    { 'REPORT SUMMARY': 'Total Unique Patients', 'VALUE': uniquePatients.size },
    { 'REPORT SUMMARY': 'Total Package Records Processed', 'VALUE': records.length },
    { 'REPORT SUMMARY': `Gross Excel Package Revenue (${settings.currencySymbol})`, 'VALUE': grandTotalExcelRevenue },
    { 'REPORT SUMMARY': `Total Configured Department Revenue (${settings.currencySymbol})`, 'VALUE': grandTotalDeptRevenue },
    { 'REPORT SUMMARY': 'Total Department Episodes', 'VALUE': grandTotalEpisodes },
    { 'REPORT SUMMARY': '', 'VALUE': '' },
    { 'REPORT SUMMARY': '--- REVENUE BY PACKAGE ---', 'VALUE': '' },
  ];

  Object.entries(packageSummaries).forEach(([pkgName, data]) => {
    summaryData.push({
      'REPORT SUMMARY': pkgName,
      'VALUE': `Patients: ${data.count} | Excel Rev: ${settings.currencySymbol}${data.excelRevenue.toLocaleString()} | Dept Rev: ${settings.currencySymbol}${data.deptRevenue.toLocaleString()} | Episodes: ${data.episodes}`,
    });
  });

  summaryData.push({ 'REPORT SUMMARY': '', 'VALUE': '' });
  summaryData.push({ 'REPORT SUMMARY': '--- REVENUE PER DEPARTMENT ---', 'VALUE': '' });

  deptRows.forEach((row) => {
    summaryData.push({
      'REPORT SUMMARY': row['Department'],
      'VALUE': `${row['Total Episodes']} Episodes | Rate: ${row['Configured Unit Rate']} | Rev: ${settings.currencySymbol}${row[`Department Revenue (${settings.currencySymbol})`].toLocaleString()} (${row['% of Dept Revenue']})`,
    });
  });

  const summaryWs = XLSX.utils.json_to_sheet(summaryData);
  summaryWs['!cols'] = [{ wch: 35 }, { wch: 65 }];
  XLSX.utils.book_append_sheet(wb, summaryWs, 'Executive Summary');

  // Generate filename
  const timeStamp = new Date().toISOString().slice(0, 10);
  const finalFileName = reportFileName
    ? `${reportFileName.replace(/\.[^/.]+$/, '')}_Hospital_Package_Episode_Report_${timeStamp}.xlsx`
    : `Hospital_Package_Department_Report_${timeStamp}.xlsx`;

  XLSX.writeFile(wb, finalFileName);
}

/**
 * Helper to generate a blank sample Excel template for users
 */
export function generateSampleExcelTemplate(currencySymbol: string = '₱') {
  const wb = XLSX.utils.book_new();

  const headers = [
    'MRN',
    'Visit ID',
    'Fullname',
    'Station',
    'Room No',
    'Date Of Birth',
    'Classification',
    'Member Fullname',
    'Member PIN',
    'Member Type',
    'Admission Date',
    'Discharge Date',
    'Primary Careprovider',
    'Primary Department',
    'FEMALE ESSENTIAL ECU PACKAGE',
    'MALE GOLD EXECUTIVE CHECK UP (OUTPATIENT)',
    'CAROTID/VERTEBRAL DUPLEX STUDY (SPP-REGULAR)',
    'THYROID PANEL 1',
    'PEPSI ECU PACKAGE-MALE',
  ];

  // Provide clean template structure
  const templateRows = [
    headers,
    [
      'MRN-1001',
      'VIS-5001',
      'DOE, JANE S.',
      '4W',
      '402-A',
      '1985-04-12',
      'Private',
      'DOE, JANE S.',
      'PIN-8832',
      'Principal',
      '2026-08-01',
      '2026-08-01',
      'Dr. Robert Smith',
      'Executive Health',
      '28500',
      '',
      '',
      '2500',
      '',
    ],
    [
      'MRN-1002',
      'VIS-5002',
      'SANTOS, CARLOS M.',
      'ECU',
      'OPD-1',
      '1978-11-23',
      'Corporate',
      'SANTOS, CARLOS M.',
      'PIN-4421',
      'Principal',
      '2026-08-02',
      '2026-08-02',
      'Dr. Maria Santos',
      'Executive Health',
      '',
      '42000',
      '',
      '',
      '',
    ],
  ];

  const ws = XLSX.utils.aoa_to_sheet(templateRows);
  ws['!cols'] = headers.map((h) => ({ wch: Math.max(h.length + 3, 14) }));
  XLSX.utils.book_append_sheet(wb, ws, 'Hospital Data');

  XLSX.writeFile(wb, 'Hospital_Package_Revenue_Template.xlsx');
}
