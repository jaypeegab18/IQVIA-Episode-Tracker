import React from 'react';
import { X, User, Building2, Layers, DollarSign, Calendar, MapPin, Hash, Check } from 'lucide-react';
import { PatientPackageRecord, AppSettings } from '../types';

interface PatientDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  record: PatientPackageRecord | null;
  settings: AppSettings;
}

export const PatientDetailModal: React.FC<PatientDetailModalProps> = ({
  isOpen,
  onClose,
  record,
  settings,
}) => {
  if (!isOpen || !record) return null;

  const depts = Object.keys(record.departmentEpisodes || {});

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-lg shadow-xl max-w-xl w-full border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-50 text-blue-600 rounded">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">{record.patientName}</h3>
              <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                <span>MRN: {record.mrn || 'N/A'}</span>
                <span>•</span>
                <span>Visit ID: {record.visitId || 'N/A'}</span>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Package & Revenue Card */}
          <div className="bg-slate-900 text-white rounded-lg p-4 flex items-center justify-between shadow-xs border border-slate-800">
            <div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                Package
              </span>
              <div className="text-base font-bold text-white mt-0.5">{record.mappedPackageName}</div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                Excel Column: {record.rawPackageHeader}
              </div>
            </div>
            <div className="text-right">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                Gross Package Revenue
              </span>
              <div className="text-xl font-bold text-white">
                {settings?.currencySymbol || '₱'}
                {(record.packageRevenue || 0).toLocaleString()}
              </div>
            </div>
          </div>

          {/* Department Trigger & Revenue Breakdown */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-blue-600" />
                Triggered Department Episodes & Revenue
              </h4>
              <span className="text-xs font-bold text-slate-900">
                Total Episodes: <strong className="text-blue-600">{record.totalEpisodes || 0}</strong>
              </span>
            </div>

            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider text-[10px] border-b border-slate-200">
                    <th className="py-2 px-3">Department</th>
                    <th className="py-2 px-3 text-center">Episodes</th>
                    <th className="py-2 px-3 text-right">Configured Rate</th>
                    <th className="py-2 px-3 text-right">Calculated Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {depts.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-4 text-center text-slate-400">
                        No departments mapped for this package.
                      </td>
                    </tr>
                  ) : (
                    depts.map((dept) => {
                      const episodes = record.departmentEpisodes?.[dept] || 0;
                      const rate = record.departmentRates?.[dept] ?? 0;
                      const revenue = record.departmentRevenues?.[dept] ?? episodes * rate;

                      return (
                        <tr key={dept} className="hover:bg-slate-50/60">
                          <td className="py-2.5 px-3 font-semibold text-slate-900">
                            {dept}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span className="px-2 py-0.5 bg-blue-50 text-blue-700 font-bold rounded border border-blue-200">
                              {episodes}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-700">
                            {settings?.currencySymbol || '₱'}
                            {(rate || 0).toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-emerald-600">
                            {settings?.currencySymbol || '₱'}
                            {(revenue || 0).toLocaleString()}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                <tfoot className="bg-slate-50 border-t border-slate-200 font-bold text-slate-800">
                  <tr>
                    <td className="py-2 px-3 uppercase text-[10px]">Total</td>
                    <td className="py-2 px-3 text-center text-blue-700">
                      {record.totalEpisodes || 0}
                    </td>
                    <td className="py-2 px-3 text-right text-slate-400">—</td>
                    <td className="py-2 px-3 text-right text-emerald-700">
                      {settings?.currencySymbol || '₱'}
                      {(record.totalDepartmentRevenue || 0).toLocaleString()}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Patient Metadata Details */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Patient Encounter Metadata
            </h4>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 bg-slate-50 rounded border border-slate-200">
                <span className="text-slate-400 text-[10px] block uppercase font-medium">Station / Ward</span>
                <span className="font-semibold text-slate-800">{record.metadata?.station || '—'}</span>
              </div>

              <div className="p-2.5 bg-slate-50 rounded border border-slate-200">
                <span className="text-slate-400 text-[10px] block uppercase font-medium">Room / Bed No</span>
                <span className="font-semibold text-slate-800">{record.metadata?.roomNo || '—'}</span>
              </div>

              <div className="p-2.5 bg-slate-50 rounded border border-slate-200">
                <span className="text-slate-400 text-[10px] block uppercase font-medium">Classification</span>
                <span className="font-semibold text-slate-800">{record.metadata?.classification || '—'}</span>
              </div>

              <div className="p-2.5 bg-slate-50 rounded border border-slate-200">
                <span className="text-slate-400 text-[10px] block uppercase font-medium">Admission Date</span>
                <span className="font-semibold text-slate-800">{record.metadata?.admissionDate || '—'}</span>
              </div>

              <div className="p-2.5 bg-slate-50 rounded border border-slate-200">
                <span className="text-slate-400 text-[10px] block uppercase font-medium">Primary Care Provider</span>
                <span className="font-semibold text-slate-800">{record.metadata?.primaryCareprovider || '—'}</span>
              </div>

              <div className="p-2.5 bg-slate-50 rounded border border-slate-200">
                <span className="text-slate-400 text-[10px] block uppercase font-medium">Primary Department</span>
                <span className="font-semibold text-slate-800">{record.metadata?.primaryDepartment || '—'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold bg-slate-900 text-white rounded-md hover:bg-slate-800 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
