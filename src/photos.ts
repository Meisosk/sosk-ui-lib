export const PHOTO_TYPES = "image/jpeg,image/png,image/webp";
export const DEFAULT_MAX_PHOTO_MB = 10;

const MAX_SIDE = 2000;
const JPEG_QUALITY = 0.85;

export interface PreparedPhoto {
  name: string;
  file: Blob;
}

export interface PreparePhotosOptions {
  max?: number;
  alreadyAdded?: number;
  maxSizeMB?: number;
  keepOriginal?: boolean;
}

export const tooManyPhotos = (max: number) =>
  `You can add up to ${max} photos. Remove one to add another.`;

// Redrawing the photo also drops hidden details such as where it was taken.
async function shrinkPhoto(file: Blob) {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("The photo couldn't be read")),
      "image/jpeg",
      JPEG_QUALITY
    )
  );
}

async function checkPhoto(file: File) {
  (await createImageBitmap(file)).close();
  return file;
}

function problemWith(file: File, maxSizeMB: number) {
  if (!PHOTO_TYPES.split(",").includes(file.type))
    return `${file.name} can't be added. Please use a JPG, PNG or WebP photo.`;
  const megabytes = file.size / 1024 / 1024;
  if (megabytes > maxSizeMB)
    return `${file.name} is too large (${megabytes.toFixed(1)} MB). Photos can be up to ${maxSizeMB} MB each.`;
  return null;
}

export async function preparePhotos(
  files: File[],
  options: PreparePhotosOptions
) {
  const {
    max = Infinity,
    alreadyAdded = 0,
    maxSizeMB = DEFAULT_MAX_PHOTO_MB,
    keepOriginal = false,
  } = options;
  const prepare = keepOriginal ? checkPhoto : shrinkPhoto;
  const photos: PreparedPhoto[] = [];
  const problems: string[] = [];
  for (const file of files) {
    const problem = problemWith(file, maxSizeMB);
    if (problem) {
      problems.push(problem);
      continue;
    }
    if (alreadyAdded + photos.length >= max) {
      problems.push(tooManyPhotos(max));
      break;
    }
    try {
      photos.push({ name: file.name, file: await prepare(file) });
    } catch {
      problems.push(`${file.name} couldn't be read. Please try another photo.`);
    }
  }
  return { photos, problems };
}
