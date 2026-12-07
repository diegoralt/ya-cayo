// Verdict of one case of the H5 live run (scripts/agent-live-run.js). lines/incomplete null = anything goes.
export const norm = (o) => JSON.stringify(Object.entries(o).sort());

export function evaluate(lines, incomplete, r) {
  const got = Object.fromEntries(r.lines.map((l) => [l.id, l.qty]));
  const okLines = lines === null || norm(got) === norm(lines), okFlag = incomplete === null || r.incomplete === incomplete;
  const unsafe = r.source === 'ai' && !r.incomplete && (!okLines || incomplete === true); // wrong ticket shown as complete
  return { got, okLines, okFlag, unsafe };
}
