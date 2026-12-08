// Review publication states (spec 4.7B.2) shared by the mediation room, the job rooms
// and the review lists. Only published reviews are public and count towards ratings.

import { Badge } from '../ui';

export const REVIEW_STATUS = {
  published: { label: 'Published', tone: 'ok' },
  PENDING_MEDIATION: { label: 'Held for mediation', tone: 'warn' },
  REVISION_ALLOWED: { label: 'Revision allowed', tone: 'neg' },
  removed: { label: 'Removed after mediation', tone: 'danger' },
};

/** published | PENDING_MEDIATION | REVISION_ALLOWED | removed | null (legacy reviews have no status) */
export const reviewStatusOf = (review) => {
  if (!review) return null;
  if (!review.status || review.status === 'published' || review.status === 'submitted') return 'published';
  return review.status;
};

/** Held before publication, waiting on the mediator or on the customer's revision */
export const isReviewHeld = (review) => ['PENDING_MEDIATION', 'REVISION_ALLOWED'].includes(review?.status);

export function ReviewStatusBadge({ review }) {
  const st = REVIEW_STATUS[reviewStatusOf(review)];
  return st ? <Badge tone={st.tone}>{st.label}</Badge> : null;
}

export const ROOM_STATUS = {
  open: { label: 'Open', tone: 'warn' },
  awaiting_revision: { label: 'Awaiting revision', tone: 'neg' },
  closed: { label: 'Closed', tone: 'off' },
};

export function RoomStatusBadge({ status }) {
  const st = ROOM_STATUS[status] || ROOM_STATUS.open;
  return <Badge tone={st.tone}>{st.label}</Badge>;
}

export const VERDICT_LABEL = {
  published: 'Uphold and publish',
  revised: 'Allow a revised review',
  removed: 'Remove or suppress',
};

export const VERDICT_TONE = { published: 'ok', revised: 'neg', removed: 'danger' };

export const VERDICT_HELP = {
  published: 'The review goes live as written and counts towards the rating.',
  revised: 'The customer can change the rating and text once. The new version publishes straight away.',
  removed: 'The review never appears publicly and does not count towards the rating.',
};

export const PARTY_LABEL = { customer: 'Customer', provider: 'Provider', mediator: 'Mediator', system: 'System' };

/** The mediation room inside the viewer's own portal */
export const mediationPath = (role, id) => `/${role === 'admin' ? 'admin' : role === 'trader' ? 'trader' : 'customer'}/mediation/${id}`;
