"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="section page">
      <h1>Algo saiu do esperado</h1>
      <p role="alert">Não foi possível carregar esta página.</p>
      <button onClick={reset}>Tentar novamente</button>
    </section>
  );
}
