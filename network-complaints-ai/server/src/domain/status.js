/** Report workflow (BR-12): submitted → under_review → in_progress → completed → closed */
export const REPORT_STATUSES = ['submitted', 'under_review', 'in_progress', 'completed', 'closed'];

const TRANSITIONS = {
  submitted: ['under_review', 'closed'],
  under_review: ['in_progress', 'completed', 'closed'],
  in_progress: ['completed', 'closed'],
  completed: ['closed', 'in_progress'],
  closed: [],
};

export function allowedNextStatuses(current) {
  return TRANSITIONS[current] ?? [];
}

export function canTransition(from, to) {
  return allowedNextStatuses(from).includes(to);
}
