# Architecture

Este documento descreve as camadas do Vigil Agent OS e como elas se comunicam no MVP.

## Lead Capture Layer

Responsabilidade: captar leads para o Vigil Summit com consentimento explicito.

Componentes:

- `src/app/page.tsx`
- `src/components/leads/CaptureForm.tsx`
- `POST /api/leads`
- `src/lib/validators/lead.ts`

Fluxo:

1. Usuario preenche formulario da landing page.
2. Frontend envia payload para `POST /api/leads`.
3. API valida com Zod.
4. Lead e criado como `NEW_LEAD`.
5. `AuditLog` registra a captacao e finalidade.

Decisao importante: a captacao publica coleta apenas campos necessarios para inscricao e follow-up comercial relacionado ao evento.

## API Layer

Responsabilidade: expor command handlers para a interface e manter regras de entrada.

Rotas principais:

- `POST /api/leads`: cria lead.
- `GET /api/leads`: lista leads.
- `GET /api/leads/:id`: detalhe do lead.
- `POST /api/leads/:id/enrich`: enriquece lead por ID.
- `POST /api/enrich`: rota legada/compatibilidade para enriquecimento.
- `POST /api/agent/pre-event/:leadId`: cria rascunho pre-evento.
- `POST /api/agent/post-event/:leadId`: cria rascunho pos-evento.
- `POST /api/funnel`: avanca etapa do funil.
- `PATCH /api/interactions/:id`: edita status/conteudo de interacao.
- `POST /api/meetings`: cria solicitacao/agendamento simulado.

As rotas delegam regra de negocio para services. Elas nao devem concentrar regras complexas.

## Database Layer

Responsabilidade: persistir estado operacional, decisoes e auditoria.

Tecnologias:

- PostgreSQL.
- Prisma Client.
- Prisma Migrate.

Entidades:

- `Event`
- `Lead`
- `LeadEnrichment`
- `Interaction`
- `AgentDecision`
- `Meeting`
- `AuditLog`

Padroes:

- `Lead` guarda estado atual do funil, score e risco.
- `LeadEnrichment` fica separado para tornar origem e confianca explicitas.
- `AgentDecision` registra recomendacao e metadados do modelo.
- `Interaction` guarda mensagem revisavel.
- `AuditLog` registra mudancas relevantes.

## Enrichment Service

Arquivo: `src/services/EnrichmentService.ts`

Responsabilidade: transformar dados captados em um perfil comercial estimado.

Entradas usadas:

- Cargo.
- Empresa.
- Dominio do e-mail.
- Area de interesse.
- LinkedIn, quando informado.

Saidas:

- `industry`
- `companySize`
- `seniorityLevel`
- `securitySignals`
- `enrichmentSource`
- `confidenceScore`

Efeitos:

- Upsert em `LeadEnrichment`.
- Atualizacao de `leadScore`.
- Atualizacao de `noShowRisk`.
- Mudanca para `ENRICHED`.
- Registro em `AuditLog`.

O enriquecimento e simulado por regras deterministicas para manter o MVP demonstravel sem dependencias externas.

## Agent Orchestrator

Arquivo: `src/services/AgentOrchestrator.ts`

Responsabilidade: coordenar contexto comercial e LLM para produzir rascunhos e decisoes auditaveis.

Entradas:

- Lead.
- Enrichment.
- Historico de interacoes.
- Estado atual do funil.
- Evento.
- Fase de comunicacao: `PRE_EVENT` ou `POST_EVENT`.

Fluxo:

1. Busca contexto do lead.
2. Monta contexto estruturado.
3. Gera fallback deterministico com `CommunicationService`.
4. Chama `LLMGateway`.
5. Cria `AgentDecision`.
6. Cria `Interaction` com status `draft`.
7. Registra `AuditLog`.

Garantia: o orquestrador nunca envia mensagem automaticamente.

## LLM Gateway

Arquivos:

- `src/lib/llm/LLMGateway.ts`
- `src/lib/llm/types.ts`
- `src/lib/llm/providers/MockLLMProvider.ts`
- `src/lib/llm/providers/OpenAIProvider.ts`
- `src/lib/llm/providers/AnthropicProvider.ts`

Responsabilidade: isolar provider de LLM do restante da aplicacao.

Comportamento:

- Escolhe provider via `LLM_PROVIDER`.
- Usa mock se nao houver API key.
- Exige JSON estruturado.
- Valida resposta com Zod.
- Aplica fallback se JSON vier invalido.
- Retorna `modelUsed`, `promptVersion`, `provider` e `usedFallback`.

O contrato impede que services dependam diretamente de SDKs externos.

## Communication Layer

Arquivo: `src/services/CommunicationService.ts`

Responsabilidade: gerar mensagens base por fase e cadencia.

Pre-evento:

- D-14
- D-7
- D-3
- D-1
- D0

Pos-evento:

- H+2
- D+1
- D+3
- D+7

No MVP, essa camada apenas gera conteudo. Em producao, deve ser conectada a filas, templates, preferencias de canal e provedores de envio.

## Dashboard Layer

Responsabilidade: entregar operacao visual limpa para time comercial.

Telas:

- `/dashboard`: KPIs e pipeline priorizado.
- `/leads`: lista operacional completa.
- `/leads/:id`: perfil detalhado e acoes.

Componentes:

- `DashboardMetrics`
- `LeadTable`
- `LeadActions`
- `DraftMessageEditor`
- `MetricCard`
- `StatusPill`

Padroes:

- Server components consultam Prisma para leitura.
- Client components disparam acoes via API.
- `router.refresh()` atualiza o estado apos comandos.
- Mensagens ficam em rascunho para revisao humana.

## Cross-cutting Concerns

Auditabilidade:

- Mudancas de etapa, enriquecimento, decisoes do agente, reunioes e interacoes geram logs.

LGPD:

- Consentimento explicito.
- Coleta minima.
- Finalidade clara.
- Sem dados sensiveis.

Erros:

- APIs retornam erros de dominio para lead inexistente e contexto ausente.
- Falha de banco recebe tratamento basico.

Deploy:

- Next.js pode ir para Vercel.
- PostgreSQL pode ir para Railway ou Supabase.
- Prisma Migrate deve ser executado no deploy com `npm run db:migrate:deploy`.
