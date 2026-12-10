export function Brand({ caption = 'your study desktop' }: { caption?: string }) {
  return <div class="brand"><span class="brand-mark" aria-hidden="true"><i /><i /><i /><i /></span>CramOS<span class="brand-caption">{caption}</span></div>;
}
