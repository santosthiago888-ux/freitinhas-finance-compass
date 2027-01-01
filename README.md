# 🧭 Freitas — Freitinhas Finance Compass

Assistente financeiro conversacional construído como projeto prático do desafio **MCP sem complicação (DIO Academy)**, conectando inteligência artificial a fontes externas de Open Finance por meio do protocolo **MCP (Model Context Protocol)**.

🔗 **App publicado (Demonstração):** [Acessar Freitinhas Finance Compass](https://COLE-AQUI-A-URL-PUBLICADA-NO-LOVABLE)

> ⚠️ **Aviso de Demonstração:** Todos os dados financeiros exibidos nesta aplicação são **fictícios**, gerados a partir do ambiente **Plaid Sandbox** para fins exclusivamente educacionais.

---

## 🎯 Cenário e Arquitetura da Solução

* **Onde o cliente está:** Em uma interface web conversacional estilo banco digital (**Freitas**), acessível tanto no desktop quanto no celular, onde o assistente **Freitinhas** responde em português simples sobre contas, saldos, faturas e padrões de gastos sem exigir navegação complexa.
* **Origem dos dados e conhecimento:**
  * **Pluggy MCP (`https://mcp.pluggy.ai/mcp`):** Utilizado durante o desenvolvimento no **Google Antigravity** para consultar a documentação oficial do Open Finance brasileiro, endpoints (`GET /v2/transactions`) e conceitos de *Item*, *Conta* e *Transação*.
  * **Plaid Sandbox MCP (`ymcrcat/plaid-mcp-server`):** Utilizado localmente em Node.js para vincular um *Item* de teste (`First Platypus Bank`), consultar 14 contas (`/accounts/get`) e 48 transações (`/transactions/get`) e extrair observações de consumo.
  * **Lovable (Etapa 1 — Frontend Demonstrável):** Interface conversacional responsiva com dados locais fictícios coerentes em USD, histórico de conversas no navegador e regras rígidas de leitura financeira.

---

## 🔄 O caminho da pergunta até a resposta

Quando o usuário envia uma pergunta como *"Qual é o meu saldo?"* ou *"Quanto gastei com alimentação?"*:

1. **Intenção:** O assistente identifica o tipo de consulta financeira solicitada (listagem de contas, consulta de saldo, últimas transações ou resumo por categoria).
2. **Consulta:** Os registros estruturados de contas e movimentações são lidos a partir da base conectada (via ferramentas MCP no ambiente de desenvolvimento e camada de dados demonstrativos na Etapa 1 do app).
3. **Regras de negócio:**
   * **Sinais da Plaid:** Valores positivos representam **saídas** e valores negativos representam **entradas**.
   * **Patrimônio vs. Dívida:** Saldos de cartões de crédito e empréstimos são exibidos separadamente como **dívida**, nunca somados ao dinheiro disponível em conta.
   * **Integridade:** Campos nulos aparecem como `"Não informado"`, transações pendentes são separadas das confirmadas e transferências entre contas não são tratadas automaticamente como consumo.
4. **Apresentação:** O **Freitinhas** organiza os números em tabelas e explicações claras, preservando a moeda original (`USD`).

---

## ⚙️ Como configurar os servidores MCP (Windows / Google Antigravity)

No ambiente local (Windows 11 + Google Antigravity), os servidores **Plaid** (local via `stdio`) e **Pluggy** (remoto via HTTP) foram configurados no arquivo `%USERPROFILE%\.gemini\config\mcp_config.json`:

```json
{
  "mcpServers": {
    "plaid": {
      "command": "node",
      "args": ["C:\\caminho\\para\\plaid-mcp-server\\server.js"],
      "env": {
        "PLAID_CLIENT_ID": "SEU_PLAID_CLIENT_ID",
        "PLAID_SECRET": "SEU_PLAID_SANDBOX_SECRET",
        "PLAID_ENV": "sandbox"
      }
    },
    "pluggy": {
      "url": "https://mcp.pluggy.ai/mcp"
    }
  }
}
```

### Passos executados na prática
1. **Pluggy MCP:** Validação dos endpoints de transações (`GET /v2/transactions`) e da hierarquia *Item → Conta → Transação*.
2. **Plaid Sandbox MCP:** Geração de `public_token` de teste (`ins_109508` — *First Platypus Bank*), troca segura pelo `access_token` via `exchange_public_token` e consulta completa de contas, saldos e transações dos últimos 90 dias.

---

## 💬 Especificação enviada ao Lovable e Revisão

### Prompt de Criação (Etapa 1)
> *"Crie uma aplicação web chamada Freitas (Freitinhas Finance Compass), com um chat em português brasileiro para consultar contas, saldos e transações e entender gastos em linguagem simples. Assistente: Freitinhas. Estilo de banco digital simples e acolhedor, com verde profundo, branco e cinza claro, monograma F e layout responsivo. Foco em conversa (não landing page), mantendo visível a etiqueta 'Demonstração · Dados fictícios', saudação inicial com sugestões clicáveis, histórico de conversas, botão de nova conversa e regras da Plaid (valores positivos = saídas, negativos = entradas, separação entre saldo disponível, dívidas e limites, moeda em USD)."*

### Ajustes e Melhorias Aplicadas
* **Revisão de UX e Regras Financeiras:** Ajuste nas respostas para consultas de última transação, faturas e pagamentos, garantindo que dívidas e limites de crédito não sejam confundidos com saldo disponível.
* **Sugestões Clicáveis e Atalhos:** Implementação de botões de ação rápida na tela inicial e envio de mensagens com `Enter` (`Shift + Enter` para quebra de linha).
* **Transparência de Produto (Critério de Honestidade):** Indicação clara de que o app opera na **Etapa 1 (dados locais fictícios)**, documentando os próximos passos necessários para a **Etapa 2** (autenticação de usuários, backend com segredos protegidos no servidor e persistência em banco de dados).

---

## 📸 Evidências de Execução

> *(Substitua os caminhos abaixo pelos nomes exatos das imagens enviadas para a pasta `docs/` deste repositório)*

* **Consulta MCP no Google Antigravity (Pluggy + Plaid Sandbox):** `docs/evidencia-mcp-antigravity.png`
* **Chat Freitinhas Finance Compass publicado no Lovable:** `docs/evidencia-chat-lovable.png`
