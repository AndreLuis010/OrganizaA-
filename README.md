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

## Passo a passo para publicar

### 1. Criar uma conta e um repositório

1. Entre em https://github.com e crie uma conta gratuita (ou faça login).
2. Clique em **+** no canto superior direito e depois em **New repository**.
3. Em **Repository name**, escreva um nome sem espaços, por exemplo `organizaai`.
4. Marque **Public**. No plano gratuito, o GitHub Pages só funciona com repositório público.
5. Não marque "Add a README" (o projeto já tem um). Clique em **Create repository**.

### 2. Enviar os arquivos

**Opção A: pelo navegador (mais simples)**

1. Descompacte o arquivo `organizaai-site.zip` no computador.
2. Na página do repositório recém-criado, clique em **uploading an existing file**.
3. Abra a pasta descompactada e selecione **todo o conteúdo dentro dela** (não a pasta em si). Arraste para a página do GitHub.
4. Confira que a pasta `.github` foi junto. Pastas que começam com ponto ficam ocultas no Windows e no Mac:
   - Windows: no Explorador de Arquivos, abra **Exibir > Mostrar > Itens ocultos**.
   - Mac: no Finder, aperte `Cmd + Shift + .`.
5. Role a página, escreva uma mensagem como "Primeira versão" e clique em **Commit changes**.
6. Depois do envio, abra a pasta `.github/workflows` no GitHub e veja se `pages.yml` está lá. Se não estiver, use **Add file > Create new file**, digite o nome `.github/workflows/pages.yml` e cole o conteúdo do arquivo do projeto.

**Opção B: pelo Git (para quem já usa)**

```bash
cd organizaai-site
git init -b main
git add -A
git commit -m "Primeira versão"
git remote add origin https://github.com/SEU-USUARIO/organizaai.git
git push -u origin main
```

### 3. Ativar o GitHub Pages

1. No repositório, abra **Settings** (Configurações).
2. No menu da esquerda, clique em **Pages**.
3. Em **Build and deployment > Source**, escolha **GitHub Actions**.
4. Abra a aba **Actions** do repositório. O fluxo "Publicar no GitHub Pages" começa sozinho depois do envio dos arquivos. Se não começar, clique nele e depois em **Run workflow**.
5. Espere um a dois minutos até aparecer uma marca verde.

### 4. Pegar o link público

- Em **Settings > Pages**, aparece "Your site is live at ..." com o endereço.
- Ele sempre segue o formato `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`. Por exemplo, usuário `maria-silva` e repositório `organizaai` dão `https://maria-silva.github.io/organizaai/`.
- Copie esse link e envie ao grupo. Qualquer pessoa com o link abre no celular ou no computador, sem conta no GitHub.
- A primeira publicação pode levar alguns minutos para o link funcionar.

## Como atualizar o site

1. Edite os arquivos no GitHub (abra o arquivo e clique no lápis) ou no computador.
2. Salve com **Commit changes** (ou `git push`) na branch `main`.
3. O GitHub publica a nova versão sozinho em um a dois minutos. Acompanhe na aba **Actions**.

Dica para o grupo: antes de mexer em algo grande, crie uma branch (**Branches > New branch**), teste e só então junte na `main`. Só a `main` é publicada.

## Testar no computador antes de enviar

Abra um terminal na pasta do projeto e rode:

```bash
python3 -m http.server 8000
```

Depois acesse http://localhost:8000. Abrir o `index.html` com duplo clique também funciona, mas o ideal é testar por um servidor, como o GitHub Pages faz.

## Antes de publicar: cuidados

- O repositório é público: qualquer pessoa pode ver o código. **Não coloque** senhas reais, chaves, dados de colegas ou documentos pessoais em nenhum arquivo.
- Os arquivos que você anexa dentro do site ficam só no seu navegador. Eles não vão para o GitHub.
- O site carrega as fontes Inter e Manrope do Google Fonts. Isso significa que o navegador de quem acessa faz uma requisição aos servidores do Google.

## Créditos

- [PDF.js](https://github.com/mozilla/pdf.js), da Mozilla, licença Apache-2.0 (arquivos em `vendor/pdfjs/`).
- Fontes Inter e Manrope, via Google Fonts.
