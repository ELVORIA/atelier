import type { PolicyKey } from '../types/store';

export type ActiveRoute = 'store' | 'checkout' | 'orders' | 'policies' | 'admin';
export type AdminTab = 'orders' | 'products' | 'legal' | 'compliance';

export interface ParsedRoute {
  route: ActiveRoute;
  policy?: PolicyKey;
  productId?: string;
  adminTab?: AdminTab;
}

const VALID_POLICIES: readonly PolicyKey[] = [
  'privacy',
  'terms',
  'payment_shipping',
  'return_refund',
  'complaints',
  'promotions',
];

const VALID_ADMIN_TABS: readonly AdminTab[] = [
  'orders',
  'products',
  'legal',
  'compliance',
];

function isPolicyKey(value: string): value is PolicyKey {
  return (VALID_POLICIES as readonly string[]).includes(value);
}

function isAdminTab(value: string): value is AdminTab {
  return (VALID_ADMIN_TABS as readonly string[]).includes(value);
}

export function parseHash(rawHash: string): ParsedRoute {
  const cleaned = rawHash.replace(/^#\/?/, '').split('?')[0].replace(/\/+$/, '');
  if (!cleaned || cleaned === 'store' || cleaned === 'collection') {
    return { route: 'store' };
  }

  const segments = cleaned.split('/').filter(Boolean);
  const head = segments[0]?.toLowerCase();

  if (head === 'product' && segments[1]) {
    try {
      return { route: 'store', productId: decodeURIComponent(segments[1]) };
    } catch {
      return { route: 'store', productId: segments[1] };
    }
  }

  if (head === 'checkout') {
    return { route: 'checkout' };
  }

  if (head === 'orders') {
    return { route: 'orders' };
  }

  if (head === 'policies' || head === 'policy') {
    const maybePolicy = segments[1]?.toLowerCase() ?? '';
    return {
      route: 'policies',
      policy: isPolicyKey(maybePolicy) ? maybePolicy : 'privacy',
    };
  }

  if (head === 'admin') {
    const maybeTab = segments[1]?.toLowerCase() ?? '';
    return {
      route: 'admin',
      adminTab: isAdminTab(maybeTab) ? maybeTab : 'orders',
    };
  }

  return { route: 'store' };
}

export function buildHash(target: ParsedRoute): string {
  switch (target.route) {
    case 'store':
      if (target.productId) {
        return `#/product/${encodeURIComponent(target.productId)}`;
      }
      return '#/';
    case 'checkout':
      return '#/checkout';
    case 'orders':
      return '#/orders';
    case 'policies':
      return `#/policies/${target.policy || 'privacy'}`;
    case 'admin':
      return target.adminTab && target.adminTab !== 'orders'
        ? `#/admin/${target.adminTab}`
        : '#/admin';
  }
}

export function navigateToHash(target: ParsedRoute): void {
  const nextHash = buildHash(target);
  if (window.location.hash !== nextHash) {
    window.location.hash = nextHash;
  }
}
