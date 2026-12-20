import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export interface StorageService {
  createUploadUrl(key: string, mimeType: string): Promise<string>;
  createReadUrl(key: string): Promise<string>;
  getObject(key: string): Promise<Uint8Array>;
  deleteObject(key: string): Promise<void>;
}

class UnconfiguredStorage implements StorageService {
  private fail(): never { throw new Error("STORAGE_NOT_CONFIGURED: configura R2 antes de usar adjuntos."); }
  createUploadUrl(): Promise<string> { return Promise.reject(this.fail()); }
  createReadUrl(): Promise<string> { return Promise.reject(this.fail()); }
  getObject(): Promise<Uint8Array> { return Promise.reject(this.fail()); }
  deleteObject(): Promise<void> { return Promise.reject(this.fail()); }
}

class R2Storage implements StorageService {
  private readonly client: S3Client;
  constructor(private readonly bucket: string, endpoint: string, accessKeyId: string, secretAccessKey: string) {
    this.client = new S3Client({ region: "auto", endpoint, credentials: { accessKeyId, secretAccessKey } });
  }
  createUploadUrl(key: string, mimeType: string): Promise<string> {
    return getSignedUrl(this.client, new PutObjectCommand({ Bucket: this.bucket, Key: key, ContentType: mimeType }), { expiresIn: 900 });
  }
  createReadUrl(key: string): Promise<string> {
    return getSignedUrl(this.client, new GetObjectCommand({ Bucket: this.bucket, Key: key }), { expiresIn: 900 });
  }
  async getObject(key: string): Promise<Uint8Array> {
    const response = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
    if (!response.Body) throw new Error("STORAGE_OBJECT_EMPTY: el adjunto no contiene datos.");
    return response.Body.transformToByteArray();
  }
  async deleteObject(key: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }
}

function createStorage(): StorageService {
  const accountId = process.env.R2_ACCOUNT_ID;
  const bucket = process.env.R2_BUCKET;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  if (!accountId || !bucket || !accessKeyId || !secretAccessKey) return new UnconfiguredStorage();
  return new R2Storage(bucket, process.env.R2_ENDPOINT ?? `https://${accountId}.r2.cloudflarestorage.com`, accessKeyId, secretAccessKey);
}

export const storage: StorageService = createStorage();
