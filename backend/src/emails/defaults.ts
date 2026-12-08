// Modeles par defaut : copies en base au premier demarrage, puis modifiables dans l'administration.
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
    "subject": "Your verification code: {{code}}",
    "body": "Hello {{name}},\n\nYour verification code is {{code}}. It expires in 30 minutes.",
    "button": "",
    "pushTitle": "Your verification code: {{code}}",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Su código de verificación: {{code}}",
    "body": "Hola {{name}},\n\nSu código de verificación es {{code}}. Caduca en 30 minutos.",
    "button": "",
    "pushTitle": "Su código de verificación: {{code}}",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Votre code de vérification : {{code}}",
    "body": "Bonjour {{name}},\n\nVotre code de vérification est {{code}}. Il expire dans 30 minutes.",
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
    "subject": "Welcome to {{store}}",
    "body": "Hello {{name}},\n\nYour account is ready. Enjoy your visit!",
    "button": "Start shopping",
    "pushTitle": "Welcome to {{store}}",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Bienvenido a {{store}}",
    "body": "Hola {{name}},\n\nSu cuenta está lista. ¡Disfrute de su visita!",
    "button": "Empezar a comprar",
    "pushTitle": "Bienvenido a {{store}}",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Bienvenue chez {{store}}",
    "body": "Bonjour {{name}},\n\nVotre compte est prêt. Bonne visite !",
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
    "subject": "Reset your password",
    "body": "Hello {{name}},\n\nYour reset code is {{code}}. It expires in 30 minutes. If you did not ask for it, ignore this message.",
    "button": "",
    "pushTitle": "Reset your password",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Restablecer su contraseña",
    "body": "Hola {{name}},\n\nSu código es {{code}}. Caduca en 30 minutos. Si no lo pidió, ignore este mensaje.",
    "button": "",
    "pushTitle": "Restablecer su contraseña",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Réinitialiser votre mot de passe",
    "body": "Bonjour {{name}},\n\nVotre code est {{code}}. Il expire dans 30 minutes. Si vous n'avez rien demandé, ignorez ce message.",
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
   "code"
  ],
  "content": {
   "en": {
    "subject": "Your sign-in link",
    "body": "Hello {{name}},\n\nUse the button below to sign in, or enter the code {{code}}. Valid for 15 minutes.",
    "button": "Sign in",
    "pushTitle": "Your sign-in link",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Su enlace de acceso",
    "body": "Hola {{name}},\n\nUse el botón para entrar o escriba el código {{code}}. Válido 15 minutos.",
    "button": "Entrar",
    "pushTitle": "Su enlace de acceso",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Votre lien de connexion",
    "body": "Bonjour {{name}},\n\nUtilisez le bouton pour vous connecter, ou saisissez le code {{code}}. Valable 15 minutes.",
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
    "subject": "You are invited to manage {{store}}",
    "body": "Hello {{name}},\n\nCreate your password to join the team. Invitation code: {{code}}.",
    "button": "Accept the invitation",
    "pushTitle": "You are invited to manage {{store}}",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Invitación para gestionar {{store}}",
    "body": "Hola {{name}},\n\nCree su contraseña para unirse al equipo. Código: {{code}}.",
    "button": "Aceptar",
    "pushTitle": "Invitación para gestionar {{store}}",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Invitation à gérer {{store}}",
    "body": "Bonjour {{name}},\n\nCréez votre mot de passe pour rejoindre l'équipe. Code d'invitation : {{code}}.",
    "button": "Accepter l'invitation",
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
   "date"
  ],
  "content": {
   "en": {
    "subject": "New sign-in to your account",
    "body": "Hello {{name}},\n\nNew sign-in on {{date}} from {{device}}. If it was not you, change your password now.",
    "button": "Secure my account",
    "pushTitle": "New sign-in to your account",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Nuevo acceso a su cuenta",
    "body": "Hola {{name}},\n\nNuevo acceso el {{date}} desde {{device}}. Si no fue usted, cambie su contraseña.",
    "button": "Proteger mi cuenta",
    "pushTitle": "Nuevo acceso a su cuenta",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Nouvelle connexion à votre compte",
    "body": "Bonjour {{name}},\n\nConnexion le {{date}} depuis {{device}}. Si ce n'est pas vous, changez votre mot de passe.",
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
    "body": "Hello {{name}},\n\nA new passkey “{{device}}” was added on {{date}}. You can now sign in with Face ID, your fingerprint or your device code. If it was not you, remove it and change your password now.",
    "button": "Review my passkeys",
    "pushTitle": "A passkey was added to your account",
    "pushBody": "{{device}}"
   },
   "es": {
    "subject": "Se añadió una llave de acceso a su cuenta",
    "body": "Hola {{name}},\n\nSe añadió una nueva llave de acceso «{{device}}» el {{date}}. Ya puede iniciar sesión con Face ID, su huella o el código de su dispositivo. Si no fue usted, elimínela y cambie su contraseña.",
    "button": "Ver mis llaves de acceso",
    "pushTitle": "Se añadió una llave de acceso",
    "pushBody": "{{device}}"
   },
   "fr": {
    "subject": "Une clé d’accès a été ajoutée à votre compte",
    "body": "Bonjour {{name}},\n\nUne nouvelle clé d’accès (passkey) « {{device}} » a été ajoutée le {{date}}. Vous pouvez désormais vous connecter avec Face ID, votre empreinte ou le code de votre appareil. Si ce n'est pas vous, supprimez-la et changez votre mot de passe.",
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
   "name"
  ],
  "content": {
   "en": {
    "subject": "Your password was changed",
    "body": "Hello {{name}},\n\nYour password has just been changed. If it was not you, contact us immediately.",
    "button": "",
    "pushTitle": "Your password was changed",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Su contraseña ha cambiado",
    "body": "Hola {{name}},\n\nSu contraseña acaba de cambiar. Si no fue usted, contáctenos.",
    "button": "",
    "pushTitle": "Su contraseña ha cambiado",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Votre mot de passe a été modifié",
    "body": "Bonjour {{name}},\n\nVotre mot de passe vient d'être modifié. Si ce n'est pas vous, contactez-nous.",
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
    "subject": "Order {{number}} confirmed",
    "body": "Thank you {{name}}!\n\nWe received your payment of {{total}}. Expected shipping by {{shipBy}}. Your invoice is attached.",
    "button": "View my order",
    "pushTitle": "Order {{number}} confirmed",
    "pushBody": "Thank you {{name}}!"
   },
   "es": {
    "subject": "Pedido {{number}} confirmado",
    "body": "¡Gracias {{name}}!\n\nHemos recibido su pago de {{total}}. Envío previsto antes del {{shipBy}}. Adjuntamos su factura.",
    "button": "Ver mi pedido",
    "pushTitle": "Pedido {{number}} confirmado",
    "pushBody": "¡Gracias {{name}}!"
   },
   "fr": {
    "subject": "Commande {{number}} confirmée",
    "body": "Merci {{name}} !\n\nNous avons reçu votre paiement de {{total}}. Expédition prévue avant le {{shipBy}}. Votre facture est jointe.",
    "button": "Voir ma commande",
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
    "subject": "Your package is on its way",
    "body": "Hello {{name}},\n\nOrder {{number}} was shipped with {{carrier}}.\nTracking number: {{tracking}}",
    "button": "Track my package",
    "pushTitle": "Your package is on its way",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Su paquete está en camino",
    "body": "Hola {{name}},\n\nEl pedido {{number}} salió con {{carrier}}.\nNúmero de seguimiento: {{tracking}}",
    "button": "Seguir mi paquete",
    "pushTitle": "Su paquete está en camino",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Votre colis est parti",
    "body": "Bonjour {{name}},\n\nLa commande {{number}} est expédiée avec {{carrier}}.\nNuméro de suivi : {{tracking}}",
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
    "subject": "Tracking number updated",
    "body": "Hello {{name}},\n\nThe tracking of order {{number}} was corrected: {{carrier}} {{tracking}}",
    "button": "Track my package",
    "pushTitle": "Tracking number updated",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Número de seguimiento actualizado",
    "body": "Hola {{name}},\n\nSe corrigió el seguimiento del pedido {{number}}: {{carrier}} {{tracking}}",
    "button": "Seguir mi paquete",
    "pushTitle": "Número de seguimiento actualizado",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Numéro de suivi corrigé",
    "body": "Bonjour {{name}},\n\nLe suivi de la commande {{number}} a été corrigé : {{carrier}} {{tracking}}",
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
    "subject": "Order {{number}} is delayed",
    "body": "Hello {{name}},\n\nWe cannot ship order {{number}} on time. New expected date: {{newDate}}. You can accept this delay or ask for a full refund.",
    "button": "Give my answer",
    "pushTitle": "Order {{number}} is delayed",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "El pedido {{number}} se retrasa",
    "body": "Hola {{name}},\n\nNo podemos enviar el pedido {{number}} a tiempo. Nueva fecha: {{newDate}}. Puede aceptar o pedir el reembolso total.",
    "button": "Responder",
    "pushTitle": "El pedido {{number}} se retrasa",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "La commande {{number}} a du retard",
    "body": "Bonjour {{name}},\n\nNous ne pouvons pas expédier la commande {{number}} à temps. Nouvelle date : {{newDate}}. Vous pouvez accepter ce délai ou demander un remboursement complet.",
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
    "subject": "Order {{number}} delivered",
    "body": "Hello {{name}},\n\nYour order has been delivered. We would love to hear what you think.",
    "button": "My order",
    "pushTitle": "Order {{number}} delivered",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Pedido {{number}} entregado",
    "body": "Hola {{name}},\n\nSu pedido ha sido entregado. Nos encantaría conocer su opinión.",
    "button": "Mi pedido",
    "pushTitle": "Pedido {{number}} entregado",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Commande {{number}} livrée",
    "body": "Bonjour {{name}},\n\nVotre commande est livrée. Votre avis nous intéresse.",
    "button": "Ma commande",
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
    "body": "Hello {{name}},\n\nOrder {{number}} has been cancelled.",
    "button": "",
    "pushTitle": "Order {{number}} cancelled",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Pedido {{number}} cancelado",
    "body": "Hola {{name}},\n\nEl pedido {{number}} ha sido cancelado.",
    "button": "",
    "pushTitle": "Pedido {{number}} cancelado",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Commande {{number}} annulée",
    "body": "Bonjour {{name}},\n\nLa commande {{number}} a été annulée.",
    "button": "",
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
    "subject": "Refund of {{amount}}",
    "body": "Hello {{name}},\n\nWe refunded {{amount}} for order {{number}}.",
    "button": "",
    "pushTitle": "Refund of {{amount}}",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Reembolso de {{amount}}",
    "body": "Hola {{name}},\n\nHemos reembolsado {{amount}} del pedido {{number}}.",
    "button": "",
    "pushTitle": "Reembolso de {{amount}}",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Remboursement de {{amount}}",
    "body": "Bonjour {{name}},\n\nNous avons remboursé {{amount}} pour la commande {{number}}.",
    "button": "",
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
    "subject": "Your return for order {{number}}",
    "body": "Hello {{name}},\n\nReturn status: {{status}}.\n{{note}}",
    "button": "View my return",
    "pushTitle": "Your return for order {{number}}",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Su devolución del pedido {{number}}",
    "body": "Hola {{name}},\n\nEstado de la devolución: {{status}}.\n{{note}}",
    "button": "Ver mi devolución",
    "pushTitle": "Su devolución del pedido {{number}}",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Votre retour sur la commande {{number}}",
    "body": "Bonjour {{name}},\n\nÉtat du retour : {{status}}.\n{{note}}",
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
    "subject": "Reply: {{subject}}",
    "body": "Hello {{name}},\n\n{{message}}",
    "button": "Open the conversation",
    "pushTitle": "Reply: {{subject}}",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Respuesta: {{subject}}",
    "body": "Hola {{name}},\n\n{{message}}",
    "button": "Abrir la conversación",
    "pushTitle": "Respuesta: {{subject}}",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Réponse : {{subject}}",
    "body": "Bonjour {{name}},\n\n{{message}}",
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
    "subject": "Your cart is waiting",
    "body": "Hello {{name}},\n\n{{items}} is still in your cart.",
    "button": "Resume my order",
    "pushTitle": "Your cart is waiting",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Su carrito le espera",
    "body": "Hola {{name}},\n\n{{items}} sigue en su carrito.",
    "button": "Retomar mi pedido",
    "pushTitle": "Su carrito le espera",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Votre panier vous attend",
    "body": "Bonjour {{name}},\n\n{{items}} est toujours dans votre panier.",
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
    "subject": "{{product}} is back in stock",
    "body": "Hello {{name}},\n\n{{product}} is available again.",
    "button": "See the product",
    "pushTitle": "{{product}} is back in stock",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "{{product}} vuelve a estar disponible",
    "body": "Hola {{name}},\n\n{{product}} está disponible de nuevo.",
    "button": "Ver el producto",
    "pushTitle": "{{product}} vuelve a estar disponible",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "{{product}} est de retour",
    "body": "Bonjour {{name}},\n\n{{product}} est de nouveau disponible.",
    "button": "Voir le produit",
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
    "subject": "Price drop: {{product}}",
    "body": "Hello {{name}},\n\n{{product}} is now {{price}}.",
    "button": "See the product",
    "pushTitle": "Price drop: {{product}}",
    "pushBody": "Hello {{name}},"
   },
   "es": {
    "subject": "Bajada de precio: {{product}}",
    "body": "Hola {{name}},\n\n{{product}} ahora cuesta {{price}}.",
    "button": "Ver el producto",
    "pushTitle": "Bajada de precio: {{product}}",
    "pushBody": "Hola {{name}},"
   },
   "fr": {
    "subject": "Baisse de prix : {{product}}",
    "body": "Bonjour {{name}},\n\n{{product}} est maintenant à {{price}}.",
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
    "body": "{{message}}",
    "button": "{{button}}",
    "pushTitle": "{{title}}",
    "pushBody": "{{message}}"
   },
   "es": {
    "subject": "{{title}}",
    "body": "{{message}}",
    "button": "{{button}}",
    "pushTitle": "{{title}}",
    "pushBody": "{{message}}"
   },
   "fr": {
    "subject": "{{title}}",
    "body": "{{message}}",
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
    "subject": "Your {{store}} gift card",
    "body": "Here is your gift card of {{amount}}.\nCode: {{code}}",
    "button": "Use it",
    "pushTitle": "Your {{store}} gift card",
    "pushBody": "Here is your gift card of {{amount}}."
   },
   "es": {
    "subject": "Su tarjeta regalo {{store}}",
    "body": "Aquí está su tarjeta regalo de {{amount}}.\nCódigo: {{code}}",
    "button": "Usarla",
    "pushTitle": "Su tarjeta regalo {{store}}",
    "pushBody": "Aquí está su tarjeta regalo de {{amount}}."
   },
   "fr": {
    "subject": "Votre carte cadeau {{store}}",
    "body": "Voici votre carte cadeau de {{amount}}.\nCode : {{code}}",
    "button": "L'utiliser",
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
    "subject": "New order {{number}}: {{total}}",
    "body": "{{customer}} just ordered for {{total}}.",
    "button": "Open the order",
    "pushTitle": "New order {{number}}: {{total}}",
    "pushBody": "{{customer}} just ordered for {{total}}."
   },
   "es": {
    "subject": "Nuevo pedido {{number}}: {{total}}",
    "body": "{{customer}} acaba de pedir por {{total}}.",
    "button": "Abrir el pedido",
    "pushTitle": "Nuevo pedido {{number}}: {{total}}",
    "pushBody": "{{customer}} acaba de pedir por {{total}}."
   },
   "fr": {
    "subject": "Nouvelle commande {{number}} : {{total}}",
    "body": "{{customer}} vient de commander pour {{total}}.",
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
    "subject": "Low stock: {{product}}",
    "body": "Only {{stock}} left of {{product}}.",
    "button": "Open inventory",
    "pushTitle": "Low stock: {{product}}",
    "pushBody": "Only {{stock}} left of {{product}}."
   },
   "es": {
    "subject": "Poco stock: {{product}}",
    "body": "Solo quedan {{stock}} de {{product}}.",
    "button": "Abrir inventario",
    "pushTitle": "Poco stock: {{product}}",
    "pushBody": "Solo quedan {{stock}} de {{product}}."
   },
   "fr": {
    "subject": "Stock bas : {{product}}",
    "body": "Il reste {{stock}} de {{product}}.",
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
    "subject": "Payment disputed: {{number}}",
    "body": "The payment of order {{number}} is disputed.",
    "button": "Open the order",
    "pushTitle": "Payment disputed: {{number}}",
    "pushBody": "The payment of order {{number}} is disputed."
   },
   "es": {
    "subject": "Pago disputado: {{number}}",
    "body": "El pago del pedido {{number}} está en disputa.",
    "button": "Abrir el pedido",
    "pushTitle": "Pago disputado: {{number}}",
    "pushBody": "El pago del pedido {{number}} está en disputa."
   },
   "fr": {
    "subject": "Paiement contesté : {{number}}",
    "body": "Le paiement de la commande {{number}} est contesté.",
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
    "subject": "New message from {{from}}",
    "body": "Subject: {{subject}}",
    "button": "Reply",
    "pushTitle": "New message from {{from}}",
    "pushBody": "Subject: {{subject}}"
   },
   "es": {
    "subject": "Nuevo mensaje de {{from}}",
    "body": "Asunto: {{subject}}",
    "button": "Responder",
    "pushTitle": "Nuevo mensaje de {{from}}",
    "pushBody": "Asunto: {{subject}}"
   },
   "fr": {
    "subject": "Nouveau message de {{from}}",
    "body": "Sujet : {{subject}}",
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
    "subject": "Return requested: {{number}}",
    "body": "Reason: {{reason}}",
    "button": "Open the return",
    "pushTitle": "Return requested: {{number}}",
    "pushBody": "Reason: {{reason}}"
   },
   "es": {
    "subject": "Devolución solicitada: {{number}}",
    "body": "Motivo: {{reason}}",
    "button": "Abrir",
    "pushTitle": "Devolución solicitada: {{number}}",
    "pushBody": "Motivo: {{reason}}"
   },
   "fr": {
    "subject": "Retour demandé : {{number}}",
    "body": "Motif : {{reason}}",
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
    "subject": "{{count}} paid orders not shipped yet",
    "body": "Orders to ship soon: {{numbers}}",
    "button": "Open orders",
    "pushTitle": "{{count}} paid orders not shipped yet",
    "pushBody": "Orders to ship soon: {{numbers}}"
   },
   "es": {
    "subject": "{{count}} pedidos pagados sin enviar",
    "body": "Pedidos por enviar: {{numbers}}",
    "button": "Abrir pedidos",
    "pushTitle": "{{count}} pedidos pagados sin enviar",
    "pushBody": "Pedidos por enviar: {{numbers}}"
   },
   "fr": {
    "subject": "{{count}} commandes payées non expédiées",
    "body": "À expédier rapidement : {{numbers}}",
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
   "orders",
   "sales",
   "toShip"
  ],
  "content": {
   "en": {
    "subject": "Sales summary for {{date}}",
    "body": "Orders: {{orders}}\nSales: {{sales}}\nTo ship: {{toShip}}",
    "button": "Open dashboard",
    "pushTitle": "Sales summary for {{date}}",
    "pushBody": "Orders: {{orders}}"
   },
   "es": {
    "subject": "Resumen de ventas del {{date}}",
    "body": "Pedidos: {{orders}}\nVentas: {{sales}}\nPor enviar: {{toShip}}",
    "button": "Abrir panel",
    "pushTitle": "Resumen de ventas del {{date}}",
    "pushBody": "Pedidos: {{orders}}"
   },
   "fr": {
    "subject": "Résumé des ventes du {{date}}",
    "body": "Commandes : {{orders}}\nVentes : {{sales}}\nÀ expédier : {{toShip}}",
    "button": "Ouvrir le tableau de bord",
    "pushTitle": "Résumé des ventes du {{date}}",
    "pushBody": "Commandes : {{orders}}"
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
    "subject": "Compliance deadlines approaching",
    "body": "Check these products: {{products}}",
    "button": "Open catalog",
    "pushTitle": "Compliance deadlines approaching",
    "pushBody": "Check these products: {{products}}"
   },
   "es": {
    "subject": "Plazos de conformidad próximos",
    "body": "Revise estos productos: {{products}}",
    "button": "Abrir catálogo",
    "pushTitle": "Plazos de conformidad próximos",
    "pushBody": "Revise estos productos: {{products}}"
   },
   "fr": {
    "subject": "Échéances de conformité proches",
    "body": "À vérifier : {{products}}",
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
    "subject": "How was your order {{number}}?",
    "body": "Hello {{name}},\n\nYour order arrived a few days ago. A short review helps other customers and helps us improve. It takes one minute.",
    "button": "Leave a review",
    "pushTitle": "How was your order?",
    "pushBody": "Hello {{name}}, tell us what you think."
   },
   "es": {
    "subject": "¿Qué tal su pedido {{number}}?",
    "body": "Hola {{name}},\n\nSu pedido llegó hace unos días. Una breve opinión ayuda a otros clientes y nos ayuda a mejorar. Solo toma un minuto.",
    "button": "Dejar una opinión",
    "pushTitle": "¿Qué tal su pedido?",
    "pushBody": "Hola {{name}}, cuéntenos qué le parece."
   },
   "fr": {
    "subject": "Que pensez-vous de votre commande {{number}} ?",
    "body": "Bonjour {{name}},\n\nVotre commande est arrivée il y a quelques jours. Un petit avis aide les autres clientes et nous aide à nous améliorer. Cela prend une minute.",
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
   "name"
  ],
  "content": {
   "en": {
    "subject": "Welcome to {{store}}",
    "body": "Thank you for subscribing. You will hear from us about new arrivals and good deals. You can unsubscribe at any time with the link at the bottom of our e-mails.",
    "button": "Visit the shop",
    "pushTitle": "Welcome",
    "pushBody": "Thank you for subscribing."
   },
   "es": {
    "subject": "Bienvenida a {{store}}",
    "body": "Gracias por suscribirse. Le avisaremos de las novedades y las buenas ofertas. Puede darse de baja en cualquier momento con el enlace al pie de nuestros correos.",
    "button": "Visitar la tienda",
    "pushTitle": "Bienvenida",
    "pushBody": "Gracias por suscribirse."
   },
   "fr": {
    "subject": "Bienvenue chez {{store}}",
    "body": "Merci de votre inscription. Nous vous écrirons pour les nouveautés et les bons plans. Vous pouvez vous désinscrire à tout moment avec le lien en bas de nos e-mails.",
    "button": "Visiter la boutique",
    "pushTitle": "Bienvenue",
    "pushBody": "Merci de votre inscription."
   }
  }
 }
];
