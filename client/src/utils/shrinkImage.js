const MAX_SIDE = 2000;

// Phone photos are often larger than the upload limit. Returns a smaller
// copy of the photo, or null when the browser cannot open it.
export async function shrinkImage(file) {
    try {
        const image = await createImageBitmap(file);

        const scale = Math.min(
            1,
            MAX_SIDE / Math.max(image.width, image.height)
        );

        const canvas = document.createElement("canvas");
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);

        canvas
            .getContext("2d")
            .drawImage(image, 0, 0, canvas.width, canvas.height);

        image.close();

        const blob = await new Promise(resolve =>
            canvas.toBlob(resolve, "image/jpeg", 0.85)
        );

        return blob && new File([blob], file.name, { type: "image/jpeg" });
    } catch {
        return null;
    }
}
