/** The words of a text, the same way when the index is built and when it is asked. */
export function tokens(text) {
  const words = text.toLowerCase().match(/[\p{L}\p{N}_]+/gu) ?? [];
  // `never_panics` is found by its whole name and by each part.
  return words.flatMap((w) => (w.includes('_') ? [w, ...w.split('_').filter(Boolean)] : [w]));
}
