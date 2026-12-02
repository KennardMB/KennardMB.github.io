import Link from "next/link";
import { IconChevron, IconDownload } from "./Icons";

export function Chip({ children }: { children: React.ReactNode }) {
  return <span className="chip">{children}</span>;
}

export function GroupedList({
  label,
  rows,
}: {
  label?: string;
  rows: { lead: React.ReactNode; meta?: React.ReactNode }[];
}) {
  return (
    <div>
      {label ? <p className="section-label">{label}</p> : null}
      <div className="grouped">
        {rows.map((row, i) => (
          <div className="grouped-row" key={i}>
            <div className="lead">{row.lead}</div>
            {row.meta ? <div className="meta">{row.meta}</div> : null}
          </div>
        ))}
      </div>
    </div>
  );
}

export function WorkRow({
  href,
  name,
  blurb,
  chips,
}: {
  href: string;
  name: string;
  blurb: string;
  chips: string[];
}) {
  return (
    <Link className="work-row" href={href}>
      <div className="work-copy">
        <h3>{name}</h3>
        <p>{blurb}</p>
        <div className="chips">
          {chips.map((c) => (
            <Chip key={c}>{c}</Chip>
          ))}
        </div>
      </div>
      <IconChevron />
    </Link>
  );
}

export function PageHeader({
  eyebrow,
  title,
  dek,
}: {
  eyebrow: string;
  title: string;
  dek?: React.ReactNode;
}) {
  return (
    <header>
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="title-1">{title}</h1>
      {dek ? <p className="body muted">{dek}</p> : null}
    </header>
  );
}

export function CaseSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="case-block">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

export function PlaceholderShot({
  label,
  variant = "wide",
}: {
  label: string;
  variant?: "wide" | "phone";
}) {
  return <div className={`shot ${variant}`}>{label}</div>;
}

export function DownloadCv() {
  return (
    <a className="btn-ghost" href="https://drive.google.com/file/d/1fMgmD4GvrZ4NC-ddOPu26cWVl_d72qD4/view?usp=sharing" target="_blank" rel="noopener noreferrer">
      <IconDownload />
      Download CV
    </a>
  );
}
