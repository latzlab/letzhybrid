# LETZ Hybrid Club · Cadastro do time

Cada atleta recebe um link pessoal, preenche o cadastro em 8 etapas e a equipe acompanha tudo em um painel. É a base de dados que depois alimenta a área de perfil do atleta.

## O que tem
- **Cadastro** (`/a/<link pessoal>`): contato e foto, endereço pelo CEP, medidas e uniforme, história, provas, números, fotos e vídeos, autorizações. Salva sozinho e pode ser editado depois do envio.
- **Capa** (`/`): é o endereço para mandar no grupo. No primeiro acesso, o atleta digita o token do time e acha o próprio nome, ou cria um cadastro do zero. Depois, entra com e-mail ou WhatsApp e senha.
- **Apresentação**: quatro telas interativas antes do formulário. Na última, o atleta cria a senha.
- **Perfil** (`/perfil`): a página do atleta, com foto, tempos, estações, história, provas, contagem para a próxima prova, galeria, redes e dados pessoais. Cada seção leva à etapa que a edita. Só abre para quem entrou (cookie `lhc_atleta`, 30 dias); o endereço não carrega o código do link pessoal, então mostrar a página não dá acesso à edição.
- **Painel** (`/painel`, com senha): menu lateral (gaveta no celular, recolhível no computador), busca de atleta em todas as páginas (nome, e-mail, telefone, Instagram, cidade; tecla `/`) e atualização sozinha a cada 20 segundos.
  - **Visão geral** (`/painel`): números do time, o que espera uma ação da equipe, etapas completas, últimas mudanças e próximas provas.
  - **Atletas** (`/painel/atletas`): em que etapa cada um está e o que falta, com filtros, WhatsApp com mensagem pronta e planilha para Excel.
  - **Perfis** (`/painel/perfis`): o perfil de cada atleta visto pela equipe (`/revisar/<id>/perfil`) e quem autorizou o uso de imagem.
  - **Acessos** (`/painel/acessos`): como cada um entra, trocar o link, zerar a senha e pausar.
  - **Provas** e **Uniformes**: calendário, resultados e melhores marcas do time; quantidade por tamanho e quem ainda não informou.
- **Ficha** (`/painel/<id>`): andamento das 8 etapas, todos os dados, revisar, pausar, ativar, trocar o link e excluir. Pausar bloqueia o acesso e não apaga nada. Excluir apaga respostas e arquivos de vez e pede o nome digitado.
- **Edição pela equipe** (`/revisar/<id>`): o mesmo formulário do atleta. Só os campos mudados são gravados, então atleta e equipe podem mexer ao mesmo tempo. A equipe não marca autorizações nem envia pelo atleta.
- **Banco** (`db/`): `atletas`, `provas`, `recordes`, `parceiros`, `arquivos` e `consentimentos`.

Feito com Next.js, GSAP, Supabase (Postgres e arquivos) e Vercel.

## Rodar no computador
1. `npm install`
2. Entrar na conta certa com `supabase login` e rodar `node scripts/supabase.mjs teste <ref do projeto> .env.supabase-teste`. Ele cria o esquema, o usuário do banco e o bucket privado de teste.
3. Copiar `.env.example` para `.env.local` e preencher com o que o passo 2 gerou.
4. `npm run banco` cria as tabelas.
5. `npm run dev` abre em http://localhost:3295

Para criar vários convites de uma vez, montar `dados/elenco.json` com `[{ "nome": "...", "whatsapp": "5511..." }]` e rodar `npm run elenco`.

## Testar
`npm run testar` roda o fluxo inteiro em Chrome e Safari de celular. Cria atletas fictícios e apaga no fim. Usar só em banco de teste.

## Publicar
- Cadastrar no servidor todas as variáveis do `.env.example`, com `BANCO_AMBIENTE=producao` e o endereço final em `NEXT_PUBLIC_SITE_URL`.
- Produção e teste ficam separados: `letz_hybrid` e `letz_hybrid_teste`, cada um com esquema, usuário e bucket próprios. `node scripts/supabase.mjs producao <ref> <arquivo>` prepara a produção.
- Os esquemas ficam fora da API pública do Supabase. Só o servidor do site acessa os dados.
- O limite de 50 MB por arquivo é do plano do Supabase. Se o plano mudar, ajustar `lib/limites.mjs` e o limite do bucket.
- `LINK_SEGREDO` não pode mudar depois que os links forem enviados.

## Cuidado com os dados
- O token abre só os cadastros que ainda não têm senha. Criar ou trocar a senha muda o link pessoal e derruba o antigo.
- Quem esquece a senha recebe o link pessoal pelo painel, que abre sem senha, e cria outra. Por isso o link nunca deve ir para grupo.
- As senhas ficam no banco só como resumo (scrypt).

Este repositório guarda só código. Nomes, telefones, fotos, planilhas e senhas ficam no banco, no bucket e em arquivos que o Git ignora (`.env.local` e `dados/`). Nunca subir nada disso.
