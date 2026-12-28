import type { SortedResult } from 'fumadocs-core/search';
import {
  SearchDialog,
  SearchDialogClose,
  SearchDialogContent,
  SearchDialogHeader,
  SearchDialogIcon,
  SearchDialogInput,
  SearchDialogList,
  SearchDialogOverlay,
} from 'fumadocs-ui/components/dialog/search';
import type { SharedProps } from 'fumadocs-ui/contexts/search';
import { useEffect, useMemo, useState } from 'react';
import { search, slice, type Index } from '../../search/search';

let index: Promise<Index> | undefined;
// One static file, loaded when the dialog is first opened.
const load = () =>
  (index ??= fetch('/search-index.json').then((response) => {
    if (!response.ok) throw new Error(`search index: ${response.status}`);
    return response.json() as Promise<Index>;
  }));

// The dialog shows text as it is, so the marks of Markdown are taken out.
const plain = (text: string) => text.replace(/[`*]/g, '');

export default function Search(props: SharedProps) {
  const [query, setQuery] = useState('');
  const [data, setData] = useState<Index>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!props.open || data) return;
    setFailed(false);
    load().then(setData, () => {
      index = undefined;
      setFailed(true);
    });
  }, [props.open, data]);

  const items = useMemo(() => {
    if (!query.trim() || !data) return null;
    const out: SortedResult[] = [];
    let last = '';
    // The list shows a page once, with its matching sections below it.
    for (const hit of search(data, query, 12).sort((a, b) => a.page.localeCompare(b.page) && 0)) {
      const url = `/docs/${hit.page}`;
      if (hit.page !== last) out.push({ id: url, url, type: 'page', content: plain(hit.title) });
      last = hit.page;
      const target = hit.section ? `${url}#${hit.section}` : url;
      if (hit.heading) out.push({ id: `${target}:heading`, url: target, type: 'heading', content: plain(hit.heading) });
      if (hit.excerpt) out.push({ id: `${target}:text`, url: target, type: 'text', content: plain(slice(hit.excerpt, 0, 120)) });
    }
    return out;
  }, [query, data]);

  return (
    <SearchDialog {...props} search={query} onSearchChange={setQuery} isLoading={props.open && !data && !failed}>
      <SearchDialogOverlay />
      <SearchDialogContent>
        <SearchDialogHeader>
          <SearchDialogIcon />
          <SearchDialogInput aria-label="Search the documentation" />
          <SearchDialogClose />
        </SearchDialogHeader>
        {failed && <p className="search-failed" role="alert">Unable to load the search. Check your connection, then open it again.</p>}
        <SearchDialogList items={items} />
      </SearchDialogContent>
    </SearchDialog>
  );
}
