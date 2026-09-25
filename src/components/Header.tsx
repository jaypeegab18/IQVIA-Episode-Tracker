import React from 'react';
import {
  Menu,
  Upload,
  Download,
  Layers,
  FileJson,
  CheckCircle2,
} from 'lucide-react';
import { ActiveTab } from '../types';

interface HeaderProps {
  activeTab: ActiveTab;
  onOpenMobileMenu: () => void;
  hasImportedData: boolean;
  activePackagesCount: number;
  totalDetectedPackagesCount: number;
  onOpenUpload: () => void;
  onOpenImportExport: () => void;
  onExportExcel: () => void;
  onOpenPackageSelector: () => void;
}

const TAB_TITLES: Record<ActiveTab, string> = {
  dashboard: 'Revenue & Episode Reporting',
  'revenue-dept': 'Revenue Per Department',
  patients: 'Patient Episode Summary',
  validation: 'Validation & Health Check',
  packages: 'Package Configuration',
  upload: 'Excel Upload & Header Detection',
};

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onOpenMobileMenu,
  hasImportedData,
  activePackagesCount,
  totalDetectedPackagesCount,
  onOpenUpload,
  onOpenImportExport,
  onExportExcel,
  onOpenPackageSelector,
}) => {
  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-8 shrink-0 z-30">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-md hover:bg-slate-100"
          aria-label="Open Sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <h1 className="text-lg font-semibold text-slate-800">
            {TAB_TITLES[activeTab] || 'Revenue & Episode Reporting'}
          </h1>
          <p className="text-xs text-slate-500 hidden sm:block">
            Hospital Package Revenue and Department Episode Processing Engine
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {hasImportedData ? (
          <>
            <button
              type="button"
              onClick={onOpenPackageSelector}
              className="hidden md:flex items-center gap-1.5 px-3 py-2 border border-slate-300 rounded-md text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Layers className="w-4 h-4 text-blue-600" />
              <span>
                Active Packages ({activePackagesCount}/{totalDetectedPackagesCount})
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenImportExport}
              className="px-3 sm:px-4 py-2 border border-slate-300 rounded-md text-xs sm:text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
            >
              <span className="hidden sm:inline">Config </span>JSON
            </button>

            <button
              type="button"
              onClick={onExportExcel}
              className="px-3 sm:px-4 py-2 bg-blue-600 text-white rounded-md text-xs sm:text-sm font-medium hover:bg-blue-700 shadow-sm transition-colors flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>Export Report</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onOpenImportExport}
              className="px-3 sm:px-4 py-2 border border-slate-300 rounded-md text-xs sm:text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Import Config
            </button>

            <button
              type="button"
              onClick={onOpenUpload}
              className="px-3 sm:px-4 py-2 bg-blue-600 text-white rounded-md text-xs sm:text-sm font-medium hover:bg-blue-700 shadow-sm transition-colors flex items-center gap-1.5"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Excel</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
};
