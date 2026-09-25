import React, { useState } from 'react';
import {
  X,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Link2,
  Building2,
  ArrowRight,
  Search,
} from 'lucide-react';
import { ConfiguredPackage, AppSettings } from '../types';
import { findPackageMatch, normalizeText } from '../utils/fuzzyMatch';
import { PackageConfigModal } from './PackageConfigModal';

interface MappingReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  detectedPackageHeaders: string[];
  configuredPackages: ConfiguredPackage[];
  onSavePackage: (pkg: ConfiguredPackage) => void;
  onIgnoreHeader?: (header: string) => void;
  settings: AppSettings;
}

export const MappingReviewModal: React.FC<MappingReviewModalProps> = ({
  isOpen,
  onClose,
  detectedPackageHeaders,
  configuredPackages,
  onSavePackage,
  onIgnoreHeader,
  settings,
}) => {
  const [selectedHeaderForCreate, setSelectedHeaderForCreate] = useState<string | null>(null);
  const [selectedHeaderForMap, setSelectedHeaderForMap] = useState<string | null>(null);
  const [targetPkgIdToMap, setTargetPkgIdToMap] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');

  if (!isOpen) return null;

  // Compute mapping status for each detected header
  const headerStatuses = detectedPackageHeaders.map((header) => {
    const match = findPackageMatch(header, configuredPackages);
    return {
      header,
      ...match,
    };
  });

  const unmappedCount = headerStatuses.filter((s) => !s.isExactMatch).length;
  const suggestedCount = headerStatuses.filter((s) => s.matchType === 'suggested').length;

  const handleApproveSuggestion = (header: string, pkg: ConfiguredPackage) => {
    const updatedHeaders = Array.from(new Set([...(pkg.mappedHeaders || []), header]));
    const updatedPkg: ConfiguredPackage = {
      ...pkg,
      mappedHeaders: updatedHeaders,
      updatedAt: Date.now(),
    };
    onSavePackage(updatedPkg);
  };

  const handleMapToExisting = (header: string, targetPkgId: string) => {
    const targetPkg = configuredPackages.find((p) => p.id === targetPkgId);
    if (!targetPkg) return;

    const updatedHeaders = Array.from(new Set([...(targetPkg.mappedHeaders || []), header]));
    const updatedPkg: ConfiguredPackage = {
      ...targetPkg,
      mappedHeaders: updatedHeaders,
      updatedAt: Date.now(),
    };
    onSavePackage(updatedPkg);
    setSelectedHeaderForMap(null);
    setTargetPkgIdToMap('');
  };

  const filteredStatuses = headerStatuses.filter((s) =>
    s.header.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[92vh] flex flex-col border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-50 text-blue-600 rounded">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">
                Excel Package Header Mapping Review
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Automatically verify, map, and resolve all package headers detected in Row 1 of your Excel file.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stats & Search Bar */}
        <div className="p-4 border-b border-slate-200 bg-white flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-xs">
            <span className="font-semibold text-slate-600">
              Total Detected: <strong className="text-slate-900">{detectedPackageHeaders.length}</strong>
            </span>
            <span className="text-emerald-700 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {detectedPackageHeaders.length - unmappedCount} Mapped
            </span>
            {unmappedCount > 0 && (
              <span className="text-amber-700 font-semibold flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                {unmappedCount} Needs Mapping ({suggestedCount} Suggestions)
              </span>
            )}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search detected headers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none placeholder:text-slate-400"
            />
          </div>
        </div>

        {/* List of Detected Headers */}
        <div className="p-6 overflow-y-auto flex-1 space-y-3">
          {filteredStatuses.map((item) => {
            const {
              header,
              isExactMatch,
              matchType,
              similarityScore,
              matchedPackage,
              suggestedPackage,
            } = item;

            const isMappingDropdownOpen = selectedHeaderForMap === header;

            return (
              <div
                key={header}
                className={`p-4 rounded-lg border transition-all ${
                  isExactMatch
                    ? 'bg-white border-slate-200 shadow-2xs'
                    : matchType === 'suggested'
                    ? 'bg-amber-50/40 border-amber-200 shadow-2xs'
                    : 'bg-red-50/30 border-red-200 shadow-2xs'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left: Header Info */}
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900 text-xs sm:text-sm">
                        {header}
                      </span>

                      {isExactMatch && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          Exact Match
                        </span>
                      )}

                      {!isExactMatch && matchType === 'suggested' && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-blue-600" />
                          Fuzzy Suggestion ({Math.round(similarityScore * 100)}% match)
                        </span>
                      )}

                      {!isExactMatch && matchType === 'none' && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-50 text-red-700 border border-red-200 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          Unmapped Package
                        </span>
                      )}
                    </div>

                    {/* Mapped package preview */}
                    {matchedPackage && (
                      <div className="text-xs text-slate-600 flex items-center gap-1.5 pt-0.5">
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          Mapped to:{' '}
                          <strong className="text-slate-800 font-semibold">
                            {matchedPackage.name || matchedPackage.packageName}
                          </strong>
                        </span>
                        <span className="text-slate-400">•</span>
                        <span className="text-slate-500">
                          {matchedPackage.departmentMappings?.length || 0} Departments (
                          {matchedPackage.departmentMappings?.join(', ') || 'None'})
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Right: Actions */}
                  <div className="flex items-center gap-2 flex-wrap self-end lg:self-auto shrink-0">
                    {/* If suggested match */}
                    {!isExactMatch && suggestedPackage && (
                      <button
                        type="button"
                        onClick={() => handleApproveSuggestion(header, suggestedPackage)}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-md shadow-xs transition-colors flex items-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Map to "{suggestedPackage.name || suggestedPackage.packageName}"</span>
                      </button>
                    )}

                    {/* Map to Existing Package Dropdown */}
                    {!isExactMatch && configuredPackages.length > 0 && (
                      <div className="relative">
                        {isMappingDropdownOpen ? (
                          <div className="flex items-center gap-1.5 bg-white p-1 rounded-md border border-slate-300 shadow-sm">
                            <select
                              value={targetPkgIdToMap}
                              onChange={(e) => setTargetPkgIdToMap(e.target.value)}
                              className="text-xs font-medium bg-transparent border-0 focus:ring-0 text-slate-800 pr-2"
                            >
                              <option value="">Choose Existing Package...</option>
                              {configuredPackages.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.name || p.packageName}
                                </option>
                              ))}
                            </select>

                            <button
                              type="button"
                              disabled={!targetPkgIdToMap}
                              onClick={() => handleMapToExisting(header, targetPkgIdToMap)}
                              className="px-2 py-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-bold rounded"
                            >
                              Confirm
                            </button>

                            <button
                              type="button"
                              onClick={() => setSelectedHeaderForMap(null)}
                              className="p-1 text-slate-400 hover:text-slate-600 rounded"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedHeaderForMap(header);
                              setTargetPkgIdToMap('');
                            }}
                            className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-medium rounded-md transition-colors flex items-center gap-1"
                          >
                            <Link2 className="w-3.5 h-3.5" />
                            <span>Map to Existing</span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Create New Package Button */}
                    {!isExactMatch && (
                      <button
                        type="button"
                        onClick={() => setSelectedHeaderForCreate(header)}
                        className="px-3 py-1.5 bg-white hover:bg-slate-50 text-blue-700 border border-blue-300 text-xs font-semibold rounded-md transition-colors flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Create Package</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-md shadow-sm transition-colors"
          >
            Done Reviewing
          </button>
        </div>
      </div>

      {/* Package Creation Modal if triggered */}
      {selectedHeaderForCreate && (
        <PackageConfigModal
          isOpen={true}
          onClose={() => setSelectedHeaderForCreate(null)}
          suggestedHeaderName={selectedHeaderForCreate}
          onSave={(pkg) => {
            onSavePackage(pkg);
            setSelectedHeaderForCreate(null);
          }}
          settings={settings}
        />
      )}
    </div>
  );
};
