export const mediaUploadMaxBytes = 8 * 1024 * 1024;
const photoEdge = 1600;
const compressionThreshold = 512 * 1024;

export type MediaUploadStage =
	| "preparingPhoto"
	| "uploadingPhoto"
	| "uploadingVideo";

export async function prepareProductPhoto(file: File): Promise<File> {
	if (file.type !== "image/jpeg" || file.size < compressionThreshold)
		return file;

	let bitmap: ImageBitmap | undefined;
	try {
		const signature = new Uint8Array(await file.slice(0, 3).arrayBuffer());
		if (
			signature[0] !== 0xff ||
			signature[1] !== 0xd8 ||
			signature[2] !== 0xff
		) {
			return file;
		}

		bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
		const { width, height } = bitmap;
		const edge = Math.max(width, height);
		const scale = photoEdge / edge;
		if (
			edge <= photoEdge ||
			edge > 6000 ||
			width * height > 20000000 ||
			Math.round(Math.min(width, height) * scale) < 32
		)
			return file;

		const canvas = document.createElement("canvas");
		canvas.width = Math.round(width * scale);
		canvas.height = Math.round(height * scale);
		const context = canvas.getContext("2d");
		if (!context) return file;
		context.imageSmoothingQuality = "high";
		context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
		const photo = await new Promise<Blob | null>((resolve) =>
			canvas.toBlob(resolve, "image/jpeg", 0.88),
		);
		if (!photo || photo.type !== "image/jpeg" || photo.size >= file.size)
			return file;
		return new File([photo], file.name, { type: "image/jpeg" });
	} catch {
		// The original is still eligible for server-side validation and resizing.
		return file;
	} finally {
		bitmap?.close();
	}
}
