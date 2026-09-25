import React from 'react';
import { Trash2, AlertTriangle, X } from 'lucide-react';

interface PackageDeleteConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  packageName: string;
}

export const PackageDeleteConfirmModal: React.FC<PackageDeleteConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  packageName,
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
              Delete Package Configuration?
            </h3>
            <p className="text-xs text-slate-500 mt-1 truncate">
              Package: <strong className="text-slate-800 font-semibold">{packageName}</strong>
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
                This will delete the package configuration and all department/episode mappings associated with this package. The uploaded Excel data will remain.
              </p>
              <p className="text-[11px] text-amber-800">
                If this package is in your uploaded Excel, it will become unmapped and require configuration.
              </p>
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
            <span>Delete Package</span>
          </button>
        </div>
      </div>
    </div>
  );
};
