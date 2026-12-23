/* Sections shared by the Services and For Employers pages. Wording from the client's master plan. */
const PROCESS = ["Requirement analysis", "Strategic talent sourcing", "Candidate screening", "Candidate presentation", "Interview coordination", "Selection and onboarding", "Relationship management"];

const WHY = ["Multi-industry focus", "Industry-focused sourcing", "Quality-driven evaluation", "Personalized solutions", "Professional communication", "Flexible staffing", "Long-term relationships"];

export function Process() {
  return (
    <section className="band band--paper">
      <div className="wrap">
        <p className="eyebrow rv">Recruitment process</p>
        <h2 className="rv">Seven steps, start to finish.</h2>
        <ol className="proc">
          {PROCESS.map((step) => (
            <li key={step} className="rv">{step}</li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function WhyMerit() {
  return (
    <section className="band">
      <div className="wrap">
        <h2 className="rv">Why choose Merit Group Inc.?</h2>
        <ul className="checks">
          {WHY.map((reason) => (
            <li key={reason} className="rv">{reason}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
