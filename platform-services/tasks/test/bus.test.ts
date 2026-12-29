import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type BoardEvent, RedisBus } from '../src/bus.ts';

const skip = process.env.REDIS_URL ? false : 'REDIS_URL is not set';

test(
  'redis fans board events out to every subscriber, and only for that board',
  { skip },
  async () => {
    const [one, two] = await Promise.all([
      RedisBus.connect(process.env.REDIS_URL!),
      RedisBus.connect(process.env.REDIS_URL!),
    ]);

    const seen: BoardEvent[] = [];
    const arrived = new Promise<void>((resolve) => {
      void two.subscribe('k8s', (event) => {
        seen.push(event);
        resolve();
      });
    });
    const other: BoardEvent[] = [];
    const stopOther = await two.subscribe('home', (event) => other.push(event));
    await new Promise((resolve) => setTimeout(resolve, 100));

    const event: BoardEvent = {
      board: 'k8s',
      taskId: 't',
      kind: 'commented',
      actor: 'anurag/claude',
    };
    await one.publish(event);
    await arrived;

    assert.deepEqual(seen, [event]);
    assert.deepEqual(other, []);

    await stopOther();
    await Promise.all([one.close(), two.close()]);
  },
);
