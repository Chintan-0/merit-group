/* The card beside the profile form: it fills in as the answers are typed. */
import type { Values } from "./Profile";

const text = (v: Values[string]) => (typeof v === "string" ? v.trim() : "");
const list = (v: Values[string]) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && !!x) : []);
const join = (parts: string[], by = " · ") => parts.filter(Boolean).join(by);

/** Text once there is an answer, a grey bar until then. */
const Line = ({ value, short }: { value: string; short?: boolean }) =>
  value ? <span className="pro__in">{value}</span> : <i className={short ? "pro__bar pro__bar--short" : "pro__bar"} aria-hidden="true" />;

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="pro__block">
      <h3>{title}</h3>
      {children}
    </div>
  );
}

const Chips = ({ items }: { items: string[] }) =>
  items.length ? (
    <ul className="pro__chips">
      {items.map((x) => <li key={x}>{x}</li>)}
    </ul>
  ) : (
    <i className="pro__bar" aria-hidden="true" />
  );

export function ProfilePreview({ values: v, employer }: { values: Values; employer: boolean }) {
  const person = join([text(v.firstName), text(v.lastName)], " ");
  const heading = employer ? text(v.company) : person;
  const initials = (employer ? text(v.company).slice(0, 2) : text(v.firstName).slice(0, 1) + text(v.lastName).slice(0, 1)).toUpperCase();
  const place = join([text(v.city), text(v.state)], ", ");
  const resume = v.resume instanceof File ? v.resume.name : "";
  const openings = text(v.openings);

  return (
    <aside className="pro__card" aria-label="Preview">
      <div className="pro__cardtop">
        <span key={initials}>{initials || "?"}</span>
        <div>
          <b>{heading || (employer ? "Your company" : "Your name")}</b>
          {employer ? (
            <>
              <small><Line value={join([text(v.industry), text(v.size)])} /></small>
              <small><Line short value={place} /></small>
            </>
          ) : (
            <small>{place || "Job seeker"}</small>
          )}
        </div>
      </div>
      {employer ? (
        <>
          <Block title="Hiring for">
            <p><Line value={join([text(v.role), openings && `${openings} opening${openings === "1" ? "" : "s"}`])} /></p>
            <Chips items={[text(v.employment), text(v.workMode), text(v.experience), text(v.location)].filter(Boolean)} />
          </Block>
          <Block title="Talk to">
            <p><Line value={join([person, text(v.jobTitle)])} /></p>
            <p><Line short value={text(v.email)} /></p>
          </Block>
        </>
      ) : (
        <>
          <Block title="Contact">
            <p><Line value={text(v.email)} /></p>
            <p><Line short value={text(v.phone)} /></p>
          </Block>
          {text(v.linkedin) && <Block title="LinkedIn"><p className="pro__in">{text(v.linkedin)}</p></Block>}
          <Block title="Resume"><p><Line short value={resume} /></p></Block>
        </>
      )}
    </aside>
  );
}
