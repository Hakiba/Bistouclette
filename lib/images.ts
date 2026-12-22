const MAX_SIDE = 1920;

/**
 * Réduit la photo dans le navigateur avant l'envoi : quelques centaines de Ko
 * au lieu de plusieurs Mo, et sans les métadonnées (position GPS comprise).
 */
export async function toJpeg(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);

  try {
    const image = new window.Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () =>
        reject(new Error(`« ${file.name} » n’est pas lisible par ce navigateur. Essaie en JPEG ou PNG.`));
      image.src = url;
    });

    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Ce navigateur ne peut pas préparer la photo.");
    }

    // Le JPEG n'a pas de transparence : sans fond, elle deviendrait noire.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("La photo n’a pas pu être préparée."))),
        "image/jpeg",
        0.82,
      ),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}
