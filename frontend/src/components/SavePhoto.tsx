import { useEffect, useState } from "react";
import { api, errorMessage } from "../lib/api";
import type { Day } from "../lib/types";
import { renderResultImage } from "../lib/exportImage";
import { Icon } from "./Icon";
import { Modal } from "./Modal";
import { ErrorNotice } from "./States";
import { Capacitor } from "@capacitor/core";
import { saveNativePhoto } from "../lib/nativePhoto";

export function SavePhoto({
  date,
  disabled = false,
}: {
  date: string;
  disabled?: boolean;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [photo, setPhoto] = useState<{
    url: string;
    blob: Blob;
    filename: string;
  } | null>(null);
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo.url);
    },
    [photo],
  );
  async function prepare() {
    setPending(true);
    setError("");
    setSaved(false);
    try {
      // Always fetch the newest cumulative snapshot when Save is pressed.
      const day = await api.get<Day>(`results?date=${date}`);
      const blob = await renderResultImage(day);
      setPhoto({
        url: URL.createObjectURL(blob),
        blob,
        filename: `OceanMidnight-${date}-${day.latest?.time.replace(":", "")}.png`,
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : errorMessage(reason));
    } finally {
      setPending(false);
    }
  }
  async function share() {
    if (!photo) return;
    try {
      if (Capacitor.isNativePlatform()) {
        await saveNativePhoto(photo.blob, photo.filename, true);
        return;
      }
      await navigator.share({
        files: [new File([photo.blob], photo.filename, { type: "image/png" })],
        title: "Ocean Midnight",
      });
    } catch (reason) {
      if (!(reason instanceof DOMException && reason.name === "AbortError"))
        setError("Share မရပါ။ Download ကို အသုံးပြုပေးပါ။");
    }
  }
  const canShare =
    photo &&
    (Capacitor.isNativePlatform() ||
      navigator.canShare?.({
        files: [new File([photo.blob], photo.filename, { type: "image/png" })],
      }));
  return (
    <div className="save-photo">
      <button
        className="button button-primary button-full"
        disabled={disabled || pending}
        onClick={() => void prepare()}
      >
        <Icon name="download" />
        {pending ? "ပုံပြင်ဆင်နေသည်…" : "ထွက်စဉ်ပုံ သိမ်းမယ်"}
      </button>
      <p className="helper-text">တစ်နေ့တာ အချိန်ကတ်အားလုံး ပါဝင်ပါမည်။ မထွက်သေးသောအချိန်များကို — ဖြင့် ပြပါမည်။</p>
      {error && <ErrorNotice message={error} />}
      {photo && (
        <Modal title="ထွက်စဉ်ပုံ" onClose={() => setPhoto(null)}>
          <img
            className="photo-preview"
            src={photo.url}
            alt={`${date} တစ်နေ့တာ ထွက်စဉ်ပုံ`}
          />
          <a
            className="button button-primary button-full"
            href={photo.url}
            download={photo.filename}
            onClick={
              Capacitor.isNativePlatform()
                ? (event) => {
                    event.preventDefault();
                    if (pending) return;
                    setPending(true);
                    void saveNativePhoto(photo.blob, photo.filename)
                      .then(() => setSaved(true))
                      .catch((reason: unknown) =>
                        setError(errorMessage(reason)),
                      )
                      .finally(() => setPending(false));
                  }
                : undefined
            }
          >
            <Icon name="download" />
            PNG ပုံသိမ်းရန်
          </a>
          {saved && <p role="status">Saved to Documents / OceanMidnight</p>}
          {canShare && (
            <button
              className="button button-secondary button-full"
              onClick={() => void share()}
            >
              <Icon name="share" />
              Share / Save to Photos
            </button>
          )}
        </Modal>
      )}
    </div>
  );
}
