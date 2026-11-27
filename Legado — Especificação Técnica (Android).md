# Legado — Especificação Técnica (Android)

Versão 1.1 · 26/11/2026 · Autor: Gabriel Santana · Leitor-alvo: agente de código (Codex)

## 0. Como usar este documento

- Esta especificação é a fonte de verdade. Implemente **por fases** (§2) e não antecipe fases futuras.
- Diante de ambiguidade: escolha a opção **mais segura**, registre em `docs/decisions/ADR-NNN.md` (contexto, decisão, consequências) e siga em frente.
- Nunca invente API, flag, pacote ou método. Confirme na documentação oficial e na versão instalada; fixe versões exatas.
- Sempre que mexer em arquivos, informe: **qual arquivo**, **o que causava o problema** e **por que a mudança resolve**.
- Criptografia: proibido criar primitivas próprias; use só o definido na §5. Qualquer desvio exige ADR.
- TypeScript com `strict: true`, sem `any` implícito. Cada tarefa termina com testes verdes e o critério de aceite da fase atendido.
- Nunca registrar em log senhas, chaves, nomes de arquivos ou conteúdo.

* Ao final de **cada fase**, siga o fluxo de branches e faça o **commit detalhado de fechamento** descritos no §14.1.

## 1. Visão e escopo

Legado é um cofre pessoal **offline-first** para Android que guarda fotos, documentos, áudios e arquivos em geral, sempre cifrados no aparelho, sob uma senha mestra que só o usuário conhece. Cada **cofre** tem nome e ícone escolhidos pelo usuário, a partir de um catálogo embutido no app.

Princípio central: **quem controla a chave controla os dados**. Nenhum servidor recebe arquivos nem a chave completa.

Diferenciais, em fases: negação plausível (§9), herança digital com servidor gratuito (§10), modo pânico por apagamento criptográfico (§11) e disfarce do app (§12).

**Fora de escopo por enquanto:** iOS, Windows, macOS, monitor de rede, sincronização entre aparelhos, contas com senha no servidor, cobrança.

### 1.1 O nome: Legado

**Legado** vem de «legar»: deixar algo a alguém. Em português a palavra carrega várias camadas, e o app foi pensado para todas elas.

- **O que você deixa (herança).** Fotos, documentos e áudios que importam para quem fica. O app existe para que isso chegue à pessoa certa, na hora certa (§10). É o diferencial central do produto, e o nome o diz sem explicação.
- **O que você deixa de si (memória).** Não são só papéis: são vozes, imagens e histórias. «Legado» soa a algo vivo, mais próximo de memória do que de «arquivo» ou «backup».
- **A virada sobre «sistema legado».** Em tecnologia, «legado» é o sistema velho que sobrevive esquecido. Aqui o sentido se inverte: o app garante que o seu legado não vire entulho esquecido, e sim algo preservado, cifrado e recuperável por quem você escolheu.
- **Legar exige confiança.** Quem lega escolhe o herdeiro e as condições. Isso espelha o modelo de segurança: a chave é dividida (§10.3) e ninguém sozinho, nem o servidor, abre os dados.
- **Discrição.** O nome não diz «cofre», «senha» ou «segredo»: não denuncia o que o app guarda. Combina com a negação plausível (§9) e com o disfarce (§12).
- **Marca.** Seis letras, fácil de pronunciar em pt-BR e reconhecível em outras línguas (*legacy*, *legado*). Já dá nome a conceitos do produto: Pacote Legado e Cartão do Herdeiro.

**Direção de identidade (sugestão):** tom sóbrio e acolhedor; ícone com a ideia de passagem, como uma chave numa mão aberta ou uma chave ligada a um fio de continuidade; paleta escura com acento quente (âmbar), evitando o visual «hacker».

**Checagens antes de publicar:** nome livre na Play Store, domínio disponível (necessário na F3 para o envio de e-mails) e consulta ao INPI. Convenção sugerida para o pacote Android: `<domínio-invertido>.legado`.

## 2. Fases e critérios de aceite

| Fase | Entrega | Aceite |
| --- | --- | --- |
| F1 | Cofre base: criptografia, cofres com nome/ícone, importar, visualizar, bloquear | Abrir foto, PDF e áudio de 200 MB sem estourar memória; nenhum dado em claro persistido; bloqueio automático; testes de cripto com vetores conhecidos |
| F2 | Negação plausível (2 espaços) | Instalação com 1 e com 2 espaços indistinguíveis no armazenamento (§9) |
| F3 | Herança digital + servidor gratuito | Fluxo completo em modo demo; nenhuma liberação indevida nos testes de falha |
| F4 | Modo pânico | Apagamento criptográfico em menos de 2 s, sem rede |
| F5 | Disfarce de nome/ícone do app | Troca entre pelo menos 3 alias em Android real |

## 3. Modelo de ameaças

**Protege contra:** (A1) quem extrai o armazenamento do aparelho, ataque offline (Argon2id + AEAD); (A2) outros apps sem root (armazenamento privado, sem exports); (A3) acesso momentâneo ao aparelho desbloqueado (bloqueio automático, FLAG\_SECURE); (A4) coação para abrir o app (negação plausível, modo pânico); (A5) servidor comprometido (zero-knowledge: nunca vê a chave completa nem arquivos).

**Fora de escopo:** aparelho com root, malware ou keylogger; atacante lendo a memória em tempo real; engenharia social sobre o herdeiro; senha esquecida (**sem recuperação**, decisão de produto avisada no onboarding).

**Limitação assumida:** o contador de tentativas é só barreira contra uso casual; quem copia o armazenamento o contorna. A proteção real contra ataque offline é o custo do Argon2id e a força da senha.

## 4. Arquitetura e stack

```
legado/
  packages/core        # TypeScript puro: cripto, formato de arquivo, regras (sem React Native)
  packages/shared      # contratos de API (Zod) e tipos comuns
  apps/mobile          # React Native + Expo (development build, não Expo Go)
  apps/server          # Cloudflare Worker (F3)
  apps/heir-portal     # portal estático do herdeiro (F3)
  docs/decisions       # ADRs
```

- Linguagem: TypeScript strict; npm workspaces; versões fixas.
- Core em arquitetura limpa: **use cases** + **repositories** (interfaces) com implementações SQLite/sistema de arquivos e **em memória** (para testes); injeção de dependência por construtor.
- App: React Native com Expo **development build** (há módulos nativos). Navegação, estado e biblioteca de SQLite: escolher por ADR, preferindo o mais simples e mantido.
- Módulo nativo local em Kotlin (Expo Modules API) para: Keystore/biometria, `FLAG_SECURE`, alias de ícone (F5) e apagamento (F4).
- Android: `minSdk` sugerido 26 (decidir por ADR); `targetSdk` = exigido pela Play Store na data.
- Testes: Vitest (core e servidor); Jest com preset do Expo para componentes (confirmar); E2E com Maestro ou Detox (ADR).
- Idioma: pt-BR primeiro, strings externalizadas (i18n), modo escuro, respeitar tamanho de fonte do sistema, contraste AA.

## 5. Criptografia (normativa)

**5.1 Primitivas.** Argon2id (derivação de chave), XChaCha20-Poly1305 (AEAD), KDF de subchaves (libsodium `crypto_kdf` ou HKDF) e CSPRNG do sistema. Biblioteca: libsodium via binding mantido para React Native/Android. Critérios: expor `crypto_pwhash` (Argon2id), AEAD XChaCha20-Poly1305, KDF e `randombytes`; suportar a arquitetura nova do RN; ter manutenção ativa. Avaliar bindings de libsodium e `react-native-quick-crypto` (confirmar existência e versões); registrar ADR com benchmark em aparelho de entrada.

**5.2 Hierarquia de chaves.**

- Senha → Argon2id (salt de 16 B aleatório) → **KEK** de 32 B.
- **VMK** (chave do Espaço): 32 B aleatórios gerados no setup; só existe **embrulhada**: `AEAD(KEK, VMK)`.
- Subchaves da VMK por contexto: `meta`, `file-wrap`, `thumb`, `tag`.
- **FK** (chave do arquivo): 32 B aleatórios por arquivo, embrulhada com `file-wrap`.
- Trocar a senha = **re-embrulhar a VMK**; os arquivos não são recifrados.

**5.3 Argon2id.** Começar com m = 64 MiB, t = 3, p = 1; calibrar no aparelho para \~0,7–1,5 s num celular de entrada. Piso inegociável: m ≥ 19 MiB e t ≥ 2 (referência OWASP; confirmar). Parâmetros são **globais** (um registro no header), iguais para todos os slots.

**5.4 Arquivo cifrado (formato CFV1).**

| Campo | Tamanho | Observação |
| --- | --- | --- |
| magic `CFV1` | 4 B | identifica o formato |
| flags | 1 B | reservado |
| chunk\_size | 4 B (BE) | 262144 |
| nonce\_prefix | 16 B | aleatório por arquivo |
| fk\_nonce + fk\_wrapped | 24 B + 48 B | FK embrulhada com `file-wrap` |
| chunks | variável | cada um: ciphertext + tag de 16 B |

**5.5 Chunking.** Plaintext em blocos de 256 KiB. Nonce de 24 B = `nonce_prefix` ‖ índice do chunk (uint64 BE). AAD = SHA-256(header) ‖ byte `is_last`. Cada chunk é autenticado **antes** de entregar bytes; truncar, reordenar ou trocar chunks falha; arquivo vazio = 1 chunk vazio com `is_last=1`. Chunks independentes permitem **seek** (áudio).

**5.6 Metadados cifrados.** Nome, tipo, tamanho, datas, hierarquia, nome/ícone/cor do cofre e miniaturas ficam em blobs AEAD sob `meta`/`thumb`, com AAD = id do registro. Nada em claro no banco além de IDs aleatórios e tamanhos.

**5.7 Higiene de memória.** Chaves como `Uint8Array` (ou handle nativo opaco), zeradas ao bloquear; sem conversão para string; sem logs. Como o GC do JS não garante zeragem, o alvo é executar a cripto no módulo nativo com handle opaco; o MVP pode usar JS com zeragem best-effort (risco R-03).

**5.8 Senha.** Mínimo de 12 caracteres ou passphrase; medidor de força local (sem rede); aviso explícito de perda irrecuperável, com confirmação.

**5.9 Testes obrigatórios.** Vetores conhecidos (KATs) das primitivas; ida e volta; alterar 1 byte em cada região do arquivo → falha; truncar → falha; reordenar chunks → falha; tamanhos 0, 1, N e N+1 chunks; senha errada; parâmetros abaixo do piso rejeitados.

## 6. Armazenamento local

**6.1 Diretórios** (armazenamento privado do app): `files/vault/blobs/<uuid>.bin`, `files/vault/thumbs/<uuid>.bin`, `databases/legado.db`, `cache/tmp-plain/` (§6.3). Nomes de blob são UUIDs aleatórios, sem extensão; normalizar `lastModified` para um valor constante.

**6.2 Banco SQLite.**

- `app_header`: `format_version`, `argon2_m`, `argon2_t`, `argon2_p`, `slot0`, `slot1`. Cada slot tem 128 B = salt 16 + nonce 24 + VMK embrulhada 48 + padding aleatório.
- `nodes`: `id`, `space_tag` (8 B = HMAC da subchave `tag` sobre o id), `meta_blob`, `blob_id` (nulo para cofres), `blob_size`. O `meta_blob` decifra para `{type: vault ou item, parentId, name, icon, color, mime, size, createdAt, thumbId}`. **Nenhuma coluna liga um registro a um Espaço em claro** (requisito da F2 já aplicado na F1).
- O slot 1 é preenchido com bytes aleatórios desde a instalação, indistinguível de um slot usado.

**6.3 Sem texto claro em disco.** Imagens e PDFs são decifrados em memória. Áudio/vídeo: o MVP usa arquivo temporário decifrado em `cache/tmp-plain/` (nome aleatório), apagado ao fechar o player, ao bloquear e na inicialização do app; evolução: `DataSource` nativo do player lendo chunks decifrados (risco R-02).

**6.4 Backup.** `allowBackup=false` e regras de extração vazias (sem backup em nuvem nem transferência de aparelho).

## 7. Funcionalidades e telas (F1)

1. **Onboarding:** boas-vindas → criar senha (medidor, confirmação, checkbox «sei que não há recuperação») → calibrar KDF (barra de progresso) → biometria opcional → cria o Espaço 0 e o slot 1 aleatório → criar o primeiro cofre.
2. **Desbloqueio:** senha ou biometria; **sempre** deriva todos os slots (tempo constante); mensagem genérica «senha incorreta»; atraso progressivo após falhas, com contador persistido.
3. **Home:** grade de cofres (ícone, nome, nº de itens), busca e botão «novo cofre».
4. **Criar/editar cofre:** nome de 1 a 40 caracteres; ícone escolhido numa grade com **≥ 40 vetores** embutidos (sem rede), agrupados por categoria (segurança, família, trabalho, mídia, finanças, viagem…); cor entre 12 opções. O ícone é salvo como id estável (`icon:shield`), catálogo versionado. Renomear; excluir exigindo digitar o nome (apaga blobs e chaves associadas).
5. **Dentro do cofre:** grade/lista com miniaturas; tipos foto, PDF, áudio e outros; importar vários arquivos pelo seletor do sistema (SAF), com progresso e cancelamento; sugerir (sem forçar) apagar o original.
6. **Visualizadores:** imagem com zoom; PDF via `PdfRenderer` (páginas como bitmap em memória); áudio com player e seek; demais tipos: só exportar. Todos sob `FLAG_SECURE`.
7. **Exportar:** aviso explícito de que o arquivo sai da proteção; cópia temporária via FileProvider restrito, removida em seguida.
8. **Configurações:** auto-bloqueio (imediato / 30 s / 1 min / 5 min), biometria, trocar senha (re-embrulha a VMK), bloquear agora, versão.
9. Estados de vazio, carregando, erro e falha de desbloqueio em todas as telas.

## 8. Segurança específica do Android

- `FLAG_SECURE` nas telas sensíveis (bloqueia captura e prévia nos recentes).
- `allowBackup=false` + `dataExtractionRules`; componentes `exported=false` (exceto o launcher); FileProvider com paths mínimos.
- F1 sem permissão de rede. A partir da F3: `network_security_config` proibindo tráfego em claro.
- Sem SDK de analytics ou crash de terceiros; sem logs sensíveis; logs removidos no release.
- Bloqueio ao ir para background conforme a configuração; senha em campo `secureTextEntry`, sem autofill e sem usar a área de transferência.
- Biometria: chave AES-256-GCM no Android Keystore com autenticação exigida, invalidada ao cadastrar nova biometria, StrongBox quando disponível (fallback TEE); ela protege uma cópia da VMK embrulhada.
- Release com R8; assinatura por keystore guardado **fora** do repositório; lockfile e `npm audit` no CI.
- Detecção de root: no máximo aviso informativo (não confiável); Play Integrity fora de escopo.

## 9. Fase 2 — Negação plausível

- **Conceito:** duas senhas, dois **Espaços**. A senha A abre um Espaço de aparência comum (chamariz); a senha B abre o Espaço real. Ninguém consegue provar, olhando o armazenamento, que um segundo Espaço existe.
- **Ativação:** Configurações → «Segundo espaço», item **sempre visível** para todos, usado ou não, para que a presença do recurso não prove o uso. Define nova senha, gera VMK e embrulha no slot 1 (substitui os bytes aleatórios). Não toca em blobs existentes.
- **Indistinguibilidade:** slot 1 aleatório desde a instalação e do mesmo tamanho; o desbloqueio **sempre** executa Argon2id para todos os slots, mesmo após acertar o primeiro; nenhum campo `slot_usado`, `ultimo_espaco` ou similar em claro (nem em preferências); `space_tag` por HMAC; blobs com UUID e `lastModified` constante.
- **Conteúdo-chamariz:** o app oferece criar cofres de exemplo plausíveis no Espaço A.
- **Teste de aceite:** gerar duas instalações (1 espaço e 2 espaços) com os mesmos arquivos e comparar banco e sistema de arquivos: diferenças só em bytes cifrados ou aleatórios.
- **Limitações (mostrar na UI):** quem analisa o APK sabe que o recurso existe; a soma dos blobs pode exceder o que o Espaço visível mostra (mitigação opcional: blobs de preenchimento); não protege contra quem exige que o usuário abra *todos* os espaços possíveis.

## 10. Fase 3 — Herança digital

**10.1 Visão.** O dono usa o app normalmente e envia um sinal de vida (heartbeat). Se ficar sem sinal pelo prazo configurado, o servidor avisa o dono várias vezes e, esgotada a graça, libera ao herdeiro uma parte da chave. **Nenhuma parte sozinha abre os dados**, nem o servidor.

**10.2 O que é liberado.** O cofre fica no celular, então o herdeiro precisa de (a) dados cifrados e (b) chave. O app gera um **Pacote Legado**: arquivo `.legado` com os itens escolhidos pelo dono, recifrados no formato CFV1 com uma **Legacy Key (LK)** aleatória de 32 B, independente da VMK. O dono exporta o pacote (SAF) para onde quiser (ex.: nuvem pessoal) e a localização vai no Cartão do Herdeiro. **O servidor nunca guarda o pacote.**

**10.3 Divisão da LK (Shamir).** Shamir sobre GF(2^8), byte a byte: LK de 32 B → n shares de 33 B (x + 32 B de y), com x de 1 a n (nunca 0) e coeficientes aleatórios por byte. Envelope do share: versão, k, n, x, y e checksum SHA-256 truncado em 4 B. MVP: n = 2, k = 2; o **Share S** fica no servidor e o **Share H** com o herdeiro. Extensão: vários herdeiros (k de n). A recombinação é validada ao decifrar o pacote (a tag AEAD autentica a LK). Implementar em `packages/core` com testes: toda combinação de k shares recupera a LK; k−1 shares não revelam nada utilizável; share corrompido é detectado.

**10.4 Cartão do Herdeiro.** Gerado no app: Share H em Base32 agrupado + QR + localização do pacote + instruções passo a passo, para o dono entregar por canal próprio (impresso ou mensagem direta). O app avisa para guardar offline e nunca enviar pelo mesmo canal do e-mail de liberação.

**10.5 Servidor gratuito: arquitetura.** Um Cloudflare Worker (API + portal como static assets), D1 (SQLite) para estado, Cron Trigger horário para a máquina de estados e um provedor de e-mail transacional com plano gratuito. Tudo atrás de portas (ports/adapters): `Clock`, `Mailer`, `Store`, `Sealer`, para trocar de provedor sem reescrever regras.

**Limites gratuitos verificados em 26/11/2026 (reconfirmar na documentação oficial antes de implementar):**

| Serviço | Limite no plano gratuito | Consequência de projeto |
| --- | --- | --- |
| Workers | 100.000 requisições/dia; 10 ms de CPU por invocação (espera de rede não conta); 50 subrequests por invocação (confirmar como chamadas a D1 entram na conta); 5 Cron Triggers por conta | Cron horário processa lote pequeno (≤ 12 donos por execução) e poucas chamadas por dono |
| D1 | 5 milhões de linhas lidas/dia, 100 mil escritas/dia, 5 GB; desde 01/09/2026 consultas falham ao exceder o limite diário; linhas lidas = linhas varridas | Índices obrigatórios (sobretudo em `next_action_at`); no máximo 2 escritas por dono/dia |
| E-mail (ex.: Resend) | 100 e-mails/dia, 3.000/mês, 1 domínio; enviar a terceiros exige domínio verificado | Único custo previsto: o domínio (anual). Orçar ≤ 3 e-mails por dono/dia |

**10.6 Identidade do dono, sem senha no servidor.** Par ECDSA P-256 gerado no Android Keystore; a chave pública é registrada no cadastro. Requisições assinadas com os cabeçalhos `X-Owner-Id`, `X-Timestamp`, `X-Counter` e `X-Signature`; a assinatura cobre método, path, timestamp, counter e SHA-256 do corpo, separados por quebra de linha. O servidor valida janela de ±5 min, `counter` maior que o último e a assinatura (WebCrypto do Worker; confirmar suporte). Cadastro: e-mail do dono verificado por código de 6 dígitos (expira em 10 min, 5 tentativas), com rate limit por IP e por e-mail. Trocar de aparelho: reassociar via e-mail verificado, o que cancela qualquer liberação pendente.

**10.7 Modelo de dados (D1).**

- `owners`: id, public\_key, email\_enc, state, last\_heartbeat\_at, last\_counter, inactivity\_days, grace\_days, next\_action\_at (índice), paused\_until, created\_at.
- `heirs`: id, owner\_id, email\_enc, label\_enc, share\_s\_enc.
- `notifications`: id, owner\_id, stage, dedupe\_key (UNIQUE), status, provider\_id, sent\_at.
- `release_tokens`: id, owner\_id, heir\_id, token\_hash, expires\_at, used\_at.
- `audit`: id, owner\_id, event, at (retenção de 180 dias).
- Campos `_enc` = AES-GCM com `SERVER_SEAL_KEY` (secret do Worker, nunca no banco): um dump do banco sozinho não revela e-mails nem o Share S.

**10.8 Máquina de estados.** ACTIVE → REMINDING → GRACE → RELEASED, com PAUSED como estado lateral.

- Padrões: inatividade de 90 dias (30–365) e graça de 14 dias (7–30). REMINDING começa 14 dias antes do prazo, com lembrete a cada 3 dias (e-mail e, opcionalmente, push via FCM); em GRACE, lembrete diário.
- Volta a ACTIVE com heartbeat válido ou clique no link «estou vivo» (token de uso único).
- PAUSED (viagem, internação): até uma data definida pelo dono.
- **Modo demo:** unidade de tempo em minutos, apenas fora de produção.

**Regras fail-safe, todas obrigatórias, para liberar:** (a) agora ≥ fim da graça; (b) condição confirmada em duas execuções do cron com ≥ 1 h de intervalo; (c) ≥ 3 lembretes ao dono aceitos pelo provedor de e-mail (se o envio falhar, **estender a graça**, nunca liberar); (d) nenhum heartbeat válido; (e) estado diferente de PAUSED. Qualquer exceção → não libera e registra no `audit`. Heartbeat concorrente com liberação: o heartbeat vence.

**10.9 API v1** (JSON, Zod, erros `{code, message}`, rate limit por rota, CORS só do portal):

| Rota | Auth | Função |
| --- | --- | --- |
| POST /v1/enroll/start | — | inicia o cadastro (e-mail e chave pública) |
| POST /v1/enroll/verify | — | confirma o código e devolve o ownerId |
| POST /v1/heartbeat | assinada | registra o sinal de vida e devolve o próximo prazo |
| PUT /v1/policy | assinada | prazos de inatividade e graça |
| PUT /v1/heirs | assinada | herdeiros e Share S |
| POST /v1/pause | assinada | pausa até uma data |
| GET /v1/status | assinada | estado atual |
| GET /v1/alive/{token} | token do e-mail | confirma que o dono está vivo |
| GET /v1/release/{token} | token do e-mail | entrega o Share S ao herdeiro (uso único, expira em 30 dias) |
| DELETE /v1/owner | assinada | apaga todos os dados do dono |

E-mails com chave de idempotência (`dedupe_key`: dono + estágio + data).

**10.10 Portal do Herdeiro.** Página estática (assets do Worker). O link do e-mail leva o token no **fragmento** da URL (não aparece em logs do servidor). O portal busca o Share S, o herdeiro informa o Share H (digita ou escaneia o QR), a LK é recombinada **no navegador**, o pacote é decifrado localmente em streaming e os arquivos são baixados. O Share H nunca vai ao servidor. Código aberto e hash do build publicado. Risco residual R-05: um servidor comprometido poderia servir JS malicioso; alternativa: «Modo Herdeiro» no app Android.

**10.11 Telas no app (F3).** Assistente «Herança»: e-mail do herdeiro, prazos, seleção de itens, gerar pacote, gerar cartão, enviar o Share S. Tela de status (próximo prazo, último sinal), botão «Estou vivo» e aviso «pacote desatualizado» quando os itens mudarem. Heartbeat a cada desbloqueio + WorkManager periódico (best-effort, sem depender dele).

**10.12 Privacidade (LGPD).** Base legal: consentimento do dono; coletar o mínimo (e-mail do dono e do herdeiro); exclusão total por `DELETE /v1/owner`; retenção de `audit` de 180 dias; sem analytics.

**10.13 Testes.** Relógio injetável; heartbeat reinicia o prazo; falha de e-mail estende a graça; cron duplicado é idempotente; token reutilizado → 410; replay (counter antigo) rejeitado; heartbeat e liberação simultâneos; Share S nunca aparece em log; banco vazado sem `SERVER_SEAL_KEY` não revela e-mails.

## 11. Fase 4 — Modo pânico

- **Apagamento criptográfico:** destruir os slots/VMK embrulhadas, a chave do Keystore e o `app_header`; depois apagar blobs e banco (melhor esforço). A garantia vem da destruição das chaves, não do «delete seguro» em memória flash.
- **Gatilhos configuráveis:** senha de coação (slot cujo conteúdo decifrado aciona o wipe, indistinguível dos demais); N falhas de senha (desligado por padrão, com aviso de risco de perda acidental); comando remoto assinado via servidor (F3); inatividade longa (liga com a herança).
- **Contra acidentes:** confirmação em duas etapas ao configurar gatilhos destrutivos; exigir Pacote Legado gerado antes de ativar «N falhas»; atraso crescente.
- **Realidade do Android:** app comum não formata o aparelho (`DevicePolicyManager.wipeData` exige administrador/device owner); fora de escopo.
- **Aceite:** wipe em menos de 2 s sem rede; reabrir o app mostra estado de instalação nova.

## 12. Fase 5 — Disfarce do app

- Trocar nome e ícone do launcher com vários `activity-alias` pré-declarados no manifest, habilitando um por vez via `PackageManager.setComponentEnabledSetting` com `DONT_KILL_APP` (ex.: Calculadora, Notas, Relógio), com ícones próprios; **não imitar marcas de terceiros**.
- Limitações: a troca pode demorar alguns segundos no launcher; o nome real continua aparecendo em Configurações → Apps.
- Opcional: tela inicial «calculadora» funcional que desbloqueia com um código.

## 13. Qualidade e testes

- Pirâmide: unit (core), integração (SQLite e sistema de arquivos reais), E2E do app e testes do servidor (pool de Workers do Vitest; confirmar).
- Cobertura mínima de 95% no módulo de cripto e no formato; testes de propriedade/fuzz no parser do CFV1.
- CI (GitHub Actions): lint, typecheck, testes e `npm audit`.
- Testar em Android real de entrada (≥ 3 GB de RAM).
- Metas: desbloqueio ≤ 2 s; listar 1.000 itens ≤ 1 s após o desbloqueio; importar 200 MB sem passar de \~150 MB de heap.

## 14. Convenções

- Git: fluxo com `main` + uma branch por fase (§14.1), Conventional Commits, PRs pequenos e um ADR para cada decisão relevante.
- Prettier + ESLint; nenhum segredo no repositório; `.env.example`; segredos do Worker via `wrangler secret`.
- Scripts npm padronizados: `dev`, `test`, `lint`, `typecheck`, `build:android`. Desenvolvimento em Windows e macOS: sem scripts específicos de SO (usar scripts Node).

### 14.1 Fluxo de branches e commit de fechamento de fase

- **`main`**: junção de todas as fases concluídas. Sempre estável: só recebe uma fase **depois** do aceite (§2), com testes verdes e CI aprovado. Nunca recebe commit direto.
- **Uma branch por fase**, criada a partir da `main` atualizada: `fase-1`, `fase-2`, `fase-3`, `fase-4`, `fase-5`. Todo o trabalho da fase acontece nela; tarefas menores podem usar sub-branches (`fase-1/<tarefa>`) que voltam para a branch da fase por PR.
- **Fim de cada fase, nesta ordem:** (1) rodar lint, typecheck e testes; (2) conferir os critérios de aceite do §2; (3) fazer o **commit detalhado de fechamento** da fase; (4) abrir PR da branch da fase para a `main` e integrar; (5) iniciar a fase seguinte a partir da `main` já atualizada.
- **Integração sem squash** (merge commit): o commit detalhado de fechamento precisa continuar visível no histórico da `main`.
- **Commits intermediários:** pequenos, frequentes, em Conventional Commits.
- **Correção em fase já integrada:** branch `fix/<descrição>` a partir da `main`, PR para a `main` e depois merge da `main` nas branches de fase abertas.
- Se o repositório estiver no GitHub: proteger a `main` exigindo PR e CI verde.

**Commit detalhado de fechamento** (em português, título `feat(fase-N): <resumo>`). O corpo deve ter:

1. O que foi entregue, por módulo e arquivo.
2. Decisões tomadas e ADRs criados ou alterados.
3. Mudanças de formato ou de dados (ex.: versão do CFV1, esquema do banco).
4. Testes adicionados e o resultado da execução.
5. Checklist dos critérios de aceite da fase, item por item.
6. Limitações conhecidas e riscos ainda abertos (§16).
7. Como rodar e validar.
8. `BREAKING CHANGE:` quando algo deixar de ser compatível.

## 15. Backlog inicial (ordem de execução)

M0 scaffolding do monorepo e CI → M1 cripto no core + KATs → M2 formato CFV1 + chunks → M3 header, slots e calibração do KDF → M4 repositories e use cases → M5 shell do app, onboarding e desbloqueio → M6 cofres (nome, ícone, cor) → M7 importação e miniaturas → M8 visualizadores → M9 bloqueio, biometria e endurecimento do Android → M10 aceite da F1. Depois: F2 (§9), F3 (§10), F4 (§11), F5 (§12), cada uma em sua branch (§14.1). Ao fechar cada fase, commit detalhado.

## 16. Riscos

| ID | Risco | Mitigação |
| --- | --- | --- |
| R-01 | Biblioteca de cripto para RN imatura | ADR com benchmark; camada `CryptoProvider` trocável |
| R-02 | Texto claro temporário de mídia em cache | Apagar agressivamente; evoluir para DataSource nativo |
| R-03 | Chaves no heap do JS | Mover a cripto para o módulo nativo com handles |
| R-04 | Senha esquecida = dados perdidos | Aviso no onboarding; chave de recuperação opcional no futuro |
| R-05 | Portal servir JS malicioso | Código aberto, hash do build, Modo Herdeiro no app |
| R-06 | Limites gratuitos mudarem | Ports/adapters; reconferir limites a cada release |
| R-07 | E-mail a terceiros exige domínio | Orçar o domínio; modo demo envia só ao dono |
| R-08 | Plano gratuito sem garantia de continuidade | Para uso real, avaliar plano pago (ex.: Workers Paid, a partir de US$ 5/mês, conforme a documentação) |

## 17. Glossário

**Espaço:** conjunto de cofres aberto por uma senha. **Cofre:** pasta com nome e ícone. **KEK:** chave derivada da senha. **VMK:** chave mestra do Espaço. **FK:** chave de um arquivo. **LK:** chave do Pacote Legado. **Share:** pedaço da LK (Shamir). **Heartbeat:** sinal de vida do dono. **Pacote Legado:** arquivo cifrado com itens para o herdeiro. **ADR:** registro de decisão de arquitetura.
