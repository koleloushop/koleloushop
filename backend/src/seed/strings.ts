/** Textes de l'interface : cle | francais | anglais | espagnol. Tous modifiables dans l'administration. */
export const UI_STRINGS = `
nav.home|Accueil|Home|Inicio
nav.departments|Rayons|Departments|Secciones
nav.search|Rechercher|Search|Buscar
nav.favorites|Favoris|Favorites|Favoritos
nav.account|Compte|Account|Cuenta
nav.cart|Panier|Cart|Carrito
nav.help|Aide|Help|Ayuda
nav.contact|Nous contacter|Contact us|Contáctenos
search.placeholder|Que cherchez-vous ?|What are you looking for?|¿Qué busca?
search.noResults|Aucun résultat pour « {{query}} »|No results for “{{query}}”|Sin resultados para «{{query}}»
common.seeMore|Voir plus|See more|Ver más
common.back|Retour|Back|Volver
common.edit|Modifier|Edit|Editar
common.save|Enregistrer|Save|Guardar
common.cancel|Annuler|Cancel|Cancelar
common.delete|Supprimer|Delete|Eliminar
common.loading|Chargement…|Loading…|Cargando…
common.retry|Réessayer|Try again|Reintentar
product.addToCart|Ajouter au panier|Add to cart|Añadir al carrito
product.added|Ajouté au panier|Added to cart|Añadido al carrito
product.outOfStock|Épuisé|Out of stock|Agotado
product.notifyMe|Me prévenir du retour|Notify me|Avisarme
product.lowStock|Plus que {{count}} en stock|Only {{count}} left|Solo quedan {{count}}
product.description|Description|Description|Descripción
product.related|Vous aimerez aussi|You may also like|También le puede gustar
product.boughtTogether|Souvent achetés ensemble|Frequently bought together|Comprados juntos con frecuencia
product.prop65|Avertissement Californie (Prop 65)|California Proposition 65 warning|Advertencia de la Proposición 65
product.share|Partager|Share|Compartir
cart.title|Mon panier|My cart|Mi carrito
cart.empty|Votre panier est vide|Your cart is empty|Su carrito está vacío
cart.subtotal|Sous-total|Subtotal|Subtotal
cart.discount|Remise|Discount|Descuento
cart.shipping|Livraison|Shipping|Envío
cart.tax|Taxe|Tax|Impuesto
cart.total|Total|Total|Total
cart.coupon|Code promo|Promo code|Código promocional
cart.giftCard|Carte cadeau|Gift card|Tarjeta regalo
cart.apply|Appliquer|Apply|Aplicar
cart.freeShippingRemaining|Plus que {{amount}} pour la livraison offerte|{{amount}} away from free shipping|Faltan {{amount}} para el envío gratis
cart.freeShippingReached|Livraison offerte !|You got free shipping!|¡Envío gratis!
cart.chooseGift|Choisissez votre cadeau|Choose your free gift|Elija su regalo
cart.checkout|Passer commande|Checkout|Finalizar compra
checkout.address|Adresse de livraison|Shipping address|Dirección de envío
checkout.method|Mode de livraison|Shipping method|Método de envío
checkout.payment|Paiement|Payment|Pago
checkout.pay|Payer {{amount}}|Pay {{amount}}|Pagar {{amount}}
checkout.shipBy|Expédition au plus tard le {{date}}|Ships by {{date}}|Se envía antes del {{date}}
checkout.terms|J'accepte les conditions générales de vente|I agree to the terms of sale|Acepto las condiciones de venta
address.firstName|Prénom|First name|Nombre
address.lastName|Nom|Last name|Apellido
address.line1|Adresse (numéro et rue)|Street address|Dirección (calle y número)
address.line2|Appartement, bâtiment…|Apt, suite, unit…|Apartamento, unidad…
address.city|Ville|City|Ciudad
address.state|État|State|Estado
address.zip|Code ZIP|ZIP code|Código ZIP
address.phone|Téléphone|Phone|Teléfono
auth.signIn|Se connecter|Sign in|Iniciar sesión
auth.signUp|Créer un compte|Create account|Crear cuenta
auth.email|Adresse e-mail|Email address|Correo electrónico
auth.password|Mot de passe|Password|Contraseña
auth.forgot|Mot de passe oublié ?|Forgot password?|¿Olvidó su contraseña?
auth.code|Code reçu par e-mail|Code sent to your email|Código enviado a su correo
auth.signOut|Se déconnecter|Sign out|Cerrar sesión
account.orders|Mes commandes|My orders|Mis pedidos
account.addresses|Mes adresses|My addresses|Mis direcciones
account.profile|Mon profil|My profile|Mi perfil
account.notifications|Notifications|Notifications|Notificaciones
account.returns|Retours|Returns|Devoluciones
account.messages|Messages|Messages|Mensajes
account.security|Sécurité|Security|Seguridad
account.language|Langue|Language|Idioma
account.theme|Thème|Theme|Tema
account.theme.light|Clair|Light|Claro
account.theme.dark|Sombre|Dark|Oscuro
order.status.PENDING_PAYMENT|En attente de paiement|Awaiting payment|Pendiente de pago
order.status.PAID|Payée|Paid|Pagado
order.status.PREPARING|En préparation|Being prepared|En preparación
order.status.PARTIALLY_SHIPPED|Expédiée en partie|Partially shipped|Enviado en parte
order.status.SHIPPED|Expédiée|Shipped|Enviado
order.status.DELIVERED|Livrée|Delivered|Entregado
order.status.CANCELLED|Annulée|Cancelled|Cancelado
order.status.REFUNDED|Remboursée|Refunded|Reembolsado
order.track|Suivre mon colis|Track my package|Rastrear mi paquete
order.invoice|Facture|Invoice|Factura
order.reorder|Racheter|Buy again|Volver a comprar
order.return|Demander un retour|Request a return|Solicitar devolución
push.prompt|Recevoir le suivi de vos colis en notification ?|Get package updates as notifications?|¿Recibir avisos sobre sus paquetes?
push.accept|Activer|Turn on|Activar
cookies.message|Nous utilisons des cookies nécessaires au fonctionnement de la boutique.|We use cookies required to run the store.|Usamos cookies necesarias para la tienda.
cookies.accept|Accepter|Accept|Aceptar
cookies.refuse|Refuser|Decline|Rechazar
footer.newsletter|Recevez nos nouveautés|Get our latest finds|Reciba nuestras novedades
footer.subscribe|S'abonner|Subscribe|Suscribirse
error.generic|Une erreur est survenue|Something went wrong|Algo salió mal
error.notFound|Page introuvable|Page not found|Página no encontrada
`.trim().split('\n').map((l) => l.split('|') as [string, string, string, string]);
