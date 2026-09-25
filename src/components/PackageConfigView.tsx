import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Layers,
  Edit2,
  Trash2,
  Building2,
  Sparkles,
  Download,
  Upload,
  Info,
  Calendar,
  CheckCircle2,
  AlertCircle,
  DollarSign,
  TrendingUp,
  Tag,
} from 'lucide-react';
import { ConfiguredPackage, AppSettings } from '../types';
import { PackageConfigModal } from './PackageConfigModal';
import { PackageDeleteConfirmModal } from './PackageDeleteConfirmModal';
import { getPackageDepartmentConfigs, validateDepartmentConfigs } from '../utils/packageHelper';

interface PackageConfigViewProps {
  configuredPackages: ConfiguredPackage[];
  onSavePackage: (pkg: ConfiguredPackage) => void;
  onDeletePackage: (pkgId: string) => void;
  onOpenImportExport: () => void;
  settings: AppSettings;
  activeExcelHeaders?: string[];
}

export const PackageConfigView: React.FC<PackageConfigViewProps> = ({
  configuredPackages,
  onSavePackage,
  onDeletePackage,
  onOpenImportExport,
  settings,
  activeExcelHeaders = [],
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingPackage, setEditingPackage] = useState<ConfiguredPackage | null>(null);
  const [packageToDelete, setPackageToDelete] = useState<ConfiguredPackage | null>(null);

  const filteredPackages = useMemo(() => {
    if (!searchQuery.trim()) return configuredPackages;
    const q = searchQuery.toLowerCase();
    return configuredPackages.filter((pkg) => {
      const displayName = pkg.name || pkg.packageName || '';
      const deptConfigs = getPackageDepartmentConfigs(pkg);
      return (
        displayName.toLowerCase().includes(q) ||
        (pkg.alias && pkg.alias.toLowerCase().includes(q)) ||
        pkg.mappedHeaders.some((h) => h.toLowerCase().includes(q)) ||
        deptConfigs.some((d) => d.department.toLowerCase().includes(q))
      );
    });
  }, [configuredPackages, searchQuery]);

  const handleOpenCreate = () => {
    setEditingPackage(null);
    setIsEditModalOpen(true);
  };

  const handleOpenEdit = (pkg: ConfiguredPackage) => {
    setEditingPackage(pkg);
    setIsEditModalOpen(true);
  };

  const handleConfirmDelete = () => {
    if (packageToDelete) {
      onDeletePackage(packageToDelete.id);
      setPackageToDelete(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Actions */}
      <div className="bg-white rounded-lg p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-blue-600 font-semibold text-xs uppercase tracking-wider mb-1">
            <Layers className="w-4 h-4" />
            <span>Settings & Master Configuration</span>
          </div>
          <h2 className="text-xl font-bold text-slate-800">
            Package Department & Revenue Configuration
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Configure each medical package's price, triggered departments, episode rules (per patient), and revenue amount rates.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={onOpenImportExport}
            className="px-3.5 py-2 text-xs sm:text-sm font-medium bg-white hover:bg-slate-50 text-slate-700 rounded-md transition-colors flex items-center gap-1.5 border border-slate-300 shadow-2xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Import / Export JSON</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="px-4 py-2 text-xs sm:text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-md shadow-sm transition-colors flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Package</span>
          </button>
        </div>
      </div>

      {/* Search & Stats Bar */}
      <div className="bg-white rounded-lg p-4 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search configured package name, alias, department..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none placeholder:text-slate-400"
          />
        </div>

        <div className="text-xs text-slate-500 flex items-center gap-3">
          <span>
            Total Packages: <strong className="text-slate-900 font-semibold">{configuredPackages.length}</strong>
          </span>
        </div>
      </div>

      {/* Packages Grid or Empty State */}
      {configuredPackages.length === 0 ? (
        <div className="bg-white rounded-lg p-12 text-center border border-slate-200 border-dashed shadow-sm space-y-4">
          <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto">
            <Layers className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-semibold text-slate-800">No Packages Configured</h3>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            Create package definitions to establish package prices, department triggers, and revenue rates (e.g. Laboratory ₱5,000, Radiology ₱3,500), or import your existing configuration JSON.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleOpenCreate}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-md shadow-sm transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Create First Package</span>
            </button>
          </div>
        </div>
      ) : filteredPackages.length === 0 ? (
        <div className="bg-white rounded-lg p-8 text-center border border-slate-200 text-slate-500 text-xs">
          No configured packages match "{searchQuery}".
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPackages.map((pkg) => {
            const displayName = pkg.name || pkg.packageName || '';
            const hasMatchedActive = activeExcelHeaders.some((h) =>
              pkg.mappedHeaders.includes(h) || displayName.toLowerCase() === h.toLowerCase()
            );

            const deptConfigs = getPackageDepartmentConfigs(pkg);
            const activeDepts = deptConfigs.filter((d) => d.isActive);
            const validation = validateDepartmentConfigs(pkg);

            const totalPackageDeptRate = activeDepts.reduce(
              (acc, d) => acc + (d.episodesPerPatient || 1) * (d.revenueAmount || 0),
              0
            );

            // Package Price configured by user (e.g. ₱42,000)
            const configuredPackagePrice =
              typeof pkg.packagePrice === 'number'
                ? pkg.packagePrice
                : typeof pkg.defaultPrice === 'number'
                ? pkg.defaultPrice
                : null;

            return (
              <div
                key={pkg.id}
                className="bg-white rounded-lg p-5 border border-slate-200 hover:border-slate-300 transition-all shadow-sm flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3.5">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 bg-blue-50 text-blue-600 rounded">
                        <Layers className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 leading-tight">
                          {displayName}
                        </h4>
                        {pkg.alias && (
                          <span className="text-[11px] font-medium text-slate-400 block">
                            Alias: {pkg.alias}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(pkg)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                        title="Edit Package & Department Configuration"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPackageToDelete(pkg)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                        title="Delete Package"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Badges & Package Price Callout */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    {hasMatchedActive ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                        <CheckCircle2 className="w-3 h-3" />
                        Selected in Current Report
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400">
                        {pkg.mappedHeaders.length} Header Mapping(s)
                      </span>
                    )}

                    {/* PROMINENT PACKAGE PRICE DISPLAY */}
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-50 border border-emerald-200 text-emerald-800">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                        Package Price:
                      </span>
                      <span className="text-xs font-black text-emerald-700">
                        {configuredPackagePrice !== null
                          ? `${settings.currencySymbol}${configuredPackagePrice.toLocaleString()}`
                          : 'Not Set'}
                      </span>
                    </div>
                  </div>

                  {/* Department Configuration Table / List */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <span className="flex items-center gap-1">
                        <Building2 className="w-3 h-3 text-blue-600" />
                        Triggered Departments ({activeDepts.length})
                      </span>
                      <span className="text-[10px] text-slate-400 font-normal">
                        Rule & Rate
                      </span>
                    </div>

                    {deptConfigs.length === 0 ? (
                      <div className="p-2.5 bg-amber-50 rounded border border-amber-200 text-[11px] text-amber-800 flex items-center gap-1.5 font-medium">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                        <span>No departments configured. Package will trigger 0 episodes.</span>
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                        {deptConfigs.map((cfg) => {
                          const isMissingRate = cfg.isActive && (!cfg.revenueAmount || cfg.revenueAmount <= 0);

                          return (
                            <div
                              key={cfg.department}
                              className={`p-2 rounded border text-xs flex items-center justify-between transition-colors ${
                                !cfg.isActive
                                  ? 'bg-slate-50 text-slate-400 border-slate-200'
                                  : isMissingRate
                                  ? 'bg-amber-50/50 text-amber-900 border-amber-200'
                                  : 'bg-slate-50/80 text-slate-800 border-slate-200/80'
                              }`}
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.isActive ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                                <span className={`font-semibold truncate ${!cfg.isActive ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                                  {cfg.department}
                                </span>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <span className="px-1.5 py-0.5 bg-white border border-slate-200 text-slate-600 rounded text-[10px] font-medium">
                                  {cfg.episodesPerPatient || 1} ep/pt
                                </span>

                                {cfg.isActive ? (
                                  cfg.revenueAmount > 0 ? (
                                    <span className="font-bold text-emerald-700 text-xs">
                                      {settings.currencySymbol}
                                      {cfg.revenueAmount.toLocaleString()}
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-bold text-amber-600 bg-amber-100 px-1.5 py-0.5 rounded">
                                      Rate Missing
                                    </span>
                                  )
                                ) : (
                                  <span className="text-[10px] text-slate-400">Inactive</span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Associated Excel Column Headers */}
                  <div className="space-y-1 pt-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                      Excel Header Mappings ({pkg.mappedHeaders?.length || 0})
                    </span>
                    <div className="text-[11px] text-slate-600 font-mono line-clamp-1 bg-slate-50 px-2 py-1 rounded border border-slate-200">
                      {pkg.mappedHeaders && pkg.mappedHeaders.length > 0
                        ? pkg.mappedHeaders.join(', ')
                        : 'Exact name only'}
                    </div>
                  </div>
                </div>

                {/* Footer Revenue Rate Summary & Package Price */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-500 font-medium">Package Price:</span>
                    <span className="font-bold text-emerald-700 text-sm">
                      {configuredPackagePrice !== null
                        ? `${settings.currencySymbol}${configuredPackagePrice.toLocaleString()}`
                        : '—'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 text-[11px] text-slate-400">
                    <span>Total Dept Rate:</span>
                    <span className="font-semibold text-slate-700">
                      {settings.currencySymbol}
                      {totalPackageDeptRate.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit / Create Modal */}
      {isEditModalOpen && (
        <PackageConfigModal
          isOpen={isEditModalOpen}
          onClose={() => {
            setIsEditModalOpen(false);
            setEditingPackage(null);
          }}
          existingPackage={editingPackage || undefined}
          onSave={(pkg) => {
            onSavePackage(pkg);
            setIsEditModalOpen(false);
            setEditingPackage(null);
          }}
          settings={settings}
        />
      )}

      {/* Delete Confirmation Modal */}
      {packageToDelete && (
        <PackageDeleteConfirmModal
          isOpen={!!packageToDelete}
          onClose={() => setPackageToDelete(null)}
          onConfirm={handleConfirmDelete}
          packageName={packageToDelete.name || packageToDelete.packageName || 'Selected Package'}
        />
      )}
    </div>
  );
};
