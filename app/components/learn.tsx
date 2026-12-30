// The pictures and boxes of the pages written here. Each one has a plain-Markdown form in scripts/pages.mjs.
import { Children, isValidElement, type ReactElement, type ReactNode, useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { turns } from '../lib/turns';

/** A contract as a promise in two directions. */
export function Contract({ fn, requires = [], ensures = [] }: { fn: string; requires?: string[]; ensures?: string[] }) {
  return (
    <figure className="contract not-prose">
      <div className="party">
        <span className="party-name">Whoever calls</span>
        <span className="party-note">any code that uses {<code>{fn}</code>}</span>
      </div>
      <div className="deal">
        <div className="promise there">
          <span className="promise-label">
            <code>requires</code>, promised by the caller
          </span>
          {requires.length ? requires.map((r) => <code key={r}>{r}</code>) : <span>nothing to promise</span>}
        </div>
        <div className="promise back">
          <span className="promise-label">
            <code>ensures</code>, promised back
          </span>
          {ensures.map((e) => (
            <code key={e}>{e}</code>
          ))}
        </div>
      </div>
      <div className="party">
        <span className="party-name">
          <code>{fn}</code>
        </span>
        <span className="party-note">the function</span>
      </div>
    </figure>
  );
}

/** Every pair of inputs of `midpoint` as a square, to scale: where `a + b` does not fit, and where the tests are. */
export function InputSquare() {
  return (
    <figure className="square not-prose">
      <svg viewBox="0 0 360 340" role="img" aria-labelledby="square-title square-text">
        <title id="square-title">All inputs of midpoint</title>
        <desc id="square-text">
          A square with a on one side and b on the other, each from 0 to 2^32. The half where a is at most b is allowed. In half of
          that half, a plus b does not fit in a u32. Three test calls sit in the corner where both are tiny.
        </desc>
        <path className="sq-all" d="M50 10 H340 V300 H50 Z" />
        <path className="sq-allowed" d="M50 300 L50 10 L340 10 Z" />
        <path className="sq-bad" d="M50 10 H340 L195 155 Z" />
        <path className="sq-line" d="M50 300 L340 10" />
        <path className="sq-line dashed" d="M50 10 L340 300" />
        <text className="sq-bad-text" x="195" y="48" textAnchor="middle">
          a + b does not fit
        </text>
        <text x="66" y="162">allowed: a ≤ b</text>
        <text className="quiet" x="275" y="262" textAnchor="end">
          not allowed: a &gt; b
        </text>
        <circle className="sq-test" cx="52" cy="298" r="4" />
        <text x="78" y="293">three small calls</text>
        <circle className="sq-test bad" cx="320" cy="30" r="4" />
        <text className="sq-bad-text" x="205" y="80" textAnchor="middle">
          4 billion, 4 billion
        </text>
        <path className="sq-leader" d="M315 34 L274 68" />
        <text className="quiet" x="50" y="318">
          0
        </text>
        <text className="quiet" x="340" y="318" textAnchor="end">
          2^32
        </text>
        <text x="195" y="334" textAnchor="middle">
          a
        </text>
        <text className="quiet" x="42" y="18" textAnchor="end">
          2^32
        </text>
        <text x="26" y="158" textAnchor="middle">
          b
        </text>
      </svg>
      <figcaption>Every pair of inputs, drawn to scale. A test picks points. A proof covers the whole allowed triangle.</figcaption>
    </figure>
  );
}

/** The loop of `count_above`, one turn at a time: the two numbers that move and their sum that stays. */
export function Invariant({ list, limit }: { list: number[]; limit: number }) {
  const all = turns(list, limit);
  const [at, setAt] = useState(0);
  const turn = all[at];
  return (
    <figure className="stepper not-prose">
      <p className="stepper-title">
        Counting the readings above {limit}. {at === 0 ? 'Before the loop starts.' : at === list.length ? 'The loop is done.' : `After ${at} of ${list.length} turns.`}
      </p>
      <ol className="cells">
        {list.map((x, i) => (
          <li key={i} data-seen={i < at || undefined} data-hit={(i < at && x > limit) || undefined}>
            <span>{x}</span>
            <span className="sr-only">{i < at ? (x > limit ? 'seen, counted' : 'seen') : 'still to come'}</span>
          </li>
        ))}
      </ol>
      <p className="sum" aria-live="polite">
        <span>
          <b>{turn.count}</b>
          <small>counted so far</small>
        </span>
        <i aria-hidden="true">+</i>
        <span>
          <b>{turn.rest}</b>
          <small>above {limit} in what is left</small>
        </span>
        <i aria-hidden="true">=</i>
        <span className="stays">
          <b>{turn.all}</b>
          <small>above {limit} in the whole list</small>
        </span>
      </p>
      <div className="stepper-buttons">
        <button type="button" className="button" onClick={() => setAt(Math.max(0, at - 1))} aria-disabled={at === 0}>
          Back
        </button>
        <button type="button" className="button" onClick={() => setAt(at === list.length ? 0 : at + 1)}>
          {at === list.length ? 'Start again' : 'Next turn'}
        </button>
      </div>
    </figure>
  );
}

/** A program with the numbers that break it, written under the line that breaks. */
export function CounterexampleView({ lines, first, at, rows }: { lines: string[]; first: number; at: number; rows: [string, string][] }) {
  const cut = at - first + 1;
  const block = (part: string[], start: number) => (
    <pre className="shiki">
      <code>
        {part.map((html, i) => (
          <span key={i} className="ce-line" data-bad={start + i === at || undefined}>
            <span className="ce-number" aria-hidden="true">
              {start + i}
            </span>
            <span dangerouslySetInnerHTML={{ __html: html }} />
          </span>
        ))}
      </code>
    </pre>
  );
  return (
    <figure className="counterexample not-prose">
      {block(lines.slice(0, cut), first)}
      <dl aria-label={`Values that break line ${at}`}>
        {rows.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {block(lines.slice(cut), at + 1)}
    </figure>
  );
}

export function Try({ children }: { children: ReactNode }) {
  return (
    <aside className="try">
      <p className="try-title">Try it</p>
      {children}
    </aside>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return <aside className="note">{children}</aside>;
}

export function Compare({ children }: { children: ReactNode }) {
  return <div className="compare" data-count={Children.count(children)}>{children}</div>;
}

export function Side({ title, kind, children }: { title: string; kind?: 'refused' | 'proved'; children: ReactNode }) {
  return (
    <section className="side">
      <p className="side-title" data-kind={kind}>
        {title}
      </p>
      {children}
    </section>
  );
}

/** A numbered list drawn as a path. */
export function Path({ children }: { children: ReactNode }) {
  return <div className="path">{children}</div>;
}

type System = { id: string; name: string; children: ReactNode };

/** One block for each system, and a small picker that starts at the one in the address, else at the reader's own. Without scripts all show. */
export function Systems({ children }: { children: ReactNode }) {
  const systems = Children.toArray(children).filter(isValidElement) as ReactElement<System>[];
  const [picked, setPicked] = useState<string>();
  const { hash, key } = useLocation();
  useEffect(() => {
    const named = systems.find(({ props }) => `#${props.id}` === hash)?.props.id;
    const agent = navigator.userAgent;
    setPicked((before) => named ?? before ?? (/Windows/.test(agent) ? 'windows' : /Macintosh|iPhone|iPad/.test(agent) ? 'macos' : 'linux'));
  }, [hash, key]);
  return (
    <div className="systems" data-picked={picked}>
      <div className="picker not-prose" role="group" aria-label="Your system">
        {systems.map(({ props }) => (
          <button key={props.id} id={props.id} type="button" aria-pressed={picked === props.id} onClick={() => setPicked(props.id)}>
            {props.name}
          </button>
        ))}
      </div>
      {systems.map((system) => (
        <div key={system.props.id} className="system" data-system={system.props.id} hidden={picked !== undefined && picked !== system.props.id}>
          {system}
        </div>
      ))}
    </div>
  );
}

export function System({ name, children }: System) {
  return (
    <section>
      <p className="system-name">{name}</p>
      {children}
    </section>
  );
}
