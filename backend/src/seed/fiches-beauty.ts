import { Fiche, WARN_COSMETIC, tri } from './fiches-types';

const HOW = tri('Conseils d’utilisation', 'How to use', 'Modo de empleo');
const GOOD = tri('Pour qui ?', 'Who is it for?', '¿Para quién es?');

/** Beauté : visage, corps, parfum, cheveux, mèches. */
export const FICHES_BEAUTY: Fiche[] = [
  {
    slug: 'moisturizing-face-cream',
    description: tri(
      'Une crème de jour et de nuit à la texture fondante, qui pénètre en quelques secondes sans laisser de film gras. Elle apporte à la peau le confort dont elle a besoin et un éclat naturel, du matin jusqu’au soir.\n\nSimple à intégrer dans votre routine : appliquée sous le maquillage, elle lisse le teint ; le soir, elle devient un soin de nuit réconfortant.',
      'A day and night cream with a melting texture that absorbs in seconds without leaving a greasy film. It gives skin the comfort it needs and a natural glow, from morning to night.\n\nEasy to fit into your routine: worn under makeup it smooths the complexion; at night it becomes a comforting overnight treatment.',
      'Una crema de día y de noche de textura fundente que se absorbe en segundos sin dejar película grasa. Aporta a la piel el confort que necesita y un brillo natural, de la mañana a la noche.\n\nFácil de integrar en su rutina: bajo el maquillaje unifica el tono; por la noche se convierte en un tratamiento reconfortante.',
    ),
    points: [
      tri('Hydratation confortable jusqu’à 24 h', 'Comfortable hydration for up to 24 hours', 'Hidratación confortable hasta 24 horas'),
      tri('Texture fondante, absorption rapide, non grasse', 'Melting texture, fast-absorbing, non-greasy', 'Textura fundente, de rápida absorción, no grasa'),
      tri('Se porte seule ou sous le maquillage', 'Wear alone or under makeup', 'Se usa sola o bajo el maquillaje'),
      tri('Convient à tous les types de peau', 'Suitable for all skin types', 'Apta para todo tipo de piel'),
      tri('Utilisable matin et soir', 'Use morning and night', 'Para usar por la mañana y por la noche'),
    ],
    sections: [
      { title: HOW, body: tri('Appliquez une petite quantité sur un visage propre et sec, en lissant du centre vers l’extérieur. Insistez sur le cou et le décolleté.\n\nMatin et soir. Le matin, laissez poser une minute avant le maquillage.', 'Apply a small amount to clean, dry skin, smoothing from the centre outwards. Include the neck and décolleté.\n\nMorning and night. In the morning, wait a minute before makeup.', 'Aplique una pequeña cantidad sobre el rostro limpio y seco, extendiendo del centro hacia fuera. Incluya cuello y escote.\n\nMañana y noche. Por la mañana, espere un minuto antes del maquillaje.') },
      { title: GOOD, body: tri('Toutes les peaux, y compris celles qui tirent en fin de journée. En cas de peau très sensible, faites d’abord un essai sur une petite zone.', 'All skin types, including skin that feels tight by the end of the day. If your skin is very sensitive, patch-test first.', 'Todas las pieles, incluso las que se sienten tirantes al final del día. Si su piel es muy sensible, haga antes una prueba en una zona pequeña.') },
    ],
    warning: WARN_COSMETIC,
    seoTitle: tri('Crème hydratante visage jour et nuit', 'Moisturizing Face Cream for Day and Night', 'Crema hidratante facial de día y de noche'),
    seoDescription: tri('Crème visage à la texture fondante : hydratation confortable, éclat naturel, absorption rapide. Pour tous types de peau, matin et soir.', 'Melting-texture face cream: comfortable hydration, natural glow, fast absorption. For all skin types, morning and night.', 'Crema facial de textura fundente: hidratación confortable, brillo natural y rápida absorción. Para todo tipo de piel, mañana y noche.'),
  },
  {
    slug: 'clay-face-mask',
    description: tri(
      'Le rituel de l’institut, à la maison. Ce masque à l’argile s’applique au pinceau en couche régulière, puis se rince après dix minutes : la peau paraît nette, le grain de peau affiné et le teint plus lumineux.\n\nUn moment de pause idéal pour les peaux grasses ou mixtes, à pratiquer une à deux fois par semaine.',
      'The spa ritual, at home. This clay mask is brushed on in an even layer and rinsed off after ten minutes: skin looks clear, texture refined and the complexion brighter.\n\nA perfect pause for oily or combination skin, once or twice a week.',
      'El ritual de spa, en casa. Esta mascarilla de arcilla se aplica con pincel en una capa uniforme y se enjuaga a los diez minutos: la piel luce limpia, la textura más fina y el rostro más luminoso.\n\nUn momento ideal para pieles grasas o mixtas, una o dos veces por semana.',
    ),
    points: [
      tri('Purifie et affine le grain de peau', 'Purifies and refines skin texture', 'Purifica y afina la textura de la piel'),
      tri('Pose de 10 minutes seulement', 'Just 10 minutes on the skin', 'Solo 10 minutos de aplicación'),
      tri('Application facile au pinceau', 'Easy brush application', 'Aplicación fácil con pincel'),
      tri('Pensé pour les peaux grasses et mixtes', 'Made for oily and combination skin', 'Pensada para pieles grasas y mixtas'),
      tri('1 à 2 fois par semaine', 'Use 1–2 times a week', '1 o 2 veces por semana'),
    ],
    sections: [
      { title: HOW, body: tri('Sur peau propre, appliquez une couche uniforme au pinceau en évitant le contour des yeux et des lèvres.\n\nLaissez poser 10 minutes, sans laisser sécher complètement, puis rincez à l’eau tiède. Terminez par votre soin hydratant.', 'On clean skin, brush on an even layer, avoiding the eye and lip areas.\n\nLeave for 10 minutes without letting it dry completely, then rinse with lukewarm water. Finish with your moisturizer.', 'Sobre la piel limpia, aplique una capa uniforme con pincel evitando el contorno de ojos y labios.\n\nDeje actuar 10 minutos sin que se seque por completo y enjuague con agua tibia. Termine con su crema hidratante.') },
      { title: GOOD, body: tri('Pour les peaux grasses ou mixtes qui souhaitent un teint plus net. Si votre peau est sensible, raccourcissez la pose et faites un essai préalable.', 'For oily or combination skin looking for a clearer complexion. If your skin is sensitive, shorten the time and patch-test first.', 'Para pieles grasas o mixtas que buscan un cutis más limpio. Si su piel es sensible, acorte el tiempo y haga una prueba previa.') },
    ],
    warning: WARN_COSMETIC,
    seoTitle: tri('Masque visage à l’argile purifiant', 'Purifying Clay Face Mask', 'Mascarilla facial de arcilla purificante'),
    seoDescription: tri('Masque à l’argile à appliquer au pinceau : purifie, affine le grain de peau et illumine le teint en 10 minutes.', 'Clay face mask applied with a brush: purifies, refines skin texture and brightens the complexion in 10 minutes.', 'Mascarilla de arcilla con pincel: purifica, afina la textura y ilumina el cutis en 10 minutos.'),
  },
  {
    slug: 'deep-hydration-gift-set',
    description: tri(
      'Un coffret de trois soins complémentaires, conçu pour offrir aux peaux sèches un moment de confort complet. Chaque produit se glisse naturellement dans une routine matin et soir.\n\nPrésenté prêt à offrir, il vous évite l’emballage : un cadeau soigné pour un anniversaire, une fête ou simplement pour dire merci.',
      'A set of three complementary treatments designed to give dry skin a moment of complete comfort. Each product slots naturally into a morning and evening routine.\n\nPresented ready to give, it saves you the wrapping: a thoughtful gift for a birthday, a holiday or simply to say thank you.',
      'Un estuche de tres cuidados complementarios pensado para dar a las pieles secas un momento de confort completo. Cada producto se integra con naturalidad en una rutina de mañana y noche.\n\nSe presenta listo para regalar, sin necesidad de envolverlo: un detalle cuidado para un cumpleaños, una fiesta o simplemente para dar las gracias.',
    ),
    points: [
      tri('3 soins complémentaires pour peaux sèches', '3 complementary treatments for dry skin', '3 cuidados complementarios para piel seca'),
      tri('Coffret prêt à offrir', 'Gift-ready presentation', 'Presentación lista para regalar'),
      tri('Par la maison Velicia', 'By Maison Velicia', 'De la casa Velicia'),
      tri('Un cadeau soigné pour toutes les occasions', 'A thoughtful gift for any occasion', 'Un regalo cuidado para cualquier ocasión'),
    ],
    sections: [
      { title: HOW, body: tri('Suivez l’ordre indiqué sur chaque produit, sur peau propre, matin et soir. Gardez le coffret à l’abri de la chaleur et de l’humidité.', 'Follow the order shown on each product, on clean skin, morning and evening. Keep the set away from heat and humidity.', 'Siga el orden indicado en cada producto, sobre piel limpia, mañana y noche. Conserve el estuche lejos del calor y la humedad.') },
      { title: tri('Contenu du coffret', 'What’s in the set', 'Contenido del estuche'), body: tri('Trois soins pour la peau. Le détail exact (références et contenances) figure sur l’emballage du coffret.', 'Three skincare treatments. The exact list (items and sizes) is printed on the set’s packaging.', 'Tres cuidados para la piel. El detalle exacto (referencias y tamaños) figura en el embalaje del estuche.') },
    ],
    warning: WARN_COSMETIC,
    seoTitle: tri('Coffret hydratation en profondeur — idée cadeau', 'Deep Hydration Gift Set — Gift Idea', 'Estuche de hidratación profunda — idea de regalo'),
    seoDescription: tri('Coffret de 3 soins pour peaux sèches, prêt à offrir. Une idée cadeau beauté par la maison Velicia.', 'Set of 3 treatments for dry skin, ready to give. A beauty gift idea by Maison Velicia.', 'Estuche de 3 cuidados para piel seca, listo para regalar. Una idea de regalo de belleza de la casa Velicia.'),
  },
  {
    slug: 'pure-shea-butter',
    description: tri(
      'Un beurre de karité pur, pour nourrir en profondeur la peau et les cheveux. Sa texture riche fond au contact de la chaleur de la peau et laisse un voile doux et protecteur.\n\nUn indispensable polyvalent : corps, mains, pointes, lèvres sèches ou massage du cuir chevelu. Disponible en pots de 8 oz et 16 oz.',
      'A pure shea butter to deeply nourish skin and hair. Its rich texture melts at skin temperature and leaves a soft, protective veil.\n\nA versatile essential: body, hands, hair ends, dry lips or scalp massage. Available in 8 oz and 16 oz jars.',
      'Una manteca de karité pura para nutrir en profundidad piel y cabello. Su textura rica se funde con el calor de la piel y deja un velo suave y protector.\n\nUn básico versátil: cuerpo, manos, puntas del cabello, labios secos o masaje del cuero cabelludo. Disponible en tarros de 8 oz y 16 oz.',
    ),
    points: [
      tri('Beurre de karité pur', 'Pure shea butter', 'Manteca de karité pura'),
      tri('Nourrit la peau et les cheveux', 'Nourishes skin and hair', 'Nutre piel y cabello'),
      tri('Texture riche qui fond au contact de la peau', 'Rich texture that melts into skin', 'Textura rica que se funde con la piel'),
      tri('Multi-usages : corps, mains, pointes, lèvres', 'Multi-use: body, hands, ends, lips', 'Multiusos: cuerpo, manos, puntas, labios'),
      tri('Deux formats : 8 oz et 16 oz', 'Two sizes: 8 oz and 16 oz', 'Dos tamaños: 8 oz y 16 oz'),
    ],
    sections: [
      { title: HOW, body: tri('Prélevez une noisette, réchauffez-la entre les paumes jusqu’à ce qu’elle fonde, puis appliquez sur peau légèrement humide pour mieux sceller l’hydratation.\n\nSur cheveux : en petite quantité sur les longueurs et les pointes, ou en bain d’huile avant le shampooing.', 'Take a pea-sized amount, warm it between your palms until it melts, then apply to slightly damp skin to seal in moisture.\n\nOn hair: a small amount on lengths and ends, or as a pre-shampoo treatment.', 'Tome una pequeña cantidad, caliéntela entre las palmas hasta que se funda y aplíquela sobre la piel ligeramente húmeda para sellar la hidratación.\n\nEn el cabello: poca cantidad en medios y puntas, o como tratamiento previo al champú.') },
      { title: tri('Conservation', 'Storage', 'Conservación'), body: tri('Conservez le pot fermé, au frais et à l’abri de la lumière. Le karité peut devenir plus mou ou granuleux selon la température : cela n’altère pas ses qualités.', 'Keep the jar closed, in a cool place away from light. Shea can soften or become slightly grainy with temperature changes: this does not affect its quality.', 'Mantenga el tarro cerrado, en un lugar fresco y protegido de la luz. La manteca puede ablandarse o volverse granulosa según la temperatura: no altera su calidad.') },
    ],
    warning: WARN_COSMETIC,
    seoTitle: tri('Beurre de karité pur — peau et cheveux', 'Pure Shea Butter for Skin and Hair', 'Manteca de karité pura para piel y cabello'),
    seoDescription: tri('Beurre de karité pur, riche et polyvalent, pour nourrir la peau et les cheveux. Pots de 8 oz et 16 oz.', 'Rich, versatile pure shea butter to nourish skin and hair. 8 oz and 16 oz jars.', 'Manteca de karité pura, rica y versátil, para nutrir piel y cabello. Tarros de 8 oz y 16 oz.'),
  },
  {
    slug: 'amber-eau-de-parfum',
    description: tri(
      'Une eau de parfum aux notes chaudes et enveloppantes, pensée pour laisser un sillage doux et élégant. Une signature chaleureuse, du quotidien aux soirées.\n\nFlacon en verre : à manipuler avec soin. Il est expédié avec un emballage adapté aux produits fragiles et inflammables.',
      'An eau de parfum with warm, enveloping notes, designed to leave a soft, elegant trail. A cosy signature scent, from everyday wear to evenings out.\n\nGlass bottle: handle with care. It ships in packaging suited to fragile and flammable items.',
      'Una eau de parfum de notas cálidas y envolventes, pensada para dejar una estela suave y elegante. Una firma acogedora, del día a día a las veladas.\n\nFrasco de vidrio: manipúlelo con cuidado. Se envía con un embalaje adecuado para artículos frágiles e inflamables.',
    ),
    points: [
      tri('Notes chaudes et enveloppantes', 'Warm, enveloping notes', 'Notas cálidas y envolventes'),
      tri('Sillage doux et élégant', 'Soft, elegant trail', 'Estela suave y elegante'),
      tri('Pour le quotidien comme pour les soirées', 'For everyday and evenings', 'Para el día a día y las veladas'),
      tri('Flacon en verre, expédié avec soin', 'Glass bottle, carefully shipped', 'Frasco de vidrio, enviado con cuidado'),
    ],
    sections: [
      { title: HOW, body: tri('Vaporisez à 15–20 cm sur les points de pulsation (poignets, cou, creux des coudes) sur peau propre et hydratée. Ne frottez pas les poignets : cela altère les notes.', 'Spray from 15–20 cm on pulse points (wrists, neck, inner elbows) on clean, moisturized skin. Do not rub your wrists: it alters the notes.', 'Vaporice a 15–20 cm sobre los puntos de pulso (muñecas, cuello, pliegue del codo) en piel limpia e hidratada. No frote las muñecas: altera las notas.') },
      { title: tri('Conservation', 'Storage', 'Conservación'), body: tri('Gardez le flacon à l’abri de la chaleur, de la lumière directe et de l’humidité, bouchon fermé.', 'Keep the bottle away from heat, direct light and humidity, cap closed.', 'Guarde el frasco lejos del calor, la luz directa y la humedad, con el tapón cerrado.') },
    ],
    warning: tri('Inflammable : tenir à l’écart de toute flamme et source de chaleur. Ne pas vaporiser sur une peau irritée. Éviter le contact avec les yeux. Tenir hors de portée des enfants.', 'Flammable: keep away from flame and heat sources. Do not spray on irritated skin. Avoid contact with eyes. Keep out of reach of children.', 'Inflamable: mantener alejado de llamas y fuentes de calor. No vaporizar sobre piel irritada. Evitar el contacto con los ojos. Mantener fuera del alcance de los niños.'),
    seoTitle: tri('Eau de parfum Ambre — notes chaudes', 'Amber Eau de Parfum — Warm Notes', 'Eau de parfum Ámbar — notas cálidas'),
    seoDescription: tri('Eau de parfum Ambre : notes chaudes et enveloppantes, sillage doux. Flacon en verre expédié avec soin.', 'Amber eau de parfum: warm, enveloping notes and a soft trail. Glass bottle, carefully shipped.', 'Eau de parfum Ámbar: notas cálidas y envolventes, estela suave. Frasco de vidrio enviado con cuidado.'),
  },
  {
    slug: 'rosemary-hair-oil',
    description: tri(
      'Une huile capillaire au romarin pour entretenir le cuir chevelu et fortifier la fibre. Un massage de quelques minutes suffit pour un geste bien-être qui s’installe facilement dans la routine hebdomadaire.\n\nAppliquée en petite quantité, elle apporte aussi de la brillance aux longueurs et aux pointes.',
      'A rosemary hair oil to care for the scalp and strengthen the hair fibre. A few minutes of massage is all it takes for a wellness ritual that fits easily into a weekly routine.\n\nUsed sparingly, it also adds shine to lengths and ends.',
      'Un aceite capilar de romero para cuidar el cuero cabelludo y fortalecer la fibra. Unos minutos de masaje bastan para un ritual de bienestar que encaja fácilmente en la rutina semanal.\n\nAplicado en poca cantidad, también aporta brillo a medios y puntas.',
    ),
    points: [
      tri('Fortifie et stimule le cuir chevelu', 'Strengthens and stimulates the scalp', 'Fortalece y estimula el cuero cabelludo'),
      tri('Se masse en quelques minutes', 'Applied with a few minutes of massage', 'Se aplica con unos minutos de masaje'),
      tri('Apporte de la brillance aux longueurs', 'Adds shine to lengths', 'Aporta brillo a los medios'),
      tri('Pour tous les types de cheveux', 'For all hair types', 'Para todo tipo de cabello'),
    ],
    sections: [
      { title: HOW, body: tri('Appliquez quelques gouttes sur le cuir chevelu, en partageant les cheveux par sections, puis massez du bout des doigts pendant 3 à 5 minutes.\n\nLaissez poser 30 minutes ou une nuit, puis faites votre shampooing. 1 à 2 fois par semaine.', 'Apply a few drops to the scalp, parting the hair in sections, then massage with your fingertips for 3–5 minutes.\n\nLeave on for 30 minutes or overnight, then shampoo. 1–2 times a week.', 'Aplique unas gotas en el cuero cabelludo, separando el cabello en secciones, y masajee con las yemas durante 3 a 5 minutos.\n\nDeje actuar 30 minutos o toda la noche y lave con champú. 1 o 2 veces por semana.') },
      { title: tri('Bon à savoir', 'Good to know', 'Conviene saber'), body: tri('Protégez la taie d’oreiller si vous laissez poser la nuit. Un peu suffit : commencez avec peu et ajustez selon votre cheveu.', 'Protect your pillowcase if you leave it on overnight. A little goes a long way: start small and adjust to your hair.', 'Proteja la funda de la almohada si lo deja toda la noche. Con poco basta: empiece con poca cantidad y ajuste según su cabello.') },
    ],
    warning: WARN_COSMETIC,
    seoTitle: tri('Huile capillaire au romarin', 'Rosemary Hair Oil', 'Aceite capilar de romero'),
    seoDescription: tri('Huile capillaire au romarin pour fortifier et stimuler le cuir chevelu, avec un massage de quelques minutes.', 'Rosemary hair oil to strengthen and stimulate the scalp with a few minutes of massage.', 'Aceite capilar de romero para fortalecer y estimular el cuero cabelludo con unos minutos de masaje.'),
  },
  {
    slug: 'detangling-leave-in-conditioner',
    description: tri(
      'Un soin sans rinçage qui hydrate les cheveux et facilite le démêlage. Il assouplit les nœuds, réduit la casse au coiffage et laisse les longueurs douces et faciles à coiffer.\n\nIdéal sur cheveux bouclés, crépus ou frisés, sur cheveux humides comme avant une coiffure protectrice.',
      'A leave-in treatment that hydrates hair and makes detangling easier. It softens knots, reduces breakage while styling and leaves lengths soft and manageable.\n\nIdeal on curly, coily or kinky hair, on damp hair or before a protective style.',
      'Un tratamiento sin aclarado que hidrata el cabello y facilita el desenredado. Suaviza los nudos, reduce la rotura al peinar y deja los medios suaves y manejables.\n\nIdeal para cabello rizado, afro o crespo, sobre cabello húmedo o antes de un peinado protector.',
    ),
    points: [
      tri('Hydrate et démêle sans rinçage', 'Hydrates and detangles, no rinsing', 'Hidrata y desenreda sin aclarado'),
      tri('Réduit la casse au coiffage', 'Reduces breakage when styling', 'Reduce la rotura al peinar'),
      tri('Cheveux doux et faciles à coiffer', 'Soft, manageable hair', 'Cabello suave y fácil de peinar'),
      tri('Idéal avant une coiffure protectrice', 'Ideal before a protective style', 'Ideal antes de un peinado protector'),
      tri('Signé Les Soins Dasma', 'By Les Soins Dasma', 'De Les Soins Dasma'),
    ],
    sections: [
      { title: HOW, body: tri('Sur cheveux humides, appliquez par sections, des pointes vers la racine, puis démêlez doucement avec un peigne à dents larges ou les doigts. Ne rincez pas.\n\nPour entretenir au quotidien, humidifiez légèrement les cheveux avant l’application.', 'On damp hair, apply section by section, from ends to roots, then detangle gently with a wide-tooth comb or fingers. Do not rinse.\n\nFor daily upkeep, lightly dampen the hair before applying.', 'Sobre cabello húmedo, aplique por secciones, de las puntas a la raíz, y desenrede con suavidad con un peine de dientes anchos o con los dedos. No aclare.\n\nPara el día a día, humedezca ligeramente el cabello antes de aplicar.') },
      { title: GOOD, body: tri('Tous types de cheveux, en particulier les cheveux texturés qui s’emmêlent facilement.', 'All hair types, especially textured hair that tangles easily.', 'Todo tipo de cabello, en especial el texturizado que se enreda con facilidad.') },
    ],
    warning: WARN_COSMETIC,
    seoTitle: tri('Leave-in démêlant et hydratant', 'Detangling Leave-In Conditioner', 'Leave-in desenredante e hidratante'),
    seoDescription: tri('Soin sans rinçage Les Soins Dasma : hydrate, démêle et facilite le coiffage des cheveux texturés.', 'Leave-in by Les Soins Dasma: hydrates, detangles and makes styling textured hair easier.', 'Tratamiento sin aclarado de Les Soins Dasma: hidrata, desenreda y facilita el peinado del cabello texturizado.'),
  },
  {
    slug: 'nourishing-repair-hair-mask',
    description: tri(
      'Un masque capillaire riche qui nourrit, répare et fortifie les cheveux secs ou fragilisés. Il redonne souplesse, douceur et éclat dès la première utilisation.\n\nUn soin de fond à intégrer à votre routine hebdomadaire, pour des longueurs plus résistantes au coiffage et aux agressions du quotidien.',
      'A rich hair mask that nourishes, repairs and strengthens dry or weakened hair. It restores softness, suppleness and shine from the very first use.\n\nA deep treatment for your weekly routine, for lengths that better withstand styling and everyday stress.',
      'Una mascarilla capilar rica que nutre, repara y fortalece el cabello seco o debilitado. Devuelve suavidad, flexibilidad y brillo desde el primer uso.\n\nUn tratamiento profundo para su rutina semanal, para unos medios más resistentes al peinado y a las agresiones diarias.',
    ),
    points: [
      tri('Nourrit, répare et fortifie', 'Nourishes, repairs and strengthens', 'Nutre, repara y fortalece'),
      tri('Pour cheveux secs ou fragilisés', 'For dry or weakened hair', 'Para cabello seco o debilitado'),
      tri('Douceur et éclat dès la 1re utilisation', 'Softness and shine from the first use', 'Suavidad y brillo desde el primer uso'),
      tri('Soin de fond hebdomadaire', 'Weekly deep treatment', 'Tratamiento profundo semanal'),
      tri('Signé Les Soins Dasma', 'By Les Soins Dasma', 'De Les Soins Dasma'),
    ],
    sections: [
      { title: HOW, body: tri('Après le shampooing, essorez les cheveux et appliquez le masque des pointes vers la racine. Laissez poser 10 à 20 minutes (sous une charlotte pour plus d’efficacité), puis rincez abondamment.\n\n1 fois par semaine, ou selon les besoins de vos cheveux.', 'After shampooing, squeeze out excess water and apply the mask from ends to roots. Leave for 10–20 minutes (under a shower cap for extra effect), then rinse thoroughly.\n\nOnce a week, or as your hair needs.', 'Tras el champú, escurra el cabello y aplique la mascarilla de las puntas a la raíz. Deje actuar 10 a 20 minutos (bajo un gorro para mayor efecto) y aclare bien.\n\nUna vez por semana, o según las necesidades de su cabello.') },
      { title: GOOD, body: tri('Cheveux secs, colorés, défrisés ou abîmés par la chaleur et les coiffures répétées.', 'Dry, colored, relaxed or heat-damaged hair, or hair stressed by repeated styling.', 'Cabello seco, teñido, alisado o dañado por el calor y los peinados repetidos.') },
    ],
    warning: WARN_COSMETIC,
    seoTitle: tri('Masque capillaire nourrissant et réparateur', 'Nourishing Repair Hair Mask', 'Mascarilla capilar nutritiva y reparadora'),
    seoDescription: tri('Masque Les Soins Dasma qui nourrit, répare et fortifie les cheveux secs ou fragilisés. Douceur et éclat.', 'Les Soins Dasma mask that nourishes, repairs and strengthens dry or weakened hair. Softness and shine.', 'Mascarilla de Les Soins Dasma que nutre, repara y fortalece el cabello seco o debilitado. Suavidad y brillo.'),
  },
  {
    slug: 'hibiscus-repair-balm',
    description: tri(
      'Un baume réparateur à l’hibiscus pour fortifier les cheveux et les sublimer. Sa texture enveloppante gaine la fibre, apaise les longueurs sèches et révèle la brillance naturelle.\n\nUtilisez-le en soin ciblé sur les pointes ou en finition pour discipliner les frisottis.',
      'A hibiscus repair balm to strengthen hair and make it shine. Its enveloping texture coats the fibre, soothes dry lengths and reveals natural brilliance.\n\nUse it as a targeted treatment on the ends or as a finish to tame frizz.',
      'Un bálsamo reparador de hibisco para fortalecer el cabello y realzarlo. Su textura envolvente recubre la fibra, calma los medios secos y revela el brillo natural.\n\nÚselo como tratamiento localizado en las puntas o como acabado para controlar el encrespamiento.',
    ),
    points: [
      tri('Répare, fortifie et sublime', 'Repairs, strengthens and adds shine', 'Repara, fortalece y da brillo'),
      tri('À l’hibiscus', 'With hibiscus', 'Con hibisco'),
      tri('Soin ciblé des pointes sèches', 'Targeted care for dry ends', 'Cuidado localizado de puntas secas'),
      tri('Discipline les frisottis en finition', 'Tames frizz as a finish', 'Controla el encrespamiento como acabado'),
      tri('Signé Les Soins Dasma', 'By Les Soins Dasma', 'De Les Soins Dasma'),
    ],
    sections: [
      { title: HOW, body: tri('Réchauffez une petite quantité entre les paumes, puis appliquez sur cheveux humides ou secs en insistant sur les pointes. Ne rincez pas.\n\nEn soin intense, laissez poser sous une charlotte 15 minutes avant de rincer.', 'Warm a small amount between your palms, then apply to damp or dry hair, focusing on the ends. Do not rinse.\n\nFor an intense treatment, leave under a shower cap for 15 minutes before rinsing.', 'Caliente una pequeña cantidad entre las palmas y aplique sobre cabello húmedo o seco, insistiendo en las puntas. No aclare.\n\nComo tratamiento intenso, deje actuar 15 minutos bajo un gorro antes de aclarar.') },
      { title: tri('Bon à savoir', 'Good to know', 'Conviene saber'), body: tri('Commencez par une petite noix : on peut toujours en ajouter. Bien refermer le pot après usage.', 'Start with a small amount: you can always add more. Close the jar tightly after use.', 'Empiece con poca cantidad: siempre puede añadir más. Cierre bien el tarro después de usarlo.') },
    ],
    warning: WARN_COSMETIC,
    seoTitle: tri('Baume réparateur à l’hibiscus', 'Hibiscus Repair Balm', 'Bálsamo reparador de hibisco'),
    seoDescription: tri('Baume capillaire à l’hibiscus Les Soins Dasma : répare, fortifie et sublime les cheveux secs.', 'Hibiscus hair balm by Les Soins Dasma: repairs, strengthens and adds shine to dry hair.', 'Bálsamo capilar de hibisco de Les Soins Dasma: repara, fortalece y da brillo al cabello seco.'),
  },
  {
    slug: 'faux-locs-crochet-hair-18',
    description: tri(
      'Des mèches faux locs de 18 pouces pour une pose au crochet au rendu naturel et léger. Elles permettent de réaliser une coiffure protectrice élégante, sans le poids ni la durée d’une pose classique.\n\nDisponible en 18" et 24". Pensez à bien prévoir le nombre de paquets selon la longueur et la densité souhaitées.',
      '18-inch faux locs hair for a crochet install with a natural, lightweight look. They let you create an elegant protective style without the weight or time of a traditional install.\n\nAvailable in 18" and 24". Plan the number of packs according to the length and fullness you want.',
      'Extensiones faux locs de 18 pulgadas para una instalación con crochet de aspecto natural y ligero. Permiten lograr un peinado protector elegante sin el peso ni el tiempo de una instalación clásica.\n\nDisponibles en 18" y 24". Calcule bien el número de paquetes según el largo y la densidad que desea.',
    ),
    points: [
      tri('Pose au crochet, rapide à réaliser', 'Crochet install, quick to do', 'Instalación con crochet, rápida de hacer'),
      tri('Rendu naturel et léger', 'Natural, lightweight look', 'Aspecto natural y ligero'),
      tri('Coiffure protectrice élégante', 'Elegant protective style', 'Peinado protector elegante'),
      tri('Deux longueurs : 18" et 24"', 'Two lengths: 18" and 24"', 'Dos largos: 18" y 24"'),
    ],
    sections: [
      { title: tri('Pose et entretien', 'Install and care', 'Instalación y cuidado'), body: tri('Installez sur cheveux tressés ou nattés, au crochet. Hydratez le cuir chevelu avec un spray léger et protégez la coiffure la nuit avec un bonnet ou foulard en satin.\n\nConservez la pose de 4 à 6 semaines maximum, en veillant à garder le cuir chevelu propre.', 'Install on braided or cornrowed hair using a crochet needle. Moisturize the scalp with a light spray and protect the style at night with a satin bonnet or scarf.\n\nKeep the install for 4–6 weeks at most, keeping the scalp clean.', 'Instale sobre cabello trenzado con una aguja de crochet. Hidrate el cuero cabelludo con un spray ligero y proteja el peinado por la noche con un gorro o pañuelo de satén.\n\nMantenga la instalación 4 a 6 semanas como máximo, cuidando que el cuero cabelludo esté limpio.') },
      { title: tri('Conseil de commande', 'Ordering tip', 'Consejo de compra'), body: tri('Selon la densité souhaitée, comptez généralement plusieurs paquets pour une tête complète. Si vous hésitez, prenez-en un de plus pour terminer sereinement.', 'Depending on the fullness you want, plan several packs for a full head. If unsure, order one extra to finish comfortably.', 'Según la densidad deseada, calcule varios paquetes para una cabeza completa. Si duda, pida uno más para terminar con tranquilidad.') },
    ],
    guide: {
      title: tri('Guide des quantités (paquets)', 'Quantity guide (packs)', 'Guía de cantidades (paquetes)'),
      cols: ['18"', '24"'],
      rows: [
        { label: tri('Locs fines', 'Thin locs', 'Locs finas'), cells: ['6', '8'] },
        { label: tri('Locs moyennes', 'Medium locs', 'Locs medianas'), cells: ['5', '7'] },
        { label: tri('Locs épaisses', 'Thick locs', 'Locs gruesas'), cells: ['4', '5'] },
      ],
      note: tri('Estimation indicative selon la densité souhaitée et la taille des tresses ; vérifiez le contenu de vos paquets. En cas de doute, ajoutez un paquet pour terminer sereinement.', 'Indicative estimate based on the fullness you want and the braid size; check the contents of your packs. If in doubt, add one extra pack to finish comfortably.', 'Estimación orientativa según la densidad deseada y el grosor de las trenzas; revise el contenido de sus paquetes. Ante la duda, añada un paquete más para terminar con tranquilidad.'),
    },
    seoTitle: tri('Mèches faux locs 18" — pose crochet', 'Faux Locs Crochet Hair 18"', 'Extensiones faux locs 18" — instalación crochet'),
    seoDescription: tri('Mèches faux locs 18" ou 24" pour pose au crochet : rendu naturel, léger, coiffure protectrice élégante.', 'Faux locs crochet hair in 18" or 24": natural, lightweight, an elegant protective style.', 'Extensiones faux locs de 18" o 24" para crochet: aspecto natural, ligero, peinado protector elegante.'),
  },
  {
    slug: 'pre-stretched-box-braids-hair',
    description: tri(
      'Des mèches box braids pré-étirées, prêtes à tresser : elles se séparent facilement, ont des pointes naturelles et limitent le temps de préparation. Un vrai gain de temps pour vos tresses.\n\nConçues pour une pose confortable, sans démangeaisons, afin de garder la coiffure agréable jusqu’au bout.',
      'Pre-stretched box braids hair, ready to braid: it separates easily, has natural-looking ends and cuts preparation time. A real time-saver for your braids.\n\nDesigned for a comfortable, itch-free install so the style stays pleasant to wear all the way through.',
      'Extensiones box braids pre-estiradas, listas para trenzar: se separan con facilidad, tienen puntas de aspecto natural y reducen el tiempo de preparación. Un verdadero ahorro de tiempo.\n\nPensadas para una instalación cómoda y sin picor, de modo que el peinado resulte agradable hasta el final.',
    ),
    points: [
      tri('Pré-étirées : prêtes à tresser', 'Pre-stretched: ready to braid', 'Pre-estiradas: listas para trenzar'),
      tri('Sans démangeaisons', 'Itch-free', 'Sin picor'),
      tri('Gain de temps à la préparation', 'Saves preparation time', 'Ahorra tiempo de preparación'),
      tri('Pointes naturelles', 'Natural-looking ends', 'Puntas de aspecto natural'),
    ],
    sections: [
      { title: tri('Pose et entretien', 'Install and care', 'Instalación y cuidado'), body: tri('Séparez la quantité souhaitée, ajoutez-la à votre cheveu naturel et tressez. Scellez les pointes à l’eau chaude si besoin.\n\nHydratez le cuir chevelu et protégez la nuit avec un bonnet en satin.', 'Separate the amount you want, add it to your natural hair and braid. Seal the ends with hot water if needed.\n\nMoisturize the scalp and protect at night with a satin bonnet.', 'Separe la cantidad deseada, añádala a su cabello natural y trence. Selle las puntas con agua caliente si es necesario.\n\nHidrate el cuero cabelludo y proteja por la noche con un gorro de satén.') },
    ],
    guide: {
      title: tri('Guide des quantités (paquets)', 'Quantity guide (packs)', 'Guía de cantidades (paquetes)'),
      cols: ['18"', '24"', '30"'],
      rows: [
        { label: tri('Tresses fines', 'Small braids', 'Trenzas finas'), cells: ['6', '8', '10'] },
        { label: tri('Tresses moyennes', 'Medium braids', 'Trenzas medianas'), cells: ['4', '6', '8'] },
        { label: tri('Grosses tresses (jumbo)', 'Jumbo braids', 'Trenzas grandes (jumbo)'), cells: ['3', '4', '5'] },
      ],
      note: tri('Estimation indicative selon la densité souhaitée et la taille des tresses ; vérifiez le contenu de vos paquets. En cas de doute, ajoutez un paquet pour terminer sereinement.', 'Indicative estimate based on the fullness you want and the braid size; check the contents of your packs. If in doubt, add one extra pack to finish comfortably.', 'Estimación orientativa según la densidad deseada y el grosor de las trenzas; revise el contenido de sus paquetes. Ante la duda, añada un paquete más para terminar con tranquilidad.'),
    },
    seoTitle: tri('Mèches box braids pré-étirées', 'Pre-Stretched Box Braids Hair', 'Extensiones box braids pre-estiradas'),
    seoDescription: tri('Mèches box braids pré-étirées, sans démangeaisons, prêtes à tresser : gagnez du temps à la pose.', 'Pre-stretched, itch-free box braids hair, ready to braid: save time on the install.', 'Extensiones box braids pre-estiradas, sin picor y listas para trenzar: ahorre tiempo en la instalación.'),
  },
  {
    slug: 'natural-chestnut-braiding-hair',
    description: tri(
      'Des mèches à tresser châtain naturel, pour réaliser des tresses collées, des nattes ou des tresses hollandaises. Leur teinte douce se fond avec de nombreux cheveux naturels et donne un résultat net.\n\nUn choix économique pour renouveler vos coiffures protectrices au fil des saisons.',
      'Natural chestnut braiding hair for cornrows, plaits and Dutch braids. The soft shade blends with many natural hair colors and gives a neat result.\n\nAn affordable choice to refresh your protective styles through the seasons.',
      'Extensiones para trenzar en castaño natural, para trenzas pegadas, trenzas clásicas y trenzas holandesas. Su tono suave se funde con muchos cabellos naturales y deja un resultado limpio.\n\nUna opción económica para renovar sus peinados protectores a lo largo de las estaciones.',
    ),
    points: [
      tri('Pour tresses collées et nattes', 'For cornrows and braids', 'Para trenzas pegadas y trenzas'),
      tri('Teinte châtain naturel', 'Natural chestnut shade', 'Tono castaño natural'),
      tri('Convient aux tresses hollandaises', 'Great for Dutch braids', 'Ideal para trenzas holandesas'),
      tri('Petit prix', 'Great value', 'Muy buen precio'),
    ],
    sections: [
      { title: tri('Pose et entretien', 'Install and care', 'Instalación y cuidado'), body: tri('Partagez la mèche en sections régulières et ajoutez-la progressivement pendant la tresse pour un rendu uniforme. Hydratez le cuir chevelu et protégez la coiffure la nuit.', 'Divide the hair into even sections and feed it in gradually while braiding for a uniform result. Moisturize the scalp and protect the style at night.', 'Divida la mecha en secciones regulares y añádala poco a poco al trenzar para un resultado uniforme. Hidrate el cuero cabelludo y proteja el peinado por la noche.') },
    ],
    guide: {
      title: tri('Guide des quantités (paquets)', 'Quantity guide (packs)', 'Guía de cantidades (paquetes)'),
      cols: ['18"', '24"'],
      rows: [
        { label: tri('Tresses collées (cornrows)', 'Cornrows', 'Trenzas pegadas'), cells: ['3', '4'] },
        { label: tri('Tresses hollandaises', 'Dutch braids', 'Trenzas holandesas'), cells: ['3', '4'] },
        { label: tri('Nattes / box braids', 'Plaits / box braids', 'Trenzas / box braids'), cells: ['5', '7'] },
      ],
      note: tri('Estimation indicative selon la densité souhaitée et la taille des tresses ; vérifiez le contenu de vos paquets. En cas de doute, ajoutez un paquet pour terminer sereinement.', 'Indicative estimate based on the fullness you want and the braid size; check the contents of your packs. If in doubt, add one extra pack to finish comfortably.', 'Estimación orientativa según la densidad deseada y el grosor de las trenzas; revise el contenido de sus paquetes. Ante la duda, añada un paquete más para terminar con tranquilidad.'),
    },
    seoTitle: tri('Mèches à tresser châtain naturel', 'Natural Chestnut Braiding Hair', 'Extensiones para trenzar castaño natural'),
    seoDescription: tri('Mèches à tresser châtain naturel pour tresses collées, nattes et tresses hollandaises, à petit prix.', 'Natural chestnut braiding hair for cornrows, plaits and Dutch braids, at a great price.', 'Extensiones para trenzar castaño natural para trenzas pegadas, clásicas y holandesas, a buen precio.'),
  },
  {
    slug: 'gentle-baby-lotion',
    description: tri(
      'Un lait doux pour la peau délicate des bébés et des peaux sensibles, sans parfum. Sa texture légère s’étale facilement et hydrate sans alourdir, après le bain ou à tout moment de la journée.\n\nUn geste de tendresse au quotidien, pour une peau douce et confortable.',
      'A gentle lotion for baby’s delicate skin and sensitive skin, fragrance free. Its light texture spreads easily and hydrates without weighing down, after the bath or any time of day.\n\nA daily gesture of tenderness for soft, comfortable skin.',
      'Una leche suave para la piel delicada del bebé y las pieles sensibles, sin perfume. Su textura ligera se extiende con facilidad e hidrata sin apelmazar, después del baño o a cualquier hora.\n\nUn gesto de ternura diario para una piel suave y confortable.',
    ),
    points: [
      tri('Sans parfum', 'Fragrance free', 'Sin perfume'),
      tri('Pensé pour les peaux sensibles', 'Made for sensitive skin', 'Pensada para pieles sensibles'),
      tri('Texture légère qui hydrate sans alourdir', 'Light texture that hydrates without heaviness', 'Textura ligera que hidrata sin apelmazar'),
      tri('Pour bébés et toute la famille', 'For babies and the whole family', 'Para bebés y toda la familia'),
    ],
    sections: [
      { title: HOW, body: tri('Appliquez sur peau propre et sèche, après le bain, en massant doucement jusqu’à absorption. Évitez le contour des yeux.', 'Apply on clean, dry skin after the bath, massaging gently until absorbed. Avoid the eye area.', 'Aplique sobre la piel limpia y seca, después del baño, masajeando suavemente hasta su absorción. Evite el contorno de ojos.') },
    ],
    warning: tri('Usage externe uniquement. Éviter le contact avec les yeux. En cas d’irritation, cesser l’utilisation et consulter un professionnel de santé. Tenir hors de portée des enfants sans surveillance.', 'For external use only. Avoid contact with eyes. If irritation occurs, stop use and consult a healthcare professional. Keep out of reach of unsupervised children.', 'Solo para uso externo. Evite el contacto con los ojos. Si hay irritación, suspenda su uso y consulte a un profesional de la salud. Manténgase fuera del alcance de niños sin supervisión.'),
    seoTitle: tri('Lait doux bébé sans parfum', 'Gentle Baby Lotion, Fragrance Free', 'Leche suave para bebé sin perfume'),
    seoDescription: tri('Lait doux sans parfum pour peaux de bébé et peaux sensibles : texture légère qui hydrate sans alourdir.', 'Fragrance-free gentle lotion for baby and sensitive skin: a light texture that hydrates without heaviness.', 'Leche suave sin perfume para piel de bebé y pieles sensibles: textura ligera que hidrata sin apelmazar.'),
  },
];
