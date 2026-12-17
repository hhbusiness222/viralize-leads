"use client";
import { useRef, useState } from "react";

/** File picker that shrinks the photo on the phone before it uploads, so big camera photos can't block saving the lead. */
export default function CardInput() {
  const ref = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");

  async function shrink(file: File): Promise<File | null> {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((ok, no) => {
        const i = new Image();
        i.onload = () => ok(i);
        i.onerror = () => no(new Error("decode"));
        i.src = url;
      });
      const max = 1400, k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.naturalWidth * k));
      c.height = Math.max(1, Math.round(img.naturalHeight * k));
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.82));
      return blob ? new File([blob], "card.jpg", { type: "image/jpeg" }) : null;
    } catch {
      return null;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    setMsg("");
    if (!f) return;
    const small = await shrink(f);
    if (small) {
      const dt = new DataTransfer();
      dt.items.add(small);
      if (ref.current) ref.current.files = dt.files;
    } else if (f.size > 3_000_000) {
      // couldn't shrink it and it's too big to send safely: skip the picture, save the lead anyway
      if (ref.current) ref.current.value = "";
      setMsg("Couldn't read that picture, so it won't be attached. The lead will still save.");
    }
  }

  return (
    <>
      <input ref={ref} name="card" type="file" accept="image/*" className="file" onChange={onChange} />
      {msg && <div className="small" style={{ marginTop: 4, color: "#b42318" }}>{msg}</div>}
    </>
  );
}
