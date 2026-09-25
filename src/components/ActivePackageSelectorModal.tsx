import React, { useState, useMemo } from 'react';
import {
  Layers,
  X,
  Check,
  Search,
  Building2,
  AlertCircle,
  CheckCircle2,
  Sliders,
} from 'lucide-react';
import { ConfiguredPackage } from '../types';
import { findPackageMatch } from '../utils/fuzzyMatch';
import { getPackageDepartmentConfigs } from '../utils/packageHelper';

interface ActivePackageSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  allDetectedPackageHeaders: string[];
  selectedPackageHeaders: string[];
  onSaveSelection: (selected: string[]) => void;
  configuredPackages: ConfiguredPackage[];
  rawRowsCount?: number;
  onOpenConfigModal?: (header: string) => void;
}

export const ActivePackageSelectorModal: React.FC<ActivePackageSelectorModalProps> = ({
  isOpen,
  onClose,
  allDetectedPackageHeaders,
  selectedPackageHeaders,
  onSaveSelection,
  configuredPackages,
  rawRowsCount = 0,
  onOpenConfigModal,
}) => {
  const [tempSelection, setTempSelection] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Sync on open
  React.useEffect(() => {
    if (isOpen) {
      setTempSelection(selectedPackageHeaders);
      setSearchQuery('');
    }
  }, [isOpen, selectedPackageHeaders]);

  if (!isOpen) return null;

  const filteredHeaders = allDetectedPackageHeaders.filter((h) =>
    h.toLowerCase().includes(searchQuery.toLowerCase().trim())
  );

  const handleToggleHeader = (header: string) => {
    setTempSelection((prev) =>
      prev.includes(header) ? prev.filter((h) => h !== header) : [...prev, header]
    );
  };

  const handleSelectAll = () => {
    setTempSelection([...allDetectedPackageHeaders]);
  };

  const handleDeselectAll = () => {
    setTempSelection([]);
  };

  const handleSave = () => {
    onSaveSelection(tempSelection);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-50 text-blue-600 rounded">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">
                Manage Active Package Selection
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Select which detected package columns to include in your reports, calculations, and dashboard.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Bulk Controls */}
        <div className="p-4 border-b border-slate-100 bg-white flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search package name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none placeholder:text-slate-400"
            />
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={handleSelectAll}
              className="px-3 py-1.5 text-xs font-semibold rounded border border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={handleDeselectAll}
              className="px-3 py-1.5 text-xs font-semibold rounded border border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors"
            >
              Deselect All
            </button>
          </div>
        </div>

        {/* Package List */}
        <div className="p-4 overflow-y-auto flex-1 divide-y divide-slate-100 space-y-1">
          {filteredHeaders.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No detected packages match "{searchQuery}".
            </div>
          ) : (
            filteredHeaders.map((header) => {
              const isSelected = tempSelection.includes(header);
              const match = findPackageMatch(header, configuredPackages);
              const mappedPkg = match.isExactMatch ? match.matchedPackage : null;
              const deptConfigs = mappedPkg ? getPackageDepartmentConfigs(mappedPkg) : [];
              const activeDepts = deptConfigs.filter((d) => d.isActive);

              return (
                <div
                  key={header}
                  onClick={() => handleToggleHeader(header)}
                  className={`p-3.5 rounded-lg flex items-center justify-between cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-blue-50/70 border border-blue-200'
                      : 'hover:bg-slate-50 border border-transparent'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1 pr-3">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => {}}
                      className="mt-0.5 w-4 h-4 rounded text-blue-600 focus:ring-blue-500 pointer-events-none"
                    />

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-bold truncate ${isSelected ? 'text-blue-950' : 'text-slate-800'}`}>
                          {header}
                        </span>
                      </div>

                      {mappedPkg ? (
                        <div className="mt-0.5 flex items-center gap-2 flex-wrap text-xs text-slate-500">
                          <span className="font-semibold text-slate-700">
                            Mapped: {mappedPkg.name || mappedPkg.packageName}
                          </span>
                          <span>•</span>
                          <span className="text-blue-700 font-medium">
                            {activeDepts.length} Department{activeDepts.length !== 1 ? 's' : ''}: {activeDepts.map((d) => d.department).join(', ')}
                          </span>
                        </div>
                      ) : (
                        <div className="mt-0.5 text-xs text-amber-600 font-medium flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>Unmapped — configure department rates in Settings.</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-2">
                    {onOpenConfigModal && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenConfigModal(header);
                        }}
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-white rounded transition-colors"
                        title="Configure Package Rates"
                      >
                        <Sliders className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            Selected <strong>{tempSelection.length}</strong> of <strong>{allDetectedPackageHeaders.length}</strong> Packages
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-md shadow-sm transition-colors flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Apply Selection</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
