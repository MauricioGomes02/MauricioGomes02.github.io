# Portfólio de engenharia

Site estático do perfil [MauricioGomes02](https://github.com/MauricioGomes02). O navegador carrega um catálogo JSON gerado no build e executa a pesquisa e os filtros localmente.

## Executar localmente

Com Node.js 22 ou posterior e acesso à API pública do GitHub, execute:

```sh
npm ci
npm run build
python -m http.server 4173 --directory dist
```

Abra [a prévia local](http://localhost:4173). O build grava os arquivos servidos em `dist/`. Um token é opcional para a geração local. Quando necessário, exporte `GITHUB_TOKEN` no ambiente do processo.

## Incluir um projeto

1. Prepare um `lab.yaml` na raiz do repositório usando o [template](https://github.com/MauricioGomes02/engineering-lab-template) ou o [contrato de metadados](data/project.schema.json). Consulte os valores em [taxonomia](data/taxonomy.json).
2. No GitHub, adicione o tópico `engineering-portfolio` ao repositório público. Use outros Topics para descoberta no GitHub quando forem úteis.
3. Aguarde a execução agendada ou rode **Publicar portfólio** na aba **Actions**.

### Origem dos dados

| Informação | Origem |
| --- | --- |
| Visibilidade, arquivamento, link do código, linguagem principal, Topics e link do README | API do GitHub |
| Inclusão de novos projetos | Tópico `engineering-portfolio` em um repositório público da conta, com `lab.yaml` válido |
| Título, problema, áreas, conceitos, tecnologias, maturidade e destaque | `lab.yaml` do projeto |
| Metadados iniciais dos repositórios existentes | [data/curated.json](data/curated.json), usado enquanto o projeto não possui `lab.yaml` |
| Nomes e lista de áreas, tipos e maturidades | [data/taxonomy.json](data/taxonomy.json) |

Use `languages` no YAML para substituir a linguagem principal por uma lista curada. O GitHub determina se o projeto está arquivado. Remova a entrada em `curated.json` depois de migrar um projeto existente e confirmar o tópico. Para retirar um projeto público do catálogo, remova sua entrada curada e o tópico de inclusão, conforme aplicável.

A geração consulta a lista paginada de repositórios públicos do perfil e só busca detalhes dos elegíveis. Se a API falhar ou um YAML aceito para publicação for inválido, a execução falha antes do deploy e o GitHub Pages continua servindo o último artefato. O token é usado apenas pelo gerador.

## Publicação

O repositório de usuário deve se chamar `MauricioGomes02.github.io`. Configure **Settings → Pages → Source → GitHub Actions**. O [workflow](.github/workflows/pages.yml) publica após push na `main`, roda diariamente e aceita execução manual. [Configuração da origem no GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
