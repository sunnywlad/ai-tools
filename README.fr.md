# ai-tools

Cinq petits outils pour ceux qui travaillent chaque jour avec Claude, sur du code ou des décisions complexes. Chacun s'emploie seul. [English version](README.md)

| Outil | Le problème qu'il règle |
|---|---|
| [decision-worksheet](decision-worksheet/) | Une longue conversation mêle dix décisions. Ce prompt demande à Claude d'en faire une page, avec un champ de réponse par décision |
| [worksheet-mod](worksheet-mod/) | La même idée dans Claude Code : les questions ouvertes s'affichent dans un volet à côté du chat, et Claude lit toutes les réponses d'un coup |
| [claude-tokens_in_sessions](https://github.com/sunnywlad/claude-tokens_in_sessions) | Une session Claude Code vide toute la fenêtre de 5 heures. Avec `count:25`, la tâche s'arrête vers 25 % |
| [codex-bridge](https://github.com/sunnywlad/codex-bridge) | On copie à la main les messages entre Claude Code et Codex. Le pont fait dialoguer les deux sessions |
| [MiniVox](https://github.com/sunnywlad/minivox) | La dictée demande un service en ligne ou une carte graphique. MiniVox dicte le français en direct sur un petit portable |

## Essayer

Le plus rapide ne demande aucune installation. Ouvrez [`decision-worksheet.md`](decision-worksheet/decision-worksheet.md), collez son contenu au début d'une conversation sur claude.ai, puis demandez une fiche de décision sur votre problème.

Pour ouvrir le volet de décision dans Claude Code :

```sh
git clone https://github.com/sunnywlad/ai-tools.git
CLAUDE_CODE_PLUGIN_DIRS="$PWD/ai-tools/worksheet-mod" claude
```

Les trois autres outils ont leur propre dépôt, avec leur mode d'emploi.

## État

Conçus et employés sous Linux. Le volet repose sur une interface de plugins de Claude Code encore en accès anticipé, qui peut changer.

## Crédits et licence

- codex-bridge est une version enrichie de [codex-claude-bridge](https://github.com/abhishekgahlot2/codex-claude-bridge), d'abhishekgahlot2.
- MiniVox est un fork de [WhisperWriter](https://github.com/savbell/whisper-writer), de savbell.

[MIT](LICENSE) pour ce dépôt. Les dépôts liés ont leur propre licence.
