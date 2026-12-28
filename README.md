# LETZ Hybrid Club · Cadastro do time

Cada atleta recebe um link pessoal, preenche o cadastro em 8 etapas e a equipe acompanha tudo em um painel. É a base de dados que depois alimenta a área de perfil do atleta.

## O que tem
- **Cadastro** (`/a/<link pessoal>`): contato e foto, endereço pelo CEP, medidas e uniforme, história, provas, números, fotos e vídeos, autorizações. Salva sozinho e pode ser editado depois do envio.
- **Painel** (`/painel`, com senha): situação de cada atleta, copiar o link, mandar pelo WhatsApp, trocar o link, ficha completa e planilha para Excel.
- **Banco** (`db/`): `atletas`, `provas`, `recordes`, `parceiros`, `arquivos` e `consentimentos`.

Feito com Next.js, Neon (Postgres) e qualquer bucket compatível com S3.

## Rodar no computador
1. `npm install`
2. Copiar `.env.example` para `.env.local` e preencher. Sem as variáveis `S3_*`, os arquivos ficam em `dados/arquivos`.
3. `npm run banco` cria as tabelas.
4. `npm run dev` abre em http://localhost:3295

Para criar vários convites de uma vez, montar `dados/elenco.json` com `[{ "nome": "...", "whatsapp": "5511..." }]` e rodar `npm run elenco`.

## Testar
`npm run testar` roda o fluxo inteiro em Chrome e Safari de celular. Cria atletas fictícios e apaga no fim. Usar só em banco de teste.

## Publicar
- Cadastrar no servidor todas as variáveis do `.env.example`, com `BANCO_AMBIENTE=producao` e o endereço final em `NEXT_PUBLIC_SITE_URL`.
- O bucket precisa ser **privado** e aceitar `PUT` e `GET` do endereço do site (CORS), com o cabeçalho `content-type`.
- `LINK_SEGREDO` não pode mudar depois que os links forem enviados.

## Cuidado com os dados
Este repositório guarda só código. Nomes, telefones, fotos, planilhas e senhas ficam no banco, no bucket e em arquivos que o Git ignora (`.env.local` e `dados/`). Nunca subir nada disso.
