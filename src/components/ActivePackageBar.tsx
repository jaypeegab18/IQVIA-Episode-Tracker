import React from 'react';
import {
  Layers,
  CheckCircle2,
  SlidersHorizontal,
  ChevronDown,
  Plus,
  AlertCircle,
  Building2,
  Sliders,
  X,
} from 'lucide-react';
import { ConfiguredPackage } from '../types';
import { findPackageMatch } from '../utils/fuzzyMatch';
import { getPackageDepartmentConfigs } from '../utils/packageHelper';

interface ActivePackageBarProps {
  selectedPackageHeaders: string[];
  allDetectedPackageHeaders: string[];
  configuredPackages: ConfiguredPackage[];
  onTogglePackage: (header: string) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onOpenSelector: () => void;
  onOpenConfigModal?: (header: string) => void;
}

export const ActivePackageBar: React.FC<ActivePackageBarProps> = ({
  selectedPackageHeaders = [],
  allDetectedPackageHeaders = [],
  configuredPackages = [],
  onTogglePackage,
  onSelectAll,
  onDeselectAll,
  onOpenSelector,
  onOpenConfigModal,
}) => {
  const safeSelected = Array.isArray(selectedPackageHeaders) ? selectedPackageHeaders : [];
  const safeAll = Array.isArray(allDetectedPackageHeaders) ? allDetectedPackageHeaders : [];

  if (safeAll.length === 0) {
    return null;
  }

  const allSelected =
    safeAll.length > 0 &&
    safeSelected.length === safeAll.length;

  return (
    <div className="bg-white rounded-lg p-4 border border-slate-200 shadow-sm space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-blue-50 text-blue-600 rounded">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Active Packages in Report
              </span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800">
                {safeSelected.length} of {safeAll.length} Selected
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Only currently active packages are displayed below. Use Manage Selection to include or exclude packages.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={allSelected ? onDeselectAll : onSelectAll}
            className="px-2.5 py-1 text-xs font-semibold rounded border border-slate-300 text-slate-700 bg-slate-50 hover:bg-slate-100 transition-colors"
          >
            {allSelected ? 'Deselect All' : `Select All (${safeAll.length})`}
          </button>

          <button
            type="button"
            onClick={onOpenSelector}
            className="px-3 py-1 text-xs font-semibold rounded bg-blue-600 hover:bg-blue-700 text-white shadow-2xs transition-colors flex items-center gap-1"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Manage Selection</span>
          </button>
        </div>
      </div>

      {/* ONLY SELECTED PACKAGES ARE DISPLAYED */}
      {safeSelected.length === 0 ? (
        <div className="p-3 bg-slate-50 rounded-md border border-slate-200 text-xs text-slate-500 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
            <span>No packages currently selected. Click "Manage Selection" or "Select All" to choose active packages.</span>
          </div>
          <button
            type="button"
            onClick={onOpenSelector}
            className="text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline"
          >
            Choose Packages →
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2 pt-1">
          {safeSelected.map((header, idx) => {
            if (!header) return null;
            const match = findPackageMatch(header, configuredPackages || []);
            const mappedPkg = match?.isExactMatch ? match.matchedPackage : null;
            const deptConfigs = mappedPkg ? getPackageDepartmentConfigs(mappedPkg) : [];
            const activeDepts = (deptConfigs || []).filter((d) => d && d.isActive);

            return (
              <div
                key={`${header}-${idx}`}
                className="group flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs bg-blue-50 border-blue-300 text-blue-950 font-semibold shadow-2xs transition-all"
                title={
                  mappedPkg
                    ? `Mapped: ${mappedPkg.name || header} (${activeDepts.length} departments)`
                    : 'Unmapped package'
                }
              >
                <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />

                <span className="truncate max-w-[200px] sm:max-w-[280px]">{header}</span>

                {mappedPkg ? (
                  <span className="text-[10px] px-1.5 py-0.2 rounded font-bold bg-blue-200/80 text-blue-800">
                    {activeDepts.length} Depts
                  </span>
                ) : (
                  <span className="text-[10px] px-1.5 py-0.2 rounded font-bold bg-amber-100 text-amber-800">
                    Unmapped
                  </span>
                )}

                {onOpenConfigModal && mappedPkg && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenConfigModal(header);
                    }}
                    className="p-0.5 text-blue-600 hover:text-blue-900 hover:bg-blue-200/60 rounded transition-colors"
                    title="Configure Rates"
                  >
                    <Sliders className="w-3 h-3" />
                  </button>
                )}

                {/* Deselect button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onTogglePackage(header);
                  }}
                  className="p-0.5 text-slate-400 hover:text-red-600 hover:bg-white rounded transition-colors"
                  title="Remove from active report"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
