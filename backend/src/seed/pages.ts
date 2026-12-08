/** Pages et questions de depart. Les textes juridiques sont des modeles a faire relire avant publication. */
type L = { fr: [string, string]; en: [string, string]; es: [string, string] };
const p = (...s: string[]) => s.map((x) => `<p>${x}</p>`).join('');

export const PAGES: { key: string; type: 'custom' | 'legal'; status: 'draft' | 'published'; content: L }[] = [
  { key: 'about', type: 'custom', status: 'published', content: {
    fr: ['Qui sommes-nous', p('KoLelouShop réunit beauté, cuisine, maison et bonnes trouvailles dans une seule boutique.', 'Chaque colis est préparé et expédié par nos soins depuis les États-Unis.')],
    en: ['About us', p('KoLelouShop brings beauty, kitchen, home and great finds together in one shop.', 'Every package is prepared and shipped by us from the United States.')],
    es: ['Quiénes somos', p('KoLelouShop reúne belleza, cocina, hogar y buenos hallazgos en una sola tienda.', 'Preparamos y enviamos cada paquete desde los Estados Unidos.')] } },
  { key: 'terms', type: 'legal', status: 'published', content: {
    fr: ['Conditions générales de vente', p('Modèle à faire relire avant publication.', 'Les prix sont en dollars américains, hors taxe de vente, calculée selon l\'adresse de livraison.', 'La commande est confirmée après validation du paiement. Si le délai d\'expédition annoncé ne peut être tenu, vous pouvez accepter le nouveau délai ou être remboursé.')],
    en: ['Terms of sale', p('Template: have it reviewed before publishing.', 'Prices are in US dollars, before sales tax, which is calculated from the shipping address.', 'Your order is confirmed once payment is approved. If we cannot ship on time, you may accept the new date or get a refund.')],
    es: ['Condiciones de venta', p('Modelo: revíselo antes de publicar.', 'Los precios están en dólares estadounidenses, sin el impuesto sobre las ventas, calculado según la dirección de envío.', 'El pedido se confirma al aprobarse el pago. Si no podemos enviarlo a tiempo, puede aceptar la nueva fecha o pedir el reembolso.')] } },
  { key: 'privacy', type: 'legal', status: 'published', content: {
    fr: ['Politique de confidentialité', p('Modèle à faire relire avant publication.', 'Nous collectons les données nécessaires à votre compte, à vos commandes et à leur livraison. Aucune donnée de carte n\'est stockée chez nous.', 'Depuis votre compte, vous pouvez exporter ou supprimer vos données et gérer vos consentements.')],
    en: ['Privacy policy', p('Template: have it reviewed before publishing.', 'We collect the data needed for your account, orders and delivery. We never store card details.', 'From your account you can export or delete your data and manage your consents. We do not sell your personal information.')],
    es: ['Política de privacidad', p('Modelo: revíselo antes de publicar.', 'Recopilamos los datos necesarios para su cuenta, pedidos y entregas. No guardamos datos de tarjetas.', 'Desde su cuenta puede exportar o eliminar sus datos y gestionar sus consentimientos.')] } },
  { key: 'returns-policy', type: 'legal', status: 'published', content: {
    fr: ['Retours et remboursements', p('Modèle à faire relire avant publication.', 'Vous disposez de 30 jours après livraison pour demander un retour depuis votre compte.', 'Pour des raisons d\'hygiène, les cosmétiques ouverts ne sont pas repris, sauf défaut.')],
    en: ['Returns and refunds', p('Template: have it reviewed before publishing.', 'You have 30 days after delivery to request a return from your account.', 'For hygiene reasons, opened cosmetics cannot be returned unless defective.')],
    es: ['Devoluciones y reembolsos', p('Modelo: revíselo antes de publicar.', 'Dispone de 30 días tras la entrega para solicitar una devolución desde su cuenta.', 'Por higiene, no se aceptan cosméticos abiertos, salvo defecto.')] } },
  { key: 'shipping-policy', type: 'legal', status: 'published', content: {
    fr: ['Livraison', p('Modèle à faire relire avant publication.', 'Les commandes sont expédiées sous 2 jours ouvrés. Un numéro de suivi vous est envoyé.', 'Parfums, aérosols et batteries au lithium voyagent uniquement par voie terrestre.')],
    en: ['Shipping', p('Template: have it reviewed before publishing.', 'Orders ship within 2 business days, with a tracking number sent to you.', 'Fragrances, aerosols and lithium batteries ship by ground only.')],
    es: ['Envíos', p('Modelo: revíselo antes de publicar.', 'Los pedidos salen en 2 días hábiles y recibirá un número de seguimiento.', 'Perfumes, aerosoles y baterías de litio viajan solo por tierra.')] } },
];

export const FAQ: { topic: string; fr: [string, string]; en: [string, string]; es: [string, string] }[] = [
  { topic: 'orders', fr: ['Comment suivre mon colis ?', 'Dès l\'expédition, vous recevez le numéro de suivi par e-mail ; il est aussi dans « Mes commandes ».'], en: ['How do I track my package?', 'As soon as it ships you receive the tracking number by email; it is also in “My orders”.'], es: ['¿Cómo rastreo mi paquete?', 'Al enviarse recibirá el número de seguimiento por correo; también está en «Mis pedidos».'] },
  { topic: 'orders', fr: ['Puis-je annuler ma commande ?', 'Écrivez-nous au plus vite : tant qu\'elle n\'est pas expédiée, nous pouvons l\'annuler et vous rembourser.'], en: ['Can I cancel my order?', 'Message us quickly: until it ships we can cancel and refund it.'], es: ['¿Puedo cancelar mi pedido?', 'Escríbanos pronto: mientras no se envíe, podemos cancelarlo y reembolsarlo.'] },
  { topic: 'shipping', fr: ['Où livrez-vous ?', 'Aux États-Unis, y compris Alaska, Hawaï et territoires.'], en: ['Where do you ship?', 'Within the United States, including Alaska, Hawaii and territories.'], es: ['¿Adónde envían?', 'Dentro de Estados Unidos, incluidos Alaska, Hawái y territorios.'] },
  { topic: 'returns', fr: ['Comment retourner un article ?', 'Ouvrez la commande dans votre compte et choisissez « Demander un retour ».'], en: ['How do I return an item?', 'Open the order in your account and choose “Request a return”.'], es: ['¿Cómo devuelvo un artículo?', 'Abra el pedido en su cuenta y elija «Solicitar devolución».'] },
  { topic: 'payment', fr: ['Quels paiements acceptez-vous ?', 'Cartes bancaires et, selon la boutique, PayPal, Apple Pay et Google Pay.'], en: ['Which payments do you accept?', 'Cards and, when enabled, PayPal, Apple Pay and Google Pay.'], es: ['¿Qué pagos aceptan?', 'Tarjetas y, si están activados, PayPal, Apple Pay y Google Pay.'] },
];

type HomeBlock = { type: string; config: object; content: Record<string, object> };

/** Blocs photo de l'accueil : vitrine (beauté / cuisine / soin) et inspiration coiffures. */
export const HOME_EXTRA_BLOCKS: HomeBlock[] = [
  { type: 'showcase', config: {}, content: {
    fr: { title: 'L’instant KoLelou' }, en: { title: 'The KoLelou moment' }, es: { title: 'El momento KoLelou' } } },
  { type: 'lookbook', config: {}, content: {
    fr: { title: 'Inspiration coiffures', text: 'Faux locs, box braids, tresses collées : trouvez votre style et les mèches qui vont avec.' },
    en: { title: 'Hairstyle inspiration', text: 'Faux locs, box braids, cornrows: find your style and the hair to match.' },
    es: { title: 'Inspiración de peinados', text: 'Faux locs, box braids, trenzas pegadas: encuentre su estilo y las extensiones que lo acompañan.' } } },
];

export const HOME_BLOCKS: HomeBlock[] = [
  { type: 'hero', config: { url: '/collections/new' }, content: {
    fr: { eyebrow: 'Nouvelle boutique', title: 'Beauté, cuisine et bons plans au même endroit', text: 'Préparés avec soin et expédiés depuis les États-Unis.', button: 'Découvrir' },
    en: { eyebrow: 'Now open', title: 'Beauty, kitchen and great finds in one place', text: 'Packed with care and shipped from the USA.', button: 'Shop now' },
    es: { eyebrow: 'Ya abierta', title: 'Belleza, cocina y ofertas en un solo lugar', text: 'Preparado con cuidado y enviado desde EE. UU.', button: 'Comprar' } } },
  { type: 'promises', config: {}, content: {
    fr: { items: [{ icon: 'truck', title: 'Expédié en 2 jours' }, { icon: 'shield', title: 'Paiement sécurisé' }, { icon: 'return', title: 'Retours 30 jours' }, { icon: 'chat', title: 'À votre écoute' }] },
    en: { items: [{ icon: 'truck', title: 'Ships in 2 days' }, { icon: 'shield', title: 'Secure payment' }, { icon: 'return', title: '30-day returns' }, { icon: 'chat', title: 'We are here to help' }] },
    es: { items: [{ icon: 'truck', title: 'Envío en 2 días' }, { icon: 'shield', title: 'Pago seguro' }, { icon: 'return', title: 'Devoluciones 30 días' }, { icon: 'chat', title: 'Le ayudamos' }] } } },
  { type: 'categories', config: {}, content: { fr: { title: 'Nos rayons' }, en: { title: 'Shop by department' }, es: { title: 'Nuestras secciones' } } },
  ...HOME_EXTRA_BLOCKS,
  { type: 'products', config: { source: 'featured', limit: 8 }, content: { fr: { title: 'À ne pas manquer' }, en: { title: "Don't miss" }, es: { title: 'No se lo pierda' } } },
  { type: 'collection', config: { collectionKey: 'new', limit: 8 }, content: { fr: { title: 'Nouveautés' }, en: { title: 'New arrivals' }, es: { title: 'Novedades' } } },
  { type: 'products', config: { source: 'best', limit: 8 }, content: { fr: { title: 'Meilleures ventes' }, en: { title: 'Best sellers' }, es: { title: 'Los más vendidos' } } },
  { type: 'collection', config: { collectionKey: 'under-10', limit: 8 }, content: { fr: { title: 'Moins de 10 $' }, en: { title: 'Under $10' }, es: { title: 'Menos de $10' } } },
  { type: 'newsletter', config: {}, content: { fr: { title: 'Recevez nos nouveautés' }, en: { title: 'Get our latest finds' }, es: { title: 'Reciba nuestras novedades' } } },
];
