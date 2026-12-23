/* About page team. Names and photos are placeholders until the client supplies the real ones:
   set `name` and `photo` (a file in public/assets/img) on each entry. */
import { asset } from "@/lib/site";

type Member = { role: string; focus: string; name?: string; photo?: string };

const LEADERS: Member[] = [
  { role: "Managing Director", focus: "Company direction and employer partnerships." },
  { role: "Head of Recruitment", focus: "Sourcing, screening and the quality of every shortlist." },
];

const LEADS: Member[] = [
  { role: "Technology Lead", focus: "Information Technology" },
  { role: "Professional Services Lead", focus: "Non-IT and professional roles" },
  { role: "Agriculture Lead", focus: "Agriculture and Agritech" },
  { role: "Life Sciences Lead", focus: "Biomedical and Life Sciences" },
];

function Card({ role, focus, name, photo }: Member) {
  return (
    <li className="team__card rv">
      <div className="team__photo">
        {photo ? (
          <img src={asset(`/assets/img/${photo}`)} alt={name ?? role} loading="lazy" />
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="8.5" r="4" />
            <path d="M4 21c.8-4.4 4-6.500 8-6.500s7.200 2.100 8 6.500z" />
          </svg>
        )}
      </div>
      <div className="team__text">
        <h3>{name ?? "Name to be added"}</h3>
        <p className="team__role">{role}</p>
        <p>{focus}</p>
      </div>
    </li>
  );
}

export function Team() {
  return (
    <section className="band team" aria-labelledby="team-h">
      <div className="wrap">
        <p className="eyebrow rv">Our team</p>
        <h2 id="team-h" className="rv">The people behind your next hire.</h2>
        <ul className="team__lead">
          {LEADERS.map((m) => (
            <Card key={m.role} {...m} />
          ))}
        </ul>
        <ul className="team__grid">
          {LEADS.map((m) => (
            <Card key={m.role} {...m} />
          ))}
        </ul>
      </div>
    </section>
  );
}
