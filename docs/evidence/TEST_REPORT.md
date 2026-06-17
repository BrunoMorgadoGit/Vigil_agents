# Relatório de Testes e Qualidade

Este documento detalha os procedimentos de validação automatizada do **Vigil Agent OS**.

## 📊 Matriz de Comandos

| Comando | Objetivo | Escopo | Resultado Esperado |
| :--- | :--- | :--- | :--- |
| `npm run typecheck` | Integridade | TypeScript | 0 erros detectados. |
| `npm run lint` | Estilo | ESLint | Conformidade com padrão Next.js. |
| `npm run build` | Produção | Next.js Build | Build gerado sem erros. |
| `npm run test` | Regras de Negócio | Vitest | 31 testes aprovados. |
| `npx playwright test`| Fluxo de Usuário | Playwright E2E | Fluxo crítico validado. |

---

## 🔍 Detalhamento

### 1. Testes de Unidade e Integração (Vitest)
Focam nos serviços de domínio em `src/services/`:
- **FunnelService:** Validação de transições de estado e persistência.
- **LeadScoringService:** Cálculo ponderado de pontuação (Fit, Engajamento, Comercial).
- **EnrichmentService:** Processamento idempotente de dados de perfil.

### 2. Testes End-to-End (Playwright)
Validam o "Caminho Feliz" do sistema:
1. Registro de lead na landing page pública.
2. Bloqueio de acesso não autorizado a rotas administrativas.
3. Fluxo operacional: Enriquecimento -> Geração de Mensagem -> Aprovação -> Check-in.
4. Persistência dos dados após recarregamento.

---

## 🛠️ Interpretação de Resultados
- **Falha de Tipagem:** Indica inconsistência entre o schema do banco e o uso no código ou props incorretas.
- **Falha de Funil:** Geralmente ocorre ao tentar uma transição não permitida no arquivo de constantes.
- **Timeout E2E:** Verifique se a infraestrutura local (Docker/PostgreSQL) está operacional.
