# Login com Google (Node.js + Express)

Projeto base com autenticacao Google OAuth 2.0 usando `passport-google-oauth20`, com persistencia de usuario em SQLite e rota privada protegida.

## Requisitos

- Node.js instalado
- Projeto no Google Cloud para criar credenciais OAuth

## Dependencias

Dependencias principais do projeto:

- express
- express-session
- passport
- passport-google-oauth20
- sqlite / sqlite3
- mongoose
- ejs (engine de renderizacao de views)

Se aparecer erro de modulo ausente para EJS em um novo ambiente, execute:

```bash
npm install ejs
```

## Instalar e rodar

```bash
npm install
npm run dev
```

Aplicacao: `http://localhost:3000`

## Smoke test rapido

Com o servidor em execucao, rode:

```bash
npm run smoke
```

Para subir o servidor automaticamente, executar os checks e finalizar tudo em um comando:

```bash
npm run smoke:auto
```

## Configurar Google OAuth (passo a passo)

1. Abra o Google Cloud Console em `https://console.cloud.google.com/`.
2. Crie (ou selecione) um projeto.
3. No menu, acesse `APIs e servicos` > `Tela de consentimento OAuth`.
4. Configure a tela de consentimento:
   - Tipo: `Externo`
   - Nome do app, email de suporte e dados basicos
   - Em modo teste, adicione seu email em `Usuarios de teste`
5. Va para `Credenciais` > `Criar credenciais` > `ID do cliente OAuth`.
6. Tipo de aplicativo: `Aplicativo da Web`.
7. Em `URIs de redirecionamento autorizados`, adicione:
   - `http://localhost:3000/auth/google/callback`
8. Salve e copie:
   - `Client ID`
   - `Client Secret`

## Configurar variaveis de ambiente

Edite o arquivo `.env` com os valores do Google:

```env
PORT=3000
SESSION_SECRET=troque-para-uma-chave-grande
GOOGLE_CLIENT_ID=seu-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=seu-client-secret
GOOGLE_CALLBACK_URL=http://localhost:3000/auth/google/callback
ADMIN_EMAILS=admin@exemplo.com
```

`ADMIN_EMAILS` aceita uma lista separada por virgula. No primeiro login, emails dessa lista entram com perfil `admin`.

## Rotas principais

- `GET /` pagina inicial
- `GET /auth/google` inicia login Google
- `GET /auth/google/callback` callback OAuth
- `GET /api/health` health-check da API
- `GET /api/me` retorna usuario autenticado
- `GET /dashboard` pagina privada (exige login)
- `GET /api/admin/users` lista usuarios (somente admin)
- `PATCH /api/admin/users/:id/role` altera perfil (somente admin)
- `POST /logout` encerra sessao

## Estrutura

- `server.js` servidor Express + Passport
- `config/env.js` centraliza leitura de variáveis de ambiente
- `db.js` acesso ao banco SQLite e persistencia de usuario
- `middlewares/auth.js` middlewares de autenticação/autorização
- `middlewares/error.js` middlewares globais de erro e 404
- `public/index.html` interface simples para login/logout
- `views/dashboard.ejs` pagina privada protegida por sessao
- `views/agenda.ejs` pagina da agenda
- `.env` variaveis locais

## Banco de dados

- O arquivo SQLite e criado automaticamente em `data/app.sqlite`.
- A tabela `users` guarda `google_id`, nome, email e foto.
- A tabela `users` guarda tambem o `role` (`user` ou `admin`).
- No login, o usuario e salvo/atualizado (upsert).

## Autorizacao por perfil

- Todo usuario autenticado acessa `GET /dashboard`.
- Apenas perfil `admin` consegue acessar as APIs administrativas.
- O dashboard mostra o perfil atual e, para admins, exibe painel de gestao de roles.
- Um admin nao pode alterar o proprio perfil para evitar auto-rebaixamento acidental.
