# Historico do Projeto

Data de referencia: 2026-06-21

## Objetivo

Criar uma aplicacao de login com Google em Node.js, com sessao, persistencia de usuarios e controle de acesso por perfil.

## Linha do tempo

### 1. Iniciacao do projeto
- O projeto foi inicializado com `npm init -y`.
- Houve bloqueio no PowerShell para executar `npm.ps1` por causa da Execution Policy.
- A solucao usada foi executar os comandos com `npm.cmd`.

### 2. Dependencias e base do app
- Foram instalados `express`, `passport`, `passport-google-oauth20`, `express-session`, `dotenv`, `nodemon`, `sqlite` e `sqlite3`.
- O `package.json` foi ajustado para usar `server.js` como entrada principal.
- Foram criados scripts `dev` e `start`.

### 3. Login com Google
- Foi criado o servidor Express com Passport.
- O fluxo OAuth com Google foi configurado.
- Foi adicionada a pagina inicial para login, logout e visualizacao da sessao.
- Foram criados `.env` e `.env.example` para configuracao local.

### 4. Persistencia de usuarios
- Foi adicionada persistencia em SQLite.
- O banco e criado automaticamente em `data/app.sqlite`.
- A tabela `users` passou a armazenar:
  - google_id
  - display_name
  - email
  - photo_url
  - role
- O login passou a salvar ou atualizar o usuario automaticamente.

### 5. Rota privada
- Foi criada a rota `/dashboard` protegida por sessao autenticada.
- O acesso ao dashboard passou a ser bloqueado para usuarios nao autenticados.
- Foi criada uma pagina separada para o dashboard privado.

### 6. Controle de autorizacao por perfil
- Foi implementado RBAC com dois perfis:
  - `user`
  - `admin`
- Foram criadas APIs administrativas para listar usuarios e alterar roles.
- O dashboard passou a exibir um painel admin quando o usuario logado e admin.
- A lista de admins pode ser definida pela variavel `ADMIN_EMAILS`.

### 7. Protecoes adicionais
- Foi impedida a alteracao do proprio perfil pelo admin para evitar auto-rebaixamento acidental.
- Os botoes de alteracao do proprio usuario foram desabilitados na interface.
- Foi adicionada protecao para evitar que o sistema fique sem controle sobre o perfil do proprio admin.

## Estrutura principal atual

- `server.js` - servidor principal, autenticao, sessao, rotas e autorizacao
- `db.js` - criacao do banco e funcoes de persistencia
- `public/index.html` - pagina inicial de login
- `views/dashboard.html` - dashboard privado e painel admin
- `README.md` - guia de configuracao e uso
- `.env` - configuracao local
- `.env.example` - exemplo de configuracao

## Como rodar

```bash
npm.cmd run dev
```

## Observacoes

- O projeto foi montado para funcionar localmente no Windows.
- O comando `npm.cmd` foi preferido para contornar a restricao do PowerShell.
- O historico foi salvo para consulta futura fora da conversa.
