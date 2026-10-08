import React, { useState, useEffect, useMemo } from 'react';
import {
  ActiveTab,
  AppSettings,
  ConfiguredPackage,
  PatientPackageRecord,
} from './types';
import {
  getSavedPackages,
  savePackages,
  getAppSettings,
  saveAppSettings,
  getUploadedSession,
  saveUploadedSession,
  clearUploadedSession,
} from './utils/storage';
import {
  parseExcelWorkbook,
  ParsedExcelData,
  processRawRowsToPackageRecords,
} from './utils/excelParser';
import { exportPatientReportToExcel } from './utils/excelExport';
import { findPackageMatch } from './utils/fuzzyMatch';
import { getPackageDepartmentConfigs, validateDepartmentConfigs } from './utils/packageHelper';

import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { RevenuePerDeptView } from './components/RevenuePerDeptView';
import { PatientSummaryTable } from './components/PatientSummaryTable';
import { ValidationView } from './components/ValidationView';
import { PackageConfigView } from './components/PackageConfigView';
import { UploadSection } from './components/UploadSection';
import { ActivePackageBar } from './components/ActivePackageBar';
import { ActivePackageSelectorModal } from './components/ActivePackageSelectorModal';
import { MappingReviewModal } from './components/MappingReviewModal';
import { ConfigImportExportModal } from './components/ConfigImportExportModal';
import { ClearDataConfirmModal } from './components/ClearDataConfirmModal';
import { PackageConfigModal } from './components/PackageConfigModal';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [configuredPackages, setConfiguredPackages] = useState<ConfiguredPackage[]>([]);
  const [settings, setSettings] = useState<AppSettings>({
    currencySymbol: '₱',
    defaultEpisodeCount: 1,
    dateFormat: 'YYYY-MM-DD',
    theme: 'light',
  });

  // Excel state (Starts empty with ZERO demo data)
  const [parsedExcelData, setParsedExcelData] = useState<ParsedExcelData | null>(null);
  const [selectedPackageHeaders, setSelectedPackageHeaders] = useState<string[]>([]);
  const [isLoadingExcel, setIsLoadingExcel] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Modals state
  const [isPackageSelectorOpen, setIsPackageSelectorOpen] = useState(false);
  const [isMappingReviewOpen, setIsMappingReviewOpen] = useState(false);
  const [isImportExportOpen, setIsImportExportOpen] = useState(false);
  const [isClearDataModalOpen, setIsClearDataModalOpen] = useState(false);
  const [quickConfigPackageHeader, setQuickConfigPackageHeader] = useState<string | null>(null);

  // Load saved packages, settings, and active session on mount from persistent storage
  useEffect(() => {
    async function loadData() {
      try {
        const [savedPkgs, savedSettings, savedSession] = await Promise.all([
          getSavedPackages(),
          getAppSettings(),
          getUploadedSession(),
        ]);
        if (savedPkgs) setConfiguredPackages(savedPkgs);
        if (savedSettings) setSettings(savedSettings);
        if (savedSession?.parsedExcelData) {
          setParsedExcelData(savedSession.parsedExcelData);
          setSelectedPackageHeaders(savedSession.selectedPackageHeaders || []);
        }
      } catch (err) {
        console.error('Failed to load initial configurations:', err);
      }
    }
    loadData();
  }, []);

  // Save packages whenever they change
  const handleSavePackage = (updatedPkg: ConfiguredPackage) => {
    setConfiguredPackages((prev) => {
      const idx = prev.findIndex((p) => p.id === updatedPkg.id);
      let next: ConfiguredPackage[];
      if (idx >= 0) {
        next = [...prev];
        next[idx] = updatedPkg;
      } else {
        next = [...prev, updatedPkg];
      }
      savePackages(next);
      return next;
    });
  };

  // Delete package configuration while preserving raw Excel data
  const handleDeletePackage = (pkgId: string) => {
    setConfiguredPackages((prev) => {
      const next = prev.filter((p) => p.id !== pkgId);
      savePackages(next);
      return next;
    });
  };

  // Bulk import configurations
  const handleImportPackages = (
    packages: ConfiguredPackage[],
    newSettings?: AppSettings,
    mode: 'merge' | 'replace' = 'merge'
  ) => {
    setConfiguredPackages(packages);
    savePackages(packages);
    if (newSettings) {
      setSettings(newSettings);
      saveAppSettings(newSettings);
    }
  };

  // Parse Excel File Handler
  const handleFileUpload = async (file: File) => {
    setIsLoadingExcel(true);
    setUploadError(null);
    try {
      const parsed = await parseExcelWorkbook(file);
      setParsedExcelData(parsed);

      // Select all detected package headers by default
      setSelectedPackageHeaders(parsed.detectedPackageHeaders);

      // Save uploaded session to central database server
      saveUploadedSession(parsed, parsed.detectedPackageHeaders);

      // Switch to dashboard tab
      setActiveTab('dashboard');
    } catch (err: any) {
      setUploadError(err?.message || 'Failed to parse Excel file.');
      console.error(err);
    } finally {
      setIsLoadingExcel(false);
    }
  };

  // Switch Sheet
  const handleSheetChange = async (sheetName: string) => {
    if (!parsedExcelData) return;
    setIsLoadingExcel(true);
    try {
      // Re-run with the existing file or data if needed
    } finally {
      setIsLoadingExcel(false);
    }
  };

  // Toggle single package selection
  const handleTogglePackage = (header: string) => {
    setSelectedPackageHeaders((prev) => {
      const next = prev.includes(header) ? prev.filter((h) => h !== header) : [...prev, header];
      if (parsedExcelData) {
        saveUploadedSession(parsedExcelData, next);
      }
      return next;
    });
  };

  // Select all detected packages
  const handleSelectAllPackages = () => {
    if (!parsedExcelData) return;
    const allHeaders = [...parsedExcelData.detectedPackageHeaders];
    setSelectedPackageHeaders(allHeaders);
    saveUploadedSession(parsedExcelData, allHeaders);
  };

  // Deselect all packages
  const handleDeselectAllPackages = () => {
    setSelectedPackageHeaders([]);
    if (parsedExcelData) {
      saveUploadedSession(parsedExcelData, []);
    }
  };

  // Dynamically Process Patient Records based on selected packages and configured packages
  const patientRecords = useMemo(() => {
    if (!parsedExcelData || !Array.isArray(selectedPackageHeaders) || selectedPackageHeaders.length === 0) {
      return [];
    }

    try {
      return processRawRowsToPackageRecords(
        parsedExcelData.rawRows || [],
        parsedExcelData.rawHeaders || [],
        selectedPackageHeaders,
        configuredPackages || []
      );
    } catch (err) {
      console.error('Failed to process patient records:', err);
      return [];
    }
  }, [parsedExcelData, selectedPackageHeaders, configuredPackages]);

  // Aggregate all unique departments across all active packages
  const allConfiguredDepartments = useMemo(() => {
    const set = new Set<string>();

    try {
      (selectedPackageHeaders || []).forEach((rawHdr) => {
        if (!rawHdr) return;
        const match = findPackageMatch(rawHdr, configuredPackages || []);
        if (match?.isExactMatch && match.matchedPackage) {
          const deptConfigs = getPackageDepartmentConfigs(match.matchedPackage);
          (deptConfigs || [])
            .filter((d) => d && d.isActive && d.department)
            .forEach((d) => set.add(d.department.trim()));
        }
      });
    } catch (err) {
      console.error('Failed to aggregate configured departments:', err);
    }

    return Array.from(set).sort();
  }, [selectedPackageHeaders, configuredPackages]);

  // Validation issue count for detected packages
  const validationIssueCount = useMemo(() => {
    if (!parsedExcelData) return 0;
    let issues = 0;
    try {
      for (const rawHdr of (selectedPackageHeaders || [])) {
        if (!rawHdr) continue;
        const match = findPackageMatch(rawHdr, configuredPackages || []);
        if (!match?.isExactMatch) {
          issues++;
        } else if (match.matchedPackage) {
          const val = validateDepartmentConfigs(match.matchedPackage);
          if (!val?.isValid || (val?.missingRevenueDepts && val.missingRevenueDepts.length > 0)) {
            issues++;
          }
        }
      }
    } catch (err) {
      console.error('Failed to calculate validation issues:', err);
    }
    return issues;
  }, [parsedExcelData, selectedPackageHeaders, configuredPackages]);

  // Clear Imported Data
  const handleClearImportedData = () => {
    setParsedExcelData(null);
    setSelectedPackageHeaders([]);
    setUploadError(null);
    clearUploadedSession();
    setActiveTab('dashboard');
  };

  // Export to Excel
  const handleExportExcel = () => {
    if (patientRecords.length === 0) return;
    exportPatientReportToExcel(
      patientRecords,
      allConfiguredDepartments,
      settings,
      configuredPackages,
      parsedExcelData?.fileName
    );
  };

  // Quick config package target (either existing pkg or new header)
  const quickConfigTargetPkg = useMemo(() => {
    if (!quickConfigPackageHeader) return null;
    const match = findPackageMatch(quickConfigPackageHeader, configuredPackages);
    return match.isExactMatch ? match.matchedPackage : null;
  }, [quickConfigPackageHeader, configuredPackages]);

  const detectedHeaders = parsedExcelData?.detectedPackageHeaders || [];

  return (
    <div className="flex h-screen w-screen bg-slate-50 font-sans text-slate-900 overflow-hidden">
      {/* Professional Polish Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        hasImportedData={Boolean(parsedExcelData)}
        validationIssueCount={validationIssueCount}
        onOpenImportExport={() => setIsImportExportOpen(true)}
        onOpenClearData={() => setIsClearDataModalOpen(true)}
        isOpenMobile={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Area */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
        {/* Professional Polish Top Header */}
        <Header
          activeTab={activeTab}
          onOpenMobileMenu={() => setIsMobileSidebarOpen(true)}
          hasImportedData={Boolean(parsedExcelData)}
          activePackagesCount={selectedPackageHeaders.length}
          totalDetectedPackagesCount={detectedHeaders.length}
          onOpenUpload={() => setActiveTab('upload')}
          onOpenImportExport={() => setIsImportExportOpen(true)}
          onExportExcel={handleExportExcel}
          onOpenPackageSelector={() => setIsPackageSelectorOpen(true)}
        />

        {/* Scrollable Content View */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6">
          {/* Upload Error Banner if any */}
          {uploadError && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-md text-xs font-semibold text-red-700 flex items-center justify-between shadow-xs">
              <span>{uploadError}</span>
              <button
                onClick={() => setUploadError(null)}
                className="text-red-500 hover:text-red-800 font-bold ml-4"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Active Package Bar for Quick Toggling */}
          {parsedExcelData && (
            <ActivePackageBar
              selectedPackageHeaders={selectedPackageHeaders}
              allDetectedPackageHeaders={detectedHeaders}
              configuredPackages={configuredPackages}
              onTogglePackage={handleTogglePackage}
              onSelectAll={handleSelectAllPackages}
              onDeselectAll={handleDeselectAllPackages}
              onOpenSelector={() => setIsPackageSelectorOpen(true)}
              onOpenConfigModal={(header) => setQuickConfigPackageHeader(header)}
            />
          )}

          {/* Dynamic Tab Views */}
          {activeTab === 'dashboard' && (
            <DashboardView
              patientRecords={patientRecords}
              allConfiguredDepartments={allConfiguredDepartments}
              settings={settings}
              configuredPackages={configuredPackages}
              selectedPackageHeaders={selectedPackageHeaders}
              allDetectedPackageHeaders={detectedHeaders}
              onOpenUpload={() => setActiveTab('upload')}
              onOpenSummary={() => setActiveTab('patients')}
              onExportExcel={handleExportExcel}
              onOpenPackageSelector={() => setIsPackageSelectorOpen(true)}
              onOpenPackageConfig={() => setActiveTab('packages')}
              onOpenRevenuePerDept={() => setActiveTab('revenue-dept')}
              onOpenConfigModalForPackage={(hdr) => setQuickConfigPackageHeader(hdr)}
            />
          )}

          {activeTab === 'revenue-dept' && (
            <RevenuePerDeptView
              patientRecords={patientRecords}
              allConfiguredDepartments={allConfiguredDepartments}
              settings={settings}
              configuredPackages={configuredPackages}
              selectedPackageHeaders={selectedPackageHeaders}
              allDetectedPackageHeaders={detectedHeaders}
              onExportExcel={handleExportExcel}
              onOpenUpload={() => setActiveTab('upload')}
              onOpenPackageConfig={() => setActiveTab('packages')}
              onOpenConfigModalForPackage={(hdr) => setQuickConfigPackageHeader(hdr)}
            />
          )}

          {activeTab === 'patients' && (
            <PatientSummaryTable
              patientRecords={patientRecords}
              allConfiguredDepartments={allConfiguredDepartments}
              settings={settings}
              selectedPackageHeaders={selectedPackageHeaders}
              configuredPackages={configuredPackages}
              onExportExcel={handleExportExcel}
              onOpenUpload={() => setActiveTab('upload')}
              onOpenConfigModalForPackage={(hdr) => setQuickConfigPackageHeader(hdr)}
            />
          )}

          {activeTab === 'validation' && (
            <ValidationView
              selectedPackageHeaders={selectedPackageHeaders}
              configuredPackages={configuredPackages}
              patientRecords={patientRecords}
              rawRowsCount={parsedExcelData?.totalRawRows || 0}
              onSavePackage={handleSavePackage}
              onOpenSelector={() => setIsPackageSelectorOpen(true)}
              settings={settings}
            />
          )}

          {activeTab === 'packages' && (
            <PackageConfigView
              configuredPackages={configuredPackages}
              onSavePackage={handleSavePackage}
              onDeletePackage={handleDeletePackage}
              onOpenImportExport={() => setIsImportExportOpen(true)}
              settings={settings}
              activeExcelHeaders={detectedHeaders}
            />
          )}

          {activeTab === 'upload' && (
            <UploadSection
              parsedData={parsedExcelData}
              isLoading={isLoadingExcel}
              onFileUpload={handleFileUpload}
              onSheetChange={handleSheetChange}
              onOpenPackageSelector={() => setIsPackageSelectorOpen(true)}
              onOpenMappingReview={() => setIsMappingReviewOpen(true)}
              settings={settings}
            />
          )}
        </main>

        {/* Professional Polish Sub-Footer */}
        <footer className="px-8 py-3 bg-slate-100 border-t border-slate-200 flex justify-between items-center text-xs font-medium text-slate-500 shrink-0">
          <div className="flex gap-6 items-center">
            <div className="flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  parsedExcelData ? 'bg-emerald-500' : 'bg-slate-300'
                }`}
              ></span>
              <span>
                Excel Source:{' '}
                {parsedExcelData ? parsedExcelData.fileName : 'None'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 hidden sm:flex">
              <span className="w-2 h-2 rounded-full bg-blue-500"></span>
              <span>
                Active Packages: {selectedPackageHeaders.length} of {detectedHeaders.length} Selected
              </span>
            </div>
          </div>
          <div className="text-xs text-slate-400">
            Hospital Data Management System v2.4
          </div>
        </footer>
      </div>

      {/* Global Modals */}
      <ActivePackageSelectorModal
        isOpen={isPackageSelectorOpen}
        onClose={() => setIsPackageSelectorOpen(false)}
        allDetectedPackageHeaders={detectedHeaders}
        selectedPackageHeaders={selectedPackageHeaders}
        onSaveSelection={(selected) => setSelectedPackageHeaders(selected)}
        configuredPackages={configuredPackages}
        rawRowsCount={parsedExcelData?.totalRawRows}
        onOpenConfigModal={(header) => {
          setIsPackageSelectorOpen(false);
          setQuickConfigPackageHeader(header);
        }}
      />

      <MappingReviewModal
        isOpen={isMappingReviewOpen}
        onClose={() => setIsMappingReviewOpen(false)}
        detectedPackageHeaders={detectedHeaders}
        configuredPackages={configuredPackages}
        onSavePackage={handleSavePackage}
        settings={settings}
      />

      <ConfigImportExportModal
        isOpen={isImportExportOpen}
        onClose={() => setIsImportExportOpen(false)}
        configuredPackages={configuredPackages}
        settings={settings}
        onImportComplete={handleImportPackages}
      />

      <ClearDataConfirmModal
        isOpen={isClearDataModalOpen}
        onClose={() => setIsClearDataModalOpen(false)}
        onConfirm={handleClearImportedData}
        patientCount={patientRecords.length}
      />

      {/* Quick Config Modal when clicking 'Configure Rates' anywhere */}
      {quickConfigPackageHeader && (
        <PackageConfigModal
          isOpen={!!quickConfigPackageHeader}
          onClose={() => setQuickConfigPackageHeader(null)}
          initialHeader={quickConfigPackageHeader}
          existingPackage={quickConfigTargetPkg}
          onSave={(pkg) => {
            handleSavePackage(pkg);
            setQuickConfigPackageHeader(null);
          }}
          settings={settings}
        />
      )}
    </div>
  );
}
