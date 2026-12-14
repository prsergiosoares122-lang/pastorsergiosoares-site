# pastorsergiosoares.com.br

Site do Pr. Sérgio Soares. Publicado no Vercel a partir deste repositório. Conteúdo editável pelo painel próprio em /admin (senha do administrador).

## Estrutura
- `templates/` — HTML das páginas com marcadores `{{t12}}`, `{{i1.arquivo}}`, `{{v1}}`, `{{seo.titulo}}`. Não editar texto aqui: o texto vem de `content/`.
- `content/<pagina>.json` — textos (por seção), imagens, vídeos e SEO. É isso que o painel edita.
- `public/img/<pagina>/` — imagens gerenciadas pelo painel (servidas em `/img/...`).
- `static/` — páginas travadas (ainda não editáveis: sermao-expositivo, cursos, inscricao) e arquivos originais mantidos para links antigos.
- `pages.json` — lista de páginas editáveis e onde cada uma é publicada.
- `build.js` — gera `dist/`. Falha de propósito se faltar algum campo, para nunca publicar página quebrada.
- `admin/index.html` — painel visual (/admin): edita textos clicando na página, troca imagens, links, vídeos e SEO.
- `api/` — funções do Vercel: login, leitura e gravação do conteúdo no GitHub, envio de imagens. Variáveis no Vercel: ADMIN_PASSWORD, SESSION_SECRET, GITHUB_TOKEN, GITHUB_REPO.

## Regras
- Links são editáveis no painel; o painel avisa quando o número de um link de WhatsApp muda.
- Mudança de layout, seção nova ou página nova: alterar o template e regenerar a entrada em `content/` e `.pages.yml`.
- Antes de qualquer mudança de site, seguir o modus operandi do projeto "SITE E PÁGINAS" (sites/00-modus-operandi-sites.md).
- Rodar `node build.js` e conferir antes de enviar ao GitHub.
