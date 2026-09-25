import React from 'react';
import {
  Activity,
  BarChart3,
  Users,
  CheckCircle2,
  Settings,
  Upload,
  Download,
  Trash2,
  FileSpreadsheet,
  Layers,
  FileJson,
} from 'lucide-react';
import { ActiveTab, AppSettings } from '../types';

interface NavbarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  hasImportedData: boolean;
  activePackagesCount: number;
  totalDetectedPackagesCount: number;
  onOpenUpload: () => void;
  onOpenClearData: () => void;
  onOpenImportExport: () => void;
  onExportExcel: () => void;
  onOpenPackageSelector: () => void;
  validationIssueCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onTabChange,
  hasImportedData,
  activePackagesCount,
  totalDetectedPackagesCount,
  onOpenUpload,
  onOpenClearData,
  onOpenImportExport,
  onExportExcel,
  onOpenPackageSelector,
  validationIssueCount,
}) => {
  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Branding & Main Controls */}
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo & Title */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 rounded-xl text-white shadow-xs">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-sm sm:text-base tracking-tight text-white">
                  Package Revenue & Episode Reporting
                </span>
                <span className="hidden sm:inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  Hospital Edition
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Dynamic Excel Header Ingestion • Department Episodes Engine
              </p>
            </div>
          </div>

          {/* Quick Actions Header Buttons */}
          <div className="flex items-center gap-2">
            {hasImportedData ? (
              <>
                <button
                  type="button"
                  onClick={onOpenPackageSelector}
                  className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors"
                >
                  <Layers className="w-3.5 h-3.5 text-indigo-400" />
                  <span>
                    Packages ({activePackagesCount}/{totalDetectedPackagesCount})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onExportExcel}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-xs transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Export Report</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenClearData}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-red-900/60 text-slate-300 hover:text-red-200 text-xs font-semibold border border-slate-700 transition-colors"
                  title="Clear Imported Data"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline">Clear Data</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onOpenUpload}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-xs transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Excel</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenImportExport}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
              title="Backup / Restore Configuration JSON"
            >
              <FileJson className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <nav className="flex space-x-1 sm:space-x-4 border-t border-slate-800/80 overflow-x-auto py-1">
          <button
            type="button"
            onClick={() => onTabChange('dashboard')}
            className={`px-3 py-2 text-xs font-bold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'dashboard'
                ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Dashboard & Analytics</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('patients')}
            className={`px-3 py-2 text-xs font-bold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'patients'
                ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Patient Episode Summary</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('validation')}
            className={`px-3 py-2 text-xs font-bold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap relative ${
              activeTab === 'validation'
                ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Validation & Health</span>
            {validationIssueCount > 0 && (
              <span className="px-1.5 py-0.2 bg-amber-500 text-slate-900 rounded-full text-[10px] font-extrabold">
                {validationIssueCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onTabChange('packages')}
            className={`px-3 py-2 text-xs font-bold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'packages'
                ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Package Configurations</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('upload')}
            className={`px-3 py-2 text-xs font-bold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'upload'
                ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload & Headers</span>
          </button>
        </nav>
      </div>
    </header>
  );
};
