# Webhooks

**En attente : aucun besoin validé, aucun endpoint ni bibliothèque installé.**

Le bot utilisera d'abord les communications API prévues.
Ne pas ajouter webhook, file d'attente, WebSocket ou SSE sans besoin explicite.
Si un webhook devient nécessaire, documenter son producteur, contrat/version, signature,
protection contre rejeu, fenêtre temporelle, idempotence, traitement des doublons,
délais et politique de reprise. Valider le secret côté serveur avant de traiter la charge utile.
Documenter les réponses et le comportement en cas d'indisponibilité avant implémentation.
