-- Le francais devient la langue par defaut du contenu (saisie des produits, rayons, pages...).
-- Execute une seule fois : l'admin peut ensuite changer la langue par defaut dans Admin > Langues.
INSERT INTO "Language" ("code", "name", "isDefault", "isActive", "position")
VALUES ('fr', 'Français', true, true, 0)
ON CONFLICT ("code") DO UPDATE SET "isActive" = true;

UPDATE "Language" SET "isDefault" = ("code" = 'fr');
UPDATE "Language" SET "position" = CASE "code" WHEN 'fr' THEN 0 WHEN 'en' THEN 1 WHEN 'es' THEN 2 ELSE "position" END;
