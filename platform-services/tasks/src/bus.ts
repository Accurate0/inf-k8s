import { EventEmitter } from 'node:events';
import { createClient } from 'redis';
import type { EventKind } from './tables.ts';

export type BoardEventKind = EventKind | 'commented' | 'ranked';

export interface BoardEvent {
  board: string;
  taskId: string;
  kind: BoardEventKind;
  actor: string;
}

export interface Bus {
  publish(event: BoardEvent): Promise<void>;
  subscribe(board: string, listener: (event: BoardEvent) => void): Promise<() => Promise<void>>;
  close(): Promise<void>;
}

const channel = (board: string) => `tasks:board:${board}`;

export class MemoryBus implements Bus {
  readonly #emitter = new EventEmitter().setMaxListeners(0);

  async publish(event: BoardEvent) {
    this.#emitter.emit(channel(event.board), event);
  }

  async subscribe(board: string, listener: (event: BoardEvent) => void) {
    this.#emitter.on(channel(board), listener);
    return async () => {
      this.#emitter.off(channel(board), listener);
    };
  }

  async close() {
    this.#emitter.removeAllListeners();
  }
}

export class RedisBus implements Bus {
  readonly #publisher: ReturnType<typeof createClient>;
  readonly #subscriber: ReturnType<typeof createClient>;

  private constructor(publisher: ReturnType<typeof createClient>) {
    this.#publisher = publisher;
    this.#subscriber = publisher.duplicate();
  }

  static async connect(url: string): Promise<RedisBus> {
    const bus = new RedisBus(createClient({ url }));
    for (const client of [bus.#publisher, bus.#subscriber]) {
      client.on('error', (error: Error) => console.error(`redis: ${error.message}`));
      await client.connect();
    }
    return bus;
  }

  async publish(event: BoardEvent) {
    await this.#publisher.publish(channel(event.board), JSON.stringify(event));
  }

  async subscribe(board: string, listener: (event: BoardEvent) => void) {
    const handle = (message: string) => {
      try {
        listener(JSON.parse(message) as BoardEvent);
      } catch (error) {
        console.error(`redis message on ${channel(board)}: ${(error as Error).message}`);
      }
    };

    await this.#subscriber.subscribe(channel(board), handle);
    return async () => {
      await this.#subscriber.unsubscribe(channel(board), handle);
    };
  }

  async close() {
    await Promise.allSettled([this.#subscriber.quit(), this.#publisher.quit()]);
  }
}
