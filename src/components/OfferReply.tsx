"use client";

// The page behind a candidate's private offer link. The key is after the # so it is never sent in an
// address or written to server logs.
import { type FormEvent, useCallback, useEffect, useState } from "react";
import "@/styles/apply.css";
import "@/styles/candidate-pages.css";

type View = { name: string; job: string; letter: string; status: "sent" | "accepted" | "declined"; signed: boolean; until: string };

async function send<T>(path: string, body: FormData | string): Promise<T> {
  const res = await fetch("/api/offer/" + path, { method: "POST", body, headers: typeof body === "string" ? { "Content-Type": "application/json" } : undefined }).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (!res?.ok) throw new Error(data?.error ?? "Could not reach the server. Please try again.");
  return data as T;
}

export function OfferReply() {
  const [token, setToken] = useState("");
  const [offer, setOffer] = useState<View | null>(null);
  const [failed, setFailed] = useState("");
  const [name, setName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [declining, setDeclining] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (key: string) => {
    try { setOffer(await send<View>("", JSON.stringify({ token: key }))); } catch (e) { setFailed((e as Error).message); }
  }, []);
  useEffect(() => {
    const key = window.location.hash.slice(1);
    setToken(key);
    if (key) void load(key);
    else setFailed("This link is incomplete. Open the whole link you were sent.");
  }, [load]);

  async function answer(response: "accepted" | "declined") {
    if (file && file.size > 4 * 1024 * 1024) return setFailed("The file is larger than 4 MB.");
    setBusy(true); setFailed("");
    const form = new FormData();
    form.set("token", token);
    form.set("response", response);
    form.set("name", name);
    if (file && response === "accepted") form.set("signed", file);
    try {
      await send("response", form);
      setFile(null);
      await load(token);
    } catch (e) { setFailed((e as Error).message); }
    setBusy(false);
  }

  function accept(e: FormEvent) {
    e.preventDefault();
    if (offer?.status === "sent" && name.trim().length < 2) return setFailed("Type your full name to accept.");
    if (offer?.status === "accepted" && !file) return setFailed("Choose your signed letter first.");
    void answer("accepted");
  }

  const upload = (
    <div className="ap__field">
      <span>Signed letter (optional PDF, JPG or PNG, up to 4 MB)</span>
      <div className="own__pick">
        <input id="signed" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <label htmlFor="signed" className="btn btn--ghost">{file ? "Change file" : "Choose file"}</label>
        <span className="muted">{file ? file.name : "No file chosen"}</span>
      </div>
    </div>
  );

  return (
    <section className="band band--paper">
      <div className="wrap own">
        {!offer ? (
          failed ? <><h1>Offer not available</h1><p role="alert">{failed}</p></> : <p className="muted" role="status">Opening your offer…</p>
        ) : (
          <>
            <h1>Your offer: {offer.job}</h1>
            <p className="muted">For {offer.name}. This link works until {offer.until}; keep it private.</p>
            <div className="own__letter">{offer.letter}</div>
            {offer.status === "sent" && (
              <form className="cand" noValidate onSubmit={accept}>
                <div className="ap__field">
                  <label htmlFor="full-name">Type your full name to accept</label>
                  <input id="full-name" autoComplete="name" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                {upload}
                {failed && <p className="ap__failed" role="alert">{failed}</p>}
                <button type="submit" className="btn btn--block" disabled={busy}>{busy ? "Please wait…" : "Accept offer"}</button>
                {declining ? (
                  <button type="button" className="btn btn--ghost btn--block" disabled={busy} onClick={() => void answer("declined")}>Yes, decline this offer</button>
                ) : <button type="button" className="ap__back" onClick={() => setDeclining(true)}>Decline offer</button>}
              </form>
            )}
            {offer.status === "accepted" && (
              <>
                <p className="cand__note" role="status">You accepted this offer. {offer.signed ? "We have your signed letter." : "We will be in touch."}</p>
                {!offer.signed && (
                  <form className="cand" noValidate onSubmit={accept}>
                    {upload}
                    {failed && <p className="ap__failed" role="alert">{failed}</p>}
                    <button type="submit" className="btn" disabled={busy}>{busy ? "Please wait…" : "Send signed letter"}</button>
                  </form>
                )}
              </>
            )}
            {offer.status === "declined" && <p className="cand__note" role="status">You declined this offer. Thank you for letting us know.</p>}
          </>
        )}
      </div>
    </section>
  );
}
