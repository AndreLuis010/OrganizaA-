# OrganizaAí

Plataforma web para estudantes organizarem **formações, disciplinas e materiais de estudo** em um só lugar. Projeto acadêmico de Engenharia de Produção (Gestão da Qualidade, metodologia DMAIC).

O estudante cria a conta, cadastra a formação e as disciplinas, guarda materiais (PDF, slides, anotações, exercícios, imagens, links), anexa arquivos, busca tudo em segundos e acompanha o progresso. Há também resumos, flashcards e questões de revisão, criados manualmente.

## Como funciona

| Camada | Tecnologia |
| --- | --- |
| Front-end | HTML + CSS + JavaScript puro (sem build), publicado no GitHub Pages |
| Banco de dados | Supabase Postgres, com RLS em todas as tabelas |
| Autenticação | Supabase Auth (e-mail + senha, confirmação por e-mail, recuperação de senha) |
| Arquivos | Supabase Storage, bucket privado `materials` (25 MB por arquivo) |
| Login por usuário | Edge Function `auth-helper` (também exclui a conta e checa nome de usuário livre) |
| Visualizador de PDF | PDF.js (Mozilla), em `vendor/pdfjs/` |

Cada usuário só enxerga as próprias linhas e os próprios arquivos: as políticas de RLS comparam `user_id` com `auth.uid()`, e as chaves estrangeiras são compostas `(id, user_id)`, então nem apontando para o id de outra pessoa é possível cruzar dados.

### O que funciona de verdade

- Cadastro com confirmação por e-mail, login por **e-mail ou nome de usuário**, recuperação de senha, troca de senha.
- Formações, disciplinas (por período/semestre), materiais, resumos, flashcards e questões: criar, editar, excluir, salvos na nuvem e iguais em qualquer aparelho.
- Upload e visualização de PDFs e imagens; download dos demais tipos.
- Busca por título, disciplina, formação, descrição e tipo, com filtros.
- Marcar material como estudado, progresso por disciplina e lembretes de revisão.
- LGPD: política de privacidade, termos, aceite no cadastro, **exportar meus dados** (JSON) e **excluir minha conta** (apaga dados e arquivos).
- Modo demonstração (botão "Explorar com dados de exemplo"): dados fictícios só na memória, sem cadastro e sem gravar nada.

### O que não existe

- Flashcards e questões **não** são gerados por IA: o estudante escreve tudo.
- Não há compartilhamento entre usuários nem login social.

## Configuração (uma vez só)

O banco, as políticas, o bucket e a Edge Function já estão no projeto Supabase `OrganizaAi.`. Faltam três ajustes no painel do Supabase que não dá para fazer por código:

1. **Authentication → URL Configuration**
   - *Site URL*: o endereço final do site, por exemplo `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.
   - *Redirect URLs*: o mesmo endereço (e `http://localhost:8765/**` se for testar localmente).
   Sem isso, o link do e-mail de confirmação e o de recuperação de senha apontam para o lugar errado.
2. **Authentication → SMTP Settings**: configure um SMTP próprio (Resend, Brevo, Amazon SES, etc.). O envio padrão do Supabase é limitado a poucos e-mails por hora, o que trava o cadastro de uma turma inteira.
3. **Authentication → Sign In / Providers → Email → Password security**: ative a proteção contra senhas vazadas (disponível em planos pagos) e, se quiser, aumente o tamanho mínimo da senha.

Preencha também `contact` em `js/config.js` com um e-mail de contato do responsável, que aparece na Política de privacidade.

> A chave `sb_publishable_...` em `js/config.js` é pública por projeto: foi feita para ficar no navegador. Quem protege os dados é o RLS. **Nunca** coloque a chave `service_role` / `sb_secret_...` neste repositório.

## Rodar localmente

```bash
python3 -m http.server 8765
# abra http://localhost:8765
```

## Publicar

O workflow `.github/workflows/pages.yml` publica no GitHub Pages a cada push na `main`. Em **Settings → Pages**, escolha **Source: GitHub Actions**.

## Estrutura

```
index.html                       página principal (com Content-Security-Policy)
404.html                         página de endereço não encontrado
css/styles.css                   visual (cores, layout, responsividade, modo escuro)
js/config.js                     URL e chave pública do Supabase
js/app.js                        toda a lógica da interface e a ligação com o Supabase
vendor/supabase/                 supabase-js 2.119.0 (MIT)
vendor/pdfjs/                    PDF.js 3.11.174 (Apache-2.0)
supabase/migrations/             esquema, RLS, bucket e políticas de Storage
supabase/functions/auth-helper/  Edge Function (login por usuário, exclusão de conta)
.github/workflows/pages.yml      publicação automática
```

## Segurança, em resumo

- RLS ativo em todas as tabelas; `anon` não tem acesso a nenhuma tabela.
- Bucket privado com política por pasta (`<id do usuário>/...`) e tipos de arquivo restritos.
- Nenhum `SECURITY DEFINER` exposto na API; a função do gatilho de cadastro fica no schema privado.
- A Edge Function responde igual para "usuário não existe" e "senha errada" (sem enumeração de contas).
- CSP restritiva no `index.html`; todo texto do usuário é escapado antes de ir para a tela.
- Resultado do verificador de segurança do Supabase: apenas o aviso de senhas vazadas (item 3 acima).

## Créditos

- [Supabase](https://supabase.com) (supabase-js, MIT).
- [PDF.js](https://github.com/mozilla/pdf.js), da Mozilla (Apache-2.0).
- Fontes Inter e Manrope, via Google Fonts.
