import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Trash2,
  Layers,
  Building2,
  Tag,
  Check,
  DollarSign,
  AlertCircle,
  ToggleLeft,
  ToggleRight,
  Info,
  Sparkles,
} from 'lucide-react';
import { ConfiguredPackage, AppSettings, PackageDepartmentConfig } from '../types';
import { getCommonDepartments, saveCommonDepartments } from '../utils/storage';
import { getPackageDepartmentConfigs, syncPackageDepartmentConfigs } from '../utils/packageHelper';

interface PackageConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (pkg: ConfiguredPackage) => void;
  initialPackage?: ConfiguredPackage | null;
  existingPackage?: ConfiguredPackage | null;
  suggestedHeaderName?: string;
  initialHeader?: string;
  settings: AppSettings;
}

export const PackageConfigModal: React.FC<PackageConfigModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialPackage,
  existingPackage,
  suggestedHeaderName,
  initialHeader,
  settings,
}) => {
  const targetPkg = existingPackage || initialPackage || null;
  const targetHeader = initialHeader || suggestedHeaderName || '';

  const [packageName, setPackageName] = useState('');
  const [alias, setAlias] = useState('');
  const [packagePrice, setPackagePrice] = useState<string>('');
  const [description, setDescription] = useState('');
  const [mappedHeaders, setMappedHeaders] = useState<string[]>([]);
  const [headerInput, setHeaderInput] = useState('');

  // Department configurations
  const [deptConfigs, setDeptConfigs] = useState<PackageDepartmentConfig[]>([]);
  const [commonDepts, setCommonDepts] = useState<string[]>([]);

  // New Department Form State
  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptEpisodes, setNewDeptEpisodes] = useState<number>(1);
  const [newDeptAmount, setNewDeptAmount] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      const depts = getCommonDepartments();
      setCommonDepts(depts);

      if (targetPkg) {
        const pkgName = targetPkg.name || targetPkg.packageName || '';
        setPackageName(pkgName);
        setAlias(targetPkg.alias || '');
        const loadedDepts = getPackageDepartmentConfigs(targetPkg);
        setDeptConfigs(loadedDepts);

        const loadedPrice =
          typeof targetPkg.packagePrice === 'number'
            ? targetPkg.packagePrice
            : typeof targetPkg.defaultPrice === 'number'
            ? targetPkg.defaultPrice
            : undefined;

        setPackagePrice(loadedPrice !== undefined ? String(loadedPrice) : '');
        setDescription(targetPkg.description || '');
        setMappedHeaders(targetPkg.mappedHeaders || [pkgName]);
      } else {
        const initialName = targetHeader ? targetHeader.trim() : '';
        setPackageName(initialName);
        setAlias(initialName);
        setDescription('');
        setMappedHeaders(initialName ? [initialName] : []);
        // Default standard department configurations
        const defaultDepts: PackageDepartmentConfig[] = [
          {
            department: 'Laboratory',
            episodesPerPatient: 1,
            revenueAmount: 5000,
            isActive: true,
          },
          {
            department: 'Radiology',
            episodesPerPatient: 1,
            revenueAmount: 3500,
            isActive: true,
          },
          {
            department: 'NICIS',
            episodesPerPatient: 1,
            revenueAmount: 4000,
            isActive: true,
          },
          {
            department: 'Ultrasound',
            episodesPerPatient: 1,
            revenueAmount: 2500,
            isActive: true,
          },
        ];
        setDeptConfigs(defaultDepts);
        setPackagePrice('15000');
      }
      setHeaderInput('');
      setNewDeptName('');
      setNewDeptEpisodes(1);
      setNewDeptAmount('');
      setErrorMsg('');
    }
  }, [isOpen, targetPkg, targetHeader, settings]);

  if (!isOpen) return null;

  const handleAddHeader = () => {
    const trimmed = headerInput.trim();
    if (trimmed && !mappedHeaders.includes(trimmed)) {
      setMappedHeaders([...mappedHeaders, trimmed]);
      setHeaderInput('');
    }
  };

  const handleRemoveHeader = (headerToRemove: string) => {
    setMappedHeaders(mappedHeaders.filter((h) => h !== headerToRemove));
  };

  const handleAddDepartment = (nameToAdd?: string, defaultRate: number = 0) => {
    const name = (nameToAdd || newDeptName).trim();
    if (!name) return;

    // Check duplicate
    const existingIndex = deptConfigs.findIndex(
      (d) => d.department.toLowerCase() === name.toLowerCase()
    );

    if (existingIndex >= 0) {
      // If exists, make active and update if custom
      setDeptConfigs((prev) =>
        prev.map((d, i) => (i === existingIndex ? { ...d, isActive: true } : d))
      );
    } else {
      const amountVal = nameToAdd ? defaultRate : Number(newDeptAmount) || 0;
      const episodesVal = nameToAdd ? 1 : Number(newDeptEpisodes) || 1;

      const newConfig: PackageDepartmentConfig = {
        department: name,
        episodesPerPatient: episodesVal > 0 ? episodesVal : 1,
        revenueAmount: amountVal >= 0 ? amountVal : 0,
        isActive: true,
      };

      setDeptConfigs((prev) => [...prev, newConfig]);

      if (!commonDepts.includes(name)) {
        const updated = [...commonDepts, name];
        setCommonDepts(updated);
        saveCommonDepartments(updated);
      }
    }

    if (!nameToAdd) {
      setNewDeptName('');
      setNewDeptEpisodes(1);
      setNewDeptAmount('');
    }
  };

  const handleUpdateDeptField = (
    index: number,
    field: keyof PackageDepartmentConfig,
    value: any
  ) => {
    setDeptConfigs((prev) =>
      prev.map((dept, i) => (i === index ? { ...dept, [field]: value } : dept))
    );
  };

  const handleRemoveDepartment = (index: number) => {
    setDeptConfigs((prev) => prev.filter((_, i) => i !== index));
  };

  const handleToggleDeptActive = (index: number) => {
    setDeptConfigs((prev) =>
      prev.map((d, i) => (i === index ? { ...d, isActive: !d.isActive } : d))
    );
  };

  // Quick preset templates
  const applyStandardHospitalPresets = () => {
    const presets: PackageDepartmentConfig[] = [
      { department: 'Laboratory', episodesPerPatient: 1, revenueAmount: 5000, isActive: true },
      { department: 'Radiology', episodesPerPatient: 1, revenueAmount: 3500, isActive: true },
      { department: 'NICIS', episodesPerPatient: 1, revenueAmount: 4000, isActive: true },
      { department: 'Ultrasound', episodesPerPatient: 1, revenueAmount: 2500, isActive: true },
    ];

    setDeptConfigs((prev) => {
      const merged = [...prev];
      for (const p of presets) {
        const exists = merged.find((d) => d.department.toLowerCase() === p.department.toLowerCase());
        if (!exists) {
          merged.push(p);
        }
      }
      return merged;
    });
  };

  // Calculate total package department revenue per patient
  const totalDeptRevenuePerPatient = deptConfigs
    .filter((d) => d.isActive)
    .reduce((acc, d) => acc + (d.episodesPerPatient || 1) * (d.revenueAmount || 0), 0);

  const totalActiveEpisodes = deptConfigs
    .filter((d) => d.isActive)
    .reduce((acc, d) => acc + (d.episodesPerPatient || 1), 0);

  const handleSyncPackagePriceWithDepts = () => {
    setPackagePrice(String(totalDeptRevenuePerPatient));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!packageName.trim()) {
      setErrorMsg('Package Name is required.');
      return;
    }

    if (mappedHeaders.length === 0) {
      mappedHeaders.push(packageName.trim());
    }

    const { departmentConfigs, departmentMappings, episodeMultiplier, departmentRevenueConfig } =
      syncPackageDepartmentConfigs(deptConfigs);

    const priceNum = parseFloat(packagePrice);
    const finalPackagePrice = !isNaN(priceNum) && priceNum >= 0 ? priceNum : totalDeptRevenuePerPatient;

    const pkgToSave: ConfiguredPackage = {
      id: targetPkg?.id || `pkg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      name: packageName.trim(),
      packageName: packageName.trim(),
      alias: alias.trim() || packageName.trim(),
      description: description.trim(),
      packagePrice: finalPackagePrice,
      defaultPrice: finalPackagePrice,
      mappedHeaders: mappedHeaders.length > 0 ? mappedHeaders : [packageName.trim()],
      departmentConfigs,
      departmentMappings,
      episodeMultiplier,
      departmentRevenueConfig,
      createdAt: targetPkg?.createdAt || Date.now(),
      updatedAt: Date.now(),
    };

    onSave(pkgToSave);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[92vh] flex flex-col border border-slate-200 overflow-hidden">
        {/* Modal Header */}
        <div className="p-6 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-50 text-blue-600 rounded">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">
                {targetPkg ? 'Edit Package & Department Configuration' : 'Create Package Configuration'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure package name, package price, department triggers (per patient), and revenue amount rates.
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

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1 space-y-6">
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded text-xs font-semibold text-red-700">
              {errorMsg}
            </div>
          )}

          {/* Section 1: Package Identification & Price */}
          <div className="space-y-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-blue-600" />
              1. Package Identification & Price
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-1">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Package Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Male Gold Executive Check Up"
                  value={packageName}
                  onChange={(e) => setPackageName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Package Alias / Short Code
                </label>
                <input
                  type="text"
                  placeholder="e.g. Male Gold ECU / ECU-MALE-GOLD"
                  value={alias}
                  onChange={(e) => setAlias(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Package Price
                </label>
                <div className="relative">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-semibold text-xs">
                    {settings.currencySymbol}
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    placeholder="e.g. 42000"
                    value={packagePrice}
                    onChange={(e) => setPackagePrice(e.target.value)}
                    className="w-full pl-6 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none font-bold text-slate-900 placeholder:font-normal placeholder:text-slate-400"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Description / Notes (Optional)
              </label>
              <input
                type="text"
                placeholder="Clinical description or check-up scope"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Section 2: Associated Excel Column Headers */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-blue-600" />
                2. Associated Excel Column Headers
              </h4>
              <span className="text-[11px] text-slate-400">
                Headers in uploaded Excel that trigger this package
              </span>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add Excel column header (e.g. ECU MALE GOLD, MALE GOLD EXEC)"
                value={headerInput}
                onChange={(e) => setHeaderInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddHeader();
                  }
                }}
                className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddHeader}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-md border border-slate-300 transition-colors flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Header
              </button>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {mappedHeaders.map((h) => (
                <span
                  key={h}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-300 rounded"
                >
                  <span>{h}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveHeader(h)}
                    className="p-0.5 text-slate-400 hover:text-red-600 rounded"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Section 3: Department Configuration (Episode Rule + Revenue Amount) */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-blue-600" />
                  3. Package Department Configuration
                </h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  When a patient has this package, the system triggers the active departments below at the configured episode trigger and revenue amount.
                </p>
              </div>

              <button
                type="button"
                onClick={applyStandardHospitalPresets}
                className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 self-start sm:self-auto"
              >
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                <span>Add Standard Presets</span>
              </button>
            </div>

            {/* Configured Departments Table */}
            <div className="border border-slate-200 rounded-lg overflow-hidden shadow-xs">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider text-[10px] border-b border-slate-200">
                    <th className="py-2.5 px-3">Department</th>
                    <th className="py-2.5 px-3 w-40">Episode Trigger</th>
                    <th className="py-2.5 px-3 w-44">Revenue Amount</th>
                    <th className="py-2.5 px-3 w-24 text-center">Status</th>
                    <th className="py-2.5 px-3 w-16 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {deptConfigs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-400 text-xs">
                        No departments configured yet. Add departments below to trigger episodes and calculate department revenue.
                      </td>
                    </tr>
                  ) : (
                    deptConfigs.map((cfg, idx) => {
                      const isMissingRate = cfg.isActive && (!cfg.revenueAmount || cfg.revenueAmount <= 0);

                      return (
                        <tr
                          key={cfg.department + idx}
                          className={`transition-colors ${
                            !cfg.isActive
                                ? 'bg-slate-50/50 text-slate-400'
                              : isMissingRate
                              ? 'bg-amber-50/40 hover:bg-amber-50/70'
                              : 'hover:bg-slate-50/60'
                          }`}
                        >
                          {/* Department Name */}
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2">
                              <span className={`font-semibold ${cfg.isActive ? 'text-slate-900' : 'text-slate-400 line-through'}`}>
                                {cfg.department}
                              </span>
                              {isMissingRate && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-semibold rounded" title="Missing revenue amount">
                                  <AlertCircle className="w-3 h-3 text-amber-600" />
                                  Rate Missing
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Episode Trigger */}
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                min={1}
                                step={1}
                                disabled={!cfg.isActive}
                                value={cfg.episodesPerPatient}
                                onChange={(e) =>
                                  handleUpdateDeptField(
                                    idx,
                                    'episodesPerPatient',
                                    Math.max(1, parseInt(e.target.value) || 1)
                                  )
                                }
                                className="w-16 px-2 py-1 text-xs bg-white border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none text-center font-bold text-slate-800 disabled:bg-slate-100 disabled:text-slate-400"
                              />
                              <span className="text-[11px] text-slate-500 font-normal">
                                per patient
                              </span>
                            </div>
                          </td>

                          {/* Revenue Amount */}
                          <td className="py-2.5 px-3">
                            <div className="relative">
                              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-semibold text-xs">
                                {settings.currencySymbol}
                              </span>
                              <input
                                type="number"
                                min={0}
                                step={100}
                                placeholder="0"
                                disabled={!cfg.isActive}
                                value={cfg.revenueAmount === 0 ? '' : cfg.revenueAmount}
                                onChange={(e) =>
                                  handleUpdateDeptField(
                                    idx,
                                    'revenueAmount',
                                    parseFloat(e.target.value) || 0
                                  )
                                }
                                className="w-full pl-6 pr-2 py-1 text-xs bg-white border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none font-bold text-slate-900 disabled:bg-slate-100 disabled:text-slate-400"
                              />
                            </div>
                          </td>

                          {/* Active / Inactive Status Toggle */}
                          <td className="py-2.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleDeptActive(idx)}
                              className={`px-2.5 py-1 text-[11px] font-semibold rounded-full border transition-colors inline-flex items-center gap-1 ${
                                cfg.isActive
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                  : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${cfg.isActive ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                              <span>{cfg.isActive ? 'Active' : 'Inactive'}</span>
                            </button>
                          </td>

                          {/* Action Delete */}
                          <td className="py-2.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveDepartment(idx)}
                              className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                              title="Delete Department"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Quick Add Custom Department Row */}
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 block">
                + Add Department to Package
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-5">
                  <input
                    type="text"
                    placeholder="Department Name (e.g. Cardiology, Dental, Endoscopy)"
                    value={newDeptName}
                    onChange={(e) => setNewDeptName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddDepartment();
                      }
                    }}
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-3 flex items-center gap-1">
                  <input
                    type="number"
                    min={1}
                    value={newDeptEpisodes}
                    onChange={(e) => setNewDeptEpisodes(parseInt(e.target.value) || 1)}
                    className="w-16 px-2 py-1.5 text-xs bg-white border border-slate-300 rounded text-center font-bold"
                  />
                  <span className="text-[11px] text-slate-500">ep / pt</span>
                </div>

                <div className="sm:col-span-3 relative">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-semibold text-xs">
                    {settings.currencySymbol}
                  </span>
                  <input
                    type="number"
                    min={0}
                    placeholder="Rate (e.g. 5000)"
                    value={newDeptAmount}
                    onChange={(e) => setNewDeptAmount(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddDepartment();
                      }
                    }}
                    className="w-full pl-6 pr-2 py-1.5 text-xs bg-white border border-slate-300 rounded font-bold"
                  />
                </div>

                <div className="sm:col-span-1">
                  <button
                    type="button"
                    onClick={() => handleAddDepartment()}
                    className="w-full h-full py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded font-semibold text-xs transition-colors flex items-center justify-center"
                    title="Add Department"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Common Hospital Department Quick Chips */}
              <div className="pt-2 border-t border-slate-200">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">
                  Suggested Hospital Departments:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {commonDepts.map((d) => {
                    const isConfigured = deptConfigs.some(
                      (cfg) => cfg.department.toLowerCase() === d.toLowerCase()
                    );
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => handleAddDepartment(d, 0)}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded border transition-all ${
                          isConfigured
                            ? 'bg-blue-50 text-blue-700 border-blue-200 font-semibold'
                            : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {isConfigured ? '✓ ' : '+ '}
                        {d}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Department Configuration Summary Callout */}
            <div className="bg-slate-900 text-white rounded-lg p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
              <div>
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Configured Package Summary
                </span>
                <div className="text-xs text-slate-300 mt-0.5 flex items-center gap-3">
                  <span>
                    Active Departments:{' '}
                    <strong className="text-white">
                      {deptConfigs.filter((d) => d.isActive).length}
                    </strong>
                  </span>
                  <span>•</span>
                  <span>
                    Total Episodes / Patient:{' '}
                    <strong className="text-blue-400">{totalActiveEpisodes}</strong>
                  </span>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Total Dept Revenue Rate / Patient
                </span>
                <div className="text-lg font-bold text-emerald-400 mt-0.5">
                  {settings.currencySymbol}
                  {totalDeptRevenuePerPatient.toLocaleString()}
                </div>
              </div>
            </div>
          </div>
        </form>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="px-5 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-md shadow-sm transition-colors flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            <span>Save Package & Department Configuration</span>
          </button>
        </div>
      </div>
    </div>
  );
};
