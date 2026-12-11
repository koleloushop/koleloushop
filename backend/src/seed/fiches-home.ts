import { Fiche, SHIP_NOTE, tri } from './fiches-types';

const CARE = tri('Entretien', 'Care', 'Cuidado');
const USE = tri('Conseils d’utilisation', 'How to use', 'Modo de empleo');
const SHIP = tri('Livraison et retours', 'Shipping and returns', 'Envío y devoluciones');

/** Maison, cuisine, accessoires, cadeaux. */
export const FICHES_HOME: Fiche[] = [
  {
    slug: 'stainless-steel-utensil-set-9-pcs',
    description: tri(
      'Un ensemble de 9 ustensiles de cuisine en inox, pensé pour équiper une cuisine de A à Z. Solides et faciles à nettoyer, ils accompagnent toutes vos préparations, de la poêle à la casserole.\n\nLe lave-vaisselle ne leur fait pas peur : une seconde de rinçage et ils sont prêts à resservir.',
      'A 9-piece stainless-steel kitchen utensil set made to equip your kitchen from start to finish. Sturdy and easy to clean, they handle every recipe, from skillet to saucepan.\n\nDishwasher safe: a quick rinse and they are ready to use again.',
      'Un juego de 9 utensilios de cocina de acero inoxidable pensado para equipar su cocina de principio a fin. Resistentes y fáciles de limpiar, acompañan todas sus recetas, de la sartén a la cacerola.\n\nAptos para lavavajillas: un enjuague rápido y vuelven a estar listos.',
    ),
    points: [
      tri('9 pièces en acier inoxydable', '9 stainless-steel pieces', '9 piezas de acero inoxidable'),
      tri('Compatible lave-vaisselle', 'Dishwasher safe', 'Apto para lavavajillas'),
      tri('Robustes et durables', 'Sturdy and long-lasting', 'Resistentes y duraderos'),
      tri('Faciles à nettoyer', 'Easy to clean', 'Fáciles de limpiar'),
      tri('Idéal pour équiper une cuisine', 'Great for equipping a kitchen', 'Ideal para equipar una cocina'),
    ],
    sections: [
      { title: CARE, body: tri('Lavables au lave-vaisselle ou à la main avec une éponge non abrasive. Séchez-les après lavage pour conserver leur éclat.', 'Wash in the dishwasher or by hand with a non-abrasive sponge. Dry after washing to keep them shiny.', 'Se pueden lavar en lavavajillas o a mano con una esponja no abrasiva. Séquelos tras el lavado para conservar su brillo.') },
      { title: SHIP, body: SHIP_NOTE },
    ],
    seoTitle: tri('Set de 9 ustensiles de cuisine en inox', 'Stainless Steel Utensil Set, 9 Pieces', 'Juego de 9 utensilios de cocina de acero inoxidable'),
    seoDescription: tri('Set de 9 ustensiles en acier inoxydable, solides et compatibles lave-vaisselle. L’essentiel pour équiper votre cuisine.', 'Set of 9 sturdy, dishwasher-safe stainless-steel utensils. The essentials to equip your kitchen.', 'Juego de 9 utensilios de acero inoxidable, resistentes y aptos para lavavajillas. Lo esencial para su cocina.'),
  },
  {
    slug: '19-piece-kitchen-set-with-knives',
    description: tri(
      'Un set cuisine complet de 19 pièces : ustensiles, couteaux, ciseaux et support de rangement réunis dans un seul achat. Tout ce qu’il faut pour cuisiner confortablement, que ce soit pour une première installation ou pour renouveler votre équipement.\n\nLe support garde l’ensemble à portée de main et le plan de travail bien rangé.',
      'A complete 19-piece kitchen set: utensils, knives, scissors and a holder gathered in one purchase. Everything you need to cook comfortably, whether you are setting up for the first time or refreshing your equipment.\n\nThe holder keeps everything within reach and your countertop tidy.',
      'Un set de cocina completo de 19 piezas: utensilios, cuchillos, tijeras y soporte reunidos en una sola compra. Todo lo necesario para cocinar con comodidad, ya sea para una primera instalación o para renovar su equipo.\n\nEl soporte mantiene todo a mano y la encimera ordenada.',
    ),
    points: [
      tri('19 pièces : ustensiles, couteaux, ciseaux', '19 pieces: utensils, knives, scissors', '19 piezas: utensilios, cuchillos, tijeras'),
      tri('Support de rangement inclus', 'Storage holder included', 'Soporte de almacenamiento incluido'),
      tri('Idéal pour une première installation', 'Ideal for setting up a new kitchen', 'Ideal para una primera instalación'),
      tri('Un seul achat pour tout équiper', 'One purchase to equip everything', 'Una sola compra para equipar todo'),
    ],
    sections: [
      { title: CARE, body: tri('Lavez les couteaux à la main et séchez-les immédiatement pour préserver le tranchant. Rangez-les dans leur support, hors de portée des enfants.', 'Hand-wash the knives and dry them right away to keep them sharp. Store them in the holder, out of children’s reach.', 'Lave los cuchillos a mano y séquelos de inmediato para conservar el filo. Guárdelos en el soporte, fuera del alcance de los niños.') },
      { title: SHIP, body: SHIP_NOTE },
    ],
    warning: tri('Contient des lames tranchantes : à manipuler avec précaution et à tenir hors de portée des enfants.', 'Contains sharp blades: handle with care and keep out of reach of children.', 'Contiene hojas afiladas: manipular con precaución y mantener fuera del alcance de los niños.'),
    seoTitle: tri('Set cuisine 19 pièces avec couteaux', '19-Piece Kitchen Set with Knives', 'Set de cocina de 19 piezas con cuchillos'),
    seoDescription: tri('Set cuisine de 19 pièces : ustensiles, couteaux, ciseaux et support de rangement, en un seul achat.', '19-piece kitchen set: utensils, knives, scissors and holder, in a single purchase.', 'Set de cocina de 19 piezas: utensilios, cuchillos, tijeras y soporte, en una sola compra.'),
  },
  {
    slug: 'pink-silicone-and-wood-utensils-12-pcs',
    description: tri(
      'Un set de 12 ustensiles en silicone rose et bois, aussi beaux que pratiques. Le silicone souple protège vos poêles et casseroles : ils ne rayent pas le revêtement, même antiadhésif.\n\nLes manches en bois apportent une prise en main chaleureuse et une touche déco que l’on a envie d’afficher sur le plan de travail.',
      'A set of 12 pink silicone and wood utensils, as beautiful as they are practical. The soft silicone protects your pans: it will not scratch the coating, even nonstick.\n\nThe wooden handles give a warm grip and a decorative touch you will want to leave on display.',
      'Un set de 12 utensilios de silicona rosa y madera, tan bonitos como prácticos. La silicona flexible protege sus sartenes y cacerolas: no raya el revestimiento, ni siquiera el antiadherente.\n\nLos mangos de madera ofrecen un agarre cálido y un toque decorativo que apetece dejar a la vista.',
    ),
    points: [
      tri('12 pièces en silicone rose et bois', '12 pieces in pink silicone and wood', '12 piezas de silicona rosa y madera'),
      tri('Ne raye pas les poêles', 'Will not scratch pans', 'No raya las sartenes'),
      tri('Manches en bois, prise en main agréable', 'Wooden handles, comfortable grip', 'Mangos de madera, agarre cómodo'),
      tri('Design moderne à exposer', 'Modern design worth displaying', 'Diseño moderno para lucir'),
    ],
    sections: [
      { title: CARE, body: tri('Lavez à la main pour préserver le bois : eau savonneuse tiède, séchage immédiat. Évitez le trempage prolongé et le lave-vaisselle pour les manches en bois.', 'Hand-wash to protect the wood: warm soapy water, dry immediately. Avoid long soaking and the dishwasher for the wooden handles.', 'Lave a mano para proteger la madera: agua tibia con jabón y secado inmediato. Evite el remojo prolongado y el lavavajillas para los mangos de madera.') },
      { title: SHIP, body: SHIP_NOTE },
    ],
    seoTitle: tri('Set de 12 ustensiles silicone rose et bois', 'Pink Silicone and Wood Utensils, 12 Pcs', 'Set de 12 utensilios de silicona rosa y madera'),
    seoDescription: tri('12 ustensiles en silicone rose et bois qui ne rayent pas vos poêles. Design moderne et prise en main agréable.', '12 pink silicone and wood utensils that will not scratch your pans. Modern design and comfortable grip.', '12 utensilios de silicona rosa y madera que no rayan sus sartenes. Diseño moderno y agarre cómodo.'),
  },
  {
    slug: 'nonstick-skillet-11-in',
    description: tri(
      'Une poêle antiadhésive de 28 cm (11 pouces) en aluminium, compatible induction. Le revêtement permet de cuisiner avec peu de matière grasse et de retourner les aliments sans qu’ils accrochent.\n\nPolyvalente, elle sert pour les œufs, les poissons, les légumes sautés ou les crêpes, au quotidien.',
      'An 11-inch (28 cm) aluminum nonstick skillet, induction compatible. The coating lets you cook with little fat and flip food without it sticking.\n\nVersatile, it works for eggs, fish, sautéed vegetables or pancakes, every day.',
      'Una sartén antiadherente de 28 cm (11 pulgadas) de aluminio, compatible con inducción. El revestimiento permite cocinar con poca grasa y dar la vuelta a los alimentos sin que se peguen.\n\nVersátil, sirve para huevos, pescado, verduras salteadas o crepes, a diario.',
    ),
    points: [
      tri('Diamètre 28 cm (11 pouces)', '11-inch (28 cm) diameter', 'Diámetro de 28 cm (11 pulgadas)'),
      tri('Compatible induction', 'Induction compatible', 'Compatible con inducción'),
      tri('Revêtement antiadhésif', 'Nonstick coating', 'Revestimiento antiadherente'),
      tri('Aluminium léger', 'Lightweight aluminum', 'Aluminio ligero'),
      tri('Cuisine avec peu de matière grasse', 'Cook with little fat', 'Cocine con poca grasa'),
    ],
    sections: [
      { title: USE, body: tri('Préchauffez à feu moyen avant de cuisiner et préférez des ustensiles en silicone ou en bois pour préserver le revêtement.', 'Preheat over medium heat before cooking and prefer silicone or wooden utensils to protect the coating.', 'Precaliente a fuego medio antes de cocinar y prefiera utensilios de silicona o madera para proteger el revestimiento.') },
      { title: CARE, body: tri('Laissez refroidir avant le nettoyage, puis lavez à la main avec une éponge douce. Évitez les éponges abrasives.', 'Let it cool before cleaning, then hand-wash with a soft sponge. Avoid abrasive pads.', 'Deje enfriar antes de limpiar y lave a mano con una esponja suave. Evite los estropajos abrasivos.') },
      { title: SHIP, body: SHIP_NOTE },
    ],
    seoTitle: tri('Poêle antiadhésive 28 cm induction', 'Nonstick Skillet 11 in, Induction', 'Sartén antiadherente 28 cm para inducción'),
    seoDescription: tri('Poêle antiadhésive de 28 cm en aluminium, compatible induction : cuisinez avec peu de matière grasse.', '11-inch aluminum nonstick skillet, induction compatible: cook with little fat.', 'Sartén antiadherente de 28 cm de aluminio, compatible con inducción: cocine con poca grasa.'),
  },
  {
    slug: 'insulated-bottle-1-l',
    description: tri(
      'Une bouteille isotherme d’un litre de la marque Tempera, qui garde vos boissons chaudes jusqu’à 24 heures et froides jusqu’à 30 heures. Café le matin, eau fraîche l’après-midi : votre boisson reste à la bonne température.\n\nSa grande capacité vous accompagne au bureau, en voyage, en randonnée ou à la salle de sport.',
      'A one-liter insulated bottle by Tempera that keeps drinks hot for up to 24 hours and cold for up to 30 hours. Coffee in the morning, cold water in the afternoon: your drink stays at the right temperature.\n\nIts large capacity goes with you to the office, on trips, hikes or to the gym.',
      'Una botella isotérmica de un litro de la marca Tempera que mantiene sus bebidas calientes hasta 24 horas y frías hasta 30 horas. Café por la mañana, agua fresca por la tarde: su bebida siempre a la temperatura ideal.\n\nSu gran capacidad le acompaña a la oficina, de viaje, de excursión o al gimnasio.',
    ),
    points: [
      tri('Chaud jusqu’à 24 h', 'Hot for up to 24 hours', 'Caliente hasta 24 horas'),
      tri('Froid jusqu’à 30 h', 'Cold for up to 30 hours', 'Frío hasta 30 horas'),
      tri('Grande capacité : 1 litre', 'Large 1-liter capacity', 'Gran capacidad: 1 litro'),
      tri('Marque Tempera', 'By Tempera', 'Marca Tempera'),
      tri('Idéale bureau, voyage et sport', 'Ideal for office, travel and sport', 'Ideal para oficina, viajes y deporte'),
    ],
    sections: [
      { title: CARE, body: tri('Lavez à la main à l’eau chaude savonneuse, rincez et laissez sécher ouverte. Pour de meilleures performances, préchauffez ou rafraîchissez la bouteille avant de la remplir.', 'Hand-wash with hot soapy water, rinse and let dry open. For best results, preheat or pre-chill the bottle before filling.', 'Lave a mano con agua caliente y jabón, aclare y deje secar abierta. Para mejores resultados, precaliente o enfríe la botella antes de llenarla.') },
      { title: SHIP, body: SHIP_NOTE },
    ],
    seoTitle: tri('Bouteille isotherme 1 L Tempera', 'Tempera Insulated Bottle 1 L', 'Botella isotérmica de 1 L Tempera'),
    seoDescription: tri('Bouteille isotherme 1 L Tempera : boissons chaudes 24 h, froides 30 h. Idéale bureau, voyage et sport.', 'Tempera 1 L insulated bottle: hot for 24 h, cold for 30 h. Ideal for office, travel and sport.', 'Botella isotérmica Tempera de 1 L: caliente 24 h, fría 30 h. Ideal para oficina, viajes y deporte.'),
  },
  {
    slug: 'microwave-oven-0-7-cu-ft',
    description: tri(
      'Un four à micro-ondes Kenwood de 20 litres (0,7 pi³) à cinq niveaux de puissance. Il réchauffe, décongèle et cuit en toute simplicité, avec des réglages clairs adaptés à l’usage quotidien.\n\nSon format compact trouve facilement sa place dans une cuisine, un studio ou un bureau.',
      'A Kenwood 20-liter (0.7 cu ft) microwave oven with five power levels. It reheats, defrosts and cooks with ease, with clear controls suited to everyday use.\n\nIts compact size fits easily in a kitchen, a studio or an office.',
      'Un horno microondas Kenwood de 20 litros (0,7 pies³) con cinco niveles de potencia. Calienta, descongela y cocina con facilidad, con controles claros para el uso diario.\n\nSu formato compacto encuentra sitio fácilmente en una cocina, un estudio o una oficina.',
    ),
    points: [
      tri('Capacité 20 L (0,7 pi³)', '20 L (0.7 cu ft) capacity', 'Capacidad de 20 L (0,7 pies³)'),
      tri('5 niveaux de puissance', '5 power levels', '5 niveles de potencia'),
      tri('Format compact', 'Compact size', 'Formato compacto'),
      tri('Marque Kenwood', 'By Kenwood', 'Marca Kenwood'),
      tri('Expédié avec un emballage renforcé', 'Shipped in reinforced packaging', 'Enviado con embalaje reforzado'),
    ],
    sections: [
      { title: USE, body: tri('Utilisez uniquement des contenants adaptés aux micro-ondes (verre, céramique). Ne faites jamais fonctionner l’appareil à vide et n’y placez aucun objet métallique.', 'Use only microwave-safe containers (glass, ceramic). Never run the appliance empty and never place metal objects inside.', 'Utilice solo recipientes aptos para microondas (vidrio, cerámica). No lo haga funcionar nunca en vacío ni introduzca objetos metálicos.') },
      { title: CARE, body: tri('Débranchez et laissez refroidir avant de nettoyer l’intérieur avec un chiffon humide et un peu de liquide vaisselle.', 'Unplug and let it cool before wiping the inside with a damp cloth and a little dish soap.', 'Desenchúfelo y deje que se enfríe antes de limpiar el interior con un paño húmedo y un poco de jabón lavavajillas.') },
      { title: SHIP, body: tri('Article fragile expédié dans un emballage renforcé. Vérifiez le colis à la réception et signalez tout dommage dans les 48 heures. Retours selon notre politique, produit non utilisé et dans son emballage d’origine.', 'Fragile item shipped in reinforced packaging. Please inspect the parcel on delivery and report any damage within 48 hours. Returns under our policy, unused and in original packaging.', 'Artículo frágil enviado con embalaje reforzado. Revise el paquete al recibirlo e informe de cualquier daño en 48 horas. Devoluciones según nuestra política, sin usar y en su embalaje original.') },
    ],
    seoTitle: tri('Micro-ondes Kenwood 20 L, 5 puissances', 'Kenwood Microwave Oven 0.7 cu ft', 'Microondas Kenwood de 20 L con 5 potencias'),
    seoDescription: tri('Micro-ondes Kenwood de 20 L (0,7 pi³) à 5 niveaux de puissance. Compact, simple et pratique au quotidien.', 'Kenwood 20 L (0.7 cu ft) microwave with 5 power levels. Compact, simple and practical every day.', 'Microondas Kenwood de 20 L (0,7 pies³) con 5 niveles de potencia. Compacto, sencillo y práctico a diario.'),
  },
  {
    slug: 'vanilla-scented-candle',
    description: tri(
      'Une bougie parfumée à la vanille, pour installer une ambiance douce et réconfortante chez vous. Sa combustion régulière peut durer jusqu’à 40 heures, de quoi accompagner de nombreuses soirées.\n\nElle se glisse dans un salon, une chambre ou une salle de bain, et fait aussi un joli cadeau.',
      'A vanilla-scented candle to create a soft, comforting atmosphere at home. Its even burn can last up to 40 hours, enough for many evenings.\n\nIt suits a living room, bedroom or bathroom, and makes a lovely gift too.',
      'Una vela perfumada de vainilla para crear un ambiente suave y reconfortante en casa. Su combustión uniforme puede durar hasta 40 horas, suficiente para muchas veladas.\n\nQueda bien en un salón, un dormitorio o un baño, y es también un bonito regalo.',
    ),
    points: [
      tri('Parfum vanille doux', 'Soft vanilla scent', 'Aroma suave de vainilla'),
      tri('Jusqu’à 40 h de combustion', 'Up to 40 hours burn time', 'Hasta 40 horas de combustión'),
      tri('Ambiance chaleureuse', 'Cosy atmosphere', 'Ambiente acogedor'),
      tri('Belle idée cadeau', 'A lovely gift idea', 'Un bonito regalo'),
    ],
    sections: [
      { title: USE, body: tri('À la première utilisation, laissez la cire fondre sur toute la surface (environ 2 à 3 heures) pour éviter le tunnel. Coupez la mèche à 5 mm avant chaque allumage et ne dépassez pas 4 heures consécutives.', 'On first burn, let the wax melt across the entire surface (about 2–3 hours) to avoid tunneling. Trim the wick to 5 mm before each lighting and do not burn more than 4 hours at a time.', 'En el primer uso, deje que la cera se derrita por toda la superficie (unas 2 a 3 horas) para evitar el túnel. Recorte la mecha a 5 mm antes de cada encendido y no la deje encendida más de 4 horas seguidas.') },
    ],
    warning: tri('Ne laissez jamais une bougie allumée sans surveillance. Tenez-la hors de portée des enfants et des animaux, sur une surface stable et résistante à la chaleur, à l’écart de tout objet inflammable.', 'Never leave a burning candle unattended. Keep it out of reach of children and pets, on a stable heat-resistant surface, away from flammable objects.', 'Nunca deje una vela encendida sin vigilancia. Manténgala fuera del alcance de niños y mascotas, sobre una superficie estable y resistente al calor, lejos de objetos inflamables.'),
    seoTitle: tri('Bougie parfumée vanille — 40 h', 'Vanilla Scented Candle, 40 Hours', 'Vela perfumada de vainilla — 40 horas'),
    seoDescription: tri('Bougie parfumée à la vanille, jusqu’à 40 heures de combustion. Ambiance douce et belle idée cadeau.', 'Vanilla scented candle with up to 40 hours of burn time. Soft atmosphere and a lovely gift idea.', 'Vela perfumada de vainilla con hasta 40 horas de combustión. Ambiente suave y bonito regalo.'),
  },
  {
    slug: 'wax-print-tote-bag',
    description: tri(
      'Un sac cabas en tissu wax aux motifs colorés, qui allie style et praticité. Spacieux, il accompagne vos courses, vos journées de travail ou vos escapades de week-end.\n\nChaque sac affiche une vraie personnalité : les motifs peuvent légèrement varier d’un modèle à l’autre, ce qui rend chaque pièce unique.',
      'A tote bag in colorful wax-print fabric that blends style and practicality. Roomy, it goes with you for errands, workdays or weekend getaways.\n\nEach bag has real personality: patterns may vary slightly from one piece to another, making each one unique.',
      'Un bolso tote de tela wax con estampados coloridos que combina estilo y practicidad. Espacioso, le acompaña en las compras, en la jornada laboral o en escapadas de fin de semana.\n\nCada bolso tiene personalidad propia: los estampados pueden variar ligeramente de una pieza a otra, lo que hace único a cada uno.',
    ),
    points: [
      tri('Tissu wax aux motifs colorés', 'Colorful wax-print fabric', 'Tela wax de estampados coloridos'),
      tri('Spacieux et pratique', 'Roomy and practical', 'Espacioso y práctico'),
      tri('Chaque pièce est unique', 'Every piece is unique', 'Cada pieza es única'),
      tri('Réutilisable : un geste pour la planète', 'Reusable: kinder to the planet', 'Reutilizable: un gesto por el planeta'),
    ],
    sections: [
      { title: CARE, body: tri('Lavage à la main à l’eau froide, séchage à l’ombre. Évitez l’eau de Javel et le sèche-linge pour préserver les couleurs.', 'Hand-wash in cold water, dry in the shade. Avoid bleach and tumble drying to keep the colors bright.', 'Lave a mano con agua fría y seque a la sombra. Evite la lejía y la secadora para conservar los colores.') },
      { title: SHIP, body: SHIP_NOTE },
    ],
    seoTitle: tri('Sac cabas en tissu wax', 'Wax Print Tote Bag', 'Bolso tote de tela wax'),
    seoDescription: tri('Sac cabas en tissu wax aux motifs colorés : spacieux, réutilisable et unique. Style et praticité au quotidien.', 'Colorful wax-print tote bag: roomy, reusable and unique. Style and practicality every day.', 'Bolso tote de tela wax de estampados coloridos: espacioso, reutilizable y único. Estilo y practicidad a diario.'),
  },
  {
    slug: 'self-care-gift-set',
    description: tri(
      'Un coffret bien-être pour prendre soin de soi ou de quelqu’un que l’on aime. Il réunit une sélection de soins dans une présentation prête à offrir, sans emballage supplémentaire à prévoir.\n\nUn cadeau idéal pour une fête des mères, un anniversaire, un remerciement ou un moment de détente.',
      'A wellness set to treat yourself or someone you love. It brings together a selection of care products in gift-ready presentation, with no extra wrapping needed.\n\nA great present for Mother’s Day, a birthday, a thank-you or a moment of relaxation.',
      'Un estuche de bienestar para mimarse o mimar a alguien querido. Reúne una selección de cuidados en una presentación lista para regalar, sin necesidad de envoltorio adicional.\n\nUn regalo ideal para el Día de la Madre, un cumpleaños, un agradecimiento o un momento de relax.',
    ),
    points: [
      tri('Coffret prêt à offrir', 'Gift-ready set', 'Estuche listo para regalar'),
      tri('Sélection de soins bien-être', 'Selection of wellness products', 'Selección de productos de bienestar'),
      tri('Aucun emballage à prévoir', 'No extra wrapping needed', 'Sin necesidad de envoltorio'),
      tri('Pour toutes les occasions', 'For every occasion', 'Para cada ocasión'),
    ],
    sections: [
      { title: tri('Contenu du coffret', 'What’s in the set', 'Contenido del estuche'), body: tri('Le détail exact des produits (références et contenances) figure sur l’emballage du coffret.', 'The exact list of items (products and sizes) is printed on the set’s packaging.', 'El detalle exacto de los productos (referencias y tamaños) figura en el embalaje del estuche.') },
      { title: SHIP, body: SHIP_NOTE },
    ],
    seoTitle: tri('Coffret bien-être — idée cadeau', 'Self-Care Gift Set — Gift Idea', 'Estuche de bienestar — idea de regalo'),
    seoDescription: tri('Coffret bien-être prêt à offrir : une sélection de soins pour se faire plaisir ou faire plaisir.', 'Gift-ready self-care set: a selection of wellness products to treat yourself or someone you love.', 'Estuche de bienestar listo para regalar: una selección de cuidados para mimarse o mimar a alguien.'),
  },
];
