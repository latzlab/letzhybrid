import Link from "next/link";

/** Filtro simples de uma página, guardado no endereço em `?ver=`. */
export function Abas({ base, atual, opcoes }: { base: string; atual: string; opcoes: (readonly [string, string, number])[] }) {
  return (
    <nav className="situacoes" aria-label="Filtrar">
      {opcoes.map(([v, nome, n]) => (
        <Link key={v} href={v ? `${base}?ver=${v}` : base} aria-current={atual === v ? "page" : undefined} scroll={false}>{nome} <span className="mono">{n}</span></Link>
      ))}
    </nav>
  );
}
