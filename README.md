# Koz

**Dictée vocale hors ligne pour Windows, avec des commandes vocales qui mettent le texte en forme.**

Appuie sur un raccourci, parle, et le texte s'écrit dans l'application ouverte. La transcription se fait sur ton ordinateur, l'audio ne le quitte jamais.

Koz est basé sur [Handy](https://github.com/cjpais/Handy) de CJ Pais et de ses contributeurs (licence MIT).

## Ce que Koz ajoute à Handy

### Commandes vocales

Termine ta dictée par le mot-clé (« Jarvis » par défaut) et un mode :

> « Bonjour, je serai absent lundi, merci de prévenir l'équipe. **Jarvis 3.** »

Koz retire la commande et colle un e-mail rédigé.

| Commande | Mode                 |
| -------- | -------------------- |
| Jarvis 1 | Dictée brute         |
| Jarvis 2 | Correction           |
| Jarvis 3 | E-mail professionnel |
| Jarvis 4 | Réseaux sociaux      |
| Jarvis 5 | Annonce immobilière  |
| Jarvis 6 | Retour élève         |

« Jarvis trois », « Jarvis, 3. » ou « Jarvis mode 3 » marchent aussi. Le mot-clé, les modes et leurs consignes se changent dans **Koz** et **Post-traitement**.

Les modes 2 à 6 envoient le **texte** (pas l'audio) au modèle d'IA choisi dans **Post-traitement**. Pour rester entièrement hors ligne, choisis un modèle local, par exemple avec Ollama.

### Modèle automatique

Un modèle rapide pour les dictées courtes, un modèle précis pour les longues. La limite se règle en secondes.

### Indice de langue

Une phrase d'exemple aide Whisper à reconnaître les langues que tu mélanges.

## Installer

Télécharge l'installateur Windows depuis la [page des versions](https://github.com/ER41974/Koz/releases). Il n'est pas signé : Windows affiche un avertissement, choisis **Informations complémentaires** puis **Exécuter quand même**.

Au premier lancement, choisis un modèle à télécharger. Avec une carte graphique récente, prends Whisper Turbo ; sans, Parakeet V3.

### Installer un modèle à la main

Si le téléchargement est bloqué, copie le modèle dans `%APPDATA%\com.koz.app\models` puis relance Koz. Les fichiers Whisper au format GGML (`.bin`) sont détectés automatiquement. Le chemin exact est affiché dans **À propos**.

## Ligne de commande

```bash
koz --toggle-transcription    # Démarrer ou arrêter la dictée
koz --toggle-post-process     # Idem, avec post-traitement
koz --cancel                  # Annuler
koz --start-hidden            # Démarrer sans fenêtre
koz --no-tray                 # Démarrer sans icône dans la barre système
koz --debug                   # Journaux détaillés
```

Les trois premières commandes pilotent l'instance déjà ouverte.

## Développer

```bash
bun install
bun run tauri dev
```

Prérequis par système et compilation : [BUILD.md](BUILD.md). Architecture et conventions : [AGENTS.md](AGENTS.md).

### Publier une version

1. Mettre à jour `version` dans `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` et `package.json`.
2. Lancer le workflow **Release** dans l'onglet Actions. Il crée un brouillon avec l'installateur.
3. Vérifier puis publier le brouillon.

Les mises à jour automatiques demandent une clé : `bun tauri signer generate`, puis la clé publique dans `tauri.conf.json` et la clé privée dans le secret `TAURI_SIGNING_PRIVATE_KEY`. Sans ce secret, l'installateur est créé sans mise à jour automatique.

## Licence

[MIT](LICENSE). Merci à [Handy](https://github.com/cjpais/Handy), [whisper.cpp](https://github.com/ggml-org/whisper.cpp), [Silero VAD](https://github.com/snakers4/silero-vad) et [Tauri](https://tauri.app).
