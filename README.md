# Vigil Agent OS

Plataforma de orquestração de leads e gestão de funil para o evento **Vigil Summit**. O sistema utiliza modelos de linguagem para enriquecimento de perfil e automação de sequências de comunicação, operando com governança humana em todas as etapas críticas.

## 🚀 Funcionalidades

- **Captura e Qualificação:** Fluxo de inscrição com enriquecimento automatizado baseado em cargo, empresa e setor.
- **Modelo de Scoring:** Pontuação tripartida (Fit, Engajamento e Comercial) para priorização de pipeline.
- **Risco de No-show:** Algoritmo dinâmico que avalia a probabilidade de ausência com base no progresso do lead.
- **Human-in-the-loop:** Interface para revisão, edição e aprovação de mensagens geradas por IA antes do envio.
- **Idempotência Operacional:** Garantia de integridade dos dados e do estágio do funil contra ações duplicadas.
- **Rastreabilidade:** Log de auditoria completo de todas as alterações de estado e decisões do agente.

## 🛠️ Stack Técnica

- **Framework:** Next.js 14 (App Router)
- **Linguagem:** TypeScript
- **Banco de Dados:** PostgreSQL com Prisma ORM
- **Segurança:** Autenticação JWT via Cookies (HTTP-only) e Middleware
- **Testes:** Vitest (Serviços e Integração) e Playwright (E2E)

## 📦 Execução Local

### Pré-requisitos
- Node.js >= 18
- Docker Compose

### 1. Configuração Inicial
```bash
npm install
cp .env.example .env
```

### 2. Infraestrutura e Banco
```bash
docker-compose up -d
npm run db:migrate
npm run db:seed
```

### 3. Iniciar Aplicação
```bash
npm run dev
# Acesse: http://localhost:3000
```

## 🔐 Acesso ao Sistema
- **Área Pública:** `/` (Inscrição)
- **Painel Administrativo:** `/dashboard` (Requer Login)
- **Credenciais (Seed):** `admin@vigil.ai` / `admin123`

## 🧪 Testes e Qualidade

O projeto utiliza uma estratégia de testes em múltiplas camadas para proteger as regras de negócio.

```bash
# Testes Unitários e de Integração
npm run test

# Testes End-to-End (E2E)
npx playwright test

# Verificação de Tipagem
npm run typecheck
```

## ✅ Guia de Avaliação Rápida (5 min)

1.  Acesse a home e realize uma nova **Inscrição**.
2.  Faça login no painel com as credenciais acima.
3.  No Dashboard, localize seu lead e abra o **Perfil**.
4.  Execute o fluxo: **Enriquecer** -> **Gerar Mensagem** -> **Aprovar** -> **Confirmar Presença**.
5.  Valide a **Idempotência**: Tente clicar novamente em "Enriquecer"; o score e o estágio devem ser preservados sem regressão.
6.  Verifique os **Audit Logs** no final da página para atestar a transparência operacional.

## 🌟 Destaques de Engenharia

-   **Segurança:** Implementação de headers de segurança (CSP, HSTS), rate limiting em rotas públicas e hashing de senhas.
-   **Arquitetura:** `LLM Gateway` com abstração de providers e fallback automático para modo simulação (Mock).
-   **Integridade:** Persistência transacional que garante sincronia entre avanço de estágio, pontuação e logs.
-   **Health Check:** Endpoint interno para monitoramento de conectividade e volumetria do banco.

## ⚠️ Limitações do MVP (Simulações)

Para viabilizar a execução imediata em ambiente de teste:
- **Disparo de Mensagens:** A troca de estado para `SENT` é persistida no banco, mas o envio real de e-mail/WhatsApp é simulado.
- **LLM Provider:** Se chaves da OpenAI/Anthropic não forem fornecidas, o sistema opera via `MockLLMProvider`.
- **Enriquecimento:** Baseado em regras heurísticas locais que simulam a integração com APIs externas.

---
Desenvolvido por Vigil.AI.

## 📄 Evidências Técnicas

- [Relatório de Testes](./docs/evidence/TEST_REPORT.md)
- [Roteiro de Validação Manual](./docs/evidence/MANUAL_VALIDATION.md)
- [Checklist de Segurança](./docs/evidence/SECURITY_CHECKLIST.md)
- [Visão Geral da Arquitetura](./docs/evidence/ARCHITECTURE_OVERVIEW.md)
- [Pitch de Apresentação](./docs/evidence/DEMO_SCRIPT.md)
- [Checklist de Submissão](./docs/evidence/SUBMISSION_CHECKLIST.md)
