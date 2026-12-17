import { writeFile, mkdir, unlink } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";

/**
 * Configuration for file uploads
 */
const UPLOAD_DIR = join(process.cwd(), "public", "uploads", "cars");
const BRAND_UPLOAD_DIR = join(process.cwd(), "public", "uploads", "brands");
const ASSET_UPLOAD_DIR = join(process.cwd(), "public", "uploads", "assets");
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const isJpeg = (b: Buffer) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
/**
 * Image types the admin accepts, with a check of the file's first bytes.
 * The saved extension always comes from this list, never from the file name,
 * so an upload can never become an .html or .svg page on the site's domain.
 * (SVG, TIFF and BMP were dropped: none were in use, and SVG can carry scripts.)
 */
const IMAGE_TYPES: Record<string, { ext: string; sniff: (b: Buffer) => boolean }> = {
  "image/jpeg": { ext: "jpg", sniff: isJpeg },
  "image/jpg": { ext: "jpg", sniff: isJpeg },
  "image/png": { ext: "png", sniff: (b) => b.toString("hex", 0, 8) === "89504e470d0a1a0a" },
  "image/webp": { ext: "webp", sniff: (b) => b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP" },
  "image/gif": { ext: "gif", sniff: (b) => /^GIF8[79]a$/.test(b.toString("latin1", 0, 6)) },
  "image/avif": { ext: "avif", sniff: (b) => b.toString("latin1", 4, 8) === "ftyp" && /^avi[fs]$/.test(b.toString("latin1", 8, 12)) },
};
const ALLOWED_MIME_TYPES = Object.keys(IMAGE_TYPES);

/** A rejected upload; routes answer it with 400 and this message. */
export class UploadError extends Error {}

/**
 * Ensure upload directory exists
 */
export async function ensureUploadDir(): Promise<void> {
  try {
    if (!existsSync(UPLOAD_DIR)) {
      console.log(`Creating upload directory: ${UPLOAD_DIR}`);
      await mkdir(UPLOAD_DIR, { recursive: true });
    }
  } catch (error) {
    console.error(`FAILED to create upload directory ${UPLOAD_DIR}:`, error);
    throw new Error(`Upload directory creation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Unique file name with the given (already checked) extension.
 */
export function generateFileName(extension: string): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 15);
  return `${timestamp}-${random}.${extension}`;
}

/** Checks size, type and content, and returns the bytes with the extension to use. */
async function readImage(file: File): Promise<{ buffer: Buffer; ext: string }> {
  const check = validateFile(file);
  if (!check.valid) throw new UploadError(check.error);
  const buffer = Buffer.from(await file.arrayBuffer());
  const type = IMAGE_TYPES[file.type];
  if (buffer.length < 12 || !type.sniff(buffer)) {
    throw new UploadError("This file is not a real JPG, PNG, WebP, GIF or AVIF image.");
  }
  return { buffer, ext: type.ext };
}

/**
 * Validate file
 */
export function validateFile(file: File): { valid: boolean; error?: string } {
  // Check file size
  if (file.size > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `File size exceeds maximum allowed size of ${MAX_FILE_SIZE / 1024 / 1024
        }MB`,
    };
  }

  // Check MIME type
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: "File type not allowed. Use a JPG, PNG, WebP, GIF or AVIF image.",
    };
  }

  return { valid: true };
}

/**
 * Save uploaded file to disk
 */
export async function saveFile(
  file: File,
  carId: string
): Promise<{ fileName: string; filePath: string; url: string }> {
  await ensureUploadDir();

  // Create car-specific directory
  const carDir = join(UPLOAD_DIR, carId);
  if (!existsSync(carDir)) {
    await mkdir(carDir, { recursive: true });
  }

  const { buffer, ext } = await readImage(file);
  const fileName = generateFileName(ext);
  const filePath = join(carDir, fileName);

  try {
    await writeFile(filePath, buffer);
  } catch (error) {
    console.error(`FAILED to write file ${filePath}:`, error);
    throw new Error(`File system write failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }

  // Generate public URL
  const url = `/uploads/cars/${carId}/${fileName}`;

  return {
    fileName,
    filePath,
    url,
  };
}

/**
 * Delete file from disk
 */
export async function deleteFile(url: string): Promise<void> {
  try {
    // Extract path from URL
    // URL format: /uploads/cars/{carId}/{fileName}
    const urlPath = url.replace("/uploads/", "");
    const filePath = join(process.cwd(), "public", "uploads", urlPath);

    if (existsSync(filePath)) {
      await unlink(filePath);
    }
  } catch (error) {
    console.error("Error deleting file:", error);
    // Don't throw - file might already be deleted
  }
}

/**
 * Get file extension from MIME type
 */
export function getExtensionFromMimeType(mimeType: string): string {
  return IMAGE_TYPES[mimeType]?.ext || "jpg";
}

/**
 * Save brand logo file to disk
 */
export async function saveBrandLogo(
  file: File,
  brandId?: string
): Promise<{ fileName: string; filePath: string; url: string }> {
  // Ensure brand upload directory exists
  if (!existsSync(BRAND_UPLOAD_DIR)) {
    await mkdir(BRAND_UPLOAD_DIR, { recursive: true });
  }

  const { buffer, ext } = await readImage(file);
  const fileName = generateFileName(ext);
  const filePath = join(BRAND_UPLOAD_DIR, fileName);

  await writeFile(filePath, buffer);

  // Generate public URL
  const url = `/uploads/brands/${fileName}`;

  return {
    fileName,
    filePath,
    url,
  };
}

/**
 * Delete brand logo file from disk
 */
export async function deleteBrandLogo(url: string): Promise<void> {
  try {
    // Extract path from URL
    // URL format: /uploads/brands/{fileName}
    const urlPath = url.replace("/uploads/brands/", "");
    const filePath = join(BRAND_UPLOAD_DIR, urlPath);

    if (existsSync(filePath)) {
      await unlink(filePath);
    }
  } catch (error) {
    console.error("Error deleting brand logo:", error);
    // Don't throw - file might already be deleted
  }
}

/**
 * Save asset logo file to disk
 */
export async function saveAsset(
  file: File,
): Promise<{ fileName: string; filePath: string; url: string }> {
  // Ensure asset upload directory exists
  if (!existsSync(ASSET_UPLOAD_DIR)) {
    await mkdir(ASSET_UPLOAD_DIR, { recursive: true });
  }

  const { buffer, ext } = await readImage(file);
  const fileName = generateFileName(ext);
  const filePath = join(ASSET_UPLOAD_DIR, fileName);

  await writeFile(filePath, buffer);

  const url = `/uploads/assets/${fileName}`;

  return {
    fileName,
    filePath,
    url,
  };
}

/**
 * Delete asset logo file from disk
 */
export async function deleteAsset(url: string): Promise<void> {
  try {
    const urlPath = url.replace("/uploads/assets/", "");
    const filePath = join(ASSET_UPLOAD_DIR, urlPath);

    if (existsSync(filePath)) {
      await unlink(filePath);
    }
  } catch (error) {
    console.error("Error deleting brand logo:", error);
  }
}
