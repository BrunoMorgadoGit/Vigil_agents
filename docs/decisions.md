# Technical Decisions

Este arquivo registra ADRs simples do MVP. Cada decisao pode ser revisada conforme o produto evoluir.

## ADR 001 - Por que Next.js

Status: aceito.

Contexto:

O MVP precisa entregar landing page, dashboard, perfil de lead e APIs sem aumentar a superficie operacional.

Decisao:

Usar Next.js App Router com TypeScript.

Razoes:

- Permite UI e API Routes no mesmo projeto.
- Facilita deploy na Vercel.
- Server components simplificam leitura direta via Prisma.
- Reduz custo de coordenar frontend e backend separados no MVP.

Consequencias:

- Acoplamento inicial entre app web e API.
- Se a carga ou o dominio crescerem, services podem ser extraidos para backend dedicado.

## ADR 002 - Por que PostgreSQL

Status: aceito.

Contexto:

O dominio exige dados relacionais, trilha de auditoria e consultas por funil, score e status.

Decisao:

Usar PostgreSQL.

Razoes:

- Modelo relacional combina com leads, eventos, interacoes, reunioes e decisoes.
- Suporte robusto a indices e JSONB.
- Boa compatibilidade com Railway, Supabase e outros providers.
- Facilita evolucao para multi-eventos e multi-tenant.

Consequencias:

- Requer banco local via Docker.
- Exige disciplina de migrations.

## ADR 003 - Por que Prisma

Status: aceito.

Contexto:

O projeto precisa de schema claro, seed reproduzivel e client tipado.

Decisao:

Usar Prisma ORM e Prisma Migrate.

Razoes:

- Schema central legivel.
- Gera TypeScript types.
- Migrations versionadas.
- Seed simples para demonstracao.
- Reduz erros em consultas comuns.

Consequencias:

- Mudancas de enum exigem regenerate e migration.
- Queries muito especificas podem demandar SQL manual no futuro.

## ADR 004 - Por que LLM Gateway

Status: aceito.

Contexto:

O produto deve poder alternar entre Claude, OpenAI e mock local sem alterar services.

Decisao:

Criar `LLMGateway` com interface `BaseLLMProvider` e providers:

- `MockLLMProvider`
- `OpenAIProvider`
- `AnthropicProvider`

Razoes:

- Isola dependencia de provider.
- Permite fallback local sem API key.
- Centraliza validacao Zod da resposta.
- Centraliza `modelUsed` e `promptVersion`.
- Reduz risco de resposta invalida chegar ao dominio.

Consequencias:

- Providers externos ainda precisam de observabilidade de tokens/custo.
- Prompts e schemas devem ser versionados com cuidado.

## ADR 005 - Por que comunicacao simulada no MVP

Status: aceito.

Contexto:

O valor do case esta no funil, decisao auditavel e rascunho personalizado, nao no envio real.

Decisao:

Simular comunicacao dentro do dashboard.

Razoes:

- Evita dependencias de e-mail, WhatsApp, LinkedIn e reputacao de dominio.
- Reduz risco LGPD e anti-spam.
- Permite testar rascunhos e revisao humana.
- Mantem o MVP executavel localmente.

Consequencias:

- Nao mede entregabilidade, abertura ou resposta real.
- Proxima etapa deve integrar provider de envio e eventos de tracking.

## ADR 006 - Por que human-in-the-loop

Status: aceito.

Contexto:

Mensagens comerciais geradas por IA podem ter risco reputacional, juridico e operacional.

Decisao:

Toda mensagem gerada pelo agente vira `Interaction` com status `draft`.

Razoes:

- Humano revisa antes de qualquer envio.
- Facilita governanca enterprise.
- Evita automacao opaca.
- Permite edicao e aprovacao.
- Mantem auditoria da decisao e da mensagem.

Consequencias:

- Menor automacao inicial.
- Exige fluxo operacional de aprovacao.
- Em producao, pode evoluir para auto-envio apenas em casos de baixo risco e com regras explicitas.

## ADR 007 - Por que enriquecimento simulado no MVP

Status: aceito.

Contexto:

Enriquecimento real exigiria APIs externas, scraping ou bases pagas, aumentando custo e risco.

Decisao:

Usar regras deterministicas para simular enriquecimento.

Razoes:

- Demonstra a arquitetura sem depender de terceiros.
- Evita scraping e problemas de termos de uso.
- Mantem dados sob controle no ambiente local.
- Permite explicar `confidenceScore` e `enrichmentSource`.

Consequencias:

- Dados sao estimados e nao devem ser tratados como verdade.
- Producao exigiria provedores confiaveis, consentimento adequado e transparencia.

## ADR 008 - Por que auditoria explicita

Status: aceito.

Contexto:

Agentes autonomos em contexto comercial precisam ser rastreaveis.

Decisao:

Registrar acoes relevantes em `AuditLog`.

Razoes:

- Facilita debug.
- Apoia governanca.
- Ajuda em requisitos LGPD.
- Permite reconstruir decisoes do funil.

Consequencias:

- A tabela pode crescer rapidamente.
- Em producao, sera necessario definir retencao, arquivamento e filtros.
