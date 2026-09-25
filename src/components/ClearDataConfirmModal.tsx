import React from 'react';
import { Trash2, AlertTriangle, X } from 'lucide-react';

interface ClearDataConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  patientCount: number;
}

export const ClearDataConfirmModal: React.FC<ClearDataConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  patientCount,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex items-start gap-4">
          <div className="p-3 bg-red-50 text-red-600 rounded-full shrink-0">
            <Trash2 className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-bold text-slate-900">
              Clear Current Imported Data?
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Reset reporting workspace and patient records.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content with exact required text */}
        <div className="p-6 space-y-4 text-xs text-slate-600 leading-relaxed bg-slate-50/50">
          <div className="p-3.5 bg-amber-50 rounded-md border border-amber-200/70 text-amber-900 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-950 mb-1">
                This will remove the currently imported Excel data and generated report results. Saved package mappings and templates will remain.
              </p>
              <p className="text-[11px] text-amber-800">
                You can re-upload your Excel file at any time without losing any department configuration.
              </p>
            </div>
          </div>

          <div className="bg-white p-3 rounded border border-slate-200 space-y-1">
            <div className="flex justify-between text-slate-500">
              <span>Patient Records to Clear:</span>
              <strong className="text-slate-900 font-bold">{patientCount}</strong>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Saved Configurations:</span>
              <strong className="text-emerald-700 font-bold">Preserved (IndexedDB)</strong>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="px-4 py-2 text-xs font-medium bg-red-600 hover:bg-red-700 text-white rounded-md shadow-sm transition-colors flex items-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear Imported Data</span>
          </button>
        </div>
      </div>
    </div>
  );
};
