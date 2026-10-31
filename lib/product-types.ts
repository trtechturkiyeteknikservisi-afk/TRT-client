export type ProductType = 'cihaz' | 'yedek_parca' | 'aksesuar';

export function isProductType(value: unknown): value is ProductType {
  return value === 'cihaz' || value === 'yedek_parca' || value === 'aksesuar';
}

/** Historical non-product records are retained for the admin, never sold as products. */
export function isStorefrontProduct(item: { item_type?: unknown }): boolean {
  const type = typeof item.item_type === 'string' ? item.item_type.trim().toLowerCase() : '';
  return !['servis', 'service', 'repair', 'maintenance'].includes(type);
}
