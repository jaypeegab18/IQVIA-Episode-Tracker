import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  ArrowUpDown,
  Download,
  Building2,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileSpreadsheet,
  DollarSign,
  Layers,
  ChevronDown,
  Sliders,
} from 'lucide-react';
import { PatientPackageRecord, AppSettings, ConfiguredPackage } from '../types';
import { PatientDetailModal } from './PatientDetailModal';

interface PatientSummaryTableProps {
  patientRecords: PatientPackageRecord[];
  allConfiguredDepartments: string[];
  settings: AppSettings;
  selectedPackageHeaders: string[];
  configuredPackages: ConfiguredPackage[];
  onExportExcel: () => void;
  onOpenUpload: () => void;
  onOpenConfigModalForPackage?: (headerOrPkg: string) => void;
}

type DeptDisplayMode = 'both' | 'episodes' | 'revenue';

export const PatientSummaryTable: React.FC<PatientSummaryTableProps> = ({
  patientRecords,
  allConfiguredDepartments,
  settings,
  selectedPackageHeaders,
  configuredPackages,
  onExportExcel,
  onOpenUpload,
  onOpenConfigModalForPackage,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPackageFilter, setSelectedPackageFilter] = useState<string>('ALL');
  const [deptDisplayMode, setDeptDisplayMode] = useState<DeptDisplayMode>('both');
  const [sortField, setSortField] = useState<string>('patientName');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [pageSize, setPageSize] = useState<number>(25);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [inspectRecord, setInspectRecord] = useState<PatientPackageRecord | null>(null);

  // Filter & Search records
  const filteredRecords = useMemo(() => {
    return patientRecords.filter((rec) => {
      if (!rec) return false;

      // Filter by package dropdown if specified
      if (selectedPackageFilter !== 'ALL') {
        if (
          rec.mappedPackageName !== selectedPackageFilter &&
          rec.rawPackageHeader !== selectedPackageFilter
        ) {
          return false;
        }
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = rec.patientName ? rec.patientName.toLowerCase().includes(q) : false;
        const matchesMRN = rec.mrn ? rec.mrn.toLowerCase().includes(q) : false;
        const matchesVisit = rec.visitId ? rec.visitId.toLowerCase().includes(q) : false;
        const matchesPkg = rec.mappedPackageName ? rec.mappedPackageName.toLowerCase().includes(q) : false;
        const matchesDoctor = rec.metadata?.primaryCareprovider?.toLowerCase().includes(q) || false;
        const matchesStation = rec.metadata?.station?.toLowerCase().includes(q) || false;

        if (!matchesName && !matchesMRN && !matchesVisit && !matchesPkg && !matchesDoctor && !matchesStation) {
          return false;
        }
      }

      return true;
    });
  }, [patientRecords, selectedPackageFilter, searchQuery]);

  // Unique packages in the data for the filter dropdown
  const uniquePackages = useMemo(() => {
    const set = new Set<string>();
    patientRecords.forEach((r) => {
      if (r && r.mappedPackageName) {
        set.add(r.mappedPackageName);
      }
    });
    return Array.from(set).sort();
  }, [patientRecords]);

  // Sorting
  const sortedRecords = useMemo(() => {
    const list = [...filteredRecords];
    list.sort((a, b) => {
      let aVal: any = '';
      let bVal: any = '';

      if (sortField === 'patientName') {
        aVal = a.patientName || '';
        bVal = b.patientName || '';
      } else if (sortField === 'mrn') {
        aVal = a.mrn || '';
        bVal = b.mrn || '';
      } else if (sortField === 'visitId') {
        aVal = a.visitId || '';
        bVal = b.visitId || '';
      } else if (sortField === 'package') {
        aVal = a.mappedPackageName || '';
        bVal = b.mappedPackageName || '';
      } else if (sortField === 'revenue') {
        aVal = a.packageRevenue || 0;
        bVal = b.packageRevenue || 0;
      } else if (sortField === 'totalEpisodes') {
        aVal = a.totalEpisodes || 0;
        bVal = b.totalEpisodes || 0;
      } else if (sortField === 'totalDeptRevenue') {
        aVal = a.totalDepartmentRevenue || 0;
        bVal = b.totalDepartmentRevenue || 0;
      } else if (allConfiguredDepartments.includes(sortField)) {
        aVal = a.departmentEpisodes?.[sortField] || 0;
        bVal = b.departmentEpisodes?.[sortField] || 0;
      }

      if (typeof aVal === 'string') {
        return sortDirection === 'asc'
          ? (aVal || '').localeCompare(bVal || '')
          : (bVal || '').localeCompare(aVal || '');
      }
      return sortDirection === 'asc' ? (aVal || 0) - (bVal || 0) : (bVal || 0) - (aVal || 0);
    });
    return list;
  }, [filteredRecords, sortField, sortDirection, allConfiguredDepartments]);

  // Pagination
  const totalPages = pageSize === -1 ? 1 : Math.ceil(sortedRecords.length / pageSize);
  const paginatedRecords = useMemo(() => {
    if (pageSize === -1) return sortedRecords;
    const start = (currentPage - 1) * pageSize;
    return sortedRecords.slice(start, start + pageSize);
  }, [sortedRecords, currentPage, pageSize]);

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Empty state check
  if (patientRecords.length === 0 && selectedPackageHeaders.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-slate-200 border-dashed p-12 text-center shadow-xs space-y-4">
        <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <FileSpreadsheet className="w-10 h-10 text-slate-400" />
        </div>
        <h2 className="text-xl font-semibold text-slate-800">
          No imported data. Upload an Excel file to begin.
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mb-6">
          Upload your hospital Excel file to extract patient packages, calculate department episodes, and generate reports.
        </p>
        <button
          type="button"
          onClick={onOpenUpload}
          className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-md shadow-sm transition-colors inline-flex items-center gap-2"
        >
          <FileSpreadsheet className="w-4 h-4" />
          Upload Hospital Excel File
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Controls & Search Bar */}
      <div className="bg-white rounded-lg p-4 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 flex-wrap">
          {/* Search Box */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search patient name, MRN, visit ID, doctor..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none placeholder:text-slate-400"
            />
          </div>

          {/* Package Filter Dropdown */}
          <div className="flex items-center gap-1.5 min-w-[180px]">
            <select
              value={selectedPackageFilter}
              onChange={(e) => {
                setSelectedPackageFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-slate-50 border border-slate-300 rounded-md px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">All Selected Packages ({uniquePackages.length})</option>
              {uniquePackages.map((pkg) => (
                <option key={pkg} value={pkg}>
                  {pkg}
                </option>
              ))}
            </select>
          </div>

          {/* Department Column View Mode */}
          <div className="flex items-center rounded-md border border-slate-300 bg-slate-50 p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setDeptDisplayMode('both')}
              className={`px-2.5 py-1 rounded transition-colors ${
                deptDisplayMode === 'both'
                  ? 'bg-white font-bold text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Episodes & Revenue
            </button>
            <button
              type="button"
              onClick={() => setDeptDisplayMode('episodes')}
              className={`px-2.5 py-1 rounded transition-colors ${
                deptDisplayMode === 'episodes'
                  ? 'bg-white font-bold text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Episodes Only
            </button>
            <button
              type="button"
              onClick={() => setDeptDisplayMode('revenue')}
              className={`px-2.5 py-1 rounded transition-colors ${
                deptDisplayMode === 'revenue'
                  ? 'bg-white font-bold text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Revenue Only
            </button>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2 self-end md:self-auto shrink-0">
          <button
            type="button"
            onClick={onExportExcel}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs sm:text-sm rounded-md shadow-sm transition-colors flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* Summary Table Card */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-900 text-slate-200 border-b border-slate-800 uppercase tracking-wider text-[11px] font-semibold">
                <th className="py-3 px-3 w-10 text-center text-slate-400">#</th>
                <th
                  onClick={() => handleSort('patientName')}
                  className="py-3 px-4 cursor-pointer hover:text-white transition-colors"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Patient Fullname</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort('mrn')}
                  className="py-3 px-3 cursor-pointer hover:text-white transition-colors"
                >
                  <div className="flex items-center gap-1.5">
                    <span>MRN</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort('visitId')}
                  className="py-3 px-3 cursor-pointer hover:text-white transition-colors"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Visit ID</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort('package')}
                  className="py-3 px-4 cursor-pointer hover:text-white transition-colors"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Package Name</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort('revenue')}
                  className="py-3 px-4 text-right cursor-pointer hover:text-white transition-colors"
                >
                  <div className="flex items-center justify-end gap-1.5">
                    <span>Excel Package Price</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>

                {/* DYNAMIC CONFIGURED DEPARTMENT COLUMNS */}
                {allConfiguredDepartments.map((dept) => (
                  <th
                    key={dept}
                    onClick={() => handleSort(dept)}
                    className="py-3 px-3 text-center bg-slate-800 cursor-pointer hover:text-blue-300 transition-colors border-l border-slate-700/60"
                  >
                    <div className="flex items-center justify-center gap-1">
                      <span className="truncate max-w-[120px]">{dept}</span>
                      <ArrowUpDown className="w-2.5 h-2.5 text-slate-400" />
                    </div>
                  </th>
                ))}

                <th
                  onClick={() => handleSort('totalEpisodes')}
                  className="py-3 px-3 text-center bg-blue-950 text-blue-200 cursor-pointer hover:text-white transition-colors border-l border-blue-900 font-bold"
                >
                  <div className="flex items-center justify-center gap-1">
                    <span>Total Ep</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>

                <th
                  onClick={() => handleSort('totalDeptRevenue')}
                  className="py-3 px-4 text-right bg-emerald-950 text-emerald-200 cursor-pointer hover:text-white transition-colors border-l border-emerald-900 font-bold"
                >
                  <div className="flex items-center justify-end gap-1">
                    <span>Dept Revenue</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>

                <th className="py-3 px-3 text-center w-12">View</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 font-medium">
              {paginatedRecords.length === 0 ? (
                <tr>
                  <td
                    colSpan={8 + allConfiguredDepartments.length}
                    className="py-12 text-center text-slate-400 bg-slate-50/50"
                  >
                    No patient records found matching your filters.
                  </td>
                </tr>
              ) : (
                paginatedRecords.map((rec, index) => {
                  const absoluteIndex =
                    pageSize === -1
                      ? index + 1
                      : (currentPage - 1) * pageSize + index + 1;

                  return (
                    <tr
                      key={rec.id}
                      className="hover:bg-blue-50/40 transition-colors group"
                    >
                      <td className="py-3 px-3 text-center text-slate-400 text-[11px]">
                        {absoluteIndex}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {rec.patientName}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-600">
                        {rec.mrn || '—'}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-600">
                        {rec.visitId || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-800">
                          {rec.mappedPackageName}
                        </span>
                        {rec.mappedPackageName !== rec.rawPackageHeader && (
                          <div className="text-[10px] text-slate-400 truncate max-w-[200px]">
                            Excel: {rec.rawPackageHeader}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900">
                        {settings.currencySymbol}
                        {rec.packageRevenue.toLocaleString()}
                      </td>

                      {/* Configured Department Episodes & Revenues */}
                      {allConfiguredDepartments.map((dept) => {
                        const epCount = rec.departmentEpisodes?.[dept] || 0;
                        const deptRev = rec.departmentRevenues?.[dept] ?? 0;

                        if (epCount === 0) {
                          return (
                            <td
                              key={dept}
                              className="py-3 px-3 text-center border-l border-slate-100 text-slate-300 font-normal text-xs"
                            >
                              0
                            </td>
                          );
                        }

                        return (
                          <td
                            key={dept}
                            className="py-3 px-3 text-center border-l border-slate-100"
                          >
                            {deptDisplayMode === 'episodes' && (
                              <span className="inline-block px-2 py-0.5 rounded text-xs font-bold bg-blue-100 text-blue-900">
                                {epCount}
                              </span>
                            )}
                            {deptDisplayMode === 'revenue' && (
                              <span className="inline-block px-2 py-0.5 rounded text-xs font-bold text-emerald-700 bg-emerald-50">
                                {settings.currencySymbol}
                                {deptRev.toLocaleString()}
                              </span>
                            )}
                            {deptDisplayMode === 'both' && (
                              <div className="flex flex-col items-center">
                                <span className="text-[11px] font-bold text-blue-800">
                                  {epCount} ep
                                </span>
                                <span className="text-[10px] font-semibold text-emerald-700">
                                  {settings.currencySymbol}
                                  {deptRev.toLocaleString()}
                                </span>
                              </div>
                            )}
                          </td>
                        );
                      })}

                      {/* Total Episodes */}
                      <td className="py-3 px-3 text-center bg-blue-50/50 border-l border-blue-100 font-bold text-blue-900 text-sm">
                        <span className="px-2 py-0.5 bg-blue-100 rounded">
                          {rec.totalEpisodes}
                        </span>
                      </td>

                      {/* Total Department Revenue */}
                      <td className="py-3 px-4 text-right bg-emerald-50/50 border-l border-emerald-100 font-bold text-emerald-800 text-xs">
                        {settings.currencySymbol}
                        {(rec.totalDepartmentRevenue || 0).toLocaleString()}
                      </td>

                      {/* Inspect Action */}
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => setInspectRecord(rec)}
                          className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination & Row Count Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-3">
            <span>
              Showing{' '}
              <strong className="text-slate-900 font-semibold">
                {sortedRecords.length === 0
                  ? 0
                  : pageSize === -1
                  ? sortedRecords.length
                  : Math.min((currentPage - 1) * pageSize + 1, sortedRecords.length)}
              </strong>{' '}
              to{' '}
              <strong className="text-slate-900 font-semibold">
                {pageSize === -1
                  ? sortedRecords.length
                  : Math.min(currentPage * pageSize, sortedRecords.length)}
              </strong>{' '}
              of <strong className="text-slate-900 font-semibold">{sortedRecords.length}</strong> patient records
            </span>

            <div className="flex items-center gap-1.5 ml-2">
              <span>Per page:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="px-2 py-1 bg-white border border-slate-300 rounded text-xs font-semibold focus:outline-none"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value={-1}>All</option>
              </select>
            </div>
          </div>

          {pageSize !== -1 && totalPages > 1 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded border border-slate-300 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-3 py-1 font-semibold text-slate-800">
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded border border-slate-300 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Patient Detail Inspection Modal */}
      <PatientDetailModal
        isOpen={!!inspectRecord}
        onClose={() => setInspectRecord(null)}
        record={inspectRecord}
        settings={settings}
      />
    </div>
  );
};
