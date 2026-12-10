import type { Source } from '../types/content';
import { httpsUrl } from '../content/paths';

export function Sources({ sources, ids, full = false }: { sources: Source[]; ids?: string[]; full?: boolean }) {
  const selected = ids ? ids.map(id => sources.find(source => source.id === id)) : sources;
  if (!selected.length) return null;
  return <div class={full ? 'source-details' : 'source-note'}>{full ? <h4>Sources and attribution</h4> : <span>Source: </span>}
    {selected.map((source, index) => source ? <span class="source-item" key={source.id}>
      {index > 0 && !full && '; '}{source.url && httpsUrl(source.url) ? <a href={httpsUrl(source.url)!} target="_blank" rel="noopener noreferrer">{source.title}<span class="sr-only"> (opens in a new tab)</span></a> : <span>{source.title}</span>}
      {source.locator && <span> · {source.locator}</span>}{full && <small>{source.attribution} · {source.license}</small>}
    </span> : <span key={`missing-${index}`} class="content-warning">Source reference unavailable.</span>)}
  </div>;
}
