function normalizeDigits(value: string): string {
  return value.replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) - (digit <= '٩' ? 0x660 : 0x6f0)));
}

/** Use the existing database ID, independent of a product's name or URL slug. */
export function productReference(value: unknown): string {
  if (typeof value !== 'number' && typeof value !== 'string') return '';
  const id = normalizeDigits(String(value).trim()).replace(/^db-/i, '').replace(/^0+/, '');
  return /^[1-9]\d*$/.test(id) ? id : '';
}

export function matchesProductSearch(id: unknown, query: string, fields: unknown[]): boolean {
  const search = normalizeDigits(query).trim().toLowerCase();
  if (!search) return true;
  const referenceQuery = /^(?:#|db-|id\s*:?\s*)\s*(\d+)$/.exec(search);
  if (referenceQuery) {
    const reference = productReference(referenceQuery[1]);
    return Boolean(reference) && productReference(id) === reference;
  }
  const numericReference = /^\d+$/.test(search) ? productReference(search) : '';
  if (numericReference && productReference(id) === numericReference) return true;
  return fields.some(value => typeof value === 'string' && normalizeDigits(value).toLowerCase().includes(search));
}
