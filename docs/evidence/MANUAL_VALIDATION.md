# Roteiro de Validação Manual

Guia de referência para homologação dos fluxos principais do **Vigil Agent OS**.

## 🌐 1. Fluxo de Inscrição Pública
1.  **Acesso:** Navegue até a raiz do projeto em `/`.
2.  **Ação:** Preencha os campos do formulário de inscrição.
3.  **Resultado:** Após o envio, a interface deve exibir uma confirmação de recebimento.
4.  **Verificação:** O registro deve ser persistido no banco com o estágio inicial `NEW_LEAD`.

## 🔐 2. Controle de Acesso
1.  **Proteção:** Tente acessar `/dashboard` diretamente em uma sessão anônima.
2.  **Verificação:** O sistema deve redirecionar para a tela de login.
3.  **Login:** Utilize as credenciais `admin@vigil.ai` / `admin123`.
4.  **Sessão:** Após o login, valide que as rotas operacionais estão liberadas e que o botão "Sair" encerra a sessão corretamente.

## 📈 3. Ciclo Operacional (Ponta a Ponta)
1.  **Dashboard:** Valide se o novo lead incrementou as métricas totais.
2.  **Perfil:** Na lista de leads, abra o perfil do lead cadastrado no passo 1.
3.  **Enriquecimento:** Acione o botão "Enriquecer lead" e valide se os dados de perfil (setor, cargo estimado) aparecem na tela.
4.  **Mensagem IA:**
    - Clique em "Gerar mensagem pré-evento".
    - Valide a sugestão da IA no editor.
    - Clique em "Aprovar mensagem" e depois em "Marcar como enviada".
5.  **Avanço de Funil:**
    - Registre a presença ("Confirmar presença" e "Marcar como presente").
    - Verifique se a pontuação (`leadScore`) aumentou consistentemente.
6.  **Comercial:** Acione "Solicitar reunião" e valide a criação do registro na timeline.

## 🔄 4. Idempotência e Persistência
1.  **Ação:** Com o lead já avançado, acione novamente "Recalcular perfil".
2.  **Validação:** O sistema deve atualizar dados demográficos (se houver mudança), mas **não deve** reduzir a pontuação de engajamento nem retroceder o estágio do funil.
3.  **Persistência:** Recarregue a página (F5) e valide que todos os estados permanecem sincronizados com o banco.

## 🩺 5. Integridade Técnica
1.  **Health Check:** Acesse `/dashboard/health`.
2.  **Diagnóstico:** Valide o status da conexão com o banco e a integridade da trilha de auditoria (`AuditLog`).
