"use client";
import { useEffect, useRef, useState } from "react";
import {
  CATEGORIAS_PROVA, centimetros, digitos, ETAPAS, limparInstagram, mascaraCep, mascaraData, mascaraTelefone, mascaraTempo, MODALIDADES,
  NUMEROS, parceiroVazio, provaVazia, TAMANHOS, TENIS, TEXTO_DADOS, TEXTO_IMAGEM, UFS, type Erros, type ProvaDados,
} from "@/lib/cadastro";
import { Bloco, Campo, Entrada, Lista, Opcoes, simples } from "./campos";
import { chamar, useCadastro } from "./contexto";
import { EnvioArquivos, FotoPerfil } from "./Envio";

export function Voce() {
  const { d, mudar } = useCadastro();
  return (
    <>
      <FotoPerfil />
      <Bloco>
        <Campo campo="nome" rotulo="Nome completo" autoComplete="name" maxLength={120} />
        <Campo campo="apelido" rotulo="Nome de atleta" opcional largura="meia" maxLength={40} dica="Como o time e a transmissão te chamam." />
        <Campo campo="nascimento" rotulo="Nascimento" inputMode="numeric" mascara={mascaraData} placeholder="dd/mm/aaaa" largura="meia" mono />
        <Opcoes
          campo="categoria"
          rotulo="Categoria em que você compete"
          valor={d.categoria}
          aoMudar={(categoria) => mudar({ categoria })}
          opcoes={[{ valor: "feminino", texto: "Feminino" }, { valor: "masculino", texto: "Masculino" }]}
        />
        <Campo campo="email" rotulo="E-mail" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" maxLength={160} />
        <Campo campo="telefone" rotulo="WhatsApp" type="tel" inputMode="tel" autoComplete="tel-national" mascara={mascaraTelefone} largura="meia" mono placeholder="(11) 90000-0000" />
        <Campo campo="instagram" rotulo="Instagram" prefixo="@" autoCapitalize="none" mascara={limparInstagram} largura="meia" />
      </Bloco>
    </>
  );
}

export function Endereco() {
  const { convite, d, mudar } = useCadastro();
  const [aviso, setAviso] = useState("");
  const ultimo = useRef(digitos(d.cep));
  const cep = digitos(d.cep);
  useEffect(() => {
    if (cep.length !== 8 || cep === ultimo.current) return;
    ultimo.current = cep;
    let vale = true;
    setAviso("Buscando o endereço.");
    chamar<{ rua: string; bairro: string; cidade: string; uf: string }>(convite, `/api/cep/${cep}`)
      .then((achado) => {
        if (!vale) return;
        // CEP de cidade pequena não traz rua nem bairro: nesse caso a pessoa completa.
        mudar(achado);
        setAviso(achado.rua ? "Endereço preenchido. Falta o número." : "Este CEP vale para a cidade toda. Complete a rua e o bairro.");
        document.querySelector<HTMLElement>(`[data-campo="${achado.rua ? "numero" : "rua"}"]`)?.focus();
      })
      .catch((e: Error) => vale && setAviso(e.message));
    return () => {
      vale = false;
    };
  }, [cep, convite, mudar]);
  return (
    <>
      <Bloco>
        <Campo campo="cep" rotulo="CEP" inputMode="numeric" autoComplete="postal-code" mascara={mascaraCep} mono largura="meia" placeholder="00000-000" aviso={aviso} dica="O resto do endereço aparece sozinho." />
        <Campo campo="rua" rotulo="Rua" autoComplete="address-line1" maxLength={160} />
        <Campo campo="numero" rotulo="Número" maxLength={20} largura="terco" mono />
        <Campo campo="complemento" rotulo="Complemento" opcional maxLength={80} largura="dois-tercos" placeholder="Apto, bloco, casa" />
        <Campo campo="bairro" rotulo="Bairro" maxLength={80} />
        <Campo campo="cidade" rotulo="Cidade" maxLength={80} largura="dois-tercos" />
        <Campo campo="uf" rotulo="Estado" opcoes={UFS} largura="terco" />
      </Bloco>
      <Bloco titulo="Contato de emergência" texto="Quem a equipe chama em dia de prova ou viagem.">
        <Campo campo="emergenciaNome" rotulo="Nome" opcional maxLength={120} />
        <Campo campo="emergenciaTelefone" rotulo="Telefone" opcional type="tel" inputMode="tel" mascara={mascaraTelefone} mono largura="meia" />
        <Campo campo="emergenciaRelacao" rotulo="Quem é para você" opcional maxLength={40} largura="meia" placeholder="Mãe, namorado, irmã" />
      </Bloco>
    </>
  );
}

export function Medidas() {
  const { d, mudar } = useCadastro();
  const numero = (max: number) => (v: string) => v.replace(/[^\d,.]/g, "").slice(0, max);
  return (
    <>
      <Bloco>
        <Entrada
          campo="altura" rotulo="Altura" sufixo="cm" inputMode="decimal" mono largura="meia" placeholder="178"
          valor={d.altura} mascara={numero(4)}
          // Quem digita 1,78 vê 178.
          aoMudar={(v) => mudar({ altura: /^[12][,.]\d{2}$/.test(v) ? String(centimetros(v)) : v })}
        />
        <Campo campo="peso" rotulo="Peso" sufixo="kg" inputMode="decimal" mono largura="meia" placeholder="78,5" mascara={numero(5)} />
      </Bloco>
      <Bloco titulo="Uniforme" texto="Marque o que você usa hoje para competir.">
        <Opcoes
          campo="camisetaCorte" rotulo="Corte" valor={d.camisetaCorte} aoMudar={(camisetaCorte) => mudar({ camisetaCorte })}
          opcoes={[{ valor: "feminino", texto: "Feminino" }, { valor: "masculino", texto: "Masculino" }]}
        />
        <Opcoes campo="camiseta" rotulo="Camiseta" valor={d.camiseta} aoMudar={(camiseta) => mudar({ camiseta })} opcoes={simples(TAMANHOS)} />
        <Opcoes campo="short" rotulo="Short" valor={d.short} aoMudar={(short) => mudar({ short })} opcoes={simples(TAMANHOS)} />
        <Opcoes campo="tenis" rotulo="Tênis" dica="Numeração brasileira do tênis de prova." valor={d.tenis} aoMudar={(tenis) => mudar({ tenis })} opcoes={simples(TENIS)} />
      </Bloco>
    </>
  );
}

export function Historia() {
  const { d, mudar } = useCadastro();
  return (
    <>
      <Bloco>
        <Campo campo="bioCurta" rotulo="Você em uma frase" linhas={2} maxLength={280} placeholder="Treino às 6h, depois escola das crianças." dica={`${d.bioCurta.length} de 280. Fato conta mais que adjetivo.`} />
        <Campo campo="bio" rotulo="Sua história" opcional linhas={7} maxLength={4000} dica="De onde você veio, como chegou ao HYROX, quem está com você na rotina." />
        <Campo campo="titulos" rotulo="Títulos e recordes" opcional linhas={4} maxLength={2000} placeholder={"Um por linha, com prova e ano"} dica="Só o que dá para conferir em resultado oficial." />
      </Bloco>
      <Bloco titulo="Rotina">
        <Campo campo="profissao" rotulo="Profissão" opcional maxLength={80} largura="meia" />
        <Campo campo="esporteOrigem" rotulo="Esporte de origem" opcional maxLength={80} largura="meia" placeholder="Corrida, CrossFit, judô" />
        <Campo campo="hyroxDesde" rotulo="No HYROX desde" opcional inputMode="numeric" mono largura="meia" placeholder="2023" mascara={(v) => digitos(v).slice(0, 4)} />
        <Campo campo="treinosSemana" rotulo="Treinos por semana" opcional inputMode="numeric" mono largura="meia" placeholder="9" mascara={(v) => digitos(v).slice(0, 2)} />
        <Campo campo="localTreino" rotulo="Onde você treina" opcional maxLength={120} largura="meia" />
        <Campo campo="treinador" rotulo="Quem te treina" opcional maxLength={80} largura="meia" />
        <Opcoes
          campo="temEstrutura" rotulo="Você tem box, academia ou assessoria?" opcional valor={d.temEstrutura}
          aoMudar={(temEstrutura) => mudar({ temEstrutura })}
          opcoes={[{ valor: "sim", texto: "Sim" }, { valor: "nao", texto: "Não" }]}
        />
        {d.temEstrutura === "sim" && (
          <>
            <Campo campo="estruturaNome" rotulo="Nome do lugar" opcional maxLength={120} largura="meia" />
            <Campo campo="estruturaCidade" rotulo="Cidade" opcional maxLength={80} largura="meia" />
          </>
        )}
      </Bloco>
    </>
  );
}

function CamposProva({ p, i, lista, mudar }: { p: ProvaDados; i: number; lista: "provas" | "alvos"; mudar: (x: Partial<ProvaDados>) => void }) {
  const c = (nome: string) => `${lista}.${i}.${nome}`;
  const dupla = /Dupla|Relay/.test(p.categoria);
  return (
    <>
      <Entrada campo={c("evento")} rotulo="Prova" valor={p.evento} aoMudar={(evento) => mudar({ evento })} maxLength={120} placeholder="HYROX São Paulo" />
      <Entrada campo={c("modalidade")} rotulo="Modalidade" valor={p.modalidade} aoMudar={(modalidade) => mudar({ modalidade })} opcoes={MODALIDADES} largura="meia" />
      <Entrada campo={c("categoria")} rotulo="Formato" valor={p.categoria} aoMudar={(categoria) => mudar({ categoria })} opcoes={CATEGORIAS_PROVA} largura="meia" />
      <Entrada campo={c("data")} rotulo="Data" inputMode="numeric" mascara={mascaraData} placeholder="dd/mm/aaaa" mono valor={p.data} aoMudar={(data) => mudar({ data })} largura="meia" />
      <Entrada campo={c("cidade")} rotulo="Cidade" valor={p.cidade} aoMudar={(cidade) => mudar({ cidade })} maxLength={80} largura="meia" />
      {dupla && <Entrada campo={c("parceiro")} rotulo="Com quem" valor={p.parceiro} aoMudar={(parceiro) => mudar({ parceiro })} maxLength={80} />}
      {lista === "provas" && (
        <>
          <Entrada campo={c("tempo")} rotulo="Tempo" mono inputMode="numeric" mascara={mascaraTempo} valor={p.tempo} aoMudar={(tempo) => mudar({ tempo })} placeholder="1:05:30" largura="terco" />
          <Entrada campo={c("posicaoGeral")} rotulo="Posição geral" mono inputMode="numeric" mascara={(v) => digitos(v).slice(0, 5)} valor={p.posicaoGeral} aoMudar={(posicaoGeral) => mudar({ posicaoGeral })} largura="terco" />
          <Entrada campo={c("posicaoIdade")} rotulo="Na faixa etária" mono inputMode="numeric" mascara={(v) => digitos(v).slice(0, 5)} valor={p.posicaoIdade} aoMudar={(posicaoIdade) => mudar({ posicaoIdade })} largura="terco" />
          <Entrada campo={c("link")} rotulo="Link do resultado" opcional type="url" inputMode="url" autoCapitalize="none" valor={p.link} aoMudar={(link) => mudar({ link })} dica="Com o link, o resultado pode entrar em peça oficial." />
        </>
      )}
    </>
  );
}

export function Provas() {
  const { d, mudar } = useCadastro();
  return (
    <>
      <Bloco titulo="Provas que você já fez" texto="Comece pelas mais importantes. Vale HYROX, corrida e o que mais contar.">
        <Lista itens={d.provas} aoMudar={(provas) => mudar({ provas })} novo={provaVazia} limite={40} nome="Prova" acrescentar="Adicionar prova">
          {(p, i, m) => <CamposProva p={p} i={i} lista="provas" mudar={m} />}
        </Lista>
      </Bloco>
      <Bloco titulo="Calendário 2027" texto="Provas em que você já está inscrito ou quer estar.">
        <Lista itens={d.alvos} aoMudar={(alvos) => mudar({ alvos })} novo={provaVazia} limite={20} nome="Próxima" acrescentar="Adicionar prova de 2027">
          {(p, i, m) => <CamposProva p={p} i={i} lista="alvos" mudar={m} />}
        </Lista>
      </Bloco>
    </>
  );
}

export function Numeros() {
  const { d, mudar } = useCadastro();
  return (
    <>
      {NUMEROS.map((g) => (
        <Bloco key={g.titulo} titulo={g.titulo} texto={g.dica}>
          <div className="telemetria">
            {g.itens.map((n) => (
              <Entrada
                key={n.chave}
                campo={`numeros.${n.chave}`}
                rotulo={n.detalhe ? `${n.rotulo}, ${n.detalhe}` : n.rotulo}
                mono
                inputMode={n.unidade === "tempo" ? "numeric" : "decimal"}
                placeholder={n.unidade === "tempo" ? "00:00" : "0"}
                sufixo={n.unidade === "kg" ? "kg" : undefined}
                valor={d.numeros[n.chave] ?? ""}
                mascara={n.unidade === "tempo" ? mascaraTempo : (v) => v.replace(/[^\d,.]/g, "").slice(0, 5)}
                aoMudar={(v) => mudar((atual) => ({ numeros: { ...atual.numeros, [n.chave]: v } }))}
              />
            ))}
          </div>
        </Bloco>
      ))}
    </>
  );
}

export function Conteudo() {
  const { d, mudar } = useCadastro();
  return (
    <>
      <Bloco titulo="Fotos e vídeos" texto="Mande o arquivo original. Print e vídeo baixado do WhatsApp perdem qualidade.">
        <EnvioArquivos categoria="foto" titulo="Mais fotos" texto="Treino, prova, pódio, bastidor, família." />
        <EnvioArquivos categoria="video" titulo="Vídeos" texto="Na vertical, sem legenda e sem música, se tiver." />
        <EnvioArquivos categoria="outro" titulo="Outros arquivos" texto="Mídia kit, certificado, logo do seu box." />
        <div className="campo">
          <Lista
            itens={d.links.map((url) => ({ url }))}
            aoMudar={(l) => mudar({ links: l.map((x) => x.url) })}
            novo={() => ({ url: "" })} limite={20} nome="Link" acrescentar="Adicionar link de conteúdo"
          >
            {(l, i, m) => (
              <Entrada campo={`links.${i}`} rotulo="Drive, reportagem, post" type="url" inputMode="url" autoCapitalize="none" valor={l.url} aoMudar={(url) => m({ url })} maxLength={500} />
            )}
          </Lista>
        </div>
      </Bloco>
      <Bloco titulo="Redes">
        <Campo campo="strava" rotulo="Strava" opcional type="url" inputMode="url" autoCapitalize="none" largura="meia" placeholder="strava.com/athletes/..." />
        <Campo campo="tiktok" rotulo="TikTok" opcional autoCapitalize="none" largura="meia" placeholder="@" />
        <Campo campo="youtube" rotulo="YouTube" opcional type="url" inputMode="url" autoCapitalize="none" largura="meia" placeholder="youtube.com/@..." />
        <Campo campo="site" rotulo="Site ou outro link" opcional type="url" inputMode="url" autoCapitalize="none" largura="meia" />
      </Bloco>
      <Bloco titulo="Marcas que já estão com você" texto="Patrocínio, apoio ou permuta. Evita conflito quando o time fechar com uma marca.">
        <Lista itens={d.parceiros} aoMudar={(parceiros) => mudar({ parceiros })} novo={parceiroVazio} limite={20} nome="Marca" acrescentar="Adicionar marca">
          {(p, i, m) => (
            <>
              <Entrada campo={`parceiros.${i}.marca`} rotulo="Marca" valor={p.marca} aoMudar={(marca) => m({ marca })} maxLength={80} largura="meia" />
              <Entrada campo={`parceiros.${i}.segmento`} rotulo="O que ela faz" opcional valor={p.segmento} aoMudar={(segmento) => m({ segmento })} maxLength={80} largura="meia" placeholder="Suplemento, tênis, roupa" />
              <Entrada campo={`parceiros.${i}.vigencia`} rotulo="Até quando" opcional valor={p.vigencia} aoMudar={(vigencia) => m({ vigencia })} maxLength={60} largura="meia" placeholder="Dezembro de 2027" />
              <Entrada
                campo={`parceiros.${i}.exclusivo`} rotulo="Pede exclusividade?" opcional largura="meia" valor={p.exclusivo} aoMudar={(exclusivo) => m({ exclusivo })}
                opcoes={[{ valor: "sim", texto: "Sim" }, { valor: "nao", texto: "Não" }, { valor: "nao_sei", texto: "Não sei" }]}
              />
            </>
          )}
        </Lista>
      </Bloco>
    </>
  );
}

export function Fechar({ pendencias, feitas, ir }: { pendencias: Erros[]; feitas: boolean[]; ir: (etapa: number, campo?: string) => void }) {
  const { d, mudar, erros, tocar, equipe } = useCadastro();
  return (
    <>
      <ol className="resumo">
        {ETAPAS.slice(0, 7).map((e, i) => {
          const falta = Object.keys(pendencias[i]);
          return (
            <li key={e.chave}>
              <span className="mono">{String(i + 1).padStart(2, "0")}</span>
              <span className="resumo-nome">{e.titulo}</span>
              <span className={falta.length ? "erro" : "dica"}>
                {falta.length ? (falta.length === 1 ? "1 campo para conferir" : `${falta.length} campos para conferir`) : feitas[i] ? "Completa" : "Vazia, opcional"}
              </span>
              <button type="button" className="texto-botao" onClick={() => ir(i, falta[0])}>
                {falta.length ? "Conferir" : "Editar"}<span className="so-leitor"> {e.titulo}</span>
              </button>
            </li>
          );
        })}
      </ol>
      {equipe ? (
        <Bloco titulo="Autorizações" texto="Só o atleta pode marcar estas respostas.">
          <ul className="termo">
            <li>Uso de imagem: <strong>{{ sim: "autorizou", nao: "não autorizou" }[d.autorizaImagem] ?? "ainda não respondeu"}</strong></li>
            <li>Dados do cadastro: <strong>{d.autorizaDados ? "autorizou" : "ainda não autorizou"}</strong></li>
          </ul>
        </Bloco>
      ) : (
      <Bloco titulo="Autorizações">
        <div className="campo termo">
          <p>{TEXTO_IMAGEM}</p>
          <Opcoes
            campo="autorizaImagem" rotulo="Uso de imagem" valor={d.autorizaImagem} aoMudar={(autorizaImagem) => mudar({ autorizaImagem })}
            opcoes={[{ valor: "sim", texto: "Autorizo" }, { valor: "nao", texto: "Não autorizo agora" }]}
          />
        </div>
        <div className="campo termo">
          <label className="aceite" data-erro={erros.autorizaDados ? true : undefined}>
            <input
              type="checkbox" data-campo="autorizaDados" checked={d.autorizaDados}
              onChange={(e) => {
                mudar({ autorizaDados: e.target.checked });
                tocar("autorizaDados");
              }}
            />
            <span>{TEXTO_DADOS}</span>
          </label>
          {erros.autorizaDados && <p className="erro">{erros.autorizaDados}</p>}
        </div>
      </Bloco>
      )}
    </>
  );
}
