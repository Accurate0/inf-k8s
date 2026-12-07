// Web globals QuickJS doesn't have. esbuild injects each one only into bundles that use it.
import { sleep } from 'ortzi:host/tasks@0.1.0';
import { getStderr } from 'wasi:cli/stderr@0.2.12';
import { getStdout } from 'wasi:cli/stdout@0.2.12';

class Utf8Encoder {
  get encoding() {
    return 'utf-8';
  }

  encode(input = '') {
    const text = String(input);
    const out = new Uint8Array(text.length * 3);
    let at = 0;
    for (let i = 0; i < text.length; i++) {
      let code = text.charCodeAt(i);
      if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length) {
        const next = text.charCodeAt(i + 1);
        if (next >= 0xdc00 && next <= 0xdfff) {
          code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
          i++;
        }
      }
      if (code >= 0xd800 && code <= 0xdfff) {
        code = 0xfffd;
      }
      if (code < 0x80) {
        out[at++] = code;
      } else if (code < 0x800) {
        out[at++] = 0xc0 | (code >> 6);
        out[at++] = 0x80 | (code & 0x3f);
      } else if (code < 0x10000) {
        out[at++] = 0xe0 | (code >> 12);
        out[at++] = 0x80 | ((code >> 6) & 0x3f);
        out[at++] = 0x80 | (code & 0x3f);
      } else {
        out[at++] = 0xf0 | (code >> 18);
        out[at++] = 0x80 | ((code >> 12) & 0x3f);
        out[at++] = 0x80 | ((code >> 6) & 0x3f);
        out[at++] = 0x80 | (code & 0x3f);
      }
    }
    return out.slice(0, at);
  }
}

class Utf8Decoder {
  constructor(label = 'utf-8', options = {}) {
    if (!/^utf-?8$/i.test(label)) {
      throw new RangeError(`TextDecoder: only utf-8 is supported, not ${label}`);
    }
    this.fatal = Boolean(options.fatal);
    this.ignoreBOM = Boolean(options.ignoreBOM);
  }

  get encoding() {
    return 'utf-8';
  }

  decode(input) {
    if (input === undefined) {
      return '';
    }
    const bytes =
      input instanceof Uint8Array
        ? input
        : ArrayBuffer.isView(input)
          ? new Uint8Array(input.buffer, input.byteOffset, input.byteLength)
          : new Uint8Array(input);

    let i = !this.ignoreBOM && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf ? 3 : 0;
    const units = [];
    let out = '';
    const bad = () => {
      if (this.fatal) {
        throw new TypeError('TextDecoder: invalid utf-8');
      }
      units.push(0xfffd);
    };
    while (i < bytes.length) {
      // QuickJS caps a call at 65535 arguments, so flush before fromCharCode gets near it
      if (units.length > 8192) {
        out += String.fromCharCode(...units);
        units.length = 0;
      }
      const b = bytes[i];
      let code;
      let need;
      if (b < 0x80) {
        units.push(b);
        i++;
        continue;
      } else if (b >= 0xc2 && b <= 0xdf) {
        code = b & 0x1f;
        need = 1;
      } else if (b >= 0xe0 && b <= 0xef) {
        code = b & 0x0f;
        need = 2;
      } else if (b >= 0xf0 && b <= 0xf4) {
        code = b & 0x07;
        need = 3;
      } else {
        bad();
        i++;
        continue;
      }
      let j = 1;
      for (; j <= need; j++) {
        const next = bytes[i + j];
        if (next === undefined || (next & 0xc0) !== 0x80) {
          break;
        }
        code = (code << 6) | (next & 0x3f);
      }
      if (j <= need) {
        bad();
        i += j;
        continue;
      }
      i += need + 1;
      if (code >= 0x10000) {
        code -= 0x10000;
        units.push(0xd800 + (code >> 10), 0xdc00 + (code & 0x3ff));
      } else {
        units.push(code);
      }
    }
    return out + String.fromCharCode(...units);
  }
}

// timers on the host's sleep, which only suspends the task waiting on it
let nextTimer = 1;
const timers = new Map();

function startTimer(fn, ms, args, repeat) {
  const id = nextTimer++;
  const tick = () => {
    const pending = sleep(Math.max(0, Math.floor(Number(ms) || 0)));
    timers.set(id, pending);
    pending.then(() => {
      if (!timers.has(id)) {
        return;
      }
      if (repeat) {
        tick();
      } else {
        timers.delete(id);
      }
      fn(...args);
    });
  };
  tick();
  return id;
}

function stopTimer(id) {
  const pending = timers.get(id);
  timers.delete(id);
  pending?.cancel?.();
}

function show(value, depth = 0) {
  if (typeof value === 'string') {
    return depth ? JSON.stringify(value) : value;
  }
  if (value instanceof Error) {
    return value.stack
      ? `${value.name}: ${value.message}\n${value.stack}`
      : `${value.name}: ${value.message}`;
  }
  if (typeof value === 'bigint') {
    return `${value}n`;
  }
  if (typeof value === 'function') {
    return `[Function ${value.name || '(anonymous)'}]`;
  }
  if (value === null || typeof value !== 'object') {
    return String(value);
  }
  try {
    return JSON.stringify(value, (_, v) => (typeof v === 'bigint' ? `${v}n` : v), 2);
  } catch {
    return String(value);
  }
}

function format(args) {
  if (typeof args[0] === 'string' && /%[sdifoOj%]/.test(args[0])) {
    const rest = args.slice(1);
    const head = args[0].replace(/%([sdifoOj%])/g, (match, kind) => {
      if (kind === '%') return '%';
      if (!rest.length) return match;
      const value = rest.shift();
      if (kind === 'd' || kind === 'i') return String(Math.trunc(Number(value)));
      if (kind === 'f') return String(Number(value));
      return show(value, kind === 's' ? 0 : 1);
    });
    return [head, ...rest.map((value) => show(value))].join(' ');
  }
  return args.map((value) => show(value)).join(' ');
}

const encoder = new Utf8Encoder();
function writer(get) {
  let stream;
  return (...args) => {
    stream ??= get();
    const bytes = encoder.encode(`${format(args)}\n`);
    for (let at = 0; at < bytes.length; at += 4096) {
      stream.blockingWriteAndFlush(bytes.subarray(at, at + 4096));
    }
  };
}
const out = writer(getStdout);
const err = writer(getStderr);
const fallbackConsole = {
  log: out,
  info: out,
  debug: out,
  error: err,
  warn: err,
  trace: err,
  dir: (value) => out(show(value, 1)),
  table: (value) => out(show(value, 1)),
};

export const console = globalThis.console ?? fallbackConsole;
export const TextEncoder = globalThis.TextEncoder ?? Utf8Encoder;
export const TextDecoder = globalThis.TextDecoder ?? Utf8Decoder;
export const setTimeout =
  globalThis.setTimeout ?? ((fn, ms, ...args) => startTimer(fn, ms, args, false));
export const setInterval =
  globalThis.setInterval ?? ((fn, ms, ...args) => startTimer(fn, ms, args, true));
export const clearTimeout = globalThis.clearTimeout ?? stopTimer;
export const clearInterval = globalThis.clearInterval ?? stopTimer;
