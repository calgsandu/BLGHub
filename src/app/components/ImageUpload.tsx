"use client";
import { useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { signImageUpload, type UploadFolder } from "../lib/cloudinary";

const MAX_BYTES = 10 * 1024 * 1024;

/**
 * Încărcare imagine direct în Cloudinary (semnat server-side).
 * Suportă click/tap (picker nativ, inclusiv cameră pe mobil), drag & drop,
 * paste (Cmd/Ctrl+V cu imaginea în clipboard) și, în CRM, URL manual.
 * Trimite valoarea prin <input type="hidden" name={name}>.
 */
export function ImageUpload({
  name,
  folder,
  defaultValue,
  onChange,
  allowUrl = true,
}: {
  name: string;
  folder: UploadFolder;
  defaultValue?: string | null;
  onChange?: (url: string) => void;
  /** Jucătorii doar încarcă: serverul refuză URL-urile din afara contului nostru. */
  allowUrl?: boolean;
}) {
  const [url, setUrlState] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function setUrl(u: string) {
    setUrlState(u);
    onChange?.(u);
  }

  async function upload(file: File | null | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Doar fișiere imagine.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Maxim 10 MB.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const s = await signImageUpload(folder);
      const fd = new FormData();
      fd.append("file", file);
      fd.append("api_key", s.apiKey);
      // Aceste câmpuri intră în semnătură — trebuie trimise exact cum au fost
      // semnate, și doar ele: orice param în plus rupe hash-ul Cloudinary.
      fd.append("timestamp", String(s.timestamp));
      fd.append("folder", s.folder);
      fd.append("allowed_formats", s.allowedFormats);
      fd.append("public_id", s.publicId);
      fd.append("overwrite", "0");
      fd.append("signature", s.signature);
      const res = await fetch(`https://api.cloudinary.com/v1_1/${s.cloudName}/image/upload`, {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Încărcarea a eșuat.");
      setUrl(json.secure_url as string);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Încărcarea a eșuat.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="imgup">
      <input type="hidden" name={name} value={url} />
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          upload(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <div
        className={`imgup-drop${drag ? " imgup-drop-active" : ""}`}
        role="button"
        tabIndex={0}
        aria-label="Încarcă imagine"
        onClick={() => fileRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          upload(e.dataTransfer.files?.[0]);
        }}
        onPaste={(e) => {
          const f = Array.from(e.clipboardData.files).find((x) => x.type.startsWith("image/"));
          if (f) {
            e.preventDefault();
            upload(f);
          }
        }}
      >
        {busy ? (
          <span className="imgup-status">
            <Loader2 size={16} className="imgup-spin" aria-hidden /> Se încarcă…
          </span>
        ) : url ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" className="imgup-preview" />
            <span className="imgup-hint">Apasă, trage sau lipește (⌘V) pentru înlocuire</span>
            <button
              type="button"
              className="imgup-clear"
              aria-label="Șterge imaginea"
              onClick={(e) => {
                e.stopPropagation();
                setUrl("");
              }}
            >
              <X size={14} aria-hidden />
            </button>
          </>
        ) : (
          <span className="imgup-status">
            <ImagePlus size={18} aria-hidden />
            <span>
              <b>Apasă pentru a alege</b> sau trage / lipește imaginea aici
            </span>
          </span>
        )}
      </div>
      {allowUrl && (
        <input
          type="text"
          className="imgup-url"
          inputMode="url"
          placeholder="sau URL manual: https://… / /games/cs2.jpg"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          aria-label="URL imagine"
        />
      )}
      {error && (
        <span className="imgup-err" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
