export function App() {
  return (
    <main className="data-studio-app shell" aria-labelledby="page-title">
      <p className="eyebrow">Grafana app</p>
      <h1 id="page-title">Grafana Data Studio</h1>
      <p className="description">Development shell</p>
      <section className="status" aria-label="Scaffold status">
        <span className="status-indicator" aria-hidden="true" />
        <span>Platform scaffold is ready for development</span>
      </section>
      <p className="notice">
        Protected routes are disabled until identity and authorization gates
        pass.
      </p>
    </main>
  );
}
