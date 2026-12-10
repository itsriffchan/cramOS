import { useState } from 'preact/hooks';
import type { ContentClient } from '../content/loader';
import type { Media, Source } from '../types/content';
import { Sources } from './Sources';

function StudyImage({ media, sources, client }: { media: Media; sources: Source[]; client: ContentClient }) {
  const [failed, setFailed] = useState(false);
  const url = client.mediaUrl(media.src);
  const valid = url && sources.some(source => source.id === media.sourceId) && (media.decorative ? media.alt === '' : media.alt.trim().length > 0);
  return <figure class="study-image">
    {!valid || failed ? !media.decorative && <p class="image-unavailable" role="img" aria-label={`Image unavailable: ${media.alt || 'No image description supplied'}`}>Image unavailable. {media.alt || 'No image description was supplied.'}</p>
      : <img src={url!} alt={media.alt} width={media.width} height={media.height} loading="lazy" decoding="async" onError={() => setFailed(true)} />}
    {media.caption && <figcaption>{media.caption}</figcaption>}
    <Sources sources={sources} ids={[media.sourceId]} />
  </figure>;
}
export function StudyMedia({ items, sources, client }: { items: Media[]; sources: Source[]; client: ContentClient }) {
  return <>{items.map(media => <StudyImage key={`${media.id}:${media.src}`} media={media} sources={sources} client={client} />)}</>;
}
