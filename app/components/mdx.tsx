import defaultMdxComponents from 'fumadocs-ui/mdx';
import type { ComponentProps } from 'react';
import { Compare, Contract, CounterexampleView, InputSquare, Invariant, Note, Path, Side, System, Systems, Try } from './learn';

const Anchor = defaultMdxComponents.a ?? 'a';

/** A link to a section of the same page stays a bare "#name" and needs no router. */
function a({ href, ...props }: ComponentProps<'a'>) {
  return href?.startsWith('#') ? <a href={href} {...props} /> : <Anchor href={href} {...props} />;
}

/** The name of a rule of the reference, as r[while.test], is a quiet link to the rule itself. */
function code({ children, ...props }: ComponentProps<'code'>) {
  const rule = typeof children === 'string' ? /^r\[([\w.-]+)\]$/.exec(children)?.[1] : undefined;
  // A short name such as #[total] is not broken across two lines.
  if (typeof children === 'string' && !rule && children.length <= 20) return <code {...props} className="short">{children}</code>;
  if (!rule) return <code {...props}>{children}</code>;
  return (
    <a className="rule" id={`r-${rule}`} href={`#r-${rule}`} aria-label={`r[${rule}], link to this rule`}>
      {children}
    </a>
  );
}

export const mdxComponents = { ...defaultMdxComponents, a, code, Compare, Contract, CounterexampleView, InputSquare, Invariant, Note, Path, Side, System, Systems, Try };
