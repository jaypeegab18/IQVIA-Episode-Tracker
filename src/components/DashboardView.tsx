import React, { useState, useMemo } from 'react';
import {
  Users,
  Layers,
  Building2,
  DollarSign,
  TrendingUp,
  Download,
  FileSpreadsheet,
  ArrowRight,
  ChevronDown,
  Sliders,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Package,
} from 'lucide-react';
import { PatientPackageRecord, AppSettings, ConfiguredPackage } from '../types';
import { getPackageDepartmentConfigs } from '../utils/packageHelper';

interface DashboardViewProps {
  patientRecords: PatientPackageRecord[];
  allConfiguredDepartments: string[];
  settings: AppSettings;
  configuredPackages: ConfiguredPackage[];
  selectedPackageHeaders: string[];
  allDetectedPackageHeaders: string[];
  onOpenUpload: () => void;
  onOpenSummary: () => void;
  onExportExcel: () => void;
  onOpenPackageSelector: () => void;
  onOpenPackageConfig: () => void;
  onOpenRevenuePerDept: () => void;
  onOpenConfigModalForPackage?: (headerOrPkg: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  patientRecords,
  allConfiguredDepartments,
  settings,
  configuredPackages,
  selectedPackageHeaders,
  allDetectedPackageHeaders,
  onOpenUpload,
  onOpenSummary,
  onExportExcel,
  onOpenPackageSelector,
  onOpenPackageConfig,
  onOpenRevenuePerDept,
  onOpenConfigModalForPackage,
}) => {
  const [activePackageFilter, setActivePackageFilter] = useState<string>('ALL');

  const hasData = patientRecords.length > 0 || selectedPackageHeaders.length > 0;

  // Filter records if a specific package is chosen in the dropdown
  const filteredRecords = useMemo(() => {
    const list = Array.isArray(patientRecords) ? patientRecords.filter(Boolean) : [];
    if (activePackageFilter === 'ALL') {
      return list;
    }
    return list.filter(
      (r) =>
        r.mappedPackageName === activePackageFilter ||
        r.rawPackageHeader === activePackageFilter
    );
  }, [patientRecords, activePackageFilter]);

  // Overall Financial KPIs
  const totalPackagesUsed = filteredRecords.length;

  // Unique patients in the current selected package/report
  const uniquePatientsCount = useMemo(() => {
    const patientSet = new Set<string>();
    filteredRecords.forEach((rec) => {
      if (!rec) return;
      const key = rec.mrn?.trim() || rec.patientName?.trim() || rec.id;
      if (key) {
        patientSet.add(key);
      }
    });
    return patientSet.size;
  }, [filteredRecords]);

  const totalDepartmentRevenue = useMemo(() => {
    return filteredRecords.reduce((acc, r) => acc + (r?.totalDepartmentRevenue || 0), 0);
  }, [filteredRecords]);

  const totalDepartmentEpisodes = useMemo(() => {
    return filteredRecords.reduce((acc, r) => acc + (r?.totalEpisodes || 0), 0);
  }, [filteredRecords]);

  // Department-level metrics
  const departmentMetrics = useMemo(() => {
    const map: Record<string, { totalEpisodes: number; totalRevenue: number; patientCount: number }> = {};

    (allConfiguredDepartments || []).forEach((dept) => {
      if (dept) map[dept] = { totalEpisodes: 0, totalRevenue: 0, patientCount: 0 };
    });

    filteredRecords.forEach((rec) => {
      if (!rec) return;
      Object.entries(rec.departmentEpisodes || {}).forEach(([dept, episodes]) => {
        const numEpisodes = Number(episodes) || 0;
        if (numEpisodes <= 0 || !dept) return;
        if (!map[dept]) {
          map[dept] = { totalEpisodes: 0, totalRevenue: 0, patientCount: 0 };
        }
        const rev = rec.departmentRevenues?.[dept] ?? 0;
        map[dept].totalEpisodes += numEpisodes;
        map[dept].totalRevenue += rev;
        map[dept].patientCount += 1;
      });
    });

    return Object.entries(map)
      .map(([department, data]) => ({
        department,
        totalEpisodes: data.totalEpisodes || 0,
        totalRevenue: data.totalRevenue || 0,
        patientCount: data.patientCount || 0,
      }))
      .filter((d) => d.totalEpisodes > 0 || activePackageFilter !== 'ALL')
      .sort((a, b) => b.totalRevenue - a.totalRevenue || b.totalEpisodes - a.totalEpisodes);
  }, [filteredRecords, allConfiguredDepartments, activePackageFilter]);

  // Package-level Breakdown
  const packageMetrics = useMemo(() => {
    const pkgMap: Record<
      string,
      {
        rawHeader: string;
        mappedName: string;
        patientCount: number;
        excelRevenue: number;
        deptRevenue: number;
        deptEpisodes: number;
        departments: string[];
      }
    > = {};

    filteredRecords.forEach((rec) => {
      if (!rec) return;
      const key = rec.mappedPackageName || rec.rawPackageHeader || 'Unknown Package';
      if (!pkgMap[key]) {
        pkgMap[key] = {
          rawHeader: rec.rawPackageHeader || key,
          mappedName: rec.mappedPackageName || key,
          patientCount: 0,
          excelRevenue: 0,
          deptRevenue: 0,
          deptEpisodes: 0,
          departments: Object.keys(rec.departmentEpisodes || {}).filter((d) => (rec.departmentEpisodes?.[d] || 0) > 0),
        };
      }
      pkgMap[key].patientCount += 1;
      pkgMap[key].excelRevenue += rec.packageRevenue || 0;
      pkgMap[key].deptRevenue += rec.totalDepartmentRevenue || 0;
      pkgMap[key].deptEpisodes += rec.totalEpisodes || 0;
    });

    return Object.values(pkgMap).sort((a, b) => b.deptRevenue - a.deptRevenue);
  }, [filteredRecords]);

  // Unique package list for switcher dropdown
  const uniquePackages = useMemo(() => {
    const set = new Set<string>();
    (patientRecords || []).forEach((r) => {
      if (r?.mappedPackageName) set.add(r.mappedPackageName);
      if (r?.rawPackageHeader) set.add(r.rawPackageHeader);
    });
    (selectedPackageHeaders || []).forEach((h) => {
      if (h) set.add(h);
    });
    return Array.from(set).filter(Boolean).sort();
  }, [patientRecords, selectedPackageHeaders]);

  if (!hasData) {
    return (
      <section className="flex-1 flex flex-col min-h-0">
        <div className="bg-white rounded-lg border border-slate-200 border-dashed flex-1 flex flex-col items-center justify-center p-8 sm:p-12 text-center shadow-xs">
          <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-6">
            <FileSpreadsheet className="w-10 h-10 text-slate-400" />
          </div>
          <h2 className="text-xl font-semibold text-slate-800 mb-2">No Excel Data Imported</h2>
          <p className="text-slate-500 text-sm max-w-md mx-auto mb-8 leading-relaxed">
            Upload an Excel file containing hospital patient data and package encounters to calculate package department episodes and revenue.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={onOpenPackageConfig}
              className="px-6 py-3 bg-white border border-slate-300 rounded-md text-sm font-semibold text-slate-700 hover:border-slate-400 hover:bg-slate-50 transition-colors shadow-2xs"
            >
              View Settings & Package Config
            </button>
            <button
              type="button"
              onClick={onOpenUpload}
              className="px-6 py-3 bg-blue-600 text-white rounded-md text-sm font-semibold hover:bg-blue-700 shadow-md shadow-blue-100 transition-colors flex items-center gap-2"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Upload Excel File
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner & Package Filter Switcher */}
      <div className="bg-white rounded-lg p-5 sm:p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-slate-800">
            {activePackageFilter === 'ALL' ? 'Package Revenue & Episode Dashboard' : `Dashboard — ${activePackageFilter}`}
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl">
            Department revenue is computed strictly from Settings rates (<strong className="text-slate-700">Episodes × Configured Rate</strong>) and never from Excel.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Package Filter Dropdown */}
          <div className="relative min-w-[200px]">
            <select
              value={activePackageFilter}
              onChange={(e) => setActivePackageFilter(e.target.value)}
              className="w-full appearance-none bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-md px-3 py-2 pr-8 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer transition-colors truncate"
            >
              <option value="ALL">All Selected Packages ({selectedPackageHeaders.length})</option>
              {uniquePackages.map((pkg) => (
                <option key={pkg} value={pkg}>
                  {pkg}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>

          <button
            type="button"
            onClick={onOpenPackageConfig}
            className="px-3.5 py-2 text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 rounded-md border border-slate-300 transition-colors flex items-center gap-1.5 shadow-2xs"
          >
            <Sliders className="w-3.5 h-3.5 text-blue-600" />
            <span>Configure Rates</span>
          </button>

          <button
            type="button"
            onClick={onExportExcel}
            className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-md shadow-sm transition-colors flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* EXACTLY 2 CORE KPI METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* 1st Card: Patients (Unique Patients) */}
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Patients
            </p>
            <div className="flex items-baseline justify-between mt-2">
              <p className="text-3xl sm:text-4xl font-extrabold text-slate-900">
                {uniquePatientsCount.toLocaleString()}
              </p>
              <span className="text-xs text-slate-700 font-bold bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200">
                Unique in Report
              </span>
            </div>
          </div>
          <p className="text-[11px] text-slate-400 mt-3">
            Unique patients in the current selected package/report.
          </p>
        </div>

        {/* 2nd Card: Total Packages Used */}
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Total Packages Used
            </p>
            <div className="flex items-baseline justify-between mt-2">
              <p className="text-3xl sm:text-4xl font-extrabold text-blue-600">
                {totalPackagesUsed.toLocaleString()}
              </p>
              <span className="text-xs text-blue-700 font-bold bg-blue-50 px-2.5 py-1 rounded-md border border-blue-200">
                {packageMetrics.length} Package Type{packageMetrics.length !== 1 ? 's' : ''}
              </span>
            </div>
          </div>
          <p className="text-[11px] text-slate-400 mt-3">
            Count of package encounters utilized based on current active selection.
          </p>
        </div>
      </div>

      {/* Main Revenue Per Department Table */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <h3 className="text-base font-bold text-slate-900">
                REVENUE PER DEPARTMENT
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Calculated as <strong className="text-slate-800">Episodes × Configured Department Rate</strong>.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenRevenuePerDept}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1"
            >
              <span>Full Department Financials</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-900 text-white font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4">Department</th>
                <th className="py-3.5 px-4 text-center">Episodes</th>
                <th className="py-3.5 px-4 text-right">Department Revenue</th>
                <th className="py-3.5 px-4 w-48">% of Department Revenue</th>
                <th className="py-3.5 px-4 text-center">Patients</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {departmentMetrics.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400 text-xs">
                    No department episode data available. Configure package department rates in Settings.
                  </td>
                </tr>
              ) : (
                departmentMetrics.map((row) => {
                  const percentOfTotal =
                    totalDepartmentRevenue > 0
                      ? (row.totalRevenue / totalDepartmentRevenue) * 100
                      : 0;

                  return (
                    <tr
                      key={row.department}
                      className="hover:bg-slate-50/80 transition-colors group"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="p-2 bg-blue-50 text-blue-600 rounded">
                            <Building2 className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 text-sm block">
                              {row.department}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <span className="px-3 py-1 bg-blue-50 text-blue-700 font-bold rounded-md border border-blue-200 text-xs inline-block">
                          {(row.totalEpisodes || 0)} Episodes
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <span className="font-extrabold text-emerald-600 text-base">
                          {settings?.currencySymbol || '₱'}
                          {(row.totalRevenue || 0).toLocaleString()}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-slate-700">
                              {(percentOfTotal || 0).toFixed(1)}%
                            </span>
                          </div>
                          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                              style={{ width: `${Math.min(100, Math.max(0, percentOfTotal || 0))}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center font-bold text-slate-800">
                        {(row.patientCount || 0)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>

            <tfoot className="bg-slate-100 border-t-2 border-slate-300 font-black text-slate-900 text-xs">
              <tr>
                <td className="py-4 px-4 uppercase tracking-wider text-xs">
                  Total Department Revenue:
                </td>
                <td className="py-4 px-4 text-center text-blue-700 text-sm">
                  {(totalDepartmentEpisodes || 0).toLocaleString()} Episodes
                </td>
                <td className="py-4 px-4 text-right text-emerald-700 text-lg font-black">
                  {settings?.currencySymbol || '₱'}
                  {(totalDepartmentRevenue || 0).toLocaleString()}
                </td>
                <td className="py-4 px-4 text-slate-500 text-xs">
                  100%
                </td>
                <td className="py-4 px-4 text-center text-slate-800">
                  {(totalPackagesUsed || 0)} Packages
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Package Breakdown Cards Grid */}
      <div className="bg-white rounded-lg p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-600" />
            <h3 className="text-base font-bold text-slate-900">
              Active Packages Breakdown
            </h3>
          </div>
          <button
            type="button"
            onClick={onOpenSummary}
            className="text-xs font-semibold text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1"
          >
            <span>View Patient List ({(totalPackagesUsed || 0)})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {packageMetrics.map((pkg, pIdx) => (
            <div
              key={`${pkg.mappedName || pkg.rawHeader || 'pkg'}-${pIdx}`}
              className="p-4 bg-slate-50 rounded-lg border border-slate-200 flex flex-col justify-between space-y-3 hover:border-slate-300 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="font-bold text-slate-900 text-sm leading-tight">
                    {pkg.mappedName || pkg.rawHeader}
                  </span>
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded text-[11px] font-bold shrink-0">
                    {(pkg.patientCount || 0)} Used
                  </span>
                </div>

                <div className="mt-2 text-xs text-slate-500">
                  <span className="font-medium">Triggered Departments: </span>
                  <span className="text-slate-700">
                    {pkg.departments && pkg.departments.length > 0 ? pkg.departments.join(', ') : 'None'}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase font-semibold">
                    Total Dept Revenue
                  </span>
                  <span className="font-bold text-emerald-700 text-sm">
                    {settings?.currencySymbol || '₱'}
                    {(pkg.deptRevenue || 0).toLocaleString()}
                  </span>
                </div>

                <div className="text-right">
                  <span className="text-[10px] text-slate-400 block uppercase font-semibold">
                    Episodes
                  </span>
                  <span className="font-bold text-blue-600 text-sm">
                    {(pkg.deptEpisodes || 0)} ep
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
