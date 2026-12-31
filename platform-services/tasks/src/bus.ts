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

export type SpaceEventKind = 'created' | 'edited' | 'moved' | 'status' | 'deleted' | 'linked';

export interface SpaceEvent {
  space: string;
  pageId: string;
  kind: SpaceEventKind;
  actor: string;
}

export interface Bus {
  publish(event: BoardEvent): Promise<void>;
  subscribe(board: string, listener: (event: BoardEvent) => void): Promise<() => Promise<void>>;
  publishSpace(event: SpaceEvent): Promise<void>;
  subscribeSpace(
    space: string,
    listener: (event: SpaceEvent) => void,
  ): Promise<() => Promise<void>>;
  close(): Promise<void>;
}

const channel = (board: string) => `tasks:board:${board}`;
const spaceChannel = (space: string) => `tasks:space:${space}`;

export class MemoryBus implements Bus {
  readonly #emitter = new EventEmitter().setMaxListeners(0);

  async publish(event: BoardEvent) {
    this.#emitter.emit(channel(event.board), event);
  }

  async subscribe(board: string, listener: (event: BoardEvent) => void) {
    return this.#on(channel(board), listener);
  }

  async publishSpace(event: SpaceEvent) {
    this.#emitter.emit(spaceChannel(event.space), event);
  }

  async subscribeSpace(space: string, listener: (event: SpaceEvent) => void) {
    return this.#on(spaceChannel(space), listener);
  }

  #on<T>(name: string, listener: (event: T) => void) {
    this.#emitter.on(name, listener);
    return async () => {
      this.#emitter.off(name, listener);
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
    return this.#on(channel(board), listener);
  }

  async publishSpace(event: SpaceEvent) {
    await this.#publisher.publish(spaceChannel(event.space), JSON.stringify(event));
  }

  async subscribeSpace(space: string, listener: (event: SpaceEvent) => void) {
    return this.#on(spaceChannel(space), listener);
  }

  async #on<T>(name: string, listener: (event: T) => void) {
    const handle = (message: string) => {
      try {
        listener(JSON.parse(message) as T);
      } catch (error) {
        console.error(`redis message on ${name}: ${(error as Error).message}`);
      }
    };

    await this.#subscriber.subscribe(name, handle);
    return async () => {
      await this.#subscriber.unsubscribe(name, handle);
    };
  }

  async close() {
    await Promise.allSettled([this.#subscriber.quit(), this.#publisher.quit()]);
  }
}
