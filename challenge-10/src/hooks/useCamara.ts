import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

/** Sensor de cámara: toma una foto y la devuelve como data URL */
export async function tomarFoto(): Promise<string | null> {
  try {
    const foto = await Camera.getPhoto({
      resultType: CameraResultType.DataUrl,
      source: CameraSource.Prompt,
      quality: 85,
      width: 1600,
      promptLabelHeader: 'Foto con ubicación',
      promptLabelPhoto: 'Elegir de la galería',
      promptLabelPicture: 'Tomar foto',
    });
    return foto.dataUrl ?? null;
  } catch {
    return null; // el usuario canceló
  }
}
