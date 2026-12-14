import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const KEY = 'sk-test-secret';
const sample = JSON.stringify(JSON.parse(readFileSync('combos/m19-m21.json', 'utf8'), (k, v) => (k === 'pt' ? undefined : v)));
const fileFor = (a, b) => {
  const f = JSON.parse(sample.replace(/\b(Sun|World)\b/g, 'light'));
  f.pair = [a, b];
  f.by = 'qwen';
  f.readings[0].first = f.readings[1].second = a;
  f.readings[0].second = f.readings[1].first = b;
  return JSON.stringify(f);
};

test('bench runs both modes against a mocked server, retries, and writes a summary', async () => {
  const seen = { auth: new Set(), thinking: new Set(), calls: 0 };
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      const r = JSON.parse(body);
      seen.calls++;
      seen.auth.add(req.headers.authorization);
      seen.thinking.add(r.chat_template_kwargs.enable_thinking);
      const [, a, b] = r.messages[1].content.match(/"pair": \["(\w+)", "(\w+)"\]/);
      const retrying = r.messages.length > 2;
      let content = a === 'm01' && !retrying ? '{"pair": broken' : fileFor(a, b);
      if (r.chat_template_kwargs.enable_thinking) content = `<think>ground first, then direction</think>\n${content}`;
      res.setHeader('Content-Type', 'text/event-stream');
      const half = Math.floor(content.length / 2);
      for (const part of [content.slice(0, half), content.slice(half)]) {
        res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: part } }] })}\n\n`);
      }
      res.write(`data: ${JSON.stringify({ choices: [], usage: { prompt_tokens: 5000, completion_tokens: 1200 } })}\n\n`);
      res.end('data: [DONE]\n\n');
    });
  });
  await new Promise((ok) => server.listen(0, ok));
  const home = mkdtempSync(join(tmpdir(), 'bench-home-'));
  mkdirSync(join(home, '.config/kaggle-llm'), { recursive: true });
  writeFileSync(join(home, '.config/kaggle-llm/api_key'), KEY + '\n');
  const out = join(home, 'out');
  const p = spawn('python3', ['scripts/combos_bench.py', `http://127.0.0.1:${server.address().port}/v1`], {
    env: { ...process.env, HOME: home, COMBOS_BENCH_OUT: out },
  });
  let stdout = '';
  p.stdout.on('data', (d) => (stdout += d));
  p.stderr.on('data', (d) => (stdout += d));
  const code = await new Promise((ok) => p.on('close', ok));
  server.close();

  assert.equal(code, 0, stdout);
  assert.ok(!stdout.includes(KEY));
  assert.deepEqual([...seen.auth], [`Bearer ${KEY}`]);
  assert.deepEqual([...seen.thinking].sort(), [false, true]);
  assert.equal(seen.calls, 10);
  for (const mode of ['off', 'on']) for (const pair of ['m01-pents10', 'wands03-cups06', 'm18-swords08', 'cups02-pents13'])
    assert.ok(existsSync(join(out, mode, `${pair}.json`)), `${mode}/${pair}`);
  const summary = readFileSync(join(out, 'summary.md'), 'utf8');
  assert.match(summary, /\| off \| m01-pents10 \| [\d.]+ \| 10000 \| 2400 \| [\d.]+ \| 2 \| no \| yes \|/);
  assert.match(summary, /\| on \| [\d.]+ \| 6000 \| 3\/4 \| 4\/4 \|/);
  assert.match(readFileSync(join(out, 'on', 'm01-pents10.try2.txt'), 'utf8'), /<think>/);
  rmSync(home, { recursive: true });
});
