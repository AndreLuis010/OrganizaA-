# OrganizaAí

Protótipo de plataforma web para estudantes organizarem **formações, disciplinas e materiais de estudo**. Projeto acadêmico de Engenharia de Produção (Gestão da Qualidade, DMAIC). Esta é uma **versão de demonstração**.

Depois de publicado, o site fica em:

```
https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/
```

## Importante: como os dados são guardados

O OrganizaAí **não tem servidor nem banco de dados**. Tudo funciona dentro do navegador de quem acessa:

- Contas, formações, disciplinas, materiais, resumos, flashcards e questões ficam no `localStorage` do navegador.
- Arquivos anexados (PDFs e imagens) ficam no `IndexedDB` do navegador, não em nuvem.
- Cada pessoa, em cada navegador e aparelho, tem os próprios dados. **Uma conta criada no celular não existe no computador**, e ninguém vê os dados dos outros.
- Limpar os dados do site apaga tudo. Não existe recuperação de senha.
- A senha é guardada como hash (PBKDF2) só para demonstrar o fluxo de login. Isso **não** é uma autenticação segura de produção. Não use uma senha real.

Para uma plataforma de uso real seriam necessários back-end, banco de dados, autenticação de servidor e armazenamento de arquivos na nuvem.

## Conta de demonstração

Na tela inicial, o botão "Abrir conta de demonstração" cria uma conta com dados fictícios em duas formações. Usuário `estudante.demo` e senha `Demo@1234`. Essa senha é fictícia e pública de propósito. Ela vale só no navegador de quem a usa.

## Estrutura dos arquivos

```
index.html                       página principal
404.html                         página de endereço não encontrado
favicon.svg                      ícone do site
css/styles.css                   todo o visual (cores, layout, responsividade)
js/app.js                        toda a lógica (cadastro, login, formações, disciplinas, materiais...)
vendor/pdfjs/                    PDF.js (Mozilla, Apache-2.0), para visualizar PDFs dentro do site
.github/workflows/pages.yml      publicação automática no GitHub Pages
.nojekyll                        faz o GitHub Pages servir os arquivos como estão
.gitignore                       evita enviar arquivos de sistema e segredos
```

Para mudar o visual, edite `css/styles.css`. Para mudar o comportamento, edite `js/app.js`. Não é preciso reconstruir nada: salvou, enviou, o site é atualizado.

## Créditos

- [PDF.js](https://github.com/mozilla/pdf.js), da Mozilla, licença Apache-2.0 (arquivos em `vendor/pdfjs/`).
- Fontes Inter e Manrope, via Google Fonts.
