/**
 * Aide intégrée : les icônes « i » ouvrent ces textes. [anglais, français, espagnol]
 * Mise en forme : ligne simple = paragraphe, « 1. » = étape, « - » = puce, « > » = astuce, **gras**, `code`.
 * Clés : help.<sujet>.t (titre) et help.<sujet>.b (texte).
 */
export const HELP: Record<string, [string, string, string]> = {
  // Général
  'help.label': ['How does it work?', 'Comment ça marche ?', '¿Cómo funciona?'],
  'help.ok': ['Got it', 'Compris', 'Entendido'],
  'dd.choose': ['Choose…', 'Choisir…', 'Elegir…'], 'dd.search': ['Search…', 'Rechercher…', 'Buscar…'], 'dd.none': ['Nothing found', 'Aucun résultat', 'Sin resultados'],
  'dd.clear': ['Clear all', 'Tout effacer', 'Borrar todo'], 'dd.selected': ['{{n}} selected', '{{n}} choisi(s)', '{{n}} elegido(s)'], 'dd.done': ['Done', 'Terminé', 'Listo'],

  'help.position.t': ['Display order', 'Ordre d’affichage', 'Orden de visualización'],
  'help.position.b': [
    'The **smaller** the number, the **earlier** the item appears.\n1. Put 1 on the item you want first, 2 on the next one, and so on.\n2. Leave it empty to add the item at the end.\n> You can leave gaps (10, 20, 30) to slip an item in later without renumbering.',
    'Plus le nombre est **petit**, plus l’élément apparaît **tôt**.\n1. Mettez 1 sur ce qui doit venir en premier, 2 sur le suivant, etc.\n2. Laissez vide pour l’ajouter à la fin.\n> Vous pouvez laisser des trous (10, 20, 30) pour glisser un élément plus tard sans tout renuméroter.',
    'Cuanto **menor** es el número, **antes** aparece el elemento.\n1. Ponga 1 en lo que va primero, 2 en lo siguiente, etc.\n2. Déjelo vacío para añadirlo al final.\n> Puede dejar huecos (10, 20, 30) para intercalar algo después sin renumerar.'],
  'help.schedule.t': ['Start and end dates', 'Dates de début et de fin', 'Fechas de inicio y fin'],
  'help.schedule.b': [
    'Use them to plan ahead: the item turns on and off **by itself**.\n- **Start**: nothing shows before this moment.\n- **End**: it disappears right after.\n- Leave both empty for “always on”.\n> Times follow your computer’s time zone.',
    'Servent à planifier : l’élément s’active et se désactive **tout seul**.\n- **Début** : rien n’apparaît avant ce moment.\n- **Fin** : il disparaît juste après.\n- Laissez les deux vides pour « toujours actif ».\n> Les heures suivent le fuseau horaire de votre appareil.',
    'Sirven para planificar: el elemento se activa y desactiva **solo**.\n- **Inicio**: no aparece antes de ese momento.\n- **Fin**: desaparece justo después.\n- Deje ambos vacíos para «siempre activo».\n> La hora sigue la zona horaria de su dispositivo.'],

  // Libellés des formulaires compacts
  'adm.flag.prop65': ['California Prop 65', 'Prop 65 (Californie)', 'Prop 65 (California)'],
  'adm.products.moreDetails': ['More details (SKU, barcode, cost, alert)', 'Plus de détails (SKU, code-barres, coût, alerte)', 'Más detalles (SKU, código de barras, coste, alerta)'],
  'adm.products.moreInfo': ['More information (maker, handling, video)', 'Plus d’informations (fabricant, préparation, vidéo)', 'Más información (fabricante, preparación, vídeo)'],
  'adm.products.pickCats': ['Choose aisles', 'Choisir les rayons', 'Elegir categorías'],
  'adm.products.optHelp': ['Size, colour…', 'Taille, couleur…', 'Talla, color…'],

  // Produit
  'help.pCats.t': ['Aisles of the product', 'Rayons du produit', 'Categorías del producto'],
  'help.pCats.b': [
    'Pick every aisle where customers should find this product.\n1. Open the list and tick one or several aisles.\n2. Use the search box to find one quickly.\n3. Sub-aisles are shown indented with ↳.\n> A product can sit in several aisles: it then appears in each of them.',
    'Choisissez chaque rayon où vos clientes doivent trouver ce produit.\n1. Ouvrez la liste et cochez un ou plusieurs rayons.\n2. Utilisez la recherche pour en trouver un rapidement.\n3. Les sous-rayons sont décalés avec ↳.\n> Un produit peut être dans plusieurs rayons : il apparaît alors dans chacun.',
    'Elija cada categoría donde las clientas deben encontrar este producto.\n1. Abra la lista y marque una o varias.\n2. Use el buscador para encontrar una rápido.\n3. Las subcategorías aparecen con sangría ↳.\n> Un producto puede estar en varias categorías: aparece en cada una.'],
  'help.pVariants.t': ['Variants', 'Déclinaisons', 'Variantes'],
  'help.pVariants.b': [
    'A variant is one **sellable version** of the product (a size, a colour, a scent…). Each variant has its own price, stock and SKU.\n1. Keep one variant if the product has no choice.\n2. Press “Add a variant” for each version.\n3. In “Options”, name the choice (Size) and give its value (50 ml).\n> Use the same option names on every variant (always “Size”, never “size” then “Volume”) so customers get clean choosers.',
    'Une déclinaison est **une version vendable** du produit (une taille, une couleur, un parfum…). Chacune a son prix, son stock et son SKU.\n1. Gardez une seule déclinaison si le produit n’a pas de choix.\n2. Appuyez sur « Ajouter une déclinaison » pour chaque version.\n3. Dans « Options », nommez le choix (Taille) et donnez sa valeur (50 ml).\n> Gardez les mêmes noms d’options sur toutes les déclinaisons (toujours « Taille », jamais « taille » puis « Volume ») pour que les clientes aient des sélecteurs propres.',
    'Una variante es **una versión vendible** del producto (talla, color, aroma…). Cada una tiene su precio, stock y SKU.\n1. Deje una sola variante si no hay opciones.\n2. Pulse «Añadir variante» por cada versión.\n3. En «Opciones», nombre la elección (Talla) y su valor (50 ml).\n> Use los mismos nombres de opción en todas las variantes (siempre «Talla») para que los selectores queden limpios.'],
  'help.pSku.t': ['SKU (internal reference)', 'SKU (référence interne)', 'SKU (referencia interna)'],
  'help.pSku.b': [
    'A short unique code that **you** use to recognise a variant in stock, orders and invoices (e.g. `SHEA-250`).\n- Leave it empty: one is generated for you.\n- It must be unique across the shop.\n- Customers never see it.\n> Changing a SKU later does not break past orders.',
    'Un code court et unique que **vous** utilisez pour reconnaître une déclinaison dans le stock, les commandes et les factures (ex. `BEURRE-250`).\n- Laissez vide : il est généré pour vous.\n- Il doit être unique dans toute la boutique.\n- Les clientes ne le voient pas.\n> Changer un SKU plus tard ne casse pas les anciennes commandes.',
    'Un código corto y único que **usted** usa para reconocer una variante en stock, pedidos y facturas (p. ej. `KARITE-250`).\n- Déjelo vacío: se genera solo.\n- Debe ser único en toda la tienda.\n- Las clientas no lo ven.\n> Cambiarlo después no afecta a pedidos anteriores.'],
  'help.pBarcode.t': ['Barcode', 'Code-barres', 'Código de barras'],
  'help.pBarcode.b': [
    'The number printed under the barcode on the packaging (EAN / UPC).\n- It lets you **scan** the product when you count your stock (Inventory › Stock count).\n- Optional: leave it empty if the product has none.',
    'Le numéro imprimé sous le code-barres de l’emballage (EAN / UPC).\n- Il permet de **scanner** le produit au comptage du stock (Inventaire › Comptage).\n- Facultatif : laissez vide si le produit n’en a pas.',
    'El número impreso bajo el código de barras del envase (EAN / UPC).\n- Permite **escanear** el producto al contar el stock (Inventario › Recuento).\n- Opcional: déjelo vacío si no tiene.'],
  'help.pCompare.t': ['Compare-at price', 'Prix barré', 'Precio tachado'],
  'help.pCompare.b': [
    'The **old price**, shown crossed out next to the real price to display a deal.\n1. Enter the real selling price in “Price”.\n2. Enter a **higher** old price here.\n3. The shop shows the crossed price and the % saved.\n> Leave it empty when there is no deal. It must be higher than the price, otherwise it is ignored.',
    'L’**ancien prix**, affiché barré à côté du vrai prix pour montrer une promotion.\n1. Saisissez le vrai prix de vente dans « Prix ».\n2. Saisissez ici un ancien prix **plus élevé**.\n3. La boutique affiche le prix barré et le % d’économie.\n> Laissez vide s’il n’y a pas de promo. Il doit être supérieur au prix, sinon il est ignoré.',
    'El **precio anterior**, mostrado tachado junto al precio real para indicar una oferta.\n1. Escriba el precio de venta real en «Precio».\n2. Escriba aquí un precio anterior **más alto**.\n3. La tienda muestra el precio tachado y el % de ahorro.\n> Déjelo vacío si no hay oferta. Debe ser mayor que el precio o se ignora.'],
  'help.pCost.t': ['Cost price', 'Prix de revient', 'Precio de coste'],
  'help.pCost.b': [
    'What the product **costs you** (purchase + import). It is never shown to customers.\n- It is used in the reports to compute your **margin**.\n- Optional, but recommended.',
    'Ce que le produit **vous coûte** (achat + import). Il n’est jamais montré aux clientes.\n- Il sert dans les rapports à calculer votre **marge**.\n- Facultatif, mais recommandé.',
    'Lo que el producto **le cuesta** (compra + importación). Nunca se muestra a las clientas.\n- Se usa en los informes para calcular su **margen**.\n- Opcional, pero recomendado.'],
  'help.pWeight.t': ['Weight', 'Poids', 'Peso'],
  'help.pWeight.b': [
    'Weight in **grams**, packaging included.\n- It decides the shipping price when a rate is “per kg” or limited by weight.\n- The conversion to ounces is shown next to the label.\n> A wrong weight gives a wrong shipping price: weigh one product once, it is worth it.',
    'Poids en **grammes**, emballage compris.\n- Il détermine le prix de livraison quand un tarif est « au kilo » ou limité par poids.\n- La conversion en onces s’affiche à côté du libellé.\n> Un poids faux donne un mauvais prix de livraison : pesez un produit une fois, ça vaut le coup.',
    'Peso en **gramos**, con embalaje.\n- Decide el precio de envío cuando una tarifa es «por kg» o limitada por peso.\n- La conversión a onzas aparece junto a la etiqueta.\n> Un peso erróneo da un precio de envío erróneo: pese un producto una vez, merece la pena.'],
  'help.pStock.t': ['Stock and alert threshold', 'Stock et seuil d’alerte', 'Stock y umbral de alerta'],
  'help.pStock.b': [
    '- **Stock**: how many units you have. For an existing product, adjust it from Inventory so every change is recorded.\n- **Alert threshold**: when the stock falls to this number, the product shows as “low stock” and you get an alert.\n- Switch off stock tracking for items that never run out (gift cards, services).\n> Reserved units (orders being paid) are subtracted automatically.',
    '- **Stock** : combien d’unités vous avez. Pour un produit existant, ajustez-le depuis Inventaire pour que chaque changement soit tracé.\n- **Seuil d’alerte** : quand le stock descend à ce nombre, le produit passe en « stock bas » et vous êtes prévenu.\n- Désactivez le suivi du stock pour ce qui ne manque jamais (cartes cadeaux, services).\n> Les unités réservées (commandes en cours de paiement) sont retirées automatiquement.',
    '- **Stock**: cuántas unidades tiene. En un producto existente, ajústelo desde Inventario para registrar cada cambio.\n- **Umbral de alerta**: cuando el stock baja a este número, el producto pasa a «poco stock» y recibe un aviso.\n- Desactive el seguimiento para lo que nunca se agota (tarjetas regalo, servicios).\n> Las unidades reservadas (pedidos en pago) se restan solas.'],
  'help.pOptions.t': ['Options of a variant', 'Options d’une déclinaison', 'Opciones de una variante'],
  'help.pOptions.b': [
    'Options describe **what makes this variant different**.\n1. Press “Add an option”.\n2. Name: the kind of choice (Size, Colour, Scent).\n3. Value: this variant’s choice (250 ml, Rose).\n> Customers pick among the values you enter, so keep them short and consistent.',
    'Les options décrivent **ce qui distingue cette déclinaison**.\n1. Appuyez sur « Ajouter une option ».\n2. Nom : le type de choix (Taille, Couleur, Parfum).\n3. Valeur : le choix de cette déclinaison (250 ml, Rose).\n> Les clientes choisissent parmi les valeurs saisies : gardez-les courtes et cohérentes.',
    'Las opciones describen **lo que distingue esta variante**.\n1. Pulse «Añadir opción».\n2. Nombre: el tipo de elección (Talla, Color, Aroma).\n3. Valor: la elección de esta variante (250 ml, Rosa).\n> Las clientas eligen entre los valores que escriba: manténgalos cortos y coherentes.'],
  'help.pSlug.t': ['Web address (slug)', 'Adresse web (slug)', 'Dirección web (slug)'],
  'help.pSlug.b': [
    'The end of the product’s web address, e.g. `shea-butter-250` → `…/products/shea-butter-250`.\n- Leave it empty: it is built from the name.\n- Only letters, numbers and dashes.\n> Avoid changing it on a product that is already shared or indexed by Google.',
    'La fin de l’adresse web du produit, ex. `beurre-de-karite-250` → `…/products/beurre-de-karite-250`.\n- Laissez vide : il est construit à partir du nom.\n- Lettres, chiffres et tirets seulement.\n> Évitez de le changer sur un produit déjà partagé ou référencé par Google.',
    'El final de la dirección web del producto, p. ej. `manteca-karite-250` → `…/products/manteca-karite-250`.\n- Déjelo vacío: se crea a partir del nombre.\n- Solo letras, números y guiones.\n> Evite cambiarlo en un producto ya compartido o indexado por Google.'],
  'help.pSeo.t': ['Google appearance (SEO)', 'Apparence dans Google (SEO)', 'Aspecto en Google (SEO)'],
  'help.pSeo.b': [
    'What Google shows when your product appears in search results.\n- **SEO title**: up to about 60 characters. Put the product name and its main benefit.\n- **SEO description**: up to about 160 characters. One clear sentence that makes people click.\n> Both are optional: without them, the name and short description are used.',
    'Ce que Google affiche quand votre produit apparaît dans les résultats de recherche.\n- **Titre SEO** : environ 60 caractères. Mettez le nom du produit et son principal atout.\n- **Description SEO** : environ 160 caractères. Une phrase claire qui donne envie de cliquer.\n> Les deux sont facultatifs : sans eux, le nom et la description courte sont utilisés.',
    'Lo que Google muestra cuando su producto aparece en los resultados.\n- **Título SEO**: unos 60 caracteres. Ponga el nombre y su principal ventaja.\n- **Descripción SEO**: unos 160 caracteres. Una frase clara que invite a hacer clic.\n> Ambos son opcionales: sin ellos se usan el nombre y la descripción corta.'],
  'help.pSections.t': ['Extra sections', 'Sections supplémentaires', 'Secciones adicionales'],
  'help.pSections.b': [
    'Collapsible blocks shown under the description (e.g. “Ingredients”, “How to use”, “Care”).\n1. Press “Add a section”.\n2. Give it a short title.\n3. Write the content.\n> Empty sections are ignored.',
    'Des blocs dépliables affichés sous la description (ex. « Ingrédients », « Mode d’emploi », « Entretien »).\n1. Appuyez sur « Ajouter une section ».\n2. Donnez-lui un titre court.\n3. Écrivez le contenu.\n> Les sections vides sont ignorées.',
    'Bloques desplegables bajo la descripción (p. ej. «Ingredientes», «Modo de uso», «Cuidados»).\n1. Pulse «Añadir sección».\n2. Dele un título corto.\n3. Escriba el contenido.\n> Las secciones vacías se ignoran.'],
  'help.pWarning.t': ['Warning shown to customers', 'Avertissement affiché aux clientes', 'Aviso para las clientas'],
  'help.pWarning.b': [
    'A short notice displayed on the product page, in a highlighted box. Examples: “Keep away from children”, “Patch test before use”.\n> Leave it empty if there is nothing to warn about.',
    'Un court message affiché sur la fiche produit, dans un encadré. Exemples : « Tenir hors de portée des enfants », « Faire un test sur une petite zone avant usage ».\n> Laissez vide s’il n’y a rien à signaler.',
    'Un aviso corto en la ficha del producto, en un recuadro. Ejemplos: «Mantener fuera del alcance de los niños», «Hacer una prueba previa».\n> Déjelo vacío si no hay nada que advertir.'],
  'help.pAttrSet.t': ['Attribute set', 'Jeu de caractéristiques', 'Conjunto de características'],
  'help.pAttrSet.b': [
    'A ready-made list of **technical details** that fits a kind of product (e.g. “Hair care” asks for hair type, volume…).\n1. Choose the set that matches your product.\n2. The matching fields appear below: fill them in.\n3. Fields marked * are required before publishing.\n> Changing the set clears the details already entered.',
    'Une liste prête à l’emploi de **caractéristiques techniques** adaptée à un type de produit (ex. « Soins cheveux » demande le type de cheveux, le volume…).\n1. Choisissez le jeu qui correspond au produit.\n2. Les champs correspondants s’affichent dessous : remplissez-les.\n3. Les champs marqués * sont obligatoires pour publier.\n> Changer de jeu efface les caractéristiques déjà saisies.',
    'Una lista lista para usar de **características técnicas** según el tipo de producto (p. ej. «Cuidado capilar» pide tipo de cabello, volumen…).\n1. Elija el conjunto que corresponde.\n2. Aparecen los campos: rellénelos.\n3. Los campos con * son obligatorios para publicar.\n> Cambiar de conjunto borra lo ya escrito.'],
  'help.pFlags.t': ['Shipping and legal flags', 'Indicateurs livraison et légal', 'Indicadores de envío y legales'],
  'help.pFlags.b': [
    'Tick what applies: these flags change **which carriers can ship** the product and which warnings are shown.\n- **Fragile**: extra care when packing.\n- **Flammable** (perfumes, nail polish, aerosols): excluded from carriers that refuse it.\n- **Lithium battery** (hair dryers, shavers): same, some services refuse it.\n- **Prop 65**: California warning for certain chemicals.\n> When in doubt, tick it: it is safer than a refused parcel.',
    'Cochez ce qui s’applique : ces indicateurs changent **quels transporteurs peuvent expédier** le produit et quels avertissements s’affichent.\n- **Fragile** : soin supplémentaire à l’emballage.\n- **Inflammable** (parfums, vernis, aérosols) : exclu des transporteurs qui le refusent.\n- **Batterie lithium** (sèche-cheveux, rasoirs) : idem, certains services la refusent.\n- **Prop 65** : avertissement californien pour certains produits chimiques.\n> Dans le doute, cochez : mieux vaut cela qu’un colis refusé.',
    'Marque lo que corresponda: estos indicadores cambian **qué transportistas pueden enviar** el producto y qué avisos se muestran.\n- **Frágil**: más cuidado al embalar.\n- **Inflamable** (perfumes, esmaltes, aerosoles): se excluye de los transportistas que lo rechazan.\n- **Batería de litio** (secadores, afeitadoras): igual, algunos servicios la rechazan.\n- **Prop 65**: aviso de California para ciertos químicos.\n> En caso de duda, márquelo: es mejor que un paquete rechazado.'],
  'help.pHandling.t': ['Handling time', 'Délai de préparation', 'Plazo de preparación'],
  'help.pHandling.b': [
    'Business days **you** need to prepare and hand over the parcel, before the carrier’s transit time.\n- It is added to the delivery estimate shown to customers.\n- Empty = the shop’s default handling time (Settings › Shipping).',
    'Jours ouvrés dont **vous** avez besoin pour préparer et remettre le colis, avant le délai du transporteur.\n- Il s’ajoute à l’estimation de livraison montrée aux clientes.\n- Vide = le délai par défaut de la boutique (Réglages › Livraison).',
    'Días hábiles que **usted** necesita para preparar y entregar el paquete, antes del tránsito del transportista.\n- Se suma a la estimación de entrega mostrada a las clientas.\n- Vacío = el plazo por defecto de la tienda (Ajustes › Envío).'],
  'help.pVideo.t': ['Product video', 'Vidéo du produit', 'Vídeo del producto'],
  'help.pVideo.b': [
    'Paste the web address of a video (YouTube or Vimeo, or a direct file link starting with https://).\n1. Open your video and copy its address bar link.\n2. Paste it here.\n> The video appears in the product gallery.',
    'Collez l’adresse web d’une vidéo (YouTube ou Vimeo, ou un lien direct vers un fichier commençant par https://).\n1. Ouvrez votre vidéo et copiez le lien de la barre d’adresse.\n2. Collez-le ici.\n> La vidéo apparaît dans la galerie du produit.',
    'Pegue la dirección web de un vídeo (YouTube o Vimeo, o un enlace directo que empiece por https://).\n1. Abra su vídeo y copie el enlace de la barra de direcciones.\n2. Péguelo aquí.\n> El vídeo aparece en la galería del producto.'],
  'help.pStatus.t': ['Publication status', 'Statut de publication', 'Estado de publicación'],
  'help.pStatus.b': [
    '- **Draft**: only you can see it. Use it while you prepare.\n- **Published**: visible and sellable.\n- **Scheduled**: goes live by itself at the date you choose.\n- **Archived**: hidden, but kept (old orders still show it).\n> Choose the status then press “Apply”. A product needs a name, a price and a photo to be published: the alert box tells you what is missing.',
    '- **Brouillon** : vous seule le voyez. À utiliser pendant la préparation.\n- **Publié** : visible et vendable.\n- **Planifié** : passe en ligne tout seul à la date choisie.\n- **Archivé** : masqué mais conservé (les anciennes commandes le montrent encore).\n> Choisissez le statut puis appuyez sur « Appliquer ». Un produit doit avoir un nom, un prix et une photo pour être publié : l’encadré d’alerte indique ce qui manque.',
    '- **Borrador**: solo usted lo ve. Úselo mientras prepara.\n- **Publicado**: visible y vendible.\n- **Programado**: se publica solo en la fecha elegida.\n- **Archivado**: oculto pero conservado (los pedidos antiguos lo muestran).\n> Elija el estado y pulse «Aplicar». Un producto necesita nombre, precio y foto para publicarse: el aviso indica lo que falta.'],
  'help.pPhotos.t': ['Product photos', 'Photos du produit', 'Fotos del producto'],
  'help.pPhotos.b': [
    '1. Press “Add photos” and pick from the library (or upload new ones there).\n2. The **first** photo is the main one, shown in lists.\n3. Use the arrows to change the order, the ✕ to remove a photo from this product (it stays in the library).\n> Square photos on a clean background look best. The Photo studio can cut out the background for you.',
    '1. Appuyez sur « Ajouter des photos » et choisissez dans la bibliothèque (ou importez-en de nouvelles).\n2. La **première** photo est la principale, affichée dans les listes.\n3. Utilisez les flèches pour changer l’ordre, la ✕ pour retirer une photo de ce produit (elle reste dans la bibliothèque).\n> Des photos carrées sur fond uni rendent mieux. Le Studio photo peut détourer le fond pour vous.',
    '1. Pulse «Añadir fotos» y elija de la biblioteca (o suba nuevas).\n2. La **primera** foto es la principal, mostrada en las listas.\n3. Use las flechas para el orden y la ✕ para quitarla de este producto (sigue en la biblioteca).\n> Las fotos cuadradas con fondo limpio quedan mejor. El Estudio de fotos puede recortar el fondo.'],

  // Médiathèque
  'help.mediaAuto.t': ['Auto-enhance', 'Amélioration automatique', 'Mejora automática'],
  'help.mediaAuto.b': [
    'When ON, each uploaded photo is processed for you:\n- background removed and replaced by clean white,\n- light corrected, soft shadow added,\n- cropped to a square.\n- Turn it **off** to keep the photo exactly as it is (faster upload).\n> Processing happens in the background: you will see an hourglass, then the photo.',
    'Quand c’est activé, chaque photo importée est traitée pour vous :\n- fond retiré et remplacé par du blanc net,\n- lumière corrigée, ombre douce ajoutée,\n- recadrage en carré.\n- **Désactivez** pour garder la photo telle quelle (envoi plus rapide).\n> Le traitement se fait en arrière-plan : vous verrez un sablier, puis la photo.',
    'Si está activado, cada foto subida se procesa por usted:\n- fondo quitado y sustituido por blanco limpio,\n- luz corregida, sombra suave añadida,\n- recorte cuadrado.\n- **Desactívelo** para conservar la foto tal cual (subida más rápida).\n> El proceso va en segundo plano: verá un reloj de arena y luego la foto.'],

  // Coupons
  'help.couponType.t': ['Kind of discount', 'Type de remise', 'Tipo de descuento'],
  'help.couponType.b': [
    '- **Percent**: e.g. 10 = 10% off the cart.\n- **Fixed amount**: e.g. $5 off the cart.\n- **Free shipping**: removes the shipping cost.\nFill in only the field that matches the type you chose.',
    '- **Pourcentage** : ex. 10 = 10 % de réduction sur le panier.\n- **Montant fixe** : ex. 5 $ de réduction sur le panier.\n- **Livraison offerte** : supprime les frais de port.\nRemplissez seulement le champ qui correspond au type choisi.',
    '- **Porcentaje**: p. ej. 10 = 10 % de descuento en el carrito.\n- **Importe fijo**: p. ej. 5 $ de descuento.\n- **Envío gratis**: elimina el coste de envío.\nRellene solo el campo que corresponde al tipo elegido.'],
  'help.couponLimits.t': ['Usage limits', 'Limites d’utilisation', 'Límites de uso'],
  'help.couponLimits.b': [
    '- **Total uses**: the code stops working after this many orders (all customers together).\n- **Per customer**: how many times one person can use it (1 = once).\n- Empty = no limit.\n> For a launch offer, try 100 total uses and 1 per customer.',
    '- **Utilisations totales** : le code cesse de marcher après ce nombre de commandes (toutes clientes confondues).\n- **Par cliente** : combien de fois une même personne peut l’utiliser (1 = une fois).\n- Vide = pas de limite.\n> Pour une offre de lancement, essayez 100 utilisations au total et 1 par cliente.',
    '- **Usos totales**: el código deja de funcionar tras este número de pedidos (todas las clientas).\n- **Por clienta**: cuántas veces puede usarlo una persona (1 = una vez).\n- Vacío = sin límite.\n> Para un lanzamiento, pruebe 100 usos totales y 1 por clienta.'],
  'help.couponMin.t': ['Minimum cart', 'Panier minimum', 'Carrito mínimo'],
  'help.couponMin.b': [
    'The code only works if the cart reaches this amount (before shipping).\n> Example: “$5 off from $40” — set the amount to 5 and the minimum cart to 40.',
    'Le code ne fonctionne que si le panier atteint ce montant (hors livraison).\n> Exemple : « 5 $ dès 40 $ » — mettez le montant à 5 et le panier minimum à 40.',
    'El código solo funciona si el carrito alcanza este importe (sin envío).\n> Ejemplo: «5 $ desde 40 $» — ponga el importe en 5 y el mínimo en 40.'],
  'help.firstOrder.t': ['First order only', 'Première commande seulement', 'Solo primer pedido'],
  'help.firstOrder.b': [
    'When ON, the code is refused for customers who have already placed an order.\n> A great welcome offer for new customers: combine it with 1 use per customer.',
    'Activé, le code est refusé aux clientes qui ont déjà commandé.\n> Très bien pour une offre de bienvenue : combinez-le avec 1 utilisation par cliente.',
    'Activado, el código se rechaza a las clientas que ya han comprado.\n> Ideal para una oferta de bienvenida: combínelo con 1 uso por clienta.'],

  // Promotions
  'help.promoType.t': ['Kind of promotion', 'Type de promotion', 'Tipo de promoción'],
  'help.promoType.b': [
    'A promotion applies **automatically** (no code needed) to the products you target.\n- **% off / Amount off**: a discount on the targeted products.\n- **Bundle**: buy X, pay Y (e.g. buy 3 pay 2).\n- **Free gift**: a gift added once the cart reaches the threshold.\n- **Free shipping**: shipping offered once the cart reaches the threshold.\n1. Choose the type. 2. Fill the matching fields. 3. Target products or aisles. 4. Set the dates.',
    'Une promotion s’applique **automatiquement** (sans code) aux produits ciblés.\n- **% de réduction / Montant offert** : une remise sur les produits ciblés.\n- **Lot** : achetez X, payez Y (ex. 3 achetés = 2 payés).\n- **Cadeau offert** : un cadeau ajouté dès que le panier atteint le seuil.\n- **Livraison offerte** : frais de port offerts dès que le panier atteint le seuil.\n1. Choisissez le type. 2. Remplissez les champs correspondants. 3. Ciblez des produits ou des rayons. 4. Fixez les dates.',
    'Una promoción se aplica **automáticamente** (sin código) a los productos elegidos.\n- **% de descuento / Importe**: descuento en los productos elegidos.\n- **Pack**: compra X, paga Y (p. ej. compra 3 paga 2).\n- **Regalo**: un regalo cuando el carrito alcanza el umbral.\n- **Envío gratis**: envío gratis cuando el carrito alcanza el umbral.\n1. Elija el tipo. 2. Rellene los campos. 3. Elija productos o categorías. 4. Fije las fechas.'],
  'help.promoBuy.t': ['Buy X, pay Y', 'X achetés, Y payés', 'Compra X, paga Y'],
  'help.promoBuy.b': [
    '- **Buy**: how many items the customer must take.\n- **Pay**: how many she actually pays for.\n> Buy 3 / pay 2 = the cheapest item is free. Buy 2 / pay 1 = “second one free”.',
    '- **Achetés** : combien d’articles la cliente doit prendre.\n- **Payés** : combien elle paie réellement.\n> 3 achetés / 2 payés = l’article le moins cher est offert. 2 achetés / 1 payé = « le deuxième offert ».',
    '- **Compra**: cuántos artículos debe llevar.\n- **Paga**: cuántos paga realmente.\n> Compra 3 / paga 2 = el más barato es gratis. Compra 2 / paga 1 = «el segundo gratis».'],
  'help.promoThreshold.t': ['Cart threshold', 'Seuil du panier', 'Umbral del carrito'],
  'help.promoThreshold.b': [
    'The amount the cart must reach for the promotion to trigger (before shipping).\n> Example: free gift from $60 — set the threshold to 60.',
    'Le montant que le panier doit atteindre pour déclencher la promotion (hors livraison).\n> Exemple : cadeau offert dès 60 $ — mettez le seuil à 60.',
    'El importe que debe alcanzar el carrito para activar la promoción (sin envío).\n> Ejemplo: regalo desde 60 $ — ponga el umbral en 60.'],
  'help.promoGift.t': ['Free gift', 'Cadeau offert', 'Regalo'],
  'help.promoGift.b': [
    'Pick the variants offered when the promotion triggers.\n1. Type to search a product.\n2. Pick the right variant.\n> A gift still uses stock: keep an eye on it.',
    'Choisissez les déclinaisons offertes quand la promotion se déclenche.\n1. Tapez pour chercher un produit.\n2. Choisissez la bonne déclinaison.\n> Un cadeau consomme du stock : gardez-le à l’œil.',
    'Elija las variantes que se regalan al activarse la promoción.\n1. Escriba para buscar un producto.\n2. Elija la variante correcta.\n> Un regalo consume stock: vigílelo.'],
  'help.promoPriority.t': ['Priority', 'Priorité', 'Prioridad'],
  'help.promoPriority.b': [
    'When several promotions could apply to the same product, the one with the **highest number** wins.\n> Leave 0 if you have only one promotion at a time.',
    'Quand plusieurs promotions peuvent s’appliquer au même produit, celle qui a le **nombre le plus élevé** l’emporte.\n> Laissez 0 si vous n’avez qu’une promotion à la fois.',
    'Si varias promociones pueden aplicarse al mismo producto, gana la de **número más alto**.\n> Deje 0 si solo tiene una promoción a la vez.'],

  // Livraison
  'help.zoneStates.t': ['Zone states', 'États de la zone', 'Estados de la zona'],
  'help.zoneStates.b': [
    'List the US states this zone covers, using the 2-letter code (CA, NY, TX…).\n1. Type a code, then press Enter (or comma).\n2. Repeat for each state.\n> Leave it empty to cover **every** state not handled by another zone.',
    'Listez les États américains couverts par cette zone, avec le code à 2 lettres (CA, NY, TX…).\n1. Tapez un code puis appuyez sur Entrée (ou virgule).\n2. Recommencez pour chaque État.\n> Laissez vide pour couvrir **tous** les États non gérés par une autre zone.',
    'Liste los estados de EE. UU. que cubre la zona, con el código de 2 letras (CA, NY, TX…).\n1. Escriba un código y pulse Intro (o coma).\n2. Repita por cada estado.\n> Déjelo vacío para cubrir **todos** los estados no tratados por otra zona.'],
  'help.rateType.t': ['Kind of shipping rate', 'Type de tarif de livraison', 'Tipo de tarifa de envío'],
  'help.rateType.b': [
    '- **Flat price**: one price whatever the cart.\n- **By weight**: base price + price per kg.\n- **By cart total**: the price depends on the cart amount (use the min / max cart fields).\n- **Pickup**: the customer collects the order, usually free.\n- **Local delivery**: your own delivery in a nearby area.\nThe optional limits (cart amount, weight, ZIP) decide when the rate is offered.\n> To offer free shipping, fill “Free from”.',
    '- **Prix fixe** : un prix unique, quel que soit le panier.\n- **Selon le poids** : prix de base + prix au kilo.\n- **Selon le montant du panier** : le prix dépend du montant (utilisez les champs panier min / max).\n- **Retrait** : la cliente vient chercher sa commande, souvent gratuit.\n- **Livraison locale** : votre propre livraison dans une zone proche.\nLes limites facultatives (montant, poids, code postal) décident quand le tarif est proposé.\n> Pour offrir la livraison, remplissez « Gratuit à partir de ».',
    '- **Precio fijo**: un precio único.\n- **Según el peso**: precio base + precio por kg.\n- **Según el importe**: el precio depende del carrito (use los campos de carrito mín / máx).\n- **Recogida**: la clienta recoge el pedido, normalmente gratis.\n- **Entrega local**: su propio reparto en una zona cercana.\nLos límites opcionales (importe, peso, código postal) deciden cuándo se ofrece.\n> Para ofrecer envío gratis, rellene «Gratis desde».'],
  'help.rateFree.t': ['Free shipping threshold', 'Seuil de livraison offerte', 'Umbral de envío gratis'],
  'help.rateFree.b': [
    'From this cart amount, the shipping price of this rate becomes **$0**.\n> A threshold slightly above your average basket nudges customers to add one more item.',
    'À partir de ce montant de panier, le prix de livraison de ce tarif passe à **0 $**.\n> Un seuil un peu au-dessus de votre panier moyen incite à ajouter un article de plus.',
    'Desde este importe del carrito, el precio de envío de esta tarifa pasa a **0 $**.\n> Un umbral algo por encima de su cesta media anima a añadir un artículo más.'],
  'help.zipPrefixes.t': ['ZIP code prefixes', 'Préfixes de code postal', 'Prefijos de código postal'],
  'help.zipPrefixes.b': [
    'Restrict the rate to some areas by the **first digits** of the ZIP code.\n- `900` covers 90001, 90045…\n- `10` covers all ZIPs starting with 10.\n1. Type a prefix, press Enter.\n2. Repeat as needed.\n> Empty = the whole zone.',
    'Limitez le tarif à certaines zones grâce aux **premiers chiffres** du code postal.\n- `900` couvre 90001, 90045…\n- `10` couvre tous les codes commençant par 10.\n1. Tapez un préfixe, appuyez sur Entrée.\n2. Recommencez au besoin.\n> Vide = toute la zone.',
    'Limite la tarifa a ciertas áreas por los **primeros dígitos** del código postal.\n- `900` cubre 90001, 90045…\n- `10` cubre todos los que empiezan por 10.\n1. Escriba un prefijo y pulse Intro.\n2. Repita si hace falta.\n> Vacío = toda la zona.'],
  'help.hazmat.t': ['Flammable and lithium items', 'Articles inflammables et lithium', 'Artículos inflamables y de litio'],
  'help.hazmat.b': [
    'Some services refuse perfumes, aerosols or batteries.\n- Tick **only** if this rate is allowed to carry them.\n- A cart containing such an item will only be offered the rates that allow it.',
    'Certains services refusent parfums, aérosols ou batteries.\n- Cochez **seulement** si ce tarif a le droit de les transporter.\n- Un panier contenant un tel article ne se verra proposer que les tarifs qui l’autorisent.',
    'Algunos servicios rechazan perfumes, aerosoles o baterías.\n- Marque **solo** si esta tarifa puede transportarlos.\n- Un carrito con uno de esos artículos solo verá las tarifas que lo permiten.'],
  'help.trackingUrl.t': ['Tracking link', 'Lien de suivi', 'Enlace de seguimiento'],
  'help.trackingUrl.b': [
    'The carrier’s tracking page, with `{{number}}` where the tracking number goes.\n> Example: `https://tools.usps.com/go/TrackConfirmAction?tLabels={{number}}`\nCustomers get a “Track my parcel” button that opens the right page.',
    'La page de suivi du transporteur, avec `{{number}}` à l’endroit du numéro de suivi.\n> Exemple : `https://tools.usps.com/go/TrackConfirmAction?tLabels={{number}}`\nLes clientes ont un bouton « Suivre mon colis » qui ouvre la bonne page.',
    'La página de seguimiento del transportista, con `{{number}}` donde va el número.\n> Ejemplo: `https://tools.usps.com/go/TrackConfirmAction?tLabels={{number}}`\nLas clientas tienen un botón «Seguir mi paquete» que abre la página correcta.'],
  'help.trackingPattern.t': ['Tracking number pattern', 'Format du numéro de suivi', 'Formato del número de seguimiento'],
  'help.trackingPattern.b': [
    'An optional rule that checks the tracking number you type is plausible (a typing slip is caught before the customer is notified).\n- Leave it empty if you do not know it: no check is done.\n- It is written as a “regular expression”, e.g. `^94\\d{20}$`.',
    'Une règle facultative qui vérifie que le numéro de suivi saisi est plausible (une faute de frappe est repérée avant que la cliente soit prévenue).\n- Laissez vide si vous ne la connaissez pas : aucun contrôle n’est fait.\n- Elle s’écrit en « expression régulière », ex. `^94\\d{20}$`.',
    'Una regla opcional que comprueba que el número de seguimiento sea plausible (un error de tecleo se detecta antes de avisar a la clienta).\n- Déjela vacía si no la conoce: no se comprueba.\n- Se escribe como «expresión regular», p. ej. `^94\\d{20}$`.'],

  // Catalogue
  'help.catParent.t': ['Parent aisle', 'Rayon parent', 'Categoría principal'],
  'help.catParent.b': [
    'Pick a parent to make this aisle a **sub-aisle** (e.g. “Face” under “Beauty”).\n- “Top level” = a main aisle in the menu.\n- Sub-aisles show indented with ↳ in lists.\n> Keep to 2 levels: deeper menus are hard to use on a phone.',
    'Choisissez un parent pour faire de ce rayon un **sous-rayon** (ex. « Visage » sous « Beauté »).\n- « Niveau principal » = un rayon principal dans le menu.\n- Les sous-rayons sont décalés avec ↳ dans les listes.\n> Restez sur 2 niveaux : des menus plus profonds sont pénibles sur téléphone.',
    'Elija un padre para convertir esta categoría en **subcategoría** (p. ej. «Rostro» bajo «Belleza»).\n- «Nivel principal» = categoría principal del menú.\n- Las subcategorías aparecen con ↳ en las listas.\n> Quédese en 2 niveles: menús más profundos cuestan en el móvil.'],
  'help.collType.t': ['Hand-picked or automatic', 'Manuelle ou automatique', 'Manual o automática'],
  'help.collType.b': [
    '- **Hand-picked**: you choose each product yourself.\n- **Automatic**: the collection fills itself from rules (new items, price under…, on sale, featured). New products that match join it **on their own**.\n> Automatic is perfect for “New arrivals” or “Under $20”.',
    '- **Choix manuel** : vous choisissez chaque produit vous-même.\n- **Automatique** : la collection se remplit seule selon des règles (nouveautés, prix inférieur à…, en promo, mis en avant). Les nouveaux produits qui correspondent la rejoignent **tout seuls**.\n> L’automatique est parfait pour « Nouveautés » ou « Moins de 20 $ ».',
    '- **Manual**: usted elige cada producto.\n- **Automática**: se llena sola según reglas (novedades, precio inferior a…, en oferta, destacados). Los productos nuevos que cumplan se unen **solos**.\n> La automática es ideal para «Novedades» o «Menos de 20 $».'],
  'help.collRules.t': ['Automatic rules', 'Règles automatiques', 'Reglas automáticas'],
  'help.collRules.b': [
    'Fill one or several rules; a product must match **all** of them.\n- **Added in the last X days**: new arrivals.\n- **Price under**: bargains.\n- **Only on sale** / **Only featured**.\n> Leave a rule empty to ignore it.',
    'Remplissez une ou plusieurs règles ; un produit doit les respecter **toutes**.\n- **Ajoutés depuis X jours** : nouveautés.\n- **Prix inférieur à** : petits prix.\n- **Seulement en promo** / **Seulement mis en avant**.\n> Laissez une règle vide pour l’ignorer.',
    'Rellene una o varias reglas; un producto debe cumplir **todas**.\n- **Añadidos en los últimos X días**: novedades.\n- **Precio inferior a**: precios bajos.\n- **Solo en oferta** / **Solo destacados**.\n> Deje una regla vacía para ignorarla.'],
  'help.giftCard.t': ['Gift card', 'Carte cadeau', 'Tarjeta regalo'],
  'help.giftCard.b': [
    '1. Enter the amount.\n2. Enter the recipient’s e-mail: she receives the code by message.\n3. Optionally set an expiry date and the message language.\nThe code can then be used at checkout until the balance reaches $0.\n> Leave the e-mail empty to create a code you hand over yourself.',
    '1. Saisissez le montant.\n2. Saisissez l’e-mail de la destinataire : elle reçoit le code par message.\n3. Fixez si besoin une date d’expiration et la langue du message.\nLe code s’utilise ensuite au paiement jusqu’à ce que le solde atteigne 0 $.\n> Laissez l’e-mail vide pour créer un code que vous remettez vous-même.',
    '1. Escriba el importe.\n2. Escriba el e-mail de la destinataria: recibe el código por mensaje.\n3. Opcionalmente, fije una caducidad y el idioma.\nEl código se usa al pagar hasta que el saldo llegue a 0 $.\n> Deje el e-mail vacío para crear un código que entrega usted.'],
  'help.bannerPlacement.t': ['Banner placement', 'Emplacement de la bannière', 'Ubicación del banner'],
  'help.bannerPlacement.b': [
    'Where the banner shows in the shop: the home slider, a strip above the header, a block in the middle of a page…\n> Several banners in the same place rotate or stack in the order of their “Display order”.',
    'L’endroit où la bannière s’affiche dans la boutique : le slider d’accueil, un bandeau au-dessus de l’en-tête, un bloc au milieu d’une page…\n> Plusieurs bannières au même endroit tournent ou s’empilent selon leur « Ordre d’affichage ».',
    'El lugar donde se muestra el banner: el slider de inicio, una franja sobre la cabecera, un bloque en medio de una página…\n> Varios banners en el mismo sitio rotan o se apilan según su «Orden de visualización».'],
  'help.bannerImages.t': ['Banner images', 'Images de la bannière', 'Imágenes del banner'],
  'help.bannerImages.b': [
    '- **Desktop image**: wide format (about 1600×600).\n- **Mobile image**: tall or square format (about 800×900), so the text stays readable on a phone.\n> No mobile image? The desktop one is cropped automatically, which can hide the subject.',
    '- **Image ordinateur** : format large (environ 1600×600).\n- **Image mobile** : format haut ou carré (environ 800×900), pour que le texte reste lisible sur téléphone.\n> Pas d’image mobile ? L’image ordinateur est recadrée automatiquement, ce qui peut cacher le sujet.',
    '- **Imagen de escritorio**: formato ancho (unos 1600×600).\n- **Imagen móvil**: formato alto o cuadrado (unos 800×900) para que el texto se lea en el móvil.\n> ¿Sin imagen móvil? Se recorta la de escritorio, lo que puede ocultar el motivo.'],

  // Marketing
  'help.campChannels.t': ['Channels', 'Canaux d’envoi', 'Canales de envío'],
  'help.campChannels.b': [
    '- **E-mail**: reaches subscribers by e-mail (best for long messages).\n- **Push**: a notification on phones and browsers that allowed it (short and immediate).\n- **In-app**: a message in the customer’s account.\nOnly customers who **agreed** to marketing messages receive it.',
    '- **E-mail** : touche les abonnées par e-mail (idéal pour les messages longs).\n- **Notification** : une alerte sur les téléphones et navigateurs qui l’ont autorisée (courte et immédiate).\n- **Dans le compte** : un message dans l’espace de la cliente.\nSeules les clientes qui ont **accepté** les messages marketing le reçoivent.',
    '- **E-mail**: llega a las suscritas por correo (ideal para mensajes largos).\n- **Notificación**: aviso en móviles y navegadores que lo permitieron (corto e inmediato).\n- **En la cuenta**: un mensaje en el espacio de la clienta.\nSolo lo reciben las clientas que **aceptaron** mensajes de marketing.'],
  'help.campAudience.t': ['Audience', 'Audience', 'Audiencia'],
  'help.campAudience.b': [
    'Choose who receives the campaign: every subscriber, or one **customer group** (VIP, new customers…).\n> Create groups in Customers › Groups to target better: a targeted message sells more than a message to everyone.',
    'Choisissez qui reçoit la campagne : toutes les abonnées, ou un **groupe de clientes** (VIP, nouvelles clientes…).\n> Créez des groupes dans Clientes › Groupes pour mieux cibler : un message ciblé vend plus qu’un message à tout le monde.',
    'Elija quién recibe la campaña: todas las suscritas o un **grupo de clientas** (VIP, nuevas…).\n> Cree grupos en Clientas › Grupos para segmentar: un mensaje segmentado vende más.'],
  'help.mailMarkup.t': ['Formatting an e-mail', 'Mettre en forme un e-mail', 'Dar formato a un e-mail'],
  'help.mailMarkup.b': [
    'Write the message simply; the design (logo, colours, button) is added for you. Separate blocks with a **blank line**.\n- `# Title` → big heading\n- `**bold**` → bold text\n- `- item` → bullet list\n- `> note` → highlighted box\n- `[[{{code}}]]` → big code box\n- `Label :: value` → a line of a summary table\n- `---` → a divider\n- `{{name}}`, `{{number}}`… → replaced by real values (see the list of variables)\n> Use “Send a test” to see the result in your own inbox.',
    'Écrivez le message simplement ; le design (logo, couleurs, bouton) est ajouté pour vous. Séparez les blocs par une **ligne vide**.\n- `# Titre` → grand titre\n- `**gras**` → texte en gras\n- `- élément` → liste à puces\n- `> note` → encadré mis en valeur\n- `[[{{code}}]]` → grand cadre pour un code\n- `Libellé :: valeur` → une ligne d’un tableau récapitulatif\n- `---` → un séparateur\n- `{{name}}`, `{{number}}`… → remplacés par les vraies valeurs (voir la liste des variables)\n> Utilisez « Envoyer un test » pour voir le résultat dans votre boîte mail.',
    'Escriba el mensaje con sencillez; el diseño (logo, colores, botón) se añade solo. Separe los bloques con una **línea en blanco**.\n- `# Título` → encabezado grande\n- `**negrita**` → texto en negrita\n- `- elemento` → lista con viñetas\n- `> nota` → recuadro destacado\n- `[[{{code}}]]` → caja grande para un código\n- `Etiqueta :: valor` → una fila de una tabla resumen\n- `---` → un separador\n- `{{name}}`, `{{number}}`… → se sustituyen por los valores reales (vea la lista de variables)\n> Use «Enviar prueba» para ver el resultado en su bandeja.'],

  // Inventaire
  'help.stockDelta.t': ['Adjusting stock', 'Ajuster le stock', 'Ajustar el stock'],
  'help.stockDelta.b': [
    'Enter the **change**, not the new total.\n- **+10**: you received 10 units.\n- **−2**: 2 units were damaged or lost.\nThen pick the reason: it is saved in the stock history.\n> To set an exact total after counting, use “Stock count”.',
    'Saisissez la **variation**, pas le nouveau total.\n- **+10** : vous avez reçu 10 unités.\n- **−2** : 2 unités abîmées ou perdues.\nChoisissez ensuite le motif : il est conservé dans l’historique du stock.\n> Pour fixer un total exact après comptage, utilisez « Comptage ».',
    'Escriba el **cambio**, no el nuevo total.\n- **+10**: recibió 10 unidades.\n- **−2**: 2 unidades dañadas o perdidas.\nElija el motivo: queda en el historial de stock.\n> Para fijar un total exacto tras contar, use «Recuento».'],
  'help.lots.t': ['Batches and expiry dates', 'Lots et dates de péremption', 'Lotes y caducidades'],
  'help.lots.b': [
    'A batch is a delivery of the same product with its own expiry date.\n1. Add a batch: code, quantity, expiry date, supplier, unit cost.\n2. The shop sells the **oldest expiry first**.\n3. “Expiring soon” lists batches to sell or put on clearance.\n> Leave the date empty for products that do not expire.',
    'Un lot est une livraison d’un même produit avec sa propre date de péremption.\n1. Ajoutez un lot : code, quantité, date de péremption, fournisseur, coût unitaire.\n2. La boutique vend **d’abord le plus proche de la péremption**.\n3. « Bientôt périmés » liste les lots à vendre ou à solder.\n> Laissez la date vide pour les produits qui ne périment pas.',
    'Un lote es una entrega del mismo producto con su propia caducidad.\n1. Añada un lote: código, cantidad, caducidad, proveedor, coste unitario.\n2. La tienda vende **primero el que caduca antes**.\n3. «Próximos a caducar» lista lotes para vender o liquidar.\n> Deje la fecha vacía en productos que no caducan.'],

  // Réglages
  'help.langDefault.t': ['Default language', 'Langue par défaut', 'Idioma por defecto'],
  'help.langDefault.b': [
    'The language you **write** your content in (products, pages…). The other active languages are translated automatically when you save.\n- Only one language can be the default.\n- Customers see the shop in their own language when it is active, otherwise in this one.',
    'La langue dans laquelle vous **écrivez** votre contenu (produits, pages…). Les autres langues actives sont traduites automatiquement à l’enregistrement.\n- Une seule langue peut être la langue par défaut.\n- Les clientes voient la boutique dans leur langue si elle est active, sinon dans celle-ci.',
    'El idioma en el que **escribe** su contenido (productos, páginas…). Los demás idiomas activos se traducen solos al guardar.\n- Solo un idioma puede ser el predeterminado.\n- Las clientas ven la tienda en su idioma si está activo; si no, en este.'],
  'help.roles.t': ['Roles and permissions', 'Rôles et permissions', 'Roles y permisos'],
  'help.roles.b': [
    'A role decides **what a team member can do** (manage products, see orders, refund…).\n1. Open the list and tick one or several roles.\n2. The member gets the sum of their permissions.\n> Give the least access needed. Keep “Owner” for yourself only.',
    'Un rôle décide de **ce qu’un membre de l’équipe peut faire** (gérer les produits, voir les commandes, rembourser…).\n1. Ouvrez la liste et cochez un ou plusieurs rôles.\n2. Le membre obtient l’ensemble de leurs permissions.\n> Donnez le minimum d’accès nécessaire. Gardez « Propriétaire » pour vous seule.',
    'Un rol decide **lo que puede hacer** un miembro del equipo (gestionar productos, ver pedidos, reembolsar…).\n1. Abra la lista y marque uno o varios roles.\n2. El miembro recibe la suma de sus permisos.\n> Dé el mínimo acceso necesario. Reserve «Propietaria» para usted.'],

  // Réglages
  'help.sFreeBar.t': ['Free-shipping progress bar', 'Barre « livraison offerte »', 'Barra de envío gratis'],
  'help.sFreeBar.b': [
    'A bar in the cart that tells customers how much is missing to get free shipping.\n- Enter the cart amount (in $) where shipping becomes free.\n- Leave empty or 0 to hide the bar.\n> Set it a little above your average basket to encourage one more item.',
    'Une barre dans le panier qui indique aux clientes combien il manque pour la livraison offerte.\n- Saisissez le montant de panier (en $) à partir duquel la livraison est gratuite.\n- Laissez vide ou 0 pour masquer la barre.\n> Fixez-le un peu au-dessus de votre panier moyen pour encourager un article de plus.',
    'Una barra en el carrito que indica cuánto falta para el envío gratis.\n- Escriba el importe de carrito (en $) desde el que el envío es gratis.\n- Vacío o 0 para ocultar la barra.\n> Póngalo algo por encima de su cesta media para animar a añadir un artículo.'],
  'help.sOrigin.t': ['Shipping origin state', 'État d’expédition', 'Estado de origen del envío'],
  'help.sOrigin.b': [
    'The 2-letter code of the US state your parcels leave from (e.g. `TX`).\n- It is used to compute **sales tax** and some carrier rates.\n- Use the address where you really pack the orders.',
    'Le code à 2 lettres de l’État américain d’où partent vos colis (ex. `TX`).\n- Il sert à calculer la **taxe de vente** et certains tarifs de transporteurs.\n- Utilisez l’adresse où vous préparez réellement les commandes.',
    'El código de 2 letras del estado de EE. UU. desde donde salen los paquetes (p. ej. `TX`).\n- Sirve para calcular el **impuesto sobre ventas** y algunas tarifas.\n- Use la dirección donde realmente prepara los pedidos.'],
  'help.sVacation.t': ['Vacation mode', 'Mode vacances', 'Modo vacaciones'],
  'help.sVacation.b': [
    'Warn customers that shipping will be slower, without closing the shop.\n1. Switch it on.\n2. Enter the return date (YYYY-MM-DD).\n3. Optionally add extra days to the delivery estimate.\n4. Write the message shown in the shop (translated automatically).\n> Orders keep coming in; they simply show the longer delay.',
    'Prévenez les clientes que l’expédition sera plus lente, sans fermer la boutique.\n1. Activez-le.\n2. Saisissez la date de retour (AAAA-MM-JJ).\n3. Ajoutez si besoin des jours supplémentaires à l’estimation de livraison.\n4. Écrivez le message affiché dans la boutique (traduit automatiquement).\n> Les commandes continuent d’arriver ; elles affichent simplement le délai plus long.',
    'Avise a las clientas de que el envío será más lento, sin cerrar la tienda.\n1. Actívelo.\n2. Escriba la fecha de vuelta (AAAA-MM-DD).\n3. Añada si quiere días extra a la estimación de entrega.\n4. Escriba el mensaje mostrado en la tienda (se traduce solo).\n> Los pedidos siguen llegando; solo muestran el plazo más largo.'],
  'help.sStripe.t': ['Card payments (Stripe)', 'Paiement par carte (Stripe)', 'Pago con tarjeta (Stripe)'],
  'help.sStripe.b': [
    'Stripe lets customers pay by card.\n1. Create a Stripe account and open Developers › API keys.\n2. Paste the **publishable** key here (starts with `pk_`).\n3. The **secret** key never goes here: it is stored on the server.\n> Start with `pk_test_…` keys to try without real money, then switch to `pk_live_…`.',
    'Stripe permet aux clientes de payer par carte.\n1. Créez un compte Stripe puis ouvrez Développeurs › Clés d’API.\n2. Collez ici la clé **publiable** (commence par `pk_`).\n3. La clé **secrète** ne va jamais ici : elle est stockée sur le serveur.\n> Commencez avec des clés `pk_test_…` pour essayer sans argent réel, puis passez à `pk_live_…`.',
    'Stripe permite pagar con tarjeta.\n1. Cree una cuenta Stripe y abra Desarrolladores › Claves de API.\n2. Pegue aquí la clave **publicable** (empieza por `pk_`).\n3. La clave **secreta** nunca va aquí: se guarda en el servidor.\n> Empiece con claves `pk_test_…` para probar sin dinero real y luego pase a `pk_live_…`.'],
  'help.sPaypal.t': ['PayPal', 'PayPal', 'PayPal'],
  'help.sPaypal.b': [
    '1. Create a PayPal Business account and an app in developer.paypal.com.\n2. Paste the app’s **Client ID** here.\n3. Switch PayPal on.\n> The client secret stays on the server, never in this form.',
    '1. Créez un compte PayPal Business et une application sur developer.paypal.com.\n2. Collez ici l’**ID client** de l’application.\n3. Activez PayPal.\n> Le secret client reste sur le serveur, jamais dans ce formulaire.',
    '1. Cree una cuenta PayPal Business y una aplicación en developer.paypal.com.\n2. Pegue aquí el **ID de cliente**.\n3. Active PayPal.\n> El secreto del cliente queda en el servidor, nunca en este formulario.'],
  'help.sPostal.t': ['Postal address', 'Adresse postale', 'Dirección postal'],
  'help.sPostal.b': [
    'Your real mailing address. It is shown at the bottom of marketing e-mails because US law (CAN-SPAM) requires it.\n> A P.O. box or a registered-agent address works.',
    'Votre vraie adresse postale. Elle s’affiche en bas des e-mails marketing car la loi américaine (CAN-SPAM) l’exige.\n> Une boîte postale ou l’adresse d’un agent enregistré convient.',
    'Su dirección postal real. Aparece al pie de los e-mails de marketing porque la ley de EE. UU. (CAN-SPAM) lo exige.\n> Sirve un apartado postal o la dirección de un agente registrado.'],
  'help.sLogos.t': ['Logos and icon', 'Logos et icône', 'Logotipos e icono'],
  'help.sLogos.b': [
    '- **Logo**: shown on the shop header (light background).\n- **Logo for dark / e-mails**: a **white** version, used on coloured bands and in e-mails.\n- **Icon**: the small square image for browser tabs and the phone home screen.\n> Prefer PNG with a transparent background. E-mail apps cannot show SVG or WebP logos.',
    '- **Logo** : affiché dans l’en-tête de la boutique (fond clair).\n- **Logo pour fond sombre / e-mails** : une version **blanche**, utilisée sur les bandeaux colorés et dans les e-mails.\n- **Icône** : le petit carré pour l’onglet du navigateur et l’écran d’accueil du téléphone.\n> Préférez le PNG à fond transparent. Les messageries ne savent pas afficher un logo SVG ou WebP.',
    '- **Logotipo**: se muestra en la cabecera (fondo claro).\n- **Logotipo para fondo oscuro / e-mails**: una versión **blanca** para bandas de color y e-mails.\n- **Icono**: el cuadrado pequeño de la pestaña y de la pantalla de inicio del móvil.\n> Prefiera PNG con fondo transparente. Los correos no muestran logotipos SVG o WebP.'],
  'help.sReservation.t': ['Cart reservation', 'Réservation du panier', 'Reserva del carrito'],
  'help.sReservation.b': [
    'When a customer starts paying, the items are **held for her** for this many minutes so nobody else buys the last one. After that the stock is released automatically.\n> 30 minutes is a good balance.',
    'Quand une cliente commence à payer, les articles sont **gardés pour elle** pendant ce nombre de minutes pour que personne n’achète le dernier. Passé ce délai, le stock est libéré automatiquement.\n> 30 minutes est un bon équilibre.',
    'Cuando una clienta empieza a pagar, los artículos se **reservan para ella** durante estos minutos para que nadie compre el último. Después, el stock se libera solo.\n> 30 minutos es un buen equilibrio.'],
  'help.sMinOrder.t': ['Minimum order', 'Commande minimum', 'Pedido mínimo'],
  'help.sMinOrder.b': [
    'The smallest cart amount (in $) accepted at checkout. Below it, the customer is asked to add items.\n> Leave 0 for no minimum.',
    'Le plus petit montant de panier (en $) accepté au paiement. En dessous, la cliente est invitée à ajouter des articles.\n> Laissez 0 pour aucun minimum.',
    'El importe mínimo del carrito (en $) aceptado al pagar. Por debajo, se pide añadir artículos.\n> Deje 0 para ningún mínimo.'],
  'help.sGuest.t': ['Guest checkout', 'Commande sans compte', 'Compra sin cuenta'],
  'help.sGuest.b': [
    'When ON, customers can order without creating an account. It converts better; she can still create an account afterwards from the confirmation e-mail.',
    'Activé, les clientes peuvent commander sans créer de compte. Cela convertit mieux ; elles peuvent créer un compte après coup depuis l’e-mail de confirmation.',
    'Activado, las clientas pueden comprar sin crear cuenta. Convierte mejor; pueden crear una cuenta después desde el e-mail de confirmación.'],
  'help.sReturns.t': ['Return window', 'Délai de retour', 'Plazo de devolución'],
  'help.sReturns.b': [
    'How many days after delivery a customer may ask for a return.\n- **Opened cosmetics**: tick only if you accept returns on opened beauty products (hygiene rules often forbid it).\n- **Return address**: where parcels must be sent back; it is given to customers in the return label e-mail.',
    'Combien de jours après la livraison une cliente peut demander un retour.\n- **Cosmétiques ouverts** : cochez seulement si vous acceptez le retour de produits de beauté ouverts (l’hygiène l’interdit souvent).\n- **Adresse de retour** : où les colis doivent être renvoyés ; elle est donnée aux clientes dans l’e-mail du retour.',
    'Cuántos días tras la entrega puede pedir una devolución una clienta.\n- **Cosméticos abiertos**: marque solo si acepta devolver productos de belleza abiertos (la higiene suele impedirlo).\n- **Dirección de devolución**: adónde enviar los paquetes; se indica en el e-mail de devolución.'],
  'help.sAdminEmails.t': ['Team alerts', 'Alertes de l’équipe', 'Alertas del equipo'],
  'help.sAdminEmails.b': [
    'The e-mail addresses that receive shop alerts (new order, low stock, dispute…).\n1. Type the addresses separated by commas.\n2. Hours below set when the daily summary is sent and when an abandoned cart or an unshipped order triggers a reminder.',
    'Les adresses e-mail qui reçoivent les alertes de la boutique (nouvelle commande, stock bas, litige…).\n1. Saisissez les adresses séparées par des virgules.\n2. Les heures ci-dessous fixent l’envoi du récapitulatif quotidien et le délai avant un rappel de panier abandonné ou de commande non expédiée.',
    'Los e-mails que reciben las alertas de la tienda (pedido nuevo, poco stock, disputa…).\n1. Escriba las direcciones separadas por comas.\n2. Las horas de abajo fijan el resumen diario y el plazo antes de un aviso de carrito abandonado o pedido sin enviar.'],
  'help.sClearance.t': ['Automatic clearance', 'Déstockage automatique', 'Liquidación automática'],
  'help.sClearance.b': [
    'Lowers the price of batches close to their expiry date, by itself.\n1. Switch it on.\n2. One rule per line, written `days:percent`.\n- `90:40` = within 90 days of expiry, 40% off.\n- `30:60` = within 30 days, 60% off.\n> The strongest matching rule applies. Maximum discount: 90%.',
    'Baisse toute seule le prix des lots proches de leur date de péremption.\n1. Activez-le.\n2. Une règle par ligne, écrite `jours:pourcentage`.\n- `90:40` = à moins de 90 jours de la péremption, 40 % de remise.\n- `30:60` = à moins de 30 jours, 60 %.\n> La règle la plus forte s’applique. Remise maximale : 90 %.',
    'Baja sola el precio de los lotes cercanos a su caducidad.\n1. Actívelo.\n2. Una regla por línea, escrita `días:porcentaje`.\n- `90:40` = a menos de 90 días de caducar, 40 % de descuento.\n- `30:60` = a menos de 30 días, 60 %.\n> Se aplica la regla más fuerte. Descuento máximo: 90 %.'],
  'help.sLoyalty.t': ['Loyalty points', 'Points de fidélité', 'Puntos de fidelidad'],
  'help.sLoyalty.b': [
    'How many points a customer earns per **dollar spent**. Points are converted into discounts at checkout.\n> 1 is simple and generous; 0 turns the program off.',
    'Combien de points une cliente gagne par **dollar dépensé**. Les points se convertissent en remise au paiement.\n> 1 est simple et généreux ; 0 désactive le programme.',
    'Cuántos puntos gana una clienta por **dólar gastado**. Los puntos se convierten en descuento al pagar.\n> 1 es simple y generoso; 0 desactiva el programa.'],
  'help.sWatermark.t': ['Photo watermark', 'Filigrane des photos', 'Marca de agua'],
  'help.sWatermark.b': [
    'A short text (up to 40 characters) written discreetly in the corner of photos when you choose “watermark” in the Photo studio.\n> Leave empty to use the shop name.',
    'Un court texte (40 caractères max) écrit discrètement dans le coin des photos quand vous choisissez « filigrane » dans le Studio photo.\n> Laissez vide pour utiliser le nom de la boutique.',
    'Un texto corto (40 caracteres) escrito discretamente en la esquina de las fotos al elegir «marca de agua» en el Estudio.\n> Déjelo vacío para usar el nombre de la tienda.'],
  'adm.photo.replace': ['Replace', 'Remplacer', 'Reemplazar'],
  'adm.photo.replaceTitle': ['Replace this photo', 'Remplacer cette photo', 'Reemplazar esta foto'],
  'adm.photo.remove': ['Remove from product', 'Retirer du produit', 'Quitar del producto'],
  'adm.photo.left': ['Move earlier', 'Déplacer avant', 'Mover antes'],
  'adm.photo.right': ['Move later', 'Déplacer après', 'Mover después'],
  'filters.min': ['Min', 'Min', 'Mín'],
  'filters.max': ['Max', 'Max', 'Máx'],
  'filters.range': ['From {{min}} to {{max}}', 'De {{min}} à {{max}}', 'De {{min}} a {{max}}'],
};
