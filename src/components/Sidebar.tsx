import React from 'react';
import {
  LayoutDashboard,
  Layers,
  Users,
  CheckCircle2,
  Upload,
  Settings,
  FileJson,
  Trash2,
  Download,
  Activity,
  Menu,
  X,
  Building2,
} from 'lucide-react';
import { ActiveTab } from '../types';

interface SidebarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  hasImportedData: boolean;
  validationIssueCount: number;
  onOpenImportExport: () => void;
  onOpenClearData: () => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  hasImportedData,
  validationIssueCount,
  onOpenImportExport,
  onOpenClearData,
  isOpenMobile,
  onCloseMobile,
}) => {
  const navItems = [
    {
      id: 'dashboard' as ActiveTab,
      label: 'Dashboard',
      icon: LayoutDashboard,
    },
    {
      id: 'revenue-dept' as ActiveTab,
      label: 'Revenue Per Dept',
      icon: Building2,
    },
    {
      id: 'patients' as ActiveTab,
      label: 'Patient Summary',
      icon: Users,
    },
    {
      id: 'validation' as ActiveTab,
      label: 'Validation & Health',
      icon: CheckCircle2,
      badge: validationIssueCount > 0 ? validationIssueCount : undefined,
    },
    {
      id: 'packages' as ActiveTab,
      label: 'Package Config',
      icon: Layers,
    },
    {
      id: 'upload' as ActiveTab,
      label: 'Upload & Headers',
      icon: Upload,
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-40 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`w-64 bg-slate-900 flex flex-col shrink-0 fixed lg:static inset-y-0 left-0 z-50 transform transition-transform duration-200 ease-in-out ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-6">
          {/* Logo / Brand Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3 text-white">
              <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center font-bold text-lg text-white shadow-xs">
                H
              </div>
              <div className="flex flex-col">
                <span className="font-semibold tracking-tight text-lg text-white leading-tight">
                  Hospital Reporting
                </span>
                <span className="text-[10px] text-slate-400 font-medium">Revenue & Episodes</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-md hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onTabChange(item.id);
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md cursor-pointer transition-colors text-sm font-medium ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-5 h-5 ${isActive ? 'opacity-90' : 'opacity-60'}`} />
                    <span>{item.label}</span>
                  </div>

                  {item.badge !== undefined && (
                    <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-amber-400 text-slate-900">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer Actions */}
        <div className="mt-auto p-4 border-t border-slate-800 space-y-1">
          <button
            type="button"
            onClick={() => {
              onOpenImportExport();
              onCloseMobile();
            }}
            className="w-full flex items-center gap-3 px-3 py-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-md cursor-pointer transition-colors text-sm font-medium"
          >
            <FileJson className="w-5 h-5 opacity-60" />
            <span>Config Backup / JSON</span>
          </button>

          {hasImportedData && (
            <button
              type="button"
              onClick={() => {
                onOpenClearData();
                onCloseMobile();
              }}
              className="w-full flex items-center gap-3 px-3 py-2 text-slate-400 hover:text-red-300 hover:bg-red-950/40 rounded-md cursor-pointer transition-colors text-sm font-medium"
            >
              <Trash2 className="w-5 h-5 opacity-60" />
              <span>Clear Imported Data</span>
            </button>
          )}

          <div className="pt-2 px-3 text-[11px] text-slate-500 flex items-center justify-between">
            <span>HDMS v2.4</span>
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              Ready
            </span>
          </div>
        </div>
      </aside>
    </>
  );
};
