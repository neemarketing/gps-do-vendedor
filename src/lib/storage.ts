import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { put } from "@vercel/blob";

const UPLOAD_DIR = process.env.UPLOAD_DIR ?? "./uploads";

/**
 * Vercel's serverless filesystem is ephemeral (wiped between invocations), so
 * when a Blob token is configured we store uploads there instead of on disk.
 * Locally (no token) we keep using the local disk for simplicity.
 */
function usingBlobStorage() {
  return !!process.env.BLOB_READ_WRITE_TOKEN;
}

export async function saveUploadedFile(file: File): Promise<string> {
  const ext = path.extname(file.name) || "";
  const filename = `${randomUUID()}${ext}`;

  if (usingBlobStorage()) {
    const blob = await put(filename, file, { access: "public" });
    return blob.url;
  }

  await mkdir(UPLOAD_DIR, { recursive: true });
  const filePath = path.join(/* turbopackIgnore: true */ UPLOAD_DIR, filename);
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(filePath, buffer);
  return filePath;
}

export async function readStoredFile(filePathOrUrl: string): Promise<Buffer> {
  if (filePathOrUrl.startsWith("http://") || filePathOrUrl.startsWith("https://")) {
    const response = await fetch(filePathOrUrl);
    if (!response.ok) {
      throw new Error(`Falha ao baixar o arquivo armazenado (${response.status}).`);
    }
    return Buffer.from(await response.arrayBuffer());
  }

  return readFile(filePathOrUrl);
}
