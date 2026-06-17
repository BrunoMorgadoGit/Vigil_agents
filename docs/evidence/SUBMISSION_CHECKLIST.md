# Checklist de Submissão

Conferência final antes do encerramento da entrega.

## 🔗 Repositório e Acesso
- [ ] Código fonte enviado ou link do repositório fornecido.
- [ ] Credenciais de teste documentadas no README.
- [ ] Variáveis de ambiente configuradas via `.env.example`.

## 📝 Documentação e Evidências
- [ ] **README.md:** Instruções de setup e testes atualizadas.
- [ ] **Roteiro Manual:** Presente em `/docs/evidence/MANUAL_VALIDATION.md`.
- [ ] **Relatório de Testes:** Cobertura de Vitest e Playwright documentada.
- [ ] **Arquitetura:** Visão técnica detalhada.

## ⚙️ Configuração Local
- [ ] Dependências instaláveis via `npm install`.
- [ ] Scripts de banco (`db:migrate`, `db:seed`) funcionais.
- [ ] Modo de simulação (`LLM_PROVIDER=mock`) operacional por padrão.

## 🛠️ Qualidade e Integridade
- [ ] **Build:** `npm run build` executa sem erros.
- [ ] **Tipagem:** `npm run typecheck` passa com 0 erros.
- [ ] **Testes:** `npm run test` e `npx playwright test` aprovados.
- [ ] **Idempotência:** Validado que ações repetidas não corrompem o estado.

## ✅ Funcionalidades Mínimas
- [ ] Cadastro público de lead.
- [ ] Autenticação e proteção de rotas operacionais.
- [ ] Enriquecimento e Scoring segmentado.
- [ ] Fluxo Human-in-the-loop para mensagens.
- [ ] Registro systematically de AuditLogs.
