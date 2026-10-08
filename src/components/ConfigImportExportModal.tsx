import React, { useState, useRef } from 'react';
import {
  X,
  Download,
  Upload,
  FileJson,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Copy,
  Check,
  RefreshCw,
} from 'lucide-react';
import { ConfiguredPackage, AppSettings } from '../types';
import {
  exportConfigAsJson,
  validateAndParseImportJson,
  ImportResult,
} from '../utils/storage';

interface ConfigImportExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  configuredPackages: ConfiguredPackage[];
  settings: AppSettings;
  onImportComplete: (
    packages: ConfiguredPackage[],
    settings?: AppSettings,
    mode?: 'merge' | 'replace'
  ) => void;
}

export const ConfigImportExportModal: React.FC<ConfigImportExportModalProps> = ({
  isOpen,
  onClose,
  configuredPackages,
  settings,
  onImportComplete,
}) => {
  const [activeTab, setActiveTab] = useState<'export' | 'import'>('export');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const jsonString = exportConfigAsJson(configuredPackages, settings);

  const handleDownloadJson = () => {
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Hospital_Package_Configurations_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyJson = () => {
    navigator.clipboard.writeText(jsonString);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFile(file);

    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result as string;
      const res = validateAndParseImportJson(content, configuredPackages);
      setImportResult(res);
    };
    reader.readAsText(file);
  };

  const handleExecuteImport = (mode: 'merge' | 'replace') => {
    if (!importResult || !importResult.success) return;

    let finalPackages: ConfiguredPackage[] = [];

    if (mode === 'replace') {
      finalPackages = importResult.packages;
    } else {
      // Merge mode
      const map = new Map<string, ConfiguredPackage>();
      configuredPackages.forEach((p) => map.set(p.packageName.toLowerCase().trim(), p));

      // Overwrite or append with imported packages
      importResult.packages.forEach((newPkg) => {
        const key = newPkg.packageName.toLowerCase().trim();
        const existing = map.get(key);
        if (existing) {
          map.set(key, {
            ...existing,
            alias: newPkg.alias || existing.alias,
            mappedHeaders: Array.from(
              new Set([...(existing.mappedHeaders || []), ...(newPkg.mappedHeaders || [])])
            ),
            departmentMappings: Array.from(
              new Set([
                ...(existing.departmentMappings || []),
                ...(newPkg.departmentMappings || []),
              ])
            ),
            updatedAt: Date.now(),
          });
        } else {
          map.set(key, newPkg);
        }
      });
      finalPackages = Array.from(map.values());
    }

    onImportComplete(finalPackages, importResult.settings, mode);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-50 text-blue-600 rounded">
              <FileJson className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">
                Package Configurations Backup & Restore
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Export or import your package mappings, department rules, and settings as JSON.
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

        {/* Tab Switcher */}
        <div className="flex border-b border-slate-200 bg-white px-6 pt-3">
          <button
            type="button"
            onClick={() => setActiveTab('export')}
            className={`pb-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'export'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Configuration JSON</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('import')}
            className={`pb-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'import'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import Configuration JSON</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {activeTab === 'export' ? (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-700 block">
                    {configuredPackages.length} Package Configurations Ready for Backup
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Includes all Excel header synonyms, department mappings, and multipliers.
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium rounded-md border border-slate-300 transition-colors flex items-center gap-1"
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{isCopied ? 'Copied!' : 'Copy'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadJson}
                    className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-md shadow-xs transition-colors flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download JSON</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  JSON Preview
                </label>
                <pre className="p-4 bg-slate-900 text-emerald-400 text-xs font-mono rounded-lg overflow-x-auto max-h-60 border border-slate-800">
                  {jsonString}
                </pre>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* File upload zone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 hover:border-blue-500 bg-slate-50 hover:bg-slate-100/60 rounded-lg p-6 text-center cursor-pointer transition-all"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <FileJson className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                <span className="text-xs font-semibold text-slate-800 block">
                  {importFile ? importFile.name : 'Select a JSON configuration file'}
                </span>
                <span className="text-[11px] text-slate-500 block mt-0.5">
                  Click or drag and drop your exported backup JSON file here
                </span>
              </div>

              {/* Validation Feedback */}
              {importResult && (
                <div
                  className={`p-4 rounded-lg border text-xs space-y-3 ${
                    importResult.success
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                      : 'bg-red-50/70 border-red-200 text-red-950'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold">
                    {importResult.success ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-red-600" />
                    )}
                    <span>
                      {importResult.success
                        ? `Valid JSON: ${importResult.packages.length} Packages Detected`
                        : 'Invalid JSON File'}
                    </span>
                  </div>

                  {importResult.errors && importResult.errors.length > 0 && (
                    <ul className="list-disc pl-5 space-y-1 text-red-700 text-[11px]">
                      {importResult.errors.map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  )}

                  {importResult.warnings && importResult.warnings.length > 0 && (
                    <ul className="list-disc pl-5 space-y-1 text-amber-700 text-[11px]">
                      {importResult.warnings.map((warn, i) => (
                        <li key={i}>{warn}</li>
                      ))}
                    </ul>
                  )}

                  {importResult.success && (
                    <div className="pt-2 border-t border-emerald-200/60 flex items-center justify-between gap-3">
                      <span className="text-[11px] text-slate-600">
                        Choose how to apply this configuration:
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleExecuteImport('merge')}
                          className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-md shadow-xs transition-colors"
                        >
                          Merge (Update & Add)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExecuteImport('replace')}
                          className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-md shadow-xs transition-colors"
                        >
                          Replace All
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
