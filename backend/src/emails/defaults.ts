// Modeles par defaut : copies en base au premier demarrage, puis modifiables dans l'administration.
// Les textes acceptent une mise en forme legere (voir emails/layout.ts) : # titre, **gras**, - liste,
// > encadre, [[code]], Libelle :: valeur, --- separateur. Les variables s'ecrivent {{nom}}.
export const MESSAGE_TEMPLATES = [
 {
  "event": "account.verify",
  "audience": "customer",
  "emailEnabled": true,
  "pushEnabled": false,
  "inAppEnabled": false,
  "isMarketing": false,
  "isEssential": true,
  "variables": [
   "name",
   "code",
   "store"
  ],
  "content": {
   "en": {
    "subject": "{{code}} is your {{store}} code",
    "body": "# Confirm your e-mail address\n\nHello {{name}},\n\nThanks for joining **{{store}}**! To activate your account, enter this code on the sign-up page:\n\n[[{{code}}]]\n\n> This code is valid for **30 minutes**. Never share it: our team will never ask you for it.\n\nDidn’t request this? Just ignore this message, no account will be created.",
    "button": "",
    "pushTitle": "Your verification code: {{code}}",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "{{code}} es su código de {{store}}",
    "body": "# Confirme su correo electrónico\n\nHola {{name}},\n\n¡Gracias por unirse a **{{store}}**! Para activar su cuenta, introduzca este código en la página de registro:\n\n[[{{code}}]]\n\n> Este código es válido durante **30 minutos**. No lo comparta: nuestro equipo nunca se lo pedirá.\n\n¿No lo ha solicitado? Ignore este mensaje, no se creará ninguna cuenta.",
    "button": "",
    "pushTitle": "Su código de verificación: {{code}}",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "{{code}} est votre code {{store}}",
    "body": "# Confirmez votre adresse e-mail\n\nBonjour {{name}},\n\nMerci de rejoindre **{{store}}** ! Pour activer votre compte, saisissez ce code sur la page d’inscription :\n\n[[{{code}}]]\n\n> Ce code est valable **30 minutes**. Ne le communiquez à personne : notre équipe ne vous le demandera jamais.\n\nVous n’êtes pas à l’origine de cette demande ? Ignorez simplement ce message, aucun compte ne sera créé.",
    "button": "",
    "pushTitle": "Votre code de vérification : {{code}}",
    "pushBody": "Bonjour {{name}},"
   }
  }
 },
 {
  "event": "account.welcome",
  "audience": "customer",
  "emailEnabled": true,
  "pushEnabled": false,
  "inAppEnabled": false,
  "isMarketing": false,
  "isEssential": false,
  "variables": [
   "name",
   "store"
  ],
  "content": {
   "en": {
    "subject": "Welcome to {{store}}, {{name}} ✨",
    "body": "# Welcome to the family!\n\nHello {{name}},\n\nYour **{{store}}** account is ready. Beauty, kitchen, appliances and great deals, all carefully shipped from the United States.\n\nWith your account you can:\n\n- **Track your packages** in real time, step by step\n- **Save your addresses** to check out in seconds\n- **Keep your favorites** and get notified of price drops\n- **Find your invoices** and transactions at any time\n\n> Tip: turn on **passkey** sign-in (Face ID or fingerprint) in My account › Security, no password needed.",
    "button": "Start shopping",
    "pushTitle": "Welcome to {{store}}",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Bienvenida a {{store}}, {{name}} ✨",
    "body": "# ¡Bienvenida a la familia!\n\nHola {{name}},\n\nSu cuenta de **{{store}}** está lista. Belleza, cocina, electrodomésticos y ofertas, todo enviado con cuidado desde Estados Unidos.\n\nCon su cuenta puede:\n\n- **Seguir sus paquetes** en tiempo real, paso a paso\n- **Guardar sus direcciones** para comprar en segundos\n- **Guardar sus favoritos** y recibir avisos de bajadas de precio\n- **Encontrar sus facturas** y transacciones en cualquier momento\n\n> Consejo: active el acceso con **llave de acceso** (Face ID o huella) en Mi cuenta › Seguridad, sin contraseña.",
    "button": "Empezar a comprar",
    "pushTitle": "Bienvenido a {{store}}",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Bienvenue chez {{store}}, {{name}} ✨",
    "body": "# Bienvenue dans la famille !\n\nBonjour {{name}},\n\nVotre compte **{{store}}** est prêt. Beauté, cuisine, électroménager et bons plans : tout est expédié depuis les États-Unis, avec soin.\n\nAvec votre compte, vous pouvez :\n\n- **Suivre vos colis** en temps réel, étape par étape\n- **Enregistrer vos adresses** pour commander en quelques secondes\n- **Garder vos favoris** et être prévenue des baisses de prix\n- **Retrouver vos factures** et vos transactions à tout moment\n\n> Astuce : activez la connexion par **clé d’accès** (Face ID ou empreinte) dans Mon compte › Sécurité, plus besoin de mot de passe.",
    "button": "Découvrir la boutique",
    "pushTitle": "Bienvenue chez {{store}}",
    "pushBody": "Bonjour {{name}},"
   }
  }
 },
 {
  "event": "account.password_reset",
  "audience": "customer",
  "emailEnabled": true,
  "pushEnabled": false,
  "inAppEnabled": false,
  "isMarketing": false,
  "isEssential": true,
  "variables": [
   "name",
   "code"
  ],
  "content": {
   "en": {
    "subject": "Your password reset code",
    "body": "# New password\n\nHello {{name}},\n\nYou asked to reset your account password. Enter this code to choose a new one:\n\n[[{{code}}]]\n\n> Valid for **30 minutes**. If you didn’t ask for this, ignore this message: your current password stays the same.",
    "button": "",
    "pushTitle": "Reset your password",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Su código para restablecer la contraseña",
    "body": "# Nueva contraseña\n\nHola {{name}},\n\nHa solicitado restablecer la contraseña de su cuenta. Introduzca este código para elegir una nueva:\n\n[[{{code}}]]\n\n> Válido durante **30 minutos**. Si no lo ha solicitado, ignore este mensaje: su contraseña actual no cambia.",
    "button": "",
    "pushTitle": "Restablecer su contraseña",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Votre code pour réinitialiser le mot de passe",
    "body": "# Nouveau mot de passe\n\nBonjour {{name}},\n\nVous avez demandé à réinitialiser le mot de passe de votre compte. Saisissez ce code pour en choisir un nouveau :\n\n[[{{code}}]]\n\n> Valable **30 minutes**. Si vous n’avez rien demandé, ignorez ce message : votre mot de passe actuel reste inchangé.",
    "button": "",
    "pushTitle": "Réinitialiser votre mot de passe",
    "pushBody": "Bonjour {{name}},"
   }
  }
 },
 {
  "event": "account.magic_link",
  "audience": "customer",
  "emailEnabled": true,
  "pushEnabled": false,
  "inAppEnabled": false,
  "isMarketing": false,
  "isEssential": true,
  "variables": [
   "name",
   "code",
   "store"
  ],
  "content": {
   "en": {
    "subject": "Your {{store}} sign-in link",
    "body": "# One-tap sign-in\n\nHello {{name}},\n\nTap the button below to sign in to your account, no password needed. You can also enter this code:\n\n[[{{code}}]]\n\n> Link and code are valid for **15 minutes** and can be used once. If you didn’t ask for this, ignore this message.",
    "button": "Sign me in",
    "pushTitle": "Your sign-in link",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Su enlace de acceso a {{store}}",
    "body": "# Acceso con un toque\n\nHola {{name}},\n\nPulse el botón para acceder a su cuenta sin contraseña. También puede introducir este código:\n\n[[{{code}}]]\n\n> Enlace y código válidos durante **15 minutos**, de un solo uso. Si no lo ha solicitado, ignore este mensaje.",
    "button": "Acceder",
    "pushTitle": "Su enlace de acceso",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Votre lien de connexion {{store}}",
    "body": "# Connexion en un clic\n\nBonjour {{name}},\n\nAppuyez sur le bouton ci-dessous pour vous connecter à votre compte, sans mot de passe. Vous pouvez aussi saisir ce code :\n\n[[{{code}}]]\n\n> Lien et code valables **15 minutes**, utilisables une seule fois. Si vous n’avez rien demandé, ignorez ce message.",
    "button": "Me connecter",
    "pushTitle": "Votre lien de connexion",
    "pushBody": "Bonjour {{name}},"
   }
  }
 },
 {
  "event": "account.staff_invite",
  "audience": "staff",
  "emailEnabled": true,
  "pushEnabled": false,
  "inAppEnabled": false,
  "isMarketing": false,
  "isEssential": true,
  "variables": [
   "name",
   "code",
   "store"
  ],
  "content": {
   "en": {
    "subject": "You’re invited to manage {{store}}",
    "body": "# Join the {{store}} team\n\nHello {{name}},\n\nYou’ve been invited to the **{{store}}** back office (orders, catalog, shipping depending on your permissions).\n\nCreate your password with the button below. Your invitation code:\n\n[[{{code}}]]\n\n> To keep the store safe, two-factor authentication will be required at your first sign-in.",
    "button": "Accept the invitation",
    "pushTitle": "You are invited to manage {{store}}",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Le invitan a gestionar {{store}}",
    "body": "# Únase al equipo de {{store}}\n\nHola {{name}},\n\nLe han invitado al panel de gestión de **{{store}}** (pedidos, catálogo, envíos según sus permisos).\n\nCree su contraseña con el botón. Su código de invitación:\n\n[[{{code}}]]\n\n> Por seguridad, se le pedirá la verificación en dos pasos en el primer acceso.",
    "button": "Aceptar la invitación",
    "pushTitle": "Invitación para gestionar {{store}}",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Vous êtes invité(e) à gérer {{store}}",
    "body": "# Rejoignez l’équipe {{store}}\n\nBonjour {{name}},\n\nVous avez été invité(e) à rejoindre l’espace de gestion de **{{store}}** (commandes, catalogue, expéditions selon vos droits).\n\nCréez votre mot de passe avec le bouton ci-dessous. Votre code d’invitation :\n\n[[{{code}}]]\n\n> Pour la sécurité de la boutique, la double authentification vous sera demandée à la première connexion.",
    "button": "Accepter l’invitation",
    "pushTitle": "Invitation à gérer {{store}}",
    "pushBody": "Bonjour {{name}},"
   }
  }
 },
 {
  "event": "security.new_login",
  "audience": "account",
  "emailEnabled": true,
  "pushEnabled": true,
  "inAppEnabled": true,
  "isMarketing": false,
  "isEssential": true,
  "variables": [
   "name",
   "device",
   "date",
   "store"
  ],
  "content": {
   "en": {
    "subject": "New sign-in to your {{store}} account",
    "body": "# New sign-in detected\n\nHello {{name}},\n\nSomeone just signed in to your account:\n\nDate :: {{date}}\nDevice :: {{device}}\n\nWas it you? All good, nothing to do.\n\n> **Wasn’t you?** Change your password right away and sign out other devices from My account › Security.",
    "button": "Secure my account",
    "pushTitle": "New sign-in to your account",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Nuevo acceso a su cuenta de {{store}}",
    "body": "# Nuevo acceso detectado\n\nHola {{name}},\n\nAcaba de producirse un acceso a su cuenta:\n\nFecha :: {{date}}\nDispositivo :: {{device}}\n\n¿Ha sido usted? Todo bien, no tiene que hacer nada.\n\n> **¿No ha sido usted?** Cambie su contraseña enseguida y cierre las otras sesiones desde Mi cuenta › Seguridad.",
    "button": "Proteger mi cuenta",
    "pushTitle": "Nuevo acceso a su cuenta",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Nouvelle connexion à votre compte {{store}}",
    "body": "# Nouvelle connexion détectée\n\nBonjour {{name}},\n\nUne connexion à votre compte vient d’avoir lieu :\n\nDate :: {{date}}\nAppareil :: {{device}}\n\nC’était vous ? Tout va bien, vous n’avez rien à faire.\n\n> **Ce n’était pas vous ?** Changez votre mot de passe tout de suite et déconnectez les autres appareils depuis Mon compte › Sécurité.",
    "button": "Sécuriser mon compte",
    "pushTitle": "Nouvelle connexion à votre compte",
    "pushBody": "Bonjour {{name}},"
   }
  }
 },
 {
  "event": "security.passkey_added",
  "audience": "account",
  "emailEnabled": true,
  "pushEnabled": true,
  "inAppEnabled": true,
  "isMarketing": false,
  "isEssential": true,
  "variables": [
   "name",
   "device",
   "date"
  ],
  "content": {
   "en": {
    "subject": "A passkey was added to your account",
    "body": "# New passkey\n\nHello {{name}},\n\nA passkey was just added to your account:\n\nDevice :: {{device}}\nDate :: {{date}}\n\nYou can now sign in with **Face ID, your fingerprint or your device code**, no password needed.\n\n> **Wasn’t you?** Remove this passkey and change your password from My account › Security.",
    "button": "See my passkeys",
    "pushTitle": "A passkey was added to your account",
    "pushBody": "{{device}}"
   },
   "es": {
    "subject": "Se añadió una llave de acceso a su cuenta",
    "body": "# Nueva llave de acceso\n\nHola {{name}},\n\nSe acaba de añadir una llave de acceso (passkey) a su cuenta:\n\nDispositivo :: {{device}}\nFecha :: {{date}}\n\nYa puede acceder con **Face ID, su huella o el código de su dispositivo**, sin contraseña.\n\n> **¿No ha sido usted?** Elimine esta llave y cambie su contraseña en Mi cuenta › Seguridad.",
    "button": "Ver mis llaves de acceso",
    "pushTitle": "Se añadió una llave de acceso",
    "pushBody": "{{device}}"
   },
   "fr": {
    "subject": "Une clé d’accès a été ajoutée à votre compte",
    "body": "# Nouvelle clé d’accès\n\nBonjour {{name}},\n\nUne clé d’accès (passkey) vient d’être ajoutée à votre compte :\n\nAppareil :: {{device}}\nDate :: {{date}}\n\nVous pouvez désormais vous connecter avec **Face ID, votre empreinte ou le code de votre appareil**, sans mot de passe.\n\n> **Ce n’était pas vous ?** Supprimez cette clé et changez votre mot de passe depuis Mon compte › Sécurité.",
    "button": "Voir mes clés d’accès",
    "pushTitle": "Une clé d’accès a été ajoutée",
    "pushBody": "{{device}}"
   }
  }
 },
 {
  "event": "security.password_changed",
  "audience": "account",
  "emailEnabled": true,
  "pushEnabled": true,
  "inAppEnabled": true,
  "isMarketing": false,
  "isEssential": true,
  "variables": [
   "name",
   "store"
  ],
  "content": {
   "en": {
    "subject": "Your password was changed",
    "body": "# Password changed\n\nHello {{name}},\n\nThe password of your **{{store}}** account was just changed. For your safety, other signed-in devices were signed out.\n\n> **Didn’t make this change?** Use “Forgot password” to take back your account, then contact us by replying to this e-mail.",
    "button": "",
    "pushTitle": "Your password was changed",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Su contraseña ha sido modificada",
    "body": "# Contraseña modificada\n\nHola {{name}},\n\nLa contraseña de su cuenta de **{{store}}** acaba de cambiar. Por seguridad, se han cerrado las sesiones de los otros dispositivos.\n\n> **¿No ha hecho este cambio?** Use «¿Olvidó su contraseña?» para recuperar su cuenta y contáctenos respondiendo a este correo.",
    "button": "",
    "pushTitle": "Su contraseña ha cambiado",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Votre mot de passe a été modifié",
    "body": "# Mot de passe modifié\n\nBonjour {{name}},\n\nLe mot de passe de votre compte **{{store}}** vient d’être changé. Par sécurité, les autres appareils connectés ont été déconnectés.\n\n> **Vous n’êtes pas à l’origine de ce changement ?** Utilisez « Mot de passe oublié » pour reprendre la main sur votre compte, puis contactez-nous en répondant à cet e-mail.",
    "button": "",
    "pushTitle": "Votre mot de passe a été modifié",
    "pushBody": "Bonjour {{name}},"
   }
  }
 },
 {
  "event": "order.confirmed",
  "audience": "customer",
  "emailEnabled": true,
  "pushEnabled": true,
  "inAppEnabled": true,
  "isMarketing": false,
  "isEssential": true,
  "variables": [
   "name",
   "number",
   "total",
   "shipBy"
  ],
  "content": {
   "en": {
    "subject": "Thank you {{name}}! Order {{number}} confirmed 🎉",
    "body": "# Thank you for your order!\n\nHello {{name}},\n\nGood news: we’ve received your payment. Your order is in good hands and we’re carefully preparing it.\n\nOrder :: **{{number}}**\nAmount paid :: {{total}}\nShips by :: {{shipBy}}\n\nWhat’s next?\n\n- **Preparation**: we pack your items\n- **Shipping**: you get an e-mail with the tracking number\n- **Delivery**: follow your package to your door\n\n> Your **invoice** is attached to this e-mail. You’ll also find it, with tracking, in My account › My orders.",
    "button": "Track my order",
    "pushTitle": "Order {{number}} confirmed",
    "pushBody": "Thank you {{name}}!"
   },
   "es": {
    "subject": "¡Gracias {{name}}! Pedido {{number}} confirmado 🎉",
    "body": "# ¡Gracias por su pedido!\n\nHola {{name}},\n\nBuenas noticias: hemos recibido su pago. Su pedido está en buenas manos y lo preparamos con cuidado.\n\nPedido :: **{{number}}**\nImporte pagado :: {{total}}\nEnvío previsto :: antes del {{shipBy}}\n\n¿Y ahora?\n\n- **Preparación**: embalamos sus artículos\n- **Envío**: recibe un correo con el número de seguimiento\n- **Entrega**: siga su paquete hasta su puerta\n\n> Su **factura** va adjunta. También la encontrará, con el seguimiento, en Mi cuenta › Mis pedidos.",
    "button": "Seguir mi pedido",
    "pushTitle": "Pedido {{number}} confirmado",
    "pushBody": "¡Gracias {{name}}!"
   },
   "fr": {
    "subject": "Merci {{name}} ! Commande {{number}} confirmée 🎉",
    "body": "# Merci pour votre commande !\n\nBonjour {{name}},\n\nBonne nouvelle : nous avons bien reçu votre paiement. Votre commande est entre de bonnes mains, nous la préparons avec soin.\n\nCommande :: **{{number}}**\nMontant payé :: {{total}}\nExpédition prévue :: avant le {{shipBy}}\n\nEt ensuite ?\n\n- **Préparation** : nous emballons vos articles\n- **Expédition** : vous recevez un e-mail avec le numéro de suivi\n- **Livraison** : suivez votre colis jusqu’à votre porte\n\n> Votre **facture** est jointe à cet e-mail. Vous la retrouvez aussi, avec le suivi, dans Mon compte › Mes commandes.",
    "button": "Suivre ma commande",
    "pushTitle": "Commande {{number}} confirmée",
    "pushBody": "Merci {{name}} !"
   }
  }
 },
 {
  "event": "order.shipped",
  "audience": "customer",
  "emailEnabled": true,
  "pushEnabled": true,
  "inAppEnabled": true,
  "isMarketing": false,
  "isEssential": true,
  "variables": [
   "name",
   "number",
   "carrier",
   "tracking"
  ],
  "content": {
   "en": {
    "subject": "📦 Your order {{number}} is on its way!",
    "body": "# Your package is on its way!\n\nHello {{name}},\n\nYour order **{{number}}** just left our warehouse. It will be with you soon!\n\nCarrier :: {{carrier}}\nTracking number :: **{{tracking}}**\n\n> Tracking can take a few hours to activate at the carrier. On delivery day, check your mailbox and your building’s front desk.",
    "button": "Track my package",
    "pushTitle": "Your package is on its way",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "📦 ¡Su pedido {{number}} está en camino!",
    "body": "# ¡Su paquete está en camino!\n\nHola {{name}},\n\nSu pedido **{{number}}** acaba de salir de nuestro almacén. ¡Pronto estará con usted!\n\nTransportista :: {{carrier}}\nNúmero de seguimiento :: **{{tracking}}**\n\n> El seguimiento puede tardar unas horas en activarse. El día de la entrega, revise su buzón y la recepción de su edificio.",
    "button": "Seguir mi paquete",
    "pushTitle": "Su paquete está en camino",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "📦 Votre commande {{number}} est en route !",
    "body": "# Votre colis est en route !\n\nBonjour {{name}},\n\nVotre commande **{{number}}** vient de quitter notre entrepôt. Elle arrive bientôt chez vous !\n\nTransporteur :: {{carrier}}\nNuméro de suivi :: **{{tracking}}**\n\n> Le suivi peut mettre quelques heures à s’activer chez le transporteur. Pensez à vérifier votre boîte aux lettres et l’accueil de votre immeuble le jour de la livraison.",
    "button": "Suivre mon colis",
    "pushTitle": "Votre colis est parti",
    "pushBody": "Bonjour {{name}},"
   }
  }
 },
 {
  "event": "order.tracking_updated",
  "audience": "customer",
  "emailEnabled": true,
  "pushEnabled": true,
  "inAppEnabled": true,
  "isMarketing": false,
  "isEssential": true,
  "variables": [
   "name",
   "number",
   "carrier",
   "tracking"
  ],
  "content": {
   "en": {
    "subject": "New tracking number for order {{number}}",
    "body": "# Tracking updated\n\nHello {{name}},\n\nThe tracking for your order **{{number}}** was corrected. Here are the right details:\n\nCarrier :: {{carrier}}\nTracking number :: **{{tracking}}**\n\nSorry for the mix-up, your package is on its way as planned.",
    "button": "Track my package",
    "pushTitle": "Tracking number updated",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Nuevo número de seguimiento del pedido {{number}}",
    "body": "# Seguimiento actualizado\n\nHola {{name}},\n\nEl seguimiento de su pedido **{{number}}** ha sido corregido. Estos son los datos correctos:\n\nTransportista :: {{carrier}}\nNúmero de seguimiento :: **{{tracking}}**\n\nDisculpe el inconveniente, su paquete sigue su camino con normalidad.",
    "button": "Seguir mi paquete",
    "pushTitle": "Número de seguimiento actualizado",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Nouveau numéro de suivi pour la commande {{number}}",
    "body": "# Suivi mis à jour\n\nBonjour {{name}},\n\nLe suivi de votre commande **{{number}}** a été corrigé. Voici les bonnes informations :\n\nTransporteur :: {{carrier}}\nNuméro de suivi :: **{{tracking}}**\n\nDésolés pour ce petit contretemps, votre colis poursuit sa route normalement.",
    "button": "Suivre mon colis",
    "pushTitle": "Numéro de suivi corrigé",
    "pushBody": "Bonjour {{name}},"
   }
  }
 },
 {
  "event": "order.delayed",
  "audience": "customer",
  "emailEnabled": true,
  "pushEnabled": true,
  "inAppEnabled": true,
  "isMarketing": false,
  "isEssential": true,
  "variables": [
   "name",
   "number",
   "newDate"
  ],
  "content": {
   "en": {
    "subject": "Your order {{number}} is running a little late",
    "body": "# A short delay, our apologies\n\nHello {{name}},\n\nWe’re sorry: we can’t ship your order **{{number}}** on the planned date.\n\nNew ship date :: **{{newDate}}**\n\nYou decide:\n\n- **Wait**: your order ships as soon as possible, nothing else to do\n- **Cancel**: we refund you **in full**, at no cost\n\n> Give us your answer with the button below. Thank you for your patience and trust.",
    "button": "Give my answer",
    "pushTitle": "Order {{number}} is delayed",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Su pedido {{number}} lleva un poco de retraso",
    "body": "# Un pequeño retraso, disculpe\n\nHola {{name}},\n\nLo sentimos: no podremos enviar su pedido **{{number}}** en la fecha prevista.\n\nNueva fecha de envío :: **{{newDate}}**\n\nUsted decide:\n\n- **Esperar**: su pedido sale lo antes posible, no tiene que hacer nada\n- **Cancelar**: le reembolsamos **íntegramente**, sin coste\n\n> Denos su respuesta con el botón. Gracias por su paciencia y su confianza.",
    "button": "Dar mi respuesta",
    "pushTitle": "El pedido {{number}} se retrasa",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Votre commande {{number}} a un peu de retard",
    "body": "# Un petit retard, nos excuses\n\nBonjour {{name}},\n\nNous sommes désolés : nous ne pourrons pas expédier votre commande **{{number}}** à la date prévue.\n\nNouvelle date d’expédition :: **{{newDate}}**\n\nC’est vous qui décidez :\n\n- **Patienter** : votre commande part dès que possible, rien à faire de plus\n- **Annuler** : nous vous remboursons **intégralement**, sans frais\n\n> Donnez-nous votre réponse avec le bouton ci-dessous. Merci pour votre patience et votre confiance.",
    "button": "Donner ma réponse",
    "pushTitle": "La commande {{number}} a du retard",
    "pushBody": "Bonjour {{name}},"
   }
  }
 },
 {
  "event": "order.delivered",
  "audience": "customer",
  "emailEnabled": true,
  "pushEnabled": true,
  "inAppEnabled": true,
  "isMarketing": false,
  "isEssential": false,
  "variables": [
   "name",
   "number"
  ],
  "content": {
   "en": {
    "subject": "Your order {{number}} was delivered 🎁",
    "body": "# Your package has arrived!\n\nHello {{name}},\n\nYour order **{{number}}** was delivered. We hope you love everything!\n\n- Item damaged or not right? Request a **return** in a few taps from your order\n- A question? Just reply to this e-mail\n\n> Your review matters: it helps other customers choose and helps us improve.",
    "button": "View my order",
    "pushTitle": "Order {{number}} delivered",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Su pedido {{number}} ha sido entregado 🎁",
    "body": "# ¡Su paquete ha llegado!\n\nHola {{name}},\n\nSu pedido **{{number}}** ha sido entregado. ¡Esperamos que le encante todo!\n\n- ¿Artículo dañado o que no le conviene? Solicite una **devolución** en unos clics desde su pedido\n- ¿Una pregunta? Responda a este correo\n\n> Su opinión cuenta: ayuda a otras clientas a elegir y a nosotros a mejorar.",
    "button": "Ver mi pedido",
    "pushTitle": "Pedido {{number}} entregado",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Votre commande {{number}} est livrée 🎁",
    "body": "# Votre colis est arrivé !\n\nBonjour {{name}},\n\nVotre commande **{{number}}** a été livrée. Nous espérons que tout vous plaît !\n\n- Un article abîmé ou qui ne convient pas ? Demandez un **retour** en quelques clics depuis votre commande\n- Une question ? Répondez simplement à cet e-mail\n\n> Votre avis compte : il aide les autres clientes à bien choisir et nous aide à nous améliorer.",
    "button": "Voir ma commande",
    "pushTitle": "Commande {{number}} livrée",
    "pushBody": "Bonjour {{name}},"
   }
  }
 },
 {
  "event": "order.cancelled",
  "audience": "customer",
  "emailEnabled": true,
  "pushEnabled": true,
  "inAppEnabled": true,
  "isMarketing": false,
  "isEssential": true,
  "variables": [
   "name",
   "number"
  ],
  "content": {
   "en": {
    "subject": "Order {{number}} cancelled",
    "body": "# Order cancelled\n\nHello {{name}},\n\nYour order **{{number}}** has been cancelled.\n\n> If it was paid, the **refund** goes back automatically to your payment method. Depending on your bank, it shows up within 5 to 10 business days. You’ll get a confirmation e-mail.\n\nA question or a problem? Reply to this e-mail, we’re here to help.",
    "button": "Back to the shop",
    "pushTitle": "Order {{number}} cancelled",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Pedido {{number}} cancelado",
    "body": "# Pedido cancelado\n\nHola {{name}},\n\nSu pedido **{{number}}** ha sido cancelado.\n\n> Si estaba pagado, el **reembolso** se envía automáticamente a su medio de pago. Según su banco, aparece en 5 a 10 días hábiles. Recibirá un correo de confirmación.\n\n¿Una pregunta o un problema? Responda a este correo, estamos para ayudarle.",
    "button": "Volver a la tienda",
    "pushTitle": "Pedido {{number}} cancelado",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Commande {{number}} annulée",
    "body": "# Commande annulée\n\nBonjour {{name}},\n\nVotre commande **{{number}}** a bien été annulée.\n\n> Si elle avait été payée, le **remboursement** part automatiquement sur votre moyen de paiement. Selon votre banque, il apparaît sous 5 à 10 jours ouvrés. Vous recevrez un e-mail de confirmation.\n\nUne question ou un souci ? Répondez à cet e-mail, nous sommes là pour vous aider.",
    "button": "Retourner à la boutique",
    "pushTitle": "Commande {{number}} annulée",
    "pushBody": "Bonjour {{name}},"
   }
  }
 },
 {
  "event": "order.refunded",
  "audience": "customer",
  "emailEnabled": true,
  "pushEnabled": true,
  "inAppEnabled": true,
  "isMarketing": false,
  "isEssential": true,
  "variables": [
   "name",
   "number",
   "amount"
  ],
  "content": {
   "en": {
    "subject": "Refund of {{amount}} issued",
    "body": "# Your refund is on its way\n\nHello {{name}},\n\nWe’ve just issued your refund.\n\nOrder :: {{number}}\nAmount refunded :: **{{amount}}**\n\n> The amount goes back to the payment method used for the purchase. Depending on your bank, it shows on your statement within **5 to 10 business days**.\n\nDetails are in My account › Transactions.",
    "button": "See my transactions",
    "pushTitle": "Refund of {{amount}}",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Reembolso de {{amount}} realizado",
    "body": "# Su reembolso está en camino\n\nHola {{name}},\n\nAcabamos de realizar su reembolso.\n\nPedido :: {{number}}\nImporte reembolsado :: **{{amount}}**\n\n> El importe se devuelve al medio de pago usado en la compra. Según su banco, aparece en su extracto en **5 a 10 días hábiles**.\n\nEl detalle está en Mi cuenta › Transacciones.",
    "button": "Ver mis transacciones",
    "pushTitle": "Reembolso de {{amount}}",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Remboursement de {{amount}} effectué",
    "body": "# Votre remboursement est en route\n\nBonjour {{name}},\n\nNous venons de procéder à votre remboursement.\n\nCommande :: {{number}}\nMontant remboursé :: **{{amount}}**\n\n> Le montant est reversé sur le moyen de paiement utilisé lors de l’achat. Selon votre banque, il apparaît sur votre relevé sous **5 à 10 jours ouvrés**.\n\nLe détail est disponible dans Mon compte › Transactions.",
    "button": "Voir mes transactions",
    "pushTitle": "Remboursement de {{amount}}",
    "pushBody": "Bonjour {{name}},"
   }
  }
 },
 {
  "event": "return.update",
  "audience": "customer",
  "emailEnabled": true,
  "pushEnabled": true,
  "inAppEnabled": true,
  "isMarketing": false,
  "isEssential": true,
  "variables": [
   "name",
   "number",
   "status",
   "note"
  ],
  "content": {
   "en": {
    "subject": "Update on your return (order {{number}})",
    "body": "# Your return is moving forward\n\nHello {{name}},\n\nHere’s where your return request stands:\n\nOrder :: {{number}}\nStatus :: **{{status}}**\n\n{{note}}\n\n> If you’re given a return address, pack the items carefully and keep your drop-off receipt until you’re refunded.",
    "button": "View my return",
    "pushTitle": "Your return for order {{number}}",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Novedades de su devolución (pedido {{number}})",
    "body": "# Su devolución avanza\n\nHola {{name}},\n\nEste es el estado de su solicitud de devolución:\n\nPedido :: {{number}}\nEstado :: **{{status}}**\n\n{{note}}\n\n> Si le damos una dirección de devolución, embale bien los artículos y guarde el comprobante de envío hasta el reembolso.",
    "button": "Ver mi devolución",
    "pushTitle": "Su devolución del pedido {{number}}",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Du nouveau sur votre retour (commande {{number}})",
    "body": "# Votre retour avance\n\nBonjour {{name}},\n\nVoici où en est votre demande de retour :\n\nCommande :: {{number}}\nÉtat :: **{{status}}**\n\n{{note}}\n\n> Si une adresse de retour vous est donnée, emballez soigneusement les articles et gardez la preuve de dépôt jusqu’au remboursement.",
    "button": "Voir mon retour",
    "pushTitle": "Votre retour sur la commande {{number}}",
    "pushBody": "Bonjour {{name}},"
   }
  }
 },
 {
  "event": "message.reply",
  "audience": "customer",
  "emailEnabled": true,
  "pushEnabled": true,
  "inAppEnabled": true,
  "isMarketing": false,
  "isEssential": true,
  "variables": [
   "name",
   "subject",
   "message"
  ],
  "content": {
   "en": {
    "subject": "New reply: {{subject}}",
    "body": "# You have a reply\n\nHello {{name}},\n\nOur team replied to your message **“{{subject}}”**:\n\n> {{message}}\n\nYou can continue the conversation from your account, or simply reply to this e-mail.",
    "button": "Open the conversation",
    "pushTitle": "Reply: {{subject}}",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Nueva respuesta: {{subject}}",
    "body": "# Tiene una respuesta\n\nHola {{name}},\n\nNuestro equipo ha respondido a su mensaje **«{{subject}}»**:\n\n> {{message}}\n\nPuede seguir la conversación desde su cuenta o simplemente responder a este correo.",
    "button": "Abrir la conversación",
    "pushTitle": "Respuesta: {{subject}}",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Nouvelle réponse : {{subject}}",
    "body": "# Vous avez une réponse\n\nBonjour {{name}},\n\nNotre équipe a répondu à votre message **« {{subject}} »** :\n\n> {{message}}\n\nVous pouvez poursuivre la conversation depuis votre espace, ou simplement répondre à cet e-mail.",
    "button": "Ouvrir la conversation",
    "pushTitle": "Réponse : {{subject}}",
    "pushBody": "Bonjour {{name}},"
   }
  }
 },
 {
  "event": "cart.abandoned",
  "audience": "customer",
  "emailEnabled": true,
  "pushEnabled": true,
  "inAppEnabled": true,
  "isMarketing": true,
  "isEssential": false,
  "variables": [
   "name",
   "items"
  ],
  "content": {
   "en": {
    "subject": "{{name}}, your cart is waiting 🛍️",
    "body": "# Forgot something?\n\nHello {{name}},\n\nYour picks are safe in your cart:\n\n- **{{items}}**\n\nStock goes fast, especially on new arrivals. Check out in seconds: your addresses are already saved.\n\n> 100% secure payment · Shipped from the USA · Easy returns",
    "button": "Complete my order",
    "pushTitle": "Your cart is waiting",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "{{name}}, su carrito le espera 🛍️",
    "body": "# ¿Ha olvidado algo?\n\nHola {{name}},\n\nSu selección le espera en el carrito:\n\n- **{{items}}**\n\nLas existencias vuelan, sobre todo las novedades. Termine su pedido en segundos: sus direcciones ya están guardadas.\n\n> Pago 100 % seguro · Envío desde EE. UU. · Devoluciones fáciles",
    "button": "Retomar mi pedido",
    "pushTitle": "Su carrito le espera",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "{{name}}, votre panier vous attend 🛍️",
    "body": "# Vous avez oublié quelque chose ?\n\nBonjour {{name}},\n\nVotre sélection vous attend bien au chaud dans votre panier :\n\n- **{{items}}**\n\nLes stocks partent vite, surtout sur les nouveautés. Finalisez votre commande en quelques secondes : vos adresses sont déjà enregistrées.\n\n> Paiement 100 % sécurisé · Expédition depuis les USA · Retours faciles",
    "button": "Reprendre ma commande",
    "pushTitle": "Votre panier vous attend",
    "pushBody": "Bonjour {{name}},"
   }
  }
 },
 {
  "event": "stock.back",
  "audience": "customer",
  "emailEnabled": true,
  "pushEnabled": true,
  "inAppEnabled": true,
  "isMarketing": false,
  "isEssential": false,
  "variables": [
   "name",
   "product"
  ],
  "content": {
   "en": {
    "subject": "🔔 {{product}} is back!",
    "body": "# It’s back!\n\nHello {{name}},\n\nYou asked us to let you know: **{{product}}** is available again.\n\n> Quantities are limited and this item is in high demand. Don’t wait too long!",
    "button": "Get it now",
    "pushTitle": "{{product}} is back in stock",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "🔔 ¡{{product}} ha vuelto!",
    "body": "# ¡Ha vuelto!\n\nHola {{name}},\n\nNos pidió que le avisáramos: **{{product}}** vuelve a estar disponible.\n\n> Las cantidades son limitadas y este producto está muy solicitado. ¡No espere demasiado!",
    "button": "Lo quiero",
    "pushTitle": "{{product}} vuelve a estar disponible",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "🔔 {{product}} est de retour !",
    "body": "# C’est revenu !\n\nBonjour {{name}},\n\nVous nous aviez demandé de vous prévenir : **{{product}}** est de nouveau disponible.\n\n> Les quantités sont limitées et ce produit est très demandé. Ne tardez pas trop !",
    "button": "J’en profite",
    "pushTitle": "{{product}} est de retour",
    "pushBody": "Bonjour {{name}},"
   }
  }
 },
 {
  "event": "price.drop",
  "audience": "customer",
  "emailEnabled": true,
  "pushEnabled": true,
  "inAppEnabled": true,
  "isMarketing": true,
  "isEssential": false,
  "variables": [
   "name",
   "product",
   "price"
  ],
  "content": {
   "en": {
    "subject": "📉 Price drop on {{product}}",
    "body": "# Good news about your favorite\n\nHello {{name}},\n\nAn item from your favorites just dropped in price:\n\nProduct :: **{{product}}**\nNew price :: **{{price}}**\n\n> Prices can go back up at any time. Now’s the perfect moment to treat yourself!",
    "button": "View the product",
    "pushTitle": "Price drop: {{product}}",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "📉 Bajada de precio: {{product}}",
    "body": "# Buenas noticias sobre su favorito\n\nHola {{name}},\n\nUn producto de sus favoritos acaba de bajar de precio:\n\nProducto :: **{{product}}**\nNuevo precio :: **{{price}}**\n\n> Los precios pueden volver a subir en cualquier momento. ¡Es el momento de darse un capricho!",
    "button": "Ver el producto",
    "pushTitle": "Bajada de precio: {{product}}",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "📉 Baisse de prix sur {{product}}",
    "body": "# Bonne nouvelle pour votre favori\n\nBonjour {{name}},\n\nUn produit de vos favoris vient de baisser de prix :\n\nProduit :: **{{product}}**\nNouveau prix :: **{{price}}**\n\n> Les prix peuvent remonter à tout moment. C’est le bon moment pour vous faire plaisir !",
    "button": "Voir le produit",
    "pushTitle": "Baisse de prix : {{product}}",
    "pushBody": "Bonjour {{name}},"
   }
  }
 },
 {
  "event": "campaign.promo",
  "audience": "subscriber",
  "emailEnabled": true,
  "pushEnabled": true,
  "inAppEnabled": true,
  "isMarketing": true,
  "isEssential": false,
  "variables": [
   "title",
   "message",
   "button"
  ],
  "content": {
   "en": {
    "subject": "{{title}}",
    "body": "# {{title}}\n\n{{message}}",
    "button": "{{button}}",
    "pushTitle": "{{title}}",
    "pushBody": "{{message}}"
   },
   "es": {
    "subject": "{{title}}",
    "body": "# {{title}}\n\n{{message}}",
    "button": "{{button}}",
    "pushTitle": "{{title}}",
    "pushBody": "{{message}}"
   },
   "fr": {
    "subject": "{{title}}",
    "body": "# {{title}}\n\n{{message}}",
    "button": "{{button}}",
    "pushTitle": "{{title}}",
    "pushBody": "{{message}}"
   }
  }
 },
 {
  "event": "giftcard.issued",
  "audience": "customer",
  "emailEnabled": true,
  "pushEnabled": false,
  "inAppEnabled": false,
  "isMarketing": false,
  "isEssential": true,
  "variables": [
   "code",
   "amount",
   "store"
  ],
  "content": {
   "en": {
    "subject": "🎁 Your {{amount}} {{store}} gift card",
    "body": "# A gift card for you!\n\nYou’ve received a **{{store}}** gift card worth **{{amount}}**. Here’s your code:\n\n[[{{code}}]]\n\nUsing it is easy:\n\n- Fill your cart\n- Enter the code in the “Gift card” field of the cart\n- The amount is deducted automatically, any balance is kept for next time\n\n> Keep this code safe: it works like cash.",
    "button": "Use my gift card",
    "pushTitle": "Your {{store}} gift card",
    "pushBody": "Here is your gift card of {{amount}}."
   },
   "es": {
    "subject": "🎁 Su tarjeta regalo de {{store}} de {{amount}}",
    "body": "# ¡Una tarjeta regalo para usted!\n\nHa recibido una tarjeta regalo de **{{store}}** por valor de **{{amount}}**. Este es su código:\n\n[[{{code}}]]\n\nUsarla es fácil:\n\n- Llene su carrito\n- Introduzca el código en el campo «Tarjeta regalo» del carrito\n- El importe se descuenta automáticamente, el saldo se guarda para la próxima vez\n\n> Guarde bien este código: funciona como dinero.",
    "button": "Usar mi tarjeta",
    "pushTitle": "Su tarjeta regalo {{store}}",
    "pushBody": "Aquí está su tarjeta regalo de {{amount}}."
   },
   "fr": {
    "subject": "🎁 Votre carte cadeau {{store}} de {{amount}}",
    "body": "# Une carte cadeau pour vous !\n\nVous avez reçu une carte cadeau **{{store}}** d’une valeur de **{{amount}}**. Voici votre code :\n\n[[{{code}}]]\n\nPour l’utiliser, c’est simple :\n\n- Remplissez votre panier\n- Saisissez le code dans le champ « Carte cadeau » du panier\n- Le montant est déduit automatiquement, le reste est conservé pour vos prochains achats\n\n> Gardez précieusement ce code : il fonctionne comme de l’argent.",
    "button": "Utiliser ma carte",
    "pushTitle": "Votre carte cadeau {{store}}",
    "pushBody": "Voici votre carte cadeau de {{amount}}."
   }
  }
 },
 {
  "event": "admin.new_order",
  "audience": "staff",
  "emailEnabled": true,
  "pushEnabled": true,
  "inAppEnabled": true,
  "isMarketing": false,
  "isEssential": true,
  "variables": [
   "number",
   "total",
   "customer"
  ],
  "content": {
   "en": {
    "subject": "🛒 New order {{number}} · {{total}}",
    "body": "# New order!\n\nA new order was just paid.\n\nOrder :: **{{number}}**\nCustomer :: {{customer}}\nAmount :: **{{total}}**\n\n> Prepare it and enter the tracking number when it ships: the customer is notified automatically.",
    "button": "Open the order",
    "pushTitle": "New order {{number}}: {{total}}",
    "pushBody": "{{customer}} just ordered for {{total}}."
   },
   "es": {
    "subject": "🛒 Nuevo pedido {{number}} · {{total}}",
    "body": "# ¡Nuevo pedido!\n\nSe acaba de pagar un nuevo pedido.\n\nPedido :: **{{number}}**\nClienta :: {{customer}}\nImporte :: **{{total}}**\n\n> Prepárelo e introduzca el número de seguimiento al enviarlo: la clienta recibe el aviso automáticamente.",
    "button": "Abrir el pedido",
    "pushTitle": "Nuevo pedido {{number}}: {{total}}",
    "pushBody": "{{customer}} acaba de pedir por {{total}}."
   },
   "fr": {
    "subject": "🛒 Nouvelle commande {{number}} · {{total}}",
    "body": "# Nouvelle commande !\n\nUne nouvelle commande vient d’être payée.\n\nCommande :: **{{number}}**\nCliente :: {{customer}}\nMontant :: **{{total}}**\n\n> Pensez à la préparer et à saisir le numéro de suivi dès l’expédition : la cliente est prévenue automatiquement.",
    "button": "Ouvrir la commande",
    "pushTitle": "Nouvelle commande {{number}} : {{total}}",
    "pushBody": "{{customer}} vient de commander pour {{total}}."
   }
  }
 },
 {
  "event": "admin.low_stock",
  "audience": "staff",
  "emailEnabled": true,
  "pushEnabled": true,
  "inAppEnabled": true,
  "isMarketing": false,
  "isEssential": true,
  "variables": [
   "product",
   "stock"
  ],
  "content": {
   "en": {
    "subject": "⚠️ Low stock: {{product}}",
    "body": "# Low stock\n\nA product is about to run out.\n\nProduct :: **{{product}}**\nRemaining :: **{{stock}}**\n\n> Restock or adjust the alert threshold from the Inventory page so you don’t miss sales.",
    "button": "Open inventory",
    "pushTitle": "Low stock: {{product}}",
    "pushBody": "Only {{stock}} left of {{product}}."
   },
   "es": {
    "subject": "⚠️ Stock bajo: {{product}}",
    "body": "# Stock bajo\n\nUn producto está a punto de agotarse.\n\nProducto :: **{{product}}**\nCantidad restante :: **{{stock}}**\n\n> Reponga o ajuste el umbral de alerta en la página de Inventario para no perder ventas.",
    "button": "Abrir el inventario",
    "pushTitle": "Poco stock: {{product}}",
    "pushBody": "Solo quedan {{stock}} de {{product}}."
   },
   "fr": {
    "subject": "⚠️ Stock bas : {{product}}",
    "body": "# Stock bas\n\nUn produit arrive bientôt en rupture.\n\nProduit :: **{{product}}**\nQuantité restante :: **{{stock}}**\n\n> Réapprovisionnez ou ajustez le seuil d’alerte depuis la page Stock pour ne pas manquer de ventes.",
    "button": "Ouvrir le stock",
    "pushTitle": "Stock bas : {{product}}",
    "pushBody": "Il reste {{stock}} de {{product}}."
   }
  }
 },
 {
  "event": "admin.dispute",
  "audience": "staff",
  "emailEnabled": true,
  "pushEnabled": true,
  "inAppEnabled": true,
  "isMarketing": false,
  "isEssential": true,
  "variables": [
   "number"
  ],
  "content": {
   "en": {
    "subject": "🚨 Payment disputed: order {{number}}",
    "body": "# Payment disputed\n\nThe payment for order **{{number}}** is disputed (or the amount doesn’t match).\n\n- **Don’t ship** the order until it’s cleared up\n- Check the payment in your Stripe or PayPal dashboard\n- Gather evidence (tracking, messages with the customer) if a response is needed\n\n> Dispute deadlines are short: handle it quickly.",
    "button": "Open the order",
    "pushTitle": "Payment disputed: {{number}}",
    "pushBody": "The payment of order {{number}} is disputed."
   },
   "es": {
    "subject": "🚨 Pago disputado: pedido {{number}}",
    "body": "# Pago disputado\n\nEl pago del pedido **{{number}}** está disputado (o el importe no coincide).\n\n- **No envíe** el pedido hasta aclararlo\n- Revise el pago en su panel de Stripe o PayPal\n- Reúna pruebas (seguimiento, mensajes con la clienta) si se pide una respuesta\n\n> Los plazos de respuesta son cortos: gestiónelo rápido.",
    "button": "Abrir el pedido",
    "pushTitle": "Pago disputado: {{number}}",
    "pushBody": "El pago del pedido {{number}} está en disputa."
   },
   "fr": {
    "subject": "🚨 Paiement contesté : commande {{number}}",
    "body": "# Paiement contesté\n\nLe paiement de la commande **{{number}}** fait l’objet d’une contestation (ou d’un montant incohérent).\n\n- **N’expédiez pas** la commande tant que la situation n’est pas éclaircie\n- Vérifiez le paiement dans votre tableau de bord Stripe ou PayPal\n- Rassemblez les preuves (suivi, échanges avec la cliente) si une réponse est demandée\n\n> Les délais de réponse aux contestations sont courts : traitez-la rapidement.",
    "button": "Ouvrir la commande",
    "pushTitle": "Paiement contesté : {{number}}",
    "pushBody": "Le paiement de la commande {{number}} est contesté."
   }
  }
 },
 {
  "event": "admin.new_message",
  "audience": "staff",
  "emailEnabled": true,
  "pushEnabled": true,
  "inAppEnabled": true,
  "isMarketing": false,
  "isEssential": true,
  "variables": [
   "from",
   "subject"
  ],
  "content": {
   "en": {
    "subject": "💬 New message from {{from}}",
    "body": "# New message\n\n**{{from}}** wrote to you.\n\nSubject :: {{subject}}\n\n> A quick answer reassures customers and boosts sales. Reply from the admin inbox.",
    "button": "Reply",
    "pushTitle": "New message from {{from}}",
    "pushBody": "Subject: {{subject}}"
   },
   "es": {
    "subject": "💬 Nuevo mensaje de {{from}}",
    "body": "# Nuevo mensaje\n\n**{{from}}** le ha escrito.\n\nAsunto :: {{subject}}\n\n> Una respuesta rápida tranquiliza a las clientas y aumenta las ventas. Responda desde la mensajería del panel.",
    "button": "Responder",
    "pushTitle": "Nuevo mensaje de {{from}}",
    "pushBody": "Asunto: {{subject}}"
   },
   "fr": {
    "subject": "💬 Nouveau message de {{from}}",
    "body": "# Nouveau message\n\n**{{from}}** vous a écrit.\n\nSujet :: {{subject}}\n\n> Une réponse rapide rassure les clientes et augmente les ventes. Répondez depuis la messagerie de l’administration.",
    "button": "Répondre",
    "pushTitle": "Nouveau message de {{from}}",
    "pushBody": "Sujet : {{subject}}"
   }
  }
 },
 {
  "event": "admin.new_return",
  "audience": "staff",
  "emailEnabled": true,
  "pushEnabled": true,
  "inAppEnabled": true,
  "isMarketing": false,
  "isEssential": true,
  "variables": [
   "number",
   "reason"
  ],
  "content": {
   "en": {
    "subject": "↩️ Return request: order {{number}}",
    "body": "# New return request\n\nA customer wants to return items.\n\nOrder :: **{{number}}**\nReason :: {{reason}}\n\n> Check the attached photos, then approve or decline the return. The customer is notified automatically.",
    "button": "Open the return",
    "pushTitle": "Return requested: {{number}}",
    "pushBody": "Reason: {{reason}}"
   },
   "es": {
    "subject": "↩️ Solicitud de devolución: pedido {{number}}",
    "body": "# Nueva solicitud de devolución\n\nUna clienta quiere devolver artículos.\n\nPedido :: **{{number}}**\nMotivo :: {{reason}}\n\n> Revise las fotos adjuntas y acepte o rechace la devolución. La clienta recibe el aviso automáticamente.",
    "button": "Abrir la devolución",
    "pushTitle": "Devolución solicitada: {{number}}",
    "pushBody": "Motivo: {{reason}}"
   },
   "fr": {
    "subject": "↩️ Demande de retour : commande {{number}}",
    "body": "# Nouvelle demande de retour\n\nUne cliente souhaite retourner des articles.\n\nCommande :: **{{number}}**\nMotif :: {{reason}}\n\n> Consultez les photos jointes, puis acceptez ou refusez le retour. La cliente est prévenue automatiquement.",
    "button": "Ouvrir le retour",
    "pushTitle": "Retour demandé : {{number}}",
    "pushBody": "Motif : {{reason}}"
   }
  }
 },
 {
  "event": "admin.unshipped",
  "audience": "staff",
  "emailEnabled": true,
  "pushEnabled": true,
  "inAppEnabled": true,
  "isMarketing": false,
  "isEssential": true,
  "variables": [
   "count",
   "numbers"
  ],
  "content": {
   "en": {
    "subject": "⏰ {{count}} paid order(s) to ship",
    "body": "# Orders waiting to ship\n\n**{{count}}** paid order(s) don’t have a tracking number yet:\n\n> {{numbers}}\n\nShipping fast means happy customers and better reviews. If a delay can’t be avoided, notify the customer from the order (“Report a delay” button).",
    "button": "Open orders",
    "pushTitle": "{{count}} paid orders not shipped yet",
    "pushBody": "Orders to ship soon: {{numbers}}"
   },
   "es": {
    "subject": "⏰ {{count}} pedido(s) pagado(s) por enviar",
    "body": "# Pedidos pendientes de envío\n\n**{{count}}** pedido(s) pagado(s) aún no tienen número de seguimiento:\n\n> {{numbers}}\n\nEnviar rápido significa clientas felices y mejores opiniones. Si un retraso es inevitable, avise a la clienta desde el pedido (botón «Avisar de un retraso»).",
    "button": "Abrir los pedidos",
    "pushTitle": "{{count}} pedidos pagados sin enviar",
    "pushBody": "Pedidos por enviar: {{numbers}}"
   },
   "fr": {
    "subject": "⏰ {{count}} commande(s) payée(s) à expédier",
    "body": "# Commandes en attente d’expédition\n\n**{{count}}** commande(s) payée(s) n’ont pas encore de numéro de suivi :\n\n> {{numbers}}\n\nExpédier vite, c’est des clientes ravies et de meilleurs avis. Si un retard est inévitable, prévenez la cliente depuis la commande (bouton « Signaler un retard »).",
    "button": "Ouvrir les commandes",
    "pushTitle": "{{count}} commandes payées non expédiées",
    "pushBody": "À expédier rapidement : {{numbers}}"
   }
  }
 },
 {
  "event": "admin.daily_summary",
  "audience": "staff",
  "emailEnabled": true,
  "pushEnabled": false,
  "inAppEnabled": false,
  "isMarketing": false,
  "isEssential": true,
  "variables": [
   "date",
   "period",
   "orders",
   "sales",
   "average",
   "evolution",
   "previousSales",
   "best",
   "newCustomers",
   "toShip"
  ],
  "content": {
   "en": {
    "subject": "📊 Your week: {{period}}",
    "body": "# Weekly summary\n\nHere’s how the store did over the week of **{{period}}**:\n\nOrders :: **{{orders}}**\nRevenue :: **{{sales}}**\nVs. previous week :: **{{evolution}}**\nAverage order :: **{{average}}**\nNew customers :: **{{newCustomers}}**\nBest seller :: **{{best}}**\nTo ship :: **{{toShip}}**\n\n> Full details (best sellers, stock, reports) are in the dashboard.",
    "button": "Open the dashboard",
    "pushTitle": "Weekly summary: {{period}}",
    "pushBody": "Orders: {{orders}} · Revenue: {{sales}}"
   },
   "es": {
    "subject": "📊 Su semana: {{period}}",
    "body": "# Resumen semanal\n\nAsí le fue a la tienda durante la semana del **{{period}}**:\n\nPedidos :: **{{orders}}**\nVentas :: **{{sales}}**\nVs. semana anterior :: **{{evolution}}**\nPedido medio :: **{{average}}**\nClientes nuevos :: **{{newCustomers}}**\nMás vendido :: **{{best}}**\nPor enviar :: **{{toShip}}**\n\n> El detalle completo (más vendidos, stock, informes) está en el panel.",
    "button": "Abrir el panel",
    "pushTitle": "Resumen semanal: {{period}}",
    "pushBody": "Pedidos: {{orders}} · Ventas: {{sales}}"
   },
   "fr": {
    "subject": "📊 Votre semaine : {{period}}",
    "body": "# Résumé de la semaine\n\nVoici l’activité de la boutique sur la semaine du **{{period}}** :\n\nCommandes :: **{{orders}}**\nChiffre d’affaires :: **{{sales}}**\nVs semaine précédente :: **{{evolution}}**\nPanier moyen :: **{{average}}**\nNouveaux clients :: **{{newCustomers}}**\nMeilleure vente :: **{{best}}**\nÀ expédier :: **{{toShip}}**\n\n> Le détail complet (meilleures ventes, stocks, rapports) est dans le tableau de bord.",
    "button": "Ouvrir le tableau de bord",
    "pushTitle": "Résumé de la semaine : {{period}}",
    "pushBody": "Commandes : {{orders}} · CA : {{sales}}"
   }
  }
 },
 {
  "event": "admin.compliance_due",
  "audience": "staff",
  "emailEnabled": true,
  "pushEnabled": false,
  "inAppEnabled": true,
  "isMarketing": false,
  "isEssential": true,
  "variables": [
   "products"
  ],
  "content": {
   "en": {
    "subject": "📋 Compliance deadlines to check",
    "body": "# Product compliance\n\nSome products are reaching a deadline (expiry date, certificate, safety data sheet):\n\n> {{products}}\n\nUpdate the documents or take these products off sale to stay compliant.",
    "button": "Open the catalog",
    "pushTitle": "Compliance deadlines approaching",
    "pushBody": "Check these products: {{products}}"
   },
   "es": {
    "subject": "📋 Plazos de conformidad por revisar",
    "body": "# Conformidad de productos\n\nAlgunos productos llegan a un vencimiento (caducidad, certificado, ficha de seguridad):\n\n> {{products}}\n\nActualice los documentos o retire esos productos de la venta para cumplir la normativa.",
    "button": "Abrir el catálogo",
    "pushTitle": "Plazos de conformidad próximos",
    "pushBody": "Revise estos productos: {{products}}"
   },
   "fr": {
    "subject": "📋 Échéances de conformité à vérifier",
    "body": "# Conformité produits\n\nCertains produits arrivent à une échéance (date de péremption, certificat, fiche de sécurité) :\n\n> {{products}}\n\nMettez à jour les documents ou retirez les produits concernés de la vente pour rester en règle.",
    "button": "Ouvrir le catalogue",
    "pushTitle": "Échéances de conformité proches",
    "pushBody": "À vérifier : {{products}}"
   }
  }
 },
 {
  "event": "review.request",
  "audience": "customer",
  "emailEnabled": true,
  "pushEnabled": true,
  "inAppEnabled": true,
  "isMarketing": false,
  "isEssential": false,
  "variables": [
   "name",
   "number"
  ],
  "content": {
   "en": {
    "subject": "⭐ {{name}}, how was your order?",
    "body": "# Your review means a lot\n\nHello {{name}},\n\nYour order **{{number}}** arrived a few days ago. So, what’s the verdict?\n\nIn **one minute**, your review:\n\n- helps other customers choose\n- helps us pick the best products\n- can include a photo, always appreciated\n\n> A problem with an item? Reply to this e-mail: we’ll find a solution together.",
    "button": "Leave a review",
    "pushTitle": "How was your order?",
    "pushBody": "Hello {{name}}, tell us what you think."
   },
   "es": {
    "subject": "⭐ {{name}}, ¿qué le pareció su pedido?",
    "body": "# Su opinión cuenta mucho\n\nHola {{name}},\n\nSu pedido **{{number}}** llegó hace unos días. ¿Cuál es su veredicto?\n\nEn **un minuto**, su opinión:\n\n- ayuda a otras clientas a elegir\n- nos ayuda a seleccionar los mejores productos\n- puede incluir una foto, siempre muy apreciada\n\n> ¿Un problema con un artículo? Responda a este correo: encontraremos una solución juntos.",
    "button": "Dar mi opinión",
    "pushTitle": "¿Qué tal su pedido?",
    "pushBody": "Hola {{name}}, cuéntenos qué le parece."
   },
   "fr": {
    "subject": "⭐ {{name}}, que pensez-vous de votre commande ?",
    "body": "# Votre avis compte beaucoup\n\nBonjour {{name}},\n\nVotre commande **{{number}}** est arrivée il y a quelques jours. Alors, verdict ?\n\nEn **une minute**, votre avis :\n\n- aide les autres clientes à bien choisir\n- nous aide à sélectionner les meilleurs produits\n- peut être accompagné d’une photo, toujours très appréciée\n\n> Un problème avec un article ? Répondez à cet e-mail : nous trouverons une solution ensemble.",
    "button": "Donner mon avis",
    "pushTitle": "Que pensez-vous de votre commande ?",
    "pushBody": "Bonjour {{name}}, dites-nous ce que vous en pensez."
   }
  }
 },
 {
  "event": "newsletter.welcome",
  "audience": "customer",
  "emailEnabled": true,
  "pushEnabled": false,
  "inAppEnabled": false,
  "isMarketing": false,
  "isEssential": true,
  "variables": [
   "name",
   "store"
  ],
  "content": {
   "en": {
    "subject": "Welcome to the {{store}} circle 💌",
    "body": "# Thanks for subscribing!\n\nYou’re now one of our subscribers. Here’s what’s coming:\n\n- **New arrivals** before everyone else\n- **Offers and promo codes** just for subscribers\n- **Our tips** for beauty, kitchen and home\n\n> No spam, promise: a few e-mails a month, and you can unsubscribe in one click with the link at the bottom of our messages.",
    "button": "Visit the shop",
    "pushTitle": "Welcome",
    "pushBody": "Thank you for subscribing."
   },
   "es": {
    "subject": "Bienvenida al círculo {{store}} 💌",
    "body": "# ¡Gracias por suscribirse!\n\nYa forma parte de nuestras suscriptoras. Esto es lo que le espera:\n\n- **Las novedades** en primicia\n- **Ofertas y códigos promocionales** solo para suscriptoras\n- **Nuestros consejos** de belleza, cocina y hogar\n\n> Sin spam, prometido: algunos correos al mes, y puede darse de baja con un clic en el enlace al pie de nuestros mensajes.",
    "button": "Visitar la tienda",
    "pushTitle": "Bienvenida",
    "pushBody": "Gracias por suscribirse."
   },
   "fr": {
    "subject": "Bienvenue dans le cercle {{store}} 💌",
    "body": "# Merci pour votre inscription !\n\nVous faites désormais partie de nos abonnées. Voici ce qui vous attend :\n\n- **Les nouveautés** en avant-première\n- **Les offres et codes promo** réservés aux abonnées\n- **Nos conseils** beauté, cuisine et maison\n\n> Promis, pas de spam : quelques e-mails par mois, et vous pouvez vous désinscrire en un clic avec le lien en bas de nos messages.",
    "button": "Visiter la boutique",
    "pushTitle": "Bienvenue",
    "pushBody": "Merci de votre inscription."
   }
  }
 }
];
