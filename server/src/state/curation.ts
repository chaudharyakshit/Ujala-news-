export type CurationAction = 'approve' | 'hide' | 'unhide' | 'reset';

// In-memory curation store (works in demo or when you don't have a DB)
// Keys are external slugs/URLs coming from the feed (e.g., article URL)
const hidden = new Set<string>();
const approved = new Set<string>();

export const curation = {
  hidden,
  approved,
  isHidden(slug: string) {
    return hidden.has(slug);
  },
  isApproved(slug: string) {
    return approved.has(slug);
  },
  apply(slug: string, action: CurationAction) {
    if (!slug) return;
    if (action === 'hide') {
      hidden.add(slug);
      approved.delete(slug);
    } else if (action === 'approve') {
      approved.add(slug);
      hidden.delete(slug);
    } else if (action === 'unhide') {
      hidden.delete(slug);
    } else if (action === 'reset') {
      hidden.delete(slug);
      approved.delete(slug);
    }
  },
};
