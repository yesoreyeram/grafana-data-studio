import { useState } from "react";

const steps = [
  "Connect",
  "Discover",
  "Inspect",
  "Preview",
  "Publish",
  "Consume",
  "Execution inspector",
] as const;

const fixture = {
  connection: "Example orders API",
  resource: "Orders",
  fields: ["id", "status"],
  rows: [{ id: "order-001", status: "complete" }],
};

export function nextStep(current: number): number {
  return (current + 1) % steps.length;
}

export function previousStep(current: number): number {
  return Math.max(0, current - 1);
}

export function App() {
  const [step, setStep] = useState(0);

  return (
    <main className="data-studio-app shell" aria-labelledby="page-title">
      <p className="eyebrow">Grafana app · Fixture mode</p>
      <h1 id="page-title">Grafana Data Studio</h1>
      <p className="notice">
        Simulation only. Protected routes are disabled. No network requests,
        credentials or real publication are involved.
      </p>
      <p role="status">
        Step {step + 1} of {steps.length}: {steps[step]}
      </p>
      <section aria-labelledby="workflow-title">
        <h2 id="workflow-title">{steps[step]}</h2>
        {step === 0 && <p>Connect to {fixture.connection} (synthetic).</p>}
        {step === 1 && <p>Discovered resource: {fixture.resource}</p>}
        {step === 2 && <p>Fields: {fixture.fields.join(", ")}</p>}
        {step === 3 && (
          <table>
            <caption>Simulated preview rows</caption>
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {fixture.rows.map((row) => (
                <tr key={row.id}>
                  <td>{row.id}</td>
                  <td>{row.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {step === 4 && <p>Simulate publishing a read-only capability.</p>}
        {step === 5 && <p>Simulated consumer: Studio preview.</p>}
        {step === 6 && <p>Simulated execution: one fixture row returned.</p>}
      </section>
      <p>Management and execution permissions are not granted by this demo.</p>
      <div>
        <button
          type="button"
          disabled={step === 0}
          onClick={() => setStep(previousStep)}
        >
          Back
        </button>
        <button
          type="button"
          onClick={() => setStep(nextStep)}
        >
          {step === steps.length - 1 ? "Restart demo" : "Next"}
        </button>
      </div>
    </main>
  );
}
