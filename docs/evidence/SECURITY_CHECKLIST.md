# Checklist de Segurança

Avaliação de controles de segurança implementados no **Vigil Agent OS**.

## 🛡️ Gestão de Credenciais
- [x] **Arquivos de Ambiente:** `.env` excluído do controle de versão.
- [x] **Template Seguro:** `.env.example` livre de segredos ou chaves reais.
- [x] **Segredos Externos:** Chaves de LLM lidas exclusivamente via variáveis de sistema.

## 🔐 Autenticação e Autorização
- [x] **Proteção de Senhas:** Hashing via `bcryptjs`.
- [x] **Sessões:** Uso de JWT em cookies HTTP-Only.
- [x] **Middleware:** Bloqueio de rotas `/dashboard` e `/leads` para usuários não autenticados.

## 🚀 Proteção da Camada Web
- [x] **Rate Limiting:** Aplicado em endpoints de login e cadastro público.
- [x] **Headers:** CSP, HSTS e X-Frame-Options configurados.
- [x] **Sanitização:** Validação de payload via schemas Zod.
- [x] **XSS:** Prevenção nativa via React (JSX); proibido uso de `dangerouslySetInnerHTML`.

## 📋 Monitoramento e Auditoria
- [x] **AuditLog:** Registro centralizado de transições de funil e alterações de pontuação.
- [x] **Filtragem de Logs:** Remoção de `console.log` em ambiente de build; erros persistidos via logger seguro.
