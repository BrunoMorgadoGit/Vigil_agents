# Visão Geral da Arquitetura

O **Vigil Agent OS** segue uma arquitetura modular focada em serviços de domínio para garantir isolamento de regras e testabilidade.

## 🏗️ Organização do Sistema

### 1. Camada de Apresentação (React/Next.js)
- **Dashboard:** Renderizado no servidor para performance inicial.
- **Painéis Operacionais:** Componentes interativos que consomem a API interna.

### 2. Camada de Domínio (Services)
- **FunnelService:** Orquestra a transição entre estágios (ex: `ENRICHED` -> `CONFIRMED`).
- **LeadScoringService:** Implementa o modelo de pontuação baseado em Fit, Engajamento e Comercial.
- **EnrichmentService:** Processa metadados do lead para estimar perfil corporativo.
- **AgentOrchestrator:** Faz o mapeamento entre o estado do banco e os prompts de IA.

### 3. Camada de Dados e Infraestrutura
- **PostgreSQL/Prisma:** Persistência relacional com tipagem forte.
- **LLM Gateway:** Abstração que isola a aplicação de fornecedores específicos de IA (OpenAI/Anthropic).
- **AuditLog:** Trilha imutável para rastreamento de ações críticas.

## 🔄 Fluxo de Processamento
1. **Entrada:** Cadastro de lead via formulário público.
2. **Qualificação:** Enriquecimento via heurísticas de cargo e domínio.
3. **Engajamento:** Geração de sugestões de mensagens via Agente (Human-in-the-loop).
4. **Conversão:** Registro de interesse comercial e agendamento de reuniões.
5. **Auditoria:** Gravação sistemática de logs para conformidade e transparência.

## 🩺 Monitoramento
Disponibilizamos o endpoint `/dashboard/health` para verificação em tempo real da conectividade com o banco e volumetria das entidades principais.

