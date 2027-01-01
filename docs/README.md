# Documentation de GuissUI

Cette documentation décrit l'état actuel du code. Quand une page et le code se contredisent, le code a raison : corriger la page.

| Page | Pour répondre à |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Comment l'application est-elle construite ? Que se passe-t-il quand on se connecte ou qu'un écran appelle l'API ? |
| [ECRANS.md](ECRANS.md) | Quelle page répond à cette adresse, avec quelle permission ? |
| [MODULES.md](MODULES.md) | Que contient ce dossier de `src/features`, quels points d'API appelle-t-il ? |
| [TESTS.md](TESTS.md) | Comment lancer et écrire les tests ? |
| [VARIABLES.md](VARIABLES.md) | À quoi sert cette variable d'environnement ? |

Autres textes du dépôt :

- [README du dépôt](../README.md) : démarrage et commandes ;
- [Règles métier critiques](../memory/domain-rules.md) : les règles qui ont déjà causé des défauts ;
- [CLAUDE.md](../CLAUDE.md) et [pile technique](../memory/stack.md) : consignes lues par les assistants de code.

## Par où commencer

1. Lancer l'application en suivant le [README](../README.md).
2. Lire les parties « Dossiers », « Règle d'import » et « Appel à l'API » de l'[architecture](ARCHITECTURE.md).
3. Trouver l'écran à modifier dans [ECRANS.md](ECRANS.md), puis son module dans [MODULES.md](MODULES.md).
4. Avant de toucher à un formulaire d'examen, lire la partie « exams » des [modules](MODULES.md#exams).
