# Flow Tools

Bot Discord de herramientas (panel público + sistema de keys).

## Setup

1. `npm install`
2. Copie `config.example.json` → `config.json`
3. Preencha:
   - `token` — token do bot
   - `ownerId` — seu ID do Discord
   - `openaiApiKey` (opcional) — IA de criar servidor
4. `node index.js`
5. `/panel` no canal para publicar o hub
6. `/admin` para keys e usuarios (só dueño)

## comandos

- `/panel` — publica o panel público
- `/admin` — admin (keys, usuarios, stats)

## Aviso

Não commite `config.json` nem `DataBaseJson/tokens.json` com dados reais.
