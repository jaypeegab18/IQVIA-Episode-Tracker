import React, { useState, useRef } from 'react';
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Layers,
  UserCheck,
  Building2,
  Sparkles,
  Download,
  Info,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { ParsedExcelData } from '../utils/excelParser';
import { generateSampleExcelTemplate } from '../utils/excelExport';
import { AppSettings } from '../types';

interface UploadSectionProps {
  parsedData: ParsedExcelData | null;
  isLoading: boolean;
  onFileUpload: (file: File) => void;
  onSheetChange: (sheetName: string) => void;
  onOpenPackageSelector: () => void;
  onOpenMappingReview: () => void;
  settings: AppSettings;
}

export const UploadSection: React.FC<UploadSectionProps> = ({
  parsedData,
  isLoading,
  onFileUpload,
  onSheetChange,
  onOpenPackageSelector,
  onOpenMappingReview,
  settings,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileUpload(file);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileUpload(file);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-lg p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-blue-600 font-semibold text-xs uppercase tracking-wider mb-1">
            <FileSpreadsheet className="w-4 h-4" />
            <span>Excel Ingestion Engine</span>
          </div>
          <h2 className="text-xl font-bold text-slate-800">
            Upload & Dynamic Header Detection
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Ingest hospital exported check-up sheets. Row 1 package headers are dynamically extracted, preserved, and mapped.
          </p>
        </div>

        <button
          type="button"
          onClick={() => generateSampleExcelTemplate(settings.currencySymbol)}
          className="px-4 py-2 text-xs font-medium bg-white hover:bg-slate-50 text-slate-700 rounded-md transition-colors flex items-center gap-1.5 border border-slate-300 shadow-2xs self-start md:self-auto"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download Sample Template</span>
        </button>
      </div>

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-lg p-8 sm:p-12 text-center cursor-pointer transition-all ${
          isDragOver
            ? 'border-blue-500 bg-blue-50/50 scale-[1.005]'
            : 'border-slate-300 hover:border-blue-400 bg-white hover:bg-slate-50 shadow-sm'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          onChange={handleFileInput}
          className="hidden"
        />

        <div className="w-16 h-16 bg-slate-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <Upload className="w-8 h-8" />
        </div>

        <h3 className="text-base sm:text-lg font-semibold text-slate-800">
          {isLoading
            ? 'Processing Excel file...'
            : parsedData
            ? `Uploaded: ${parsedData.fileName}`
            : 'Drop hospital Excel file here or click to browse'}
        </h3>

        <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-3">
          Supports .xlsx, .xls, and .csv extracted from hospital informatics or ERP systems.
        </p>

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-slate-100 text-slate-600 text-[11px] font-medium">
          <Sparkles className="w-3 h-3 text-blue-600" />
          <span>Row 1 package headers are dynamically discovered without hardcoding</span>
        </div>
      </div>

      {/* Uploaded File Details & Sheet Selector */}
      {parsedData && (
        <div className="space-y-6">
          {/* Status Metrics Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-lg p-5 border border-slate-200 shadow-sm flex items-center gap-3">
              <div className="p-2.5 bg-blue-50 text-blue-600 rounded">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-semibold text-slate-400 uppercase">
                  Data Rows (Patients)
                </span>
                <div className="text-2xl font-bold text-slate-900">{parsedData.totalRawRows}</div>
              </div>
            </div>

            <div className="bg-white rounded-lg p-5 border border-slate-200 shadow-sm flex items-center gap-3">
              <div className="p-2.5 bg-slate-100 text-slate-800 rounded">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-semibold text-slate-400 uppercase">
                  Discovered Package Columns
                </span>
                <div className="text-2xl font-bold text-slate-900">
                  {parsedData.detectedPackageHeaders.length}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg p-5 border border-slate-200 shadow-sm flex items-center gap-3">
              <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-semibold text-slate-400 uppercase">
                  Patient Info Columns
                </span>
                <div className="text-2xl font-bold text-emerald-700">
                  {parsedData.detectedPatientFields.length}
                </div>
              </div>
            </div>
          </div>

          {/* Multi-Sheet Selector if applicable */}
          {parsedData.sheetNames.length > 1 && (
            <div className="bg-white rounded-lg p-4 border border-slate-200 shadow-sm flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-blue-600" />
                <span className="text-xs font-semibold text-slate-700">Select Worksheet:</span>
              </div>
              <div className="flex items-center gap-2">
                {parsedData.sheetNames.map((sheet) => (
                  <button
                    key={sheet}
                    type="button"
                    onClick={() => onSheetChange(sheet)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                      parsedData.selectedSheet === sheet
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {sheet}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Action Triggers Bar */}
          <div className="bg-white rounded-lg p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-800">
                Ready to Process Package Columns
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Choose which package columns to include in your current report, or review mappings.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={onOpenMappingReview}
                className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-medium rounded-md border border-slate-300 shadow-2xs transition-colors flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                <span>Review Package Mappings</span>
              </button>

              <button
                type="button"
                onClick={onOpenPackageSelector}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-medium rounded-md shadow-sm transition-colors flex items-center gap-1.5"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Select Packages for Report</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Row 1 Detected Headers Preview Table */}
          <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden space-y-2">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Row 1 Detected Column Headers ({parsedData.rawHeaders.length})
                </h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Dynamic categorization of columns detected in your uploaded spreadsheet.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto max-h-80">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 font-semibold uppercase tracking-wider text-[10px] border-b border-slate-200">
                    <th className="py-2.5 px-3 w-10 text-center">#</th>
                    <th className="py-2.5 px-4">Row 1 Column Header</th>
                    <th className="py-2.5 px-3">Classification</th>
                    <th className="py-2.5 px-3 text-center">Non-Empty Rows</th>
                    <th className="py-2.5 px-3 text-center">Numeric Entries</th>
                    <th className="py-2.5 px-4">Sample Values</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {parsedData.headerMetaList.map((meta, idx) => (
                    <tr key={`${meta.header}-${idx}`} className="hover:bg-slate-50/50">
                      <td className="py-2 px-3 text-center text-slate-400 text-[11px]">
                        {idx + 1}
                      </td>
                      <td className="py-2 px-4 font-semibold text-slate-800">
                        {meta.header}
                      </td>
                      <td className="py-2 px-3">
                        {meta.isPatientField ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                            <UserCheck className="w-3 h-3" />
                            Patient Info
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                            <Layers className="w-3 h-3 text-blue-600" />
                            Package Column
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3 text-center text-slate-600">
                        {meta.nonEmptyCount}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <span className="font-semibold text-slate-900">
                          {meta.numericCount}
                        </span>
                      </td>
                      <td className="py-2 px-4 text-slate-500 text-[11px] truncate max-w-[200px]">
                        {(meta.sampleValues || []).map((v) => String(v)).join(', ') || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
