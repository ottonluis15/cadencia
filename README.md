# Cadência

Aplicativo web de treino diário, feito em **português do Brasil**, pensado para uso rápido com uma mão na academia e organização tranquila no computador. Funciona **offline** como PWA e guarda todos os dados localmente no navegador (IndexedDB), sem backend, login ou rastreamento.

> **Aviso importante sobre a planilha de exercícios:** o arquivo `Functional_Fitness_Exercise_Database_(v2.9).xlsx` pertence a terceiros (*Strength to Overcome*) e **não acompanha este repositório**, nem qualquer JSON, seed ou backup derivado dele. Para usar a biblioteca completa, baixe a planilha diretamente com o autor original e importe-a pelo próprio aplicativo.

## Funcionalidades

- **Treinos**: calendário semanal de domingo a sábado em datas locais, saudação personalizada, múltiplos treinos por dia (ou sem dias marcados para aparecer todos os dias), criação e edição preservando o formulário ao buscar ou criar exercícios.
- **Exercícios**: lista virtualizada (`@tanstack/react-virtual`) para mais de 3.000 itens, busca sem diferenciar maiúsculas ou acentos (em português e no nome original), 5 filtros combináveis, ícones SVG próprios para os equipamentos, miniaturas e player incorporado `youtube-nocookie.com` com tratamento para uso offline.
- **Importação de planilha**: leitura de `.xlsx` em Web Worker com SheetJS oficial (`0.20.3`), detecção dinâmica da linha de cabeçalho `"Exercise"`, extração de hiperlinks de vídeo (`cell.l.Target`), tradução de campos e glossário offline de nomes (mantendo o inglês quando não há tradução segura). Reimportar não duplica nem sobrescreve suas edições.
- **Execução guiada**: visão série a série com botão fixo **Concluir série**, cronômetro regressivo para exercícios por tempo, **anel amarelo de descanso em formato de anilha** calculado por timestamps (continua correto com a tela bloqueada), som/vibração ao concluir, Wake Lock quando disponível e retomada automática (**Continuar treino**).
- **Histórico**: registro de treinos concluídos com cópia congelada dos dados, imune a edições ou exclusões futuras.
- **Perfil e backup**: nome ou apelido, aparência (Automático, Claro ou Escuro) e exportar/importar backup JSON validado (`schemaVersion: 1`) em transação atômica.
- **Ajuda**: guia visual passo a passo e perguntas frequentes em acordeão.

## Capturas de tela

*(Capturas usando exclusivamente exercícios cadastrados manualmente para demonstração, sem dados da planilha de terceiros.)*

| Treinos (desktop, claro) | Exercícios (desktop, escuro) |
| --- | --- |
| ![Treinos desktop claro](docs/screenshots/desktop-treinos-claro.png) | ![Exercícios desktop escuro](docs/screenshots/desktop-exercicios-escuro.png) |

| Execução (celular 360px) | Descanso (celular 360px) |
| --- | --- |
| ![Execução celular](docs/screenshots/mobile-execucao.png) | ![Descanso celular](docs/screenshots/mobile-descanso.png) |

## Requisitos

- Node.js 20+ (recomendado 22 LTS ou 24)
- npm 10+

## Como rodar localmente

```bash
npm install
npm run dev
```

No Windows PowerShell, se a política de execução bloquear scripts `.ps1`, use `npm.cmd`:

```powershell
npm.cmd install
npm.cmd run dev
```

## Scripts disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento |
| `npm run build` | Verifica tipos TypeScript e gera a build de produção (`dist/`) |
| `npm run preview` | Serve localmente a build de produção |
| `npm test` | Executa a suíte de testes com Vitest (usa planilha fictícia) |
| `npm run lint` | Executa o ESLint no código |
| `npm run format` | Formata os arquivos com Prettier |

## Como importar a planilha de exercícios

1. Obtenha o arquivo `Functional_Fitness_Exercise_Database_(v2.9).xlsx` diretamente na fonte original (*Strength to Overcome*).
2. Para testes locais sem risco de versionar o arquivo, você pode guardá-lo na pasta `local-data/` (já ignorada no `.gitignore`).
3. Abra o **Cadência**, vá em **Exercícios** (ou use o aviso na tela inicial quando a biblioteca estiver vazia) e clique em **Importar planilha**.
4. Selecione o arquivo `.xlsx`. Ao final, o app mostra quantos exercícios foram adicionados, atualizados, ignorados ou tiveram valores desconhecidos.

## Estrutura de pastas

```text
src/
  app/          # Rotas (HashRouter) e gerenciador de tema
  components/   # AppShell responsivo, Modal, ConfirmDialog, Button, EquipmentIcon
  db/           # Esquema Dexie (IndexedDB) e exportar/importar backup JSON
  features/     # Telas por domínio: workouts, exercises, execution, history, profile, help
  i18n/         # Dicionários PT-BR de níveis, músculos, equipamentos e regiões
  import/       # Leitor SheetJS, Web Worker e tradutor offline de nomes
  styles/       # Design tokens claro/escuro e CSS global
  test/         # Configuração do Vitest e fake-indexeddb
  utils/        # Normalização, datas locais, YouTube, timer por timestamp, áudio e Wake Lock
```

## Publicação no GitHub e GitHub Pages

O projeto já inclui `.github/workflows/ci.yml` (lint, testes e build) e `.github/workflows/deploy.yml` (publicação no GitHub Pages com `VITE_BASE_PATH` configurável).

Para enviar para um repositório seu no GitHub:

```bash
git remote add origin https://github.com/SEU_USUARIO/SEU_REPOSITORIO.git
git branch -M main
git push -u origin main
```

Depois, no GitHub, acesse **Settings → Pages → Source** e escolha **GitHub Actions**.

## Instaladores (Desktop e Mobile)

Além do PWA no navegador, o repositório já vem preparado para gerar instaladores nativos sem precisar abrir o navegador:

### Desktop (Electron)

```bash
# Testar localmente na janela Electron
npm run desktop:dev

# Gerar instalador Windows (Setup .exe + Portable .exe) em release-desktop/
npm run desktop:build
```

O app desktop serve a build local pelo protocolo seguro `app://cadencia/` (IndexedDB persistente e Web Worker da planilha funcionando offline) e abre links externos do YouTube no navegador do sistema.

### Mobile (Android via Capacitor)

```bash
# Sincronizar a build web para o projeto android/
npm run mobile:sync

# Abrir no Android Studio para gerar o APK ou rodar no celular
npm run mobile:open
```

> **Dica de sincronização:** cada instalação (web, `.exe` desktop e `.apk` Android) mantém seu próprio IndexedDB local. Para levar seus treinos entre aparelhos, use **Perfil → Exportar backup / Importar backup**.

### Gerar todos os instaladores automaticamente (GitHub Actions)

O workflow `.github/workflows/release.yml` compila automaticamente os instaladores Windows (`.exe` Setup e Portable), Linux (`.AppImage`) e Android (`.apk`) e os anexa à Release sempre que você publica uma tag `v*.*.*`:

```bash
git tag v1.0.0
git push origin v1.0.0
```

## Créditos e licença

- **Código do aplicativo**: licença [MIT](LICENSE).
- **Planilha suportada na importação** (não distribuída aqui): *Functional Fitness Exercise Database (v2.9)*, por **Strength to Overcome**. Uso sujeito aos termos definidos pelo autor original na aba de contato da planilha.
- **Ícones**: [Lucide](https://lucide.dev/) e SVGs próprios para os equipamentos.
- **Tipografia**: Barlow e Barlow Condensed empacotadas via `@fontsource`.
