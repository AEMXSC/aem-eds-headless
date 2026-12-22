// The site's wknd-adventure model groups an adventure's fields so Experience Workspace's Outline
// shows them: card (tag, headline, detail, image) and booking (call to action, booking URL),
// with layout, alert and order on top. Records written before the groups are flat. The app reads
// both the same: ungroup() lifts the groups to the top, the shape content/schemas describes.
// (AEMXSC/wknd-next src/lib/adventure-groups.ts does the same for the WKND Next app.)

const isPlainObject = (value: unknown): value is Record<string, unknown> => (
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)
);

/** An adventure's data with its card and booking fields at the top. Flat data comes back as is. */
export function ungroup<T extends object>(data: T): T {
  const { card, booking, ...rest } = data as Record<string, unknown>;
  return {
    ...rest,
    ...(isPlainObject(card) ? card : {}),
    ...(isPlainObject(booking) ? booking : {}),
  } as T;
}
