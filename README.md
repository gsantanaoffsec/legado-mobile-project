# Legado

Cofre pessoal offline para Android. Este é o M0 da Fase 1: a tela inicial é só um ponto de partida e ainda não aceita senhas nem arquivos.

## Desenvolvimento

Use Node 24.22.3 e npm 11.6.2. Para o build nativo, configure o JDK e o SDK do Android no Android Studio e conecte um aparelho com depuração USB ou inicie um emulador.

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run bundle:android
npm run build:android
```

`bundle:android` verifica o bundle JavaScript sem um aparelho. `build:android` compila e abre o cliente de desenvolvimento no Android; `npm run dev` inicia o Metro para um cliente já instalado. A variante de desenvolvimento não é destinada a dados sensíveis e não deve ser distribuída como release.

A especificação na raiz rege os marcos. Decisões de arquitetura ficam em `docs/decisions/`. O próximo marco, M1, é selecionar e validar a integração criptográfica com vetores conhecidos.
