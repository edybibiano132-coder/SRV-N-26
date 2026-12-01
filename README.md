# FinDash — Controle Financeiro Pessoal

Projeto acadêmico de Análise e Desenvolvimento de Sistemas (2º período). Aplicação web para registrar receitas e despesas e acompanhar o saldo atual.

## Funcionalidades

- RF01: cadastro de transações com descrição, valor e tipo.
- RF02: histórico dinâmico com cores diferentes para receitas e despesas.
- RF03: cálculo automático do total de receitas, despesas e saldo.
- RF04: exclusão de transações pelo ID.
- RF05: persistência do array em localStorage; o banco de dados é a fonte principal dos registros.

## Tecnologias

HTML, CSS, JavaScript Vanilla (DOM, eventos, filter, reduce, forEach, fetch), Node.js 22 com módulo HTTP nativo, SQLite para execução local e PostgreSQL no Render. Sem framework no frontend.

## Executar no computador

1. Instale Node.js 22 (https://nodejs.org/).
2. Abra a pasta do projeto no VS Code e abra o terminal integrado.
3. Execute `npm start`. O modo local usa SQLite integrado ao Node.js 22; não exige instalação de dependências. O aviso experimental do SQLite é esperado em algumas versões do Node 22.
4. Acesse http://localhost:3000 no navegador. Não abra o HTML diretamente, pois ele depende da API.
5. Para testar a API automaticamente, execute `npm test` em outro terminal.

O arquivo `findash.sqlite` é criado automaticamente e não deve ser publicado. Para usar PostgreSQL local, instale as dependências com `npm install` e configure a variável de ambiente `DATABASE_URL` com a URL do banco.

## Estrutura

```text
findash/
├── public/
│   ├── index.html     # Interface
│   ├── style.css      # Aparência e responsividade
│   └── app.js         # DOM, eventos, totais, localStorage e fetch
├── database.js        # Criação da tabela e consultas SQL
├── server.js          # Servidor HTTP e API
├── test/api.test.js   # Testes automatizados
├── package.json       # Configuração Node.js
├── render.yaml        # Configuração de hospedagem
├── .gitignore
└── README.md
```

## API REST

| Método | Rota | Função |
| --- | --- | --- |
| GET | `/api/health` | Verifica conexão com o banco |
| GET | `/api/transacoes` | Lista registros do navegador |
| POST | `/api/transacoes` | Cadastra uma transação |
| DELETE | `/api/transacoes/:id` | Exclui uma transação |

As três rotas de transações recebem o cabeçalho `X-Usuario`, um UUID aleatório criado pelo navegador. O POST recebe um JSON como `{"descricao":"Bolsa","valor":100000,"tipo":"receita"}`. O valor é armazenado em centavos: 100000 representa R$ 1.000,00. As consultas usam parâmetros SQL para evitar injeção de SQL.

## Publicar no GitHub

1. Acesse https://github.com/new e crie um repositório chamado `findash-ads` (sem marcar a criação automática de README).
2. Use **uploading an existing file** e envie o conteúdo da pasta extraída, mantendo a pasta `public`, a pasta `test` e o arquivo `render.yaml` na raiz. Inclua `.gitignore`. Não envie o ZIP, o banco local ou credenciais.
3. Faça o commit. Copie a URL do repositório para entregar ao professor. Se for privado, dê acesso ao professor.

## Publicar no Render

1. Acesse https://dashboard.render.com/ e entre na sua conta.
2. Escolha **New > Blueprint**, conecte seu GitHub e selecione o repositório `findash-ads`.
3. O arquivo `render.yaml` configura um Web Service Node e um banco PostgreSQL, ambos no plano Free. Confira a configuração e aplique o Blueprint. A variável `DATABASE_URL` é vinculada automaticamente.
4. Aguarde a conclusão do deploy na interface do Render. Abra a URL `onrender.com` exibida pelo serviço e teste o cadastro, a atualização da página e a exclusão.
5. Entregue a URL real do GitHub e a URL real do Render.

O plano gratuito do Render pode suspender o serviço após inatividade e o banco gratuito expira após 30 dias. Confira as condições atuais em https://render.com/docs/free. Se a conta não oferecer recursos gratuitos disponíveis, não selecione um plano pago sem autorização.

## Como explicar o projeto

O usuário preenche o formulário. O JavaScript captura o evento submit e envia os dados por fetch à API. O servidor valida os dados e executa INSERT no banco. A API devolve o registro criado. O frontend atualiza o array, salva uma cópia no localStorage e renderiza a lista e os totais. Ao excluir um registro, uma requisição DELETE remove o item do banco e a interface recalcula o saldo. Ao recarregar, a aplicação lê o cache e busca os dados atuais no banco.

## Limitações

Projeto de demonstração, não é um sistema financeiro de produção. Não possui login real nem sincronização entre dispositivos. O identificador do navegador é uma chave de acesso simples; limpar os dados do navegador perde o acesso aos registros anteriores. Use somente informações fictícias. O modo local foi testado com SQLite; a conexão PostgreSQL depende do deploy no Render. O projeto não foi publicado automaticamente.
