type AdminUser = { role?: string; permissions?: string[] } | null | undefined;

export function hasAdminPermission(user: AdminUser, permission: string) {
  if (!user) return false;
  if (user.role === 'admin' || user.permissions?.includes('*')) return true;
  if (user.permissions?.includes(permission)) return true;
  // Preserve existing product editors while allowing products-only employees.
  return permission === 'MANAGE_PRODUCTS' && !!user.permissions?.includes('MANAGE_SETTINGS');
}

export function adminLandingPath(user: AdminUser) {
  const pages = [
    ['VIEW_ANALYTICS', 'analytics'],
    ['MANAGE_PRODUCTS', 'pricing'],
    ['MANAGE_CONTACTS', 'contacts'],
    ['MANAGE_BLOGS', 'blogs'],
    ['MANAGE_REVIEWS', 'reviews'],
    ['MANAGE_FAQS', 'faqs'],
    ['MANAGE_PORTFOLIO', 'portfolio'],
    ['MANAGE_BANNERS', 'banners'],
    ['MANAGE_VERIFICATIONS', 'verification'],
    ['MANAGE_SETTINGS', 'settings'],
    ['MANAGE_USERS', 'employees'],
  ];
  const page = pages.find(([permission]) => hasAdminPermission(user, permission));
  return page ? `/trt-secure-panel-2026/${page[1]}` : null;
}

export function adminPermissionForPath(path: string): string | null {
  const pages: Array<[string, string]> = [
    ['analytics', 'VIEW_ANALYTICS'],
    ['contacts', 'MANAGE_CONTACTS'],
    ['blogs', 'MANAGE_BLOGS'],
    ['reviews', 'MANAGE_REVIEWS'],
    ['faqs', 'MANAGE_FAQS'],
    ['portfolio', 'MANAGE_PORTFOLIO'],
    ['banners', 'MANAGE_BANNERS'],
    ['verification', 'MANAGE_VERIFICATIONS'],
    ['policy-terms', 'MANAGE_SETTINGS'],
    ['services', 'MANAGE_SETTINGS'],
    ['service-areas', 'MANAGE_SETTINGS'],
    ['pricing', 'MANAGE_PRODUCTS'],
    ['settings', 'MANAGE_SETTINGS'],
    ['employees', 'MANAGE_USERS'],
  ];
  const base = '/trt-secure-panel-2026/';
  if (!path.startsWith(base)) return null;
  const route = path.slice(base.length).split('/')[0];
  return pages.find(([page]) => page === route)?.[1] || null;
}
