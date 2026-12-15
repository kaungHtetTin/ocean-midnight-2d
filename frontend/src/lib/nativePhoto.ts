import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

async function dataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(new Error("Could not prepare image."));
    reader.readAsDataURL(blob);
  });
}

export async function saveNativePhoto(
  blob: Blob,
  filename: string,
  share = false,
) {
  const directory = share ? Directory.Cache : Directory.Documents;
  if (!share) {
    const permission = await Filesystem.checkPermissions();
    if (permission.publicStorage !== "granted")
      await Filesystem.requestPermissions();
  }
  const path = `OceanMidnight/${filename}`;
  const result = await Filesystem.writeFile({
    path,
    data: await dataUrl(blob),
    directory,
    recursive: true,
  });
  if (share)
    await Share.share({ title: "Ocean Midnight", files: [result.uri] });
}
