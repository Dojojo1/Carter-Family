# 0002 — Version de la bibliothèque d'authentification

Statut : remplacée par [0018](0018-discord-login.md) (2026-12-11) : `next-auth` est retiré.

## Contexte

L'OAuth Discord de management utilise `next-auth@4.24.15`. Auth.js v5 est mieux adapté à l'App
Router (fonction `auth()` unique, configuration centralisée, types plus complets), mais le
registre npm publie encore v5 sous le tag `beta` (`5.0.0-beta.32`, 2026-07-20) ;
`latest` reste `4.24.15`.

## Décision

Rester sur `next-auth@4.24.15` (stable). Ne pas adopter une version bêta pour l'authentification.
L'intégration reste isolée dans `packages/auth/src/server.ts` et une seule route de management,
ce qui garde une migration future courte.

## Conséquences

Le `skipLibCheck` ciblé de l'[ADR 0001](0001-typescript-library-checks.md) reste nécessaire.
Réévaluer dès qu'Auth.js v5 passe en `latest`, idéalement avant d'ajouter des pages protégées.
