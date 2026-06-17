# Roteiro de Demonstração Técnica

**Duração estimada:** 3 a 5 minutos.

---

### 1. Contexto do Projeto (30s)
"O Vigil Agent OS automatiza o funil de eventos B2B, resolvendo a baixa taxa de conversão pós-cadastro. O sistema orquestra desde a captura do lead até o agendamento de reuniões, integrando inteligência artificial sob supervisão humana."

### 2. Stack e Arquitetura (45s)
"Desenvolvido com Next.js 14 e Prisma, o projeto foca em persistência real. Utilizamos um `LLM Gateway` para abstrair o provedor de IA, permitindo testes locais via `MockProvider` ou integração real com OpenAI/Anthropic."

### 3. Modelo de Scoring e Idempotência (1m)
"A lógica de pontuação é segmentada em Fit, Engajamento e Comercial. Isso garante que recalcular o perfil de um lead não sobrescreva ganhos de engajamento anteriores. Todas as APIs são idempotentes, prevenindo inconsistências em ações repetidas."

### 4. Demonstração de Fluxo (1m)
"Iniciamos com a inscrição pública. No painel, enriquecemos o lead e geramos uma mensagem. Note o modelo `Human-in-the-loop`: a IA sugere rascunhos, mas o operador revisa e aprova. Conforme o lead avança para 'Confirmado' e 'Presente', as métricas do dashboard atualizam automaticamente."

### 5. Segurança e Qualidade (45s)
"O sistema possui headers de segurança configurados, rate limit em endpoints sensíveis e uma trilha de auditoria completa. A qualidade é assegurada por testes unitários de serviços e fluxos E2E via Playwright."

### 6. Considerações do MVP (30s)
"Para esta entrega, o disparo de e-mails e a consulta de dados externos são simulados, mas a arquitetura de banco e os contratos de API estão prontos para integração com serviços produtivos."
