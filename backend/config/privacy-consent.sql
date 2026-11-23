-- Migration non exécutée : sauvegarder et vérifier le schéma avant application.
-- Les comptes déjà existants garderont ces colonnes à NULL.
ALTER TABLE prospect
    ADD COLUMN privacy_consent_at DATETIME NULL,
    ADD COLUMN privacy_policy_version VARCHAR(40) NULL;
