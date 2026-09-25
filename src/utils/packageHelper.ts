import { ConfiguredPackage, PackageDepartmentConfig, PackageDeptValidationDetail } from '../types';

/**
 * Normalizes and extracts the structured department configs for a package.
 * Seamlessly backwards compatible with legacy departmentMappings, episodeMultiplier, and departmentRevenueConfig.
 */
export function getPackageDepartmentConfigs(pkg: ConfiguredPackage): PackageDepartmentConfig[] {
  if (!pkg) return [];
  if (pkg.departmentConfigs && Array.isArray(pkg.departmentConfigs) && pkg.departmentConfigs.length > 0) {
    return pkg.departmentConfigs.map((cfg) => ({
      department: cfg.department.trim(),
      episodesPerPatient: typeof cfg.episodesPerPatient === 'number' && cfg.episodesPerPatient >= 0 ? cfg.episodesPerPatient : 1,
      revenueAmount: typeof cfg.revenueAmount === 'number' && cfg.revenueAmount >= 0 ? cfg.revenueAmount : 0,
      isActive: cfg.isActive !== undefined ? Boolean(cfg.isActive) : true,
    }));
  }

  // Fallback / migration from legacy fields
  const depts = pkg.departmentMappings || [];
  return depts.map((deptName) => {
    const trimmed = deptName.trim();
    const multiplier = pkg.episodeMultiplier?.[trimmed] ?? 1;
    const amount = pkg.departmentRevenueConfig?.[trimmed] ?? 0;
    return {
      department: trimmed,
      episodesPerPatient: multiplier,
      revenueAmount: amount,
      isActive: true,
    };
  });
}

/**
 * Syncs the structured department configs back to legacy properties (departmentMappings, episodeMultiplier, departmentRevenueConfig)
 * to maintain 100% interoperability across the app.
 */
export function syncPackageDepartmentConfigs(
  departmentConfigs: PackageDepartmentConfig[]
): {
  departmentConfigs: PackageDepartmentConfig[];
  departmentMappings: string[];
  episodeMultiplier: Record<string, number>;
  departmentRevenueConfig: Record<string, number>;
} {
  const departmentMappings: string[] = [];
  const episodeMultiplier: Record<string, number> = {};
  const departmentRevenueConfig: Record<string, number> = {};

  const cleanConfigs = departmentConfigs.map((cfg) => {
    const dept = cfg.department.trim();
    const episodes = typeof cfg.episodesPerPatient === 'number' && cfg.episodesPerPatient >= 0 ? cfg.episodesPerPatient : 1;
    const revenue = typeof cfg.revenueAmount === 'number' && cfg.revenueAmount >= 0 ? cfg.revenueAmount : 0;
    const isActive = cfg.isActive !== undefined ? Boolean(cfg.isActive) : true;

    if (isActive) {
      departmentMappings.push(dept);
      episodeMultiplier[dept] = episodes;
      departmentRevenueConfig[dept] = revenue;
    }

    return {
      department: dept,
      episodesPerPatient: episodes,
      revenueAmount: revenue,
      isActive,
    };
  });

  return {
    departmentConfigs: cleanConfigs,
    departmentMappings,
    episodeMultiplier,
    departmentRevenueConfig,
  };
}

/**
 * Validates the department configuration of a package.
 * Checks episode rules, revenue amount rates, and active statuses.
 */
export function validateDepartmentConfigs(pkg: ConfiguredPackage): {
  isValid: boolean;
  activeCount: number;
  totalCount: number;
  missingRevenueDepts: string[];
  details: PackageDeptValidationDetail[];
  summaryMessage: string;
} {
  const configs = getPackageDepartmentConfigs(pkg);
  const activeConfigs = configs.filter((c) => c.isActive);
  const missingRevenueDepts: string[] = [];

  const details: PackageDeptValidationDetail[] = configs.map((cfg) => {
    const hasEpisodeRule = typeof cfg.episodesPerPatient === 'number' && cfg.episodesPerPatient > 0;
    const hasRevenueAmount = typeof cfg.revenueAmount === 'number' && cfg.revenueAmount > 0;

    let status: 'valid' | 'warning' | 'error' = 'valid';
    let message: string | undefined;

    if (!cfg.isActive) {
      status = 'warning';
      message = 'Department is inactive (will not trigger episodes)';
    } else if (!hasRevenueAmount) {
      status = 'warning';
      message = 'Revenue rate is missing or ₱0';
      missingRevenueDepts.push(cfg.department);
    } else if (!hasEpisodeRule) {
      status = 'error';
      message = 'Episode rule missing or 0';
    }

    return {
      department: cfg.department,
      episodesPerPatient: cfg.episodesPerPatient,
      revenueAmount: cfg.revenueAmount,
      isActive: cfg.isActive,
      hasEpisodeRule,
      hasRevenueAmount,
      status,
      message,
    };
  });

  const hasMissingRate = missingRevenueDepts.length > 0;
  const hasNoActiveDepts = activeConfigs.length === 0;

  let summaryMessage = 'All departments fully configured with episode triggers & revenue rates.';
  if (hasNoActiveDepts) {
    summaryMessage = 'No active departments configured. Package will trigger 0 episodes.';
  } else if (hasMissingRate) {
    summaryMessage = `${missingRevenueDepts.length} active department(s) missing revenue amount rate (${missingRevenueDepts.join(', ')}).`;
  }

  return {
    isValid: !hasNoActiveDepts && !hasMissingRate,
    activeCount: activeConfigs.length,
    totalCount: configs.length,
    missingRevenueDepts,
    details,
    summaryMessage,
  };
}
