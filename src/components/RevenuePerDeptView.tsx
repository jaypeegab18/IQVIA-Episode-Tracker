import React, { useState, useMemo } from 'react';
import {
  Building2,
  DollarSign,
  Layers,
  Users,
  Search,
  Filter,
  Download,
  TrendingUp,
  BarChart3,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  Info,
  ChevronRight,
  ChevronDown,
  Sliders,
} from 'lucide-react';
import { PatientPackageRecord, AppSettings, ConfiguredPackage } from '../types';
import { getPackageDepartmentConfigs } from '../utils/packageHelper';
import { findPackageMatch } from '../utils/fuzzyMatch';

interface RevenuePerDeptViewProps {
  patientRecords: PatientPackageRecord[];
  allConfiguredDepartments: string[];
  settings: AppSettings;
  configuredPackages: ConfiguredPackage[];
  selectedPackageHeaders: string[];
  allDetectedPackageHeaders: string[];
  onOpenUpload: () => void;
  onOpenPackageConfig: () => void;
  onExportExcel: () => void;
  onOpenConfigModalForPackage?: (headerOrPkg: string) => void;
}

interface DepartmentSummaryRow {
  department: string;
  totalEpisodes: number;
  totalRevenue: number;
  rates: number[];
  avgRate: number;
  patientCount: number;
  packages: {
    packageName: string;
    patientCount: number;
    episodesPerPatient: number;
    rate: number;
    totalEpisodes: number;
    totalRevenue: number;
  }[];
}

export const RevenuePerDeptView: React.FC<RevenuePerDeptViewProps> = ({
  patientRecords,
  allConfiguredDepartments,
  settings,
  configuredPackages,
  selectedPackageHeaders,
  allDetectedPackageHeaders,
  onOpenUpload,
  onOpenPackageConfig,
  onExportExcel,
  onOpenConfigModalForPackage,
}) => {
  const [selectedPackageFilter, setSelectedPackageFilter] = useState<string>('ALL');
  const [departmentSearch, setDepartmentSearch] = useState<string>('');
  const [drilldownDept, setDrilldownDept] = useState<DepartmentSummaryRow | null>(null);

  // Filter records by selected package if specified
  const filteredRecords = useMemo(() => {
    if (selectedPackageFilter === 'ALL') {
      return patientRecords;
    }
    return patientRecords.filter(
      (r) =>
        r.mappedPackageName === selectedPackageFilter ||
        r.rawPackageHeader === selectedPackageFilter
    );
  }, [patientRecords, selectedPackageFilter]);

  // Aggregate Department Revenue and Episodes Metrics
  const departmentRows = useMemo<DepartmentSummaryRow[]>(() => {
    const deptMap: Record<
      string,
      {
        totalEpisodes: number;
        totalRevenue: number;
        patientSet: Set<string>;
        packageMap: Record<
          string,
          {
            packageName: string;
            patientCount: number;
            episodesPerPatient: number;
            rate: number;
            totalEpisodes: number;
            totalRevenue: number;
          }
        >;
      }
    > = {};

    // Initialize with all configured departments for the selected packages
    allConfiguredDepartments.forEach((dept) => {
      deptMap[dept] = {
        totalEpisodes: 0,
        totalRevenue: 0,
        patientSet: new Set<string>(),
        packageMap: {},
      };
    });

    // Populate from patient records
    filteredRecords.forEach((rec) => {
      const pkgName = rec.mappedPackageName || 'Unknown Package';
      const patientId = rec.mrn || rec.patientName || 'Unknown Patient';

      Object.entries(rec.departmentEpisodes || {}).forEach(([dept, episodes]) => {
        const numEpisodes = Number(episodes) || 0;
        if (numEpisodes <= 0) return;

        const rate = rec.departmentRates?.[dept] ?? 0;
        const revenue = rec.departmentRevenues?.[dept] ?? numEpisodes * rate;

        if (!deptMap[dept]) {
          deptMap[dept] = {
            totalEpisodes: 0,
            totalRevenue: 0,
            patientSet: new Set<string>(),
            packageMap: {},
          };
        }

        deptMap[dept].totalEpisodes += numEpisodes;
        deptMap[dept].totalRevenue += revenue;
        deptMap[dept].patientSet.add(patientId);

        if (!deptMap[dept].packageMap[pkgName]) {
          deptMap[dept].packageMap[pkgName] = {
            packageName: pkgName,
            patientCount: 0,
            episodesPerPatient: numEpisodes,
            rate,
            totalEpisodes: 0,
            totalRevenue: 0,
          };
        }

        deptMap[dept].packageMap[pkgName].patientCount += 1;
        deptMap[dept].packageMap[pkgName].totalEpisodes += numEpisodes;
        deptMap[dept].packageMap[pkgName].totalRevenue += revenue;
      });
    });

    // Transform into sortable array
    const rows: DepartmentSummaryRow[] = Object.entries(deptMap).map(([dept, data]) => {
      const packagesList = Object.values(data.packageMap);
      const ratesList = Array.from(new Set(packagesList.map((p) => p.rate)));
      const avgRate = data.totalEpisodes > 0 ? data.totalRevenue / data.totalEpisodes : 0;

      return {
        department: dept,
        totalEpisodes: data.totalEpisodes,
        totalRevenue: data.totalRevenue,
        rates: ratesList,
        avgRate,
        patientCount: data.patientSet.size,
        packages: packagesList,
      };
    });

    // Apply department search query
    let filtered = rows;
    if (departmentSearch.trim()) {
      const q = departmentSearch.toLowerCase().trim();
      filtered = filtered.filter((r) => r.department.toLowerCase().includes(q));
    }

    // Sort by revenue descending, then episodes descending
    return filtered.sort((a, b) => b.totalRevenue - a.totalRevenue || b.totalEpisodes - a.totalEpisodes);
  }, [filteredRecords, allConfiguredDepartments, departmentSearch]);

  // Overall Totals
  const grandTotalDepartmentRevenue = useMemo(() => {
    return departmentRows.reduce((acc, r) => acc + r.totalRevenue, 0);
  }, [departmentRows]);

  const grandTotalDepartmentEpisodes = useMemo(() => {
    return departmentRows.reduce((acc, r) => acc + r.totalEpisodes, 0);
  }, [departmentRows]);

  const totalGrossExcelRevenue = useMemo(() => {
    return filteredRecords.reduce((acc, r) => acc + (r.packageRevenue || 0), 0);
  }, [filteredRecords]);

  // Unique packages for dropdown
  const uniquePackageNames = useMemo(() => {
    const set = new Set<string>();
    (patientRecords || []).forEach((r) => {
      if (r?.mappedPackageName) set.add(r.mappedPackageName);
    });
    return Array.from(set).filter(Boolean).sort();
  }, [patientRecords]);

  const hasData = patientRecords.length > 0;

  if (!hasData) {
    return (
      <div className="bg-white rounded-lg border border-slate-200 border-dashed p-12 text-center shadow-xs space-y-4">
        <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Building2 className="w-10 h-10 text-slate-400" />
        </div>
        <h2 className="text-xl font-semibold text-slate-800">
          No Department Revenue Data Available
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mb-6">
          Upload an Excel file with patient encounters to calculate triggered department episodes and department revenue based on your Settings configuration.
        </p>
        <button
          type="button"
          onClick={onOpenUpload}
          className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-md shadow-sm transition-colors inline-flex items-center gap-2"
        >
          <FileSpreadsheet className="w-4 h-4" />
          Upload Excel File
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-lg p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-blue-600 font-semibold text-xs uppercase tracking-wider mb-1">
            <Building2 className="w-4 h-4" />
            <span>Hospital Department Financials</span>
          </div>
          <h2 className="text-xl font-bold text-slate-800">
            REVENUE PER DEPARTMENT
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Department revenue is calculated strictly as <strong className="text-slate-700">Department Episodes × Configured Department Rate</strong> from Settings.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenPackageConfig}
            className="px-3.5 py-2 text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 rounded-md border border-slate-300 transition-colors flex items-center gap-1.5"
          >
            <Layers className="w-3.5 h-3.5 text-blue-600" />
            <span>Configure Rates</span>
          </button>

          <button
            type="button"
            onClick={onExportExcel}
            className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-md shadow-sm transition-colors flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Revenue Report</span>
          </button>
        </div>
      </div>

      {/* 4 Financial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm flex flex-col justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
            Total Department Revenue
          </p>
          <div className="flex items-baseline justify-between mt-2">
            <p className="text-3xl font-bold text-emerald-600">
              {settings.currencySymbol}
              {grandTotalDepartmentRevenue.toLocaleString()}
            </p>
            <span className="text-xs text-slate-400 font-medium">From Rates</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm flex flex-col justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
            Total Department Episodes
          </p>
          <div className="flex items-baseline justify-between mt-2">
            <p className="text-3xl font-bold text-slate-900">
              {grandTotalDepartmentEpisodes.toLocaleString()}
            </p>
            <span className="text-xs text-blue-600 font-medium">Workload</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm flex flex-col justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
            Gross Excel Package Revenue
          </p>
          <div className="flex items-baseline justify-between mt-2">
            <p className="text-3xl font-bold text-slate-900">
              {settings.currencySymbol}
              {totalGrossExcelRevenue.toLocaleString()}
            </p>
            <span className="text-xs text-slate-400 font-medium">Package Total</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm flex flex-col justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
            Active Departments
          </p>
          <div className="flex items-baseline justify-between mt-2">
            <p className="text-3xl font-bold text-slate-900">
              {departmentRows.filter((r) => r.totalEpisodes > 0).length}
            </p>
            <span className="text-xs text-slate-400 font-medium">
              of {allConfiguredDepartments.length} Configured
            </span>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          {/* Department Search */}
          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search department..."
              value={departmentSearch}
              onChange={(e) => setDepartmentSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          {/* Package Filter */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">
              Package:
            </span>
            <select
              value={selectedPackageFilter}
              onChange={(e) => setSelectedPackageFilter(e.target.value)}
              className="bg-white border border-slate-300 rounded-md px-3 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">All Selected Packages ({uniquePackageNames.length})</option>
              {uniquePackageNames.map((pkg) => (
                <option key={pkg} value={pkg}>
                  {pkg}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="text-xs text-slate-500 font-medium self-end sm:self-auto">
          Showing <strong className="text-slate-800">{departmentRows.length}</strong> Department(s)
        </div>
      </div>

      {/* Main Revenue Per Department Table */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-900 text-white font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-3.5 px-4">Department</th>
                <th className="py-3.5 px-4 text-center">Episodes</th>
                <th className="py-3.5 px-4 text-right">Configured Rate</th>
                <th className="py-3.5 px-4 text-right">Department Revenue</th>
                <th className="py-3.5 px-4 w-48">% of Total Revenue</th>
                <th className="py-3.5 px-4 text-center">Patients</th>
                <th className="py-3.5 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {departmentRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 text-xs">
                    No departments match your filter criteria.
                  </td>
                </tr>
              ) : (
                departmentRows.map((row) => {
                  const percentOfRevenue =
                    grandTotalDepartmentRevenue > 0
                      ? (row.totalRevenue / grandTotalDepartmentRevenue) * 100
                      : 0;

                  const isRateMissing = row.totalEpisodes > 0 && row.totalRevenue === 0;

                  return (
                    <tr
                      key={row.department}
                      className="hover:bg-slate-50/70 transition-colors group"
                    >
                      {/* Department Name */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="p-2 bg-blue-50 text-blue-600 rounded">
                            <Building2 className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 text-sm block">
                              {row.department}
                            </span>
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-0.5">
                              <span>
                                Triggered by {row.packages.length} package(s)
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Episodes */}
                      <td className="py-3.5 px-4 text-center">
                        <span className="px-2.5 py-1 bg-blue-50 text-blue-700 font-bold rounded-md border border-blue-200 text-xs inline-block">
                          {row.totalEpisodes}
                        </span>
                      </td>

                      {/* Configured Rate */}
                      <td className="py-3.5 px-4 text-right font-semibold text-slate-700">
                        {row.rates.length === 1 ? (
                          row.rates[0] > 0 ? (
                            <span>
                              {settings.currencySymbol}
                              {row.rates[0].toLocaleString()}
                            </span>
                          ) : (
                            <span className="text-amber-600 font-semibold bg-amber-50 px-2 py-0.5 rounded text-[11px]">
                              ₱0 (Not Set)
                            </span>
                          )
                        ) : row.rates.length > 1 ? (
                          <div className="flex flex-col items-end">
                            <span>
                              {settings.currencySymbol}
                              {Math.min(...row.rates).toLocaleString()} - {settings.currencySymbol}
                              {Math.max(...row.rates).toLocaleString()}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              (Multiple Rates)
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {/* Department Revenue (Episodes × Rate) */}
                      <td className="py-3.5 px-4 text-right">
                        {isRateMissing ? (
                          <span className="text-amber-600 font-bold bg-amber-50 px-2 py-1 rounded text-xs inline-flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" />
                            ₱0 (Rate Missing)
                          </span>
                        ) : (
                          <span className="font-bold text-emerald-600 text-sm">
                            {settings.currencySymbol}
                            {row.totalRevenue.toLocaleString()}
                          </span>
                        )}
                      </td>

                      {/* % of Total Department Revenue */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-slate-700">
                              {percentOfRevenue.toFixed(1)}%
                            </span>
                          </div>
                          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                              style={{ width: `${percentOfRevenue}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Patient Count */}
                      <td className="py-3.5 px-4 text-center">
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-700 font-semibold rounded text-xs">
                          {row.patientCount}
                        </span>
                      </td>

                      {/* Drilldown Action */}
                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => setDrilldownDept(row)}
                          className="px-2.5 py-1 text-xs font-semibold text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded transition-colors inline-flex items-center gap-1"
                          title="View Package Breakdown"
                        >
                          <span>Breakdown</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>

            {/* Table Footer with Grand Totals */}
            <tfoot className="bg-slate-100 border-t-2 border-slate-300 font-bold text-slate-900 text-xs">
              <tr>
                <td className="py-3.5 px-4 uppercase tracking-wider text-[11px]">
                  Total / Summary
                </td>
                <td className="py-3.5 px-4 text-center text-blue-700 text-sm">
                  {grandTotalDepartmentEpisodes.toLocaleString()}
                </td>
                <td className="py-3.5 px-4 text-right text-slate-500">
                  —
                </td>
                <td className="py-3.5 px-4 text-right text-emerald-700 text-base font-extrabold">
                  {settings.currencySymbol}
                  {grandTotalDepartmentRevenue.toLocaleString()}
                </td>
                <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                  100%
                </td>
                <td className="py-3.5 px-4 text-center text-slate-700">
                  {filteredRecords.length}
                </td>
                <td className="py-3.5 px-4 text-center">
                  —
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Department Package Breakdown Modal */}
      {drilldownDept && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-blue-50 text-blue-600 rounded">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800">
                    {drilldownDept.department} — Package Revenue Breakdown
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Packages in the current report that triggered this department.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setDrilldownDept(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded hover:bg-slate-200 transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-slate-50 rounded border border-slate-200">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                    Total Department Episodes
                  </span>
                  <span className="text-xl font-bold text-blue-600 mt-0.5 block">
                    {drilldownDept.totalEpisodes}
                  </span>
                </div>

                <div className="p-3 bg-slate-50 rounded border border-slate-200">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                    Total Generated Revenue
                  </span>
                  <span className="text-xl font-bold text-emerald-600 mt-0.5 block">
                    {settings.currencySymbol}
                    {drilldownDept.totalRevenue.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider text-[10px] border-b border-slate-200">
                      <th className="py-2.5 px-3">Triggering Package</th>
                      <th className="py-2.5 px-3 text-center">Patients</th>
                      <th className="py-2.5 px-3 text-center">Ep / Patient</th>
                      <th className="py-2.5 px-3 text-right">Configured Rate</th>
                      <th className="py-2.5 px-3 text-right">Total Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {drilldownDept.packages.map((pkg) => (
                      <tr key={pkg.packageName} className="hover:bg-slate-50/60">
                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                          {pkg.packageName}
                        </td>
                        <td className="py-2.5 px-3 text-center text-slate-700">
                          {pkg.patientCount}
                        </td>
                        <td className="py-2.5 px-3 text-center text-blue-600 font-bold">
                          {pkg.episodesPerPatient}
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold text-slate-800">
                          {settings.currencySymbol}
                          {pkg.rate.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-emerald-600">
                          {settings.currencySymbol}
                          {pkg.totalRevenue.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setDrilldownDept(null)}
                className="px-5 py-2 text-xs font-semibold bg-slate-900 text-white rounded-md hover:bg-slate-800 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
