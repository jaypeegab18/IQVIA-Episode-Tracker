import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Layers,
  Building2,
  Sparkles,
  ArrowRight,
  Plus,
  Link2,
  Check,
  TrendingUp,
  DollarSign,
  Edit2,
  Sliders,
} from 'lucide-react';
import { ConfiguredPackage, PatientPackageRecord, AppSettings } from '../types';
import { findPackageMatch, normalizeText } from '../utils/fuzzyMatch';
import { getPackageDepartmentConfigs, validateDepartmentConfigs } from '../utils/packageHelper';
import { PackageConfigModal } from './PackageConfigModal';

interface ValidationViewProps {
  selectedPackageHeaders: string[];
  configuredPackages: ConfiguredPackage[];
  patientRecords: PatientPackageRecord[];
  rawRowsCount: number;
  onSavePackage: (pkg: ConfiguredPackage) => void;
  onOpenSelector: () => void;
  settings: AppSettings;
}

export const ValidationView: React.FC<ValidationViewProps> = ({
  selectedPackageHeaders,
  configuredPackages,
  patientRecords,
  rawRowsCount,
  onSavePackage,
  onOpenSelector,
  settings,
}) => {
  const [modalHeaderToCreate, setModalHeaderToCreate] = useState<string | null>(null);
  const [modalPkgToEdit, setModalPkgToEdit] = useState<ConfiguredPackage | null>(null);

  // Validate package statuses
  const packageStatuses = selectedPackageHeaders.map((rawHeader) => {
    const match = findPackageMatch(rawHeader, configuredPackages);
    const mappedPkg = match.isExactMatch ? match.matchedPackage : null;
    const suggestedPkg = match.suggestedPackage;

    // Filter records for this header
    const recordsForThisHeader = patientRecords.filter((r) => r.rawPackageHeader === rawHeader);
    const patientCount = recordsForThisHeader.length;
    const totalExcelRevenue = recordsForThisHeader.reduce((acc, r) => acc + (r.packageRevenue || 0), 0);
    const totalDeptRevenue = recordsForThisHeader.reduce((acc, r) => acc + (r.totalDepartmentRevenue || 0), 0);
    const invalidRevenueRecords = recordsForThisHeader.filter((r) => !r.isRevenueValid);

    // Validation using packageHelper
    const deptConfigs = mappedPkg ? getPackageDepartmentConfigs(mappedPkg) : [];
    const deptValidation = mappedPkg
      ? validateDepartmentConfigs(mappedPkg)
      : {
          isValid: false,
          activeCount: 0,
          totalCount: 0,
          missingRevenueDepts: [],
          details: [],
          summaryMessage: 'Package is not mapped to any configuration in Settings.',
        };

    const hasDeptConfig = Boolean(mappedPkg && deptConfigs.length > 0 && deptValidation.activeCount > 0);
    const hasMissingRates = deptValidation.missingRevenueDepts.length > 0;
    const isFullyValid = Boolean(
      mappedPkg && hasDeptConfig && !hasMissingRates && invalidRevenueRecords.length === 0
    );

    return {
      rawHeader,
      isMapped: !!mappedPkg,
      mappedPkg,
      suggestedPkg,
      similarityScore: match.similarityScore,
      hasDeptConfig,
      hasMissingRates,
      deptConfigs,
      deptValidation,
      patientCount,
      totalExcelRevenue,
      totalDeptRevenue,
      invalidRevenueRecords,
      isFullyValid,
    };
  });

  const totalSelected = selectedPackageHeaders.length;
  const fullyValidCount = packageStatuses.filter((s) => s.isFullyValid).length;
  const unmappedCount = packageStatuses.filter((s) => !s.isMapped).length;
  const missingDeptCount = packageStatuses.filter((s) => s.isMapped && !s.hasDeptConfig).length;
  const missingRatesCount = packageStatuses.filter((s) => s.isMapped && s.hasMissingRates).length;
  const invalidRevenueCount = packageStatuses.reduce(
    (acc, s) => acc + s.invalidRevenueRecords.length,
    0
  );

  const isAllReady =
    totalSelected > 0 &&
    fullyValidCount === totalSelected &&
    invalidRevenueCount === 0 &&
    missingRatesCount === 0;

  const handleApproveSuggestion = (header: string, pkg: ConfiguredPackage) => {
    const updatedHeaders = Array.from(new Set([...(pkg.mappedHeaders || []), header]));
    onSavePackage({
      ...pkg,
      mappedHeaders: updatedHeaders,
      updatedAt: Date.now(),
    });
  };

  if (selectedPackageHeaders.length === 0) {
    return (
      <div className="bg-white rounded-lg p-12 text-center border border-slate-200 border-dashed shadow-sm space-y-4">
        <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-semibold text-slate-800">No Packages Selected</h3>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          Please select at least one detected package column to validate mappings and department revenue configurations.
        </p>
        <button
          type="button"
          onClick={onOpenSelector}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold shadow-xs"
        >
          Select Packages
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overall Health Status Banner */}
      <div className="rounded-lg p-6 border shadow-sm transition-all bg-slate-900 text-white border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`p-3 rounded-lg shrink-0 ${
                isAllReady
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
              }`}
            >
              {isAllReady ? <CheckCircle2 className="w-7 h-7" /> : <AlertTriangle className="w-7 h-7" />}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Validation & Health Status
                </span>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                    isAllReady
                      ? 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/30'
                      : 'bg-amber-500/30 text-amber-200 border border-amber-400/30'
                  }`}
                >
                  {isAllReady ? '✓ Ready to Process' : 'Action Required'}
                </span>
              </div>

              <h2 className="text-lg md:text-xl font-bold mt-0.5">
                {isAllReady
                  ? `All ${totalSelected} Selected Packages Validated Successfully`
                  : `${totalSelected - fullyValidCount} Package(s) Need Department Mapping or Rate Configuration`}
              </h2>

              <p className="text-xs text-slate-300 mt-1 max-w-xl">
                Verifying that every selected package has configured department triggers and revenue rates in Settings.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold bg-white/10 p-3 rounded-lg border border-white/10 self-end md:self-auto shrink-0">
            <div className="text-center">
              <div className="text-slate-400 text-[10px] uppercase">Selected</div>
              <div className="text-base font-bold text-white">{totalSelected}</div>
            </div>
            <div className="h-6 w-px bg-white/20" />
            <div className="text-center">
              <div className="text-slate-400 text-[10px] uppercase">Valid</div>
              <div className="text-base font-bold text-emerald-400">{fullyValidCount}</div>
            </div>
            <div className="h-6 w-px bg-white/20" />
            <div className="text-center">
              <div className="text-slate-400 text-[10px] uppercase">Issues</div>
              <div className="text-base font-bold text-amber-400">
                {unmappedCount + missingDeptCount + missingRatesCount + invalidRevenueCount}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Package Validation Cards Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Selected Packages Status ({packageStatuses.length})
          </h3>
          <button
            type="button"
            onClick={onOpenSelector}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline"
          >
            Manage Package Selection →
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {packageStatuses.map((item) => {
            const {
              rawHeader,
              isMapped,
              mappedPkg,
              suggestedPkg,
              similarityScore,
              hasDeptConfig,
              hasMissingRates,
              deptConfigs,
              deptValidation,
              patientCount,
              totalExcelRevenue,
              totalDeptRevenue,
              invalidRevenueRecords,
              isFullyValid,
            } = item;

            return (
              <div
                key={rawHeader}
                className={`bg-white rounded-lg p-5 border transition-all shadow-sm ${
                  isFullyValid
                    ? 'border-emerald-200 hover:border-emerald-300'
                    : isMapped && !hasMissingRates && hasDeptConfig
                    ? 'border-emerald-200 hover:border-emerald-300'
                    : isMapped
                    ? 'border-amber-200 hover:border-amber-300'
                    : 'border-red-200 hover:border-red-300'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  {/* Package Title & Mapped Info */}
                  <div className="space-y-2.5 min-w-0 flex-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span
                        className={`p-1.5 rounded shrink-0 ${
                          isFullyValid
                            ? 'bg-emerald-100 text-emerald-700'
                            : isMapped
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        <Layers className="w-4 h-4" />
                      </span>

                      <h4 className="text-sm font-bold text-slate-900">{rawHeader}</h4>

                      {isMapped && (
                        <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
                          <ArrowRight className="w-3 h-3 text-slate-400" />
                          <span className="font-semibold text-slate-800">
                            {mappedPkg?.name || mappedPkg?.packageName}
                          </span>
                        </span>
                      )}
                    </div>

                    {/* Status Badges Row */}
                    <div className="flex items-center gap-2 flex-wrap text-xs">
                      {/* Mapping Status */}
                      {isMapped ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-medium">
                          <Check className="w-3 h-3 text-emerald-600" />
                          Package mapped
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 text-[11px] font-bold">
                          🔴 Package Mapping Required
                        </span>
                      )}

                      {/* Department Configuration */}
                      {hasDeptConfig ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-medium">
                          <Check className="w-3 h-3 text-emerald-600" />
                          {deptValidation.activeCount} Active Department{deptValidation.activeCount !== 1 ? 's' : ''}
                        </span>
                      ) : isMapped ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-bold">
                          🟡 Missing Department Configuration
                        </span>
                      ) : null}

                      {/* Revenue Rates Validation */}
                      {isMapped && hasMissingRates && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300 text-[11px] font-bold">
                          🟡 {deptValidation.missingRevenueDepts.length} Dept Rate(s) Missing
                        </span>
                      )}

                      {/* Ready to Process */}
                      {isFullyValid && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-bold">
                          ✓ Valid & Ready
                        </span>
                      )}
                    </div>

                    {/* Department Episode & Rate Breakdown Table */}
                    {isMapped && deptConfigs.length > 0 && (
                      <div className="pt-2 border-t border-slate-100">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 mb-1.5">
                          <span className="uppercase tracking-wider">
                            Triggered Departments ({deptValidation.activeCount})
                          </span>
                          <span className="text-[10px] text-slate-400 font-normal">
                            Episode Trigger & Configured Rate
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                          {deptConfigs.map((cfg) => {
                            const isMissingRate = cfg.isActive && (!cfg.revenueAmount || cfg.revenueAmount <= 0);

                            return (
                              <div
                                key={cfg.department}
                                className={`p-2 rounded border text-xs flex items-center justify-between ${
                                  !cfg.isActive
                                    ? 'bg-slate-50 text-slate-400 border-slate-200'
                                    : isMissingRate
                                    ? 'bg-amber-50/70 text-amber-900 border-amber-200 font-medium'
                                    : 'bg-slate-50/80 text-slate-800 border-slate-200'
                                }`}
                              >
                                <div className="flex items-center gap-1.5 truncate">
                                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.isActive ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                                  <span className={`truncate font-semibold ${!cfg.isActive ? 'line-through text-slate-400' : ''}`}>
                                    {cfg.department}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="px-1.5 py-0.2 bg-white border border-slate-200 text-slate-600 rounded text-[10px]">
                                    {cfg.episodesPerPatient || 1} ep
                                  </span>
                                  {cfg.isActive ? (
                                    cfg.revenueAmount > 0 ? (
                                      <span className="font-bold text-emerald-700 text-xs">
                                        {settings.currencySymbol}
                                        {cfg.revenueAmount.toLocaleString()}
                                      </span>
                                    ) : (
                                      <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-1 py-0.5 rounded">
                                        ₱0
                                      </span>
                                    )
                                  ) : (
                                    <span className="text-[10px] text-slate-400">Off</span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Summary Metric & Action Buttons */}
                  <div className="flex flex-col sm:flex-row lg:flex-col items-end gap-3 self-end lg:self-auto shrink-0">
                    <div className="text-right">
                      <div className="text-xs font-semibold text-slate-900">
                        {patientCount} Patient{patientCount !== 1 ? 's' : ''}
                      </div>
                      <div className="text-xs text-slate-500">
                        Excel: <strong className="text-slate-800">{settings.currencySymbol}{totalExcelRevenue.toLocaleString()}</strong>
                      </div>
                      <div className="text-xs text-emerald-700 font-bold">
                        Dept: {settings.currencySymbol}{totalDeptRevenue.toLocaleString()}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {isMapped ? (
                        <button
                          type="button"
                          onClick={() => setModalPkgToEdit(mappedPkg)}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-md transition-colors flex items-center gap-1"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Edit Config / Rates</span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          {suggestedPkg && (
                            <button
                              type="button"
                              onClick={() => handleApproveSuggestion(rawHeader, suggestedPkg)}
                              className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold rounded-md transition-colors flex items-center gap-1"
                              title={`Link to "${suggestedPkg.name || (suggestedPkg as any).packageName}" (${Math.round((similarityScore || 0) * 100)}% match)`}
                            >
                              <Link2 className="w-3.5 h-3.5" />
                              <span>Map to "{suggestedPkg.name || (suggestedPkg as any).packageName}"</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setModalHeaderToCreate(rawHeader)}
                            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-md transition-colors flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Create Config</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal for Creating New Config */}
      {modalHeaderToCreate && (
        <PackageConfigModal
          isOpen={!!modalHeaderToCreate}
          onClose={() => setModalHeaderToCreate(null)}
          initialHeader={modalHeaderToCreate}
          onSave={(pkg) => {
            onSavePackage(pkg);
            setModalHeaderToCreate(null);
          }}
          settings={settings}
        />
      )}

      {/* Modal for Editing Config */}
      {modalPkgToEdit && (
        <PackageConfigModal
          isOpen={!!modalPkgToEdit}
          onClose={() => setModalPkgToEdit(null)}
          existingPackage={modalPkgToEdit}
          onSave={(pkg) => {
            onSavePackage(pkg);
            setModalPkgToEdit(null);
          }}
          settings={settings}
        />
      )}
    </div>
  );
};
