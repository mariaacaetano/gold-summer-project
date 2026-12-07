import Link from "next/link";
export default function NotFound() {
  return (
    <section className="section page">
      <h1>Página não encontrada</h1>
      <Link className="button" href="/catalogo">
        Explorar catálogo
      </Link>
    </section>
  );
}
