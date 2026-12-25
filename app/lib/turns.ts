/** One turn of the loop of `count_above` after another. The same numbers as the table in scripts/pages.mjs. */
export function turns(list: number[], limit: number) {
  const above = (xs: number[]) => xs.filter((x) => x > limit).length;
  return Array.from({ length: list.length + 1 }, (_, i) => ({
    count: above(list.slice(0, i)),
    rest: above(list.slice(i)),
    all: above(list),
  }));
}
