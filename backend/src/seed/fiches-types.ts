/** Fiche produit complète : textes dans les 3 langues [français, anglais, espagnol]. */
export type Tri = [string, string, string];

export interface FicheSection { title: Tri; body: Tri }

export interface Fiche {
  /** Adresse (slug) anglaise du produit dans la boutique */
  slug: string;
  /** Description principale : paragraphes séparés par une ligne vide ; « - » en début de ligne = puce */
  description: Tri;
  /** « À propos de cet article » : 4 à 6 puces courtes */
  points: Tri[];
  /** Sections dépliables (utilisation, entretien, précautions…) */
  sections: FicheSection[];
  /** Précautions d'emploi : affichées dans une section « Précautions » (pas dans le champ Prop 65) */
  warning?: Tri;
  /** Guide des quantites / tailles : tableau « style × longueur » avec calculateur sur la fiche */
  guide?: { title: Tri; cols: string[]; rows: { label: Tri; cells: string[] }[]; note: Tri };
  seoTitle: Tri;
  seoDescription: Tri;
}

export const tri = (fr: string, en: string, es: string): Tri => [fr, en, es];

/** Avertissements réutilisables */
export const WARN_COSMETIC: Tri = [
  'Usage externe uniquement. Évitez le contact avec les yeux ; en cas de contact, rincez abondamment à l’eau claire. Faites un essai sur une petite zone avant la première utilisation et arrêtez en cas d’irritation.',
  'For external use only. Avoid contact with eyes; if contact occurs, rinse thoroughly with clean water. Test on a small area before first use and stop if irritation occurs.',
  'Solo para uso externo. Evite el contacto con los ojos; si ocurre, enjuague abundantemente con agua limpia. Pruebe en una zona pequeña antes del primer uso y suspenda si hay irritación.',
];

export const SHIP_NOTE: Tri = [
  'Expédié depuis nos entrepôts aux États-Unis. Retours acceptés selon notre politique de retours : le produit doit être dans son état d’origine.',
  'Shipped from our US warehouses. Returns accepted under our returns policy: the item must be in its original condition.',
  'Enviado desde nuestros almacenes en EE. UU. Devoluciones según nuestra política: el artículo debe estar en su estado original.',
];
