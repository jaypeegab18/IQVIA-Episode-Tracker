import { ConfiguredPackage, PackageDepartmentConfig, PackageDeptValidationDetail } from '../types';

/**
 * Returns the effective package selling price for a configured package.
 * Prefers explicitly set packagePrice, then defaultPrice, then fallback to sum of active department rates.
 */
export function getPackagePrice(pkg: ConfiguredPackage): number {
  if (!pkg) return 0;
  if (typeof pkg.packagePrice === 'number' && pkg.packagePrice >= 0) {
    return pkg.packagePrice;
  }
  if (typeof pkg.defaultPrice === 'number' && pkg.defaultPrice >= 0) {
    return pkg.defaultPrice;
  }
  const deptConfigs = getPackageDepartmentConfigs(pkg);
  return deptConfigs
    .filter((d) => d.isActive)
    .reduce((acc, d) => acc + (d.episodesPerPatient || 1) * (d.revenueAmount || 0), 0);
}

/**
 * Normalizes and extracts the structured department configs for a package.
 * Seamlessly backwards compatible with legacy departmentMappings, episodeMultiplier, and departmentRevenueConfig.
 */
export function getPackageDepartmentConfigs(pkg: ConfiguredPackage): PackageDepartmentConfig[] {
  if (!pkg) return [];
  if (pkg.departmentConfigs && Array.isArray(pkg.departmentConfigs) && pkg.departmentConfigs.length > 0) {
    return pkg.departmentConfigs
      .filter((cfg) => cfg && typeof cfg === 'object')
      .map((cfg) => ({
        department: String(cfg.department || '').trim(),
        episodesPerPatient: typeof cfg.episodesPerPatient === 'number' && cfg.episodesPerPatient >= 0 ? cfg.episodesPerPatient : 1,
        revenueAmount: typeof cfg.revenueAmount === 'number' && cfg.revenueAmount >= 0 ? cfg.revenueAmount : 0,
        isActive: cfg.isActive !== undefined ? Boolean(cfg.isActive) : true,
      }))
      .filter((cfg) => cfg.department.length > 0);
  }

  // Fallback / migration from legacy fields
  const depts = Array.isArray(pkg.departmentMappings) ? pkg.departmentMappings : [];
  return depts
    .filter((deptName) => deptName !== null && deptName !== undefined)
    .map((deptName) => {
      const trimmed = String(deptName).trim();
      const multiplier = pkg.episodeMultiplier?.[trimmed] ?? 1;
      const amount = pkg.departmentRevenueConfig?.[trimmed] ?? 0;
      return {
        department: trimmed,
        episodesPerPatient: typeof multiplier === 'number' && multiplier >= 0 ? multiplier : 1,
        revenueAmount: typeof amount === 'number' && amount >= 0 ? amount : 0,
        isActive: true,
      };
    })
    .filter((cfg) => cfg.department.length > 0);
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

  const cleanConfigs = (departmentConfigs || [])
    .filter((cfg) => cfg && typeof cfg === 'object')
    .map((cfg) => {
      const dept = String(cfg.department || '').trim();
      const episodes = typeof cfg.episodesPerPatient === 'number' && cfg.episodesPerPatient >= 0 ? cfg.episodesPerPatient : 1;
      const revenue = typeof cfg.revenueAmount === 'number' && cfg.revenueAmount >= 0 ? cfg.revenueAmount : 0;
      const isActive = cfg.isActive !== undefined ? Boolean(cfg.isActive) : true;

      if (isActive && dept.length > 0) {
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
    })
    .filter((cfg) => cfg.department.length > 0);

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
  if (!pkg) {
    return {
      isValid: false,
      activeCount: 0,
      totalCount: 0,
      missingRevenueDepts: [],
      details: [],
      summaryMessage: 'No package specified.',
    };
  }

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
