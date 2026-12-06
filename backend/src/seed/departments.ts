/** Rayons de depart (cahier des charges, section 7). Chaque ligne : francais | anglais | espagnol. */
export const DEPARTMENTS: { icon: string; color: string; name: string; children: string[] }[] = [
  { icon: 'sparkles', color: '#F8ECEE', name: 'Beauté et soins|Beauty & Care|Belleza y cuidado', children: ['Visage|Face|Rostro', 'Corps|Body|Cuerpo', 'Cheveux|Hair|Cabello', 'Maquillage|Makeup|Maquillaje', 'Parfums|Fragrances|Perfumes', 'Ongles|Nails|Uñas', 'Homme|Men|Hombre'] },
  { icon: 'pot', color: '#FBF1E4', name: 'Cuisine|Kitchen|Cocina', children: ['Casseroles et poêles|Pots & Pans|Ollas y sartenes', 'Couteaux|Knives|Cuchillos', 'Pâtisserie|Baking|Repostería', 'Vaisselle|Tableware|Vajilla', 'Rangement cuisine|Kitchen Storage|Almacenaje de cocina'] },
  { icon: 'plug', color: '#EAF1F6', name: 'Électroménager|Appliances|Electrodomésticos', children: ['Mixeurs|Blenders|Licuadoras', 'Cafetières|Coffee Makers|Cafeteras', 'Friteuses à air|Air Fryers|Freidoras de aire', 'Fers à repasser|Irons|Planchas', 'Aspirateurs|Vacuums|Aspiradoras', 'Appareils coiffants|Hair Styling Tools|Aparatos de peinado'] },
  { icon: 'home', color: '#EEF3EA', name: 'Maison et déco|Home & Decor|Hogar y decoración', children: ['Linge de maison|Linens|Ropa de hogar', 'Décoration|Decor|Decoración', 'Organisation|Organization|Organización', 'Entretien|Cleaning|Limpieza'] },
  { icon: 'bag', color: '#F3EDF7', name: 'Mode et accessoires|Fashion & Accessories|Moda y accesorios', children: ['Sacs|Bags|Bolsos', 'Bijoux|Jewelry|Joyas', 'Textiles|Apparel|Textiles'] },
  { icon: 'baby', color: '#EAF6F4', name: 'Bébé et enfant|Baby & Kids|Bebé y niños', children: ['Soins bébé|Baby Care|Cuidado del bebé', 'Repas|Feeding|Alimentación', 'Éveil|Learning & Play|Estimulación'] },
  { icon: 'gift', color: '#FDEEF0', name: 'Cadeaux et saisons|Gifts & Seasons|Regalos y temporadas', children: ['Coffrets|Gift Sets|Estuches', 'Fêtes|Holidays|Fiestas', 'Idées cartes cadeaux|Gift Card Ideas|Tarjetas regalo'] },
  { icon: 'tag', color: '#FFF4D9', name: 'Bazar et bons plans|Deals & Finds|Ofertas y variedades', children: ['Petits prix|Low Prices|Precios bajos', 'Lots|Bundles|Lotes', 'Déstockage|Clearance|Liquidación'] },
];

export const COLLECTIONS: { key: string; type: 'MANUAL' | 'AUTOMATIC'; rules: object; color: string; showOnHome: boolean; name: string }[] = [
  { key: 'new', type: 'AUTOMATIC', rules: { newerThanDays: 30 }, color: '#531B24', showOnHome: true, name: 'Nouveautés|New Arrivals|Novedades' },
  { key: 'under-10', type: 'AUTOMATIC', rules: { priceUnderCents: 1000 }, color: '#8A6420', showOnHome: true, name: 'Moins de 10 $|Under $10|Menos de $10' },
  { key: 'african-corner', type: 'MANUAL', rules: {}, color: '#7A4A12', showOnHome: true, name: 'Coin africain|African Corner|Rincón africano' },
  { key: 'latino-corner', type: 'MANUAL', rules: {}, color: '#0F5C63', showOnHome: true, name: 'Coin latino|Latino Corner|Rincón latino' },
];
