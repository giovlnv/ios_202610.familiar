export const GENERIC = 'message removed on the phone';

const FRAME = /^\s*at [\w$.<>]{1,80} \((?:native|(?:address at )?[^\s()]+\.(?:jsbundle|bundle|js|hbc|tsx?):\d+:\d+)\)$/;

/** A copy of a thrown value that is safe to send: its type and code location, never its message. */
export function scrubError(e: unknown): Error {
  let name = 'Error';
  let frames: string[] = [];
  try {
    const err = e as Error;
    if (typeof err.name === 'string' && /^[A-Za-z]{1,40}$/.test(err.name)) name = err.name;
    const message = String(err.message ?? '');
    const stack = String(err.stack ?? '');
    const at = message ? stack.indexOf(message) : -1;
    const lines = (at < 0 ? stack : stack.slice(at + message.length)).trimEnd().split('\n');
    let i = lines.length;
    while (i && /^\s*at /.test(lines[i - 1])) i--;
    frames = lines.slice(i).filter((l) => FRAME.test(l));
  } catch {}
  const safe = new Error(GENERIC);
  safe.name = name;
  safe.stack = [`${name}: ${GENERIC}`, ...frames].join('\n');
  return safe;
}
