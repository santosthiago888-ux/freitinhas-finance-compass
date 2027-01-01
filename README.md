# Freitinhas Finance Compass

Crie uma aplicação web chamada Freitas, com um chat em português brasileiro para consultar contas, saldos e transações e entender gastos em linguagem simples. Assistente: Freitinhas. Estilo de banco digital simples e acolhedor, com verde profundo, branco e cinza claro, monograma inicial, boa legibilidade e layout responsivo (desktop e celular).

Crie um aplicativo com foco em conversa (não uma landing page), mantendo sempre visível a indicação "Demonstração · Dados fictícios".

Saudação inicial: "Olá! Sou o Freitinhas. O que você quer entender sobre suas finanças?" com sugestões clicáveis que enviam pedidos reais:
- Mostrar minhas contas
- Consultar meus saldos
- Ver minhas últimas transações
- Quanto gastei com alimentação?
- Resumir minhas movimentações

Funcionalidades e regras:
1. Comece pela Etapa 1: entregue uma interface funcional com dados locais fictícios coerentes em USD, sem pedir credenciais.
2. Liste contas, tipos e moedas; mostre saldo atual e disponível; separe dinheiro disponível, dívidas (cartões/empréstimos) e limites de crédito (não some dívidas como patrimônio).
3. Exiba campos ausentes como "Não informado".
4. Preserve USD ("US$ 110,00") ou mostre conversão para BRL apenas se declarar explicitamente a cotação usada.
5. Na Plaid, valores positivos são saídas e negativos são entradas; separe transações pendentes das confirmadas; não trate toda transferência como consumo.
6. Nunca invente números ou transações; perguntas sem suporte devem explicar a limitação e dar sugestões válidas.
7. Inclua campo de mensagem fixo, botão de envio, envio com Enter (Shift+Enter para quebrar linha), histórico de conversas e botão de nova conversa.
8. Ao entregar a prévia, explique objetivamente o que já funciona e o que falta para integrar o backend real (Etapa 2).

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://freitinhas-finance-compass.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/06087b62-e10c-4858-a53a-936c27e162b7).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
