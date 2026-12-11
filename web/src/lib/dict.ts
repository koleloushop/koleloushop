import { SHOP } from './dict-shop';
import { ACCOUNT } from './dict-account';
import { ADMIN } from './dict-admin';
import { ADMIN_CATALOG } from './dict-admin-catalog';
import { ADMIN_OPS } from './dict-admin-ops';
import { HELP } from './dict-help';
import { EXTRAS } from './dict-extras';

/** Dictionnaire local : [anglais, français, espagnol]. Le backend est prioritaire (voir translate.ts). */
export const DICT: Record<string, [string, string, string]> = { ...SHOP, ...ACCOUNT, ...ADMIN, ...ADMIN_CATALOG, ...ADMIN_OPS, ...HELP, ...EXTRAS };
