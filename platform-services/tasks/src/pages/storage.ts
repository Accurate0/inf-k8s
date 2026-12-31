import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

export interface PageStorage {
  put(key: string, body: string): Promise<void>;
  get(key: string): Promise<string | undefined>;
}

export const versionKey = (pageId: string, version: number) => `pages/${pageId}/${version}.md`;

export class MemoryStorage implements PageStorage {
  readonly objects = new Map<string, string>();

  async put(key: string, body: string) {
    this.objects.set(key, body);
  }

  async get(key: string) {
    return this.objects.get(key);
  }
}

export interface S3Config {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
}

export class S3Storage implements PageStorage {
  readonly #client: S3Client;
  readonly #bucket: string;

  constructor(config: S3Config) {
    this.#bucket = config.bucket;
    this.#client = new S3Client({
      endpoint: config.endpoint,
      region: config.region,
      forcePathStyle: true,
      credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey },
    });
  }

  async put(key: string, body: string) {
    await this.#client.send(
      new PutObjectCommand({
        Bucket: this.#bucket,
        Key: key,
        Body: body,
        ContentType: 'text/markdown; charset=utf-8',
      }),
    );
  }

  async get(key: string) {
    try {
      const object = await this.#client.send(
        new GetObjectCommand({ Bucket: this.#bucket, Key: key }),
      );
      return await object.Body?.transformToString('utf-8');
    } catch (error) {
      if ((error as { name?: string }).name === 'NoSuchKey') {
        return undefined;
      }
      throw error;
    }
  }
}
