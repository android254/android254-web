import type { ReactNode } from "react";
import styles from "./article.module.css";

export type ArticleSection = { id: string; title: string; body: ReactNode };

type ArticleProps = {
  overline: string;
  title: string;
  note?: string;
  intro: ReactNode;
  sections: ArticleSection[];
};

export function Article({ overline, title, note, intro, sections }: ArticleProps) {
  return (
    <article className={`page ${styles.article}`}>
      <header className={styles.header}>
        <p className="overline">{overline}</p>
        <h1 className="display">{title}</h1>
        {note && <p className={styles.note}>{note}</p>}
        <div className={styles.text}>{intro}</div>
      </header>
      <nav className={styles.contents} aria-labelledby="contents-title">
        <h2 id="contents-title" className={styles.contentsTitle}>
          On this page
        </h2>
        <ul>
          {sections.map(({ id, title }) => (
            <li key={id}>
              <a href={`#${id}`}>{title}</a>
            </li>
          ))}
        </ul>
      </nav>
      <div className={styles.sections}>
        {sections.map(({ id, title, body }) => (
          <section key={id} id={id} aria-labelledby={`${id}-title`}>
            <h2 id={`${id}-title`} className="title-large">
              {title}
            </h2>
            <div className={styles.text}>{body}</div>
          </section>
        ))}
      </div>
    </article>
  );
}

export type Fact = { term: string; detail: string; note?: string };

export function FactList({ facts }: { facts: Fact[] }) {
  return (
    <dl className={styles.facts}>
      {facts.map(({ term, detail, note }) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd>{detail}</dd>
          {note && <dd className={styles.factNote}>{note}</dd>}
        </div>
      ))}
    </dl>
  );
}
