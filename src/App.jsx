import React from "react";
import { useEffect, useState } from "react";
import { Gift, Snowflake, Users, Copy, ArrowRight, RefreshCw, CheckCircle2, LockKeyhole } from "lucide-react";

const API = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const saved = () => {
  try { return JSON.parse(localStorage.getItem("ss-session") || "null"); }
  catch { return null; }
};

async function request(path, options = {}) {
  if (!API) throw new Error("AWS API is not connected yet. Follow the README deployment steps, then add VITE_API_URL.");
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

export default function App() {
  const [session, setSession] = useState(saved);
  const [tab, setTab] = useState("create");
  const [groupName, setGroupName] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [wishlist, setWishlist] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (session) {
      setCode(session.code);
      setName(session.name || "");
      setWishlist(session.wishlist || "");
    }
  }, []);

  function store(next) {
    localStorage.setItem("ss-session", JSON.stringify(next));
    setSession(next);
  }

  async function run(action) {
    setBusy(true); setError(""); setMessage(""); setResult(null);
    try { await action(); }
    catch (e) { setError(e.message || "Something went wrong."); }
    finally { setBusy(false); }
  }

  async function createGroup(e) {
    e.preventDefault();
    await run(async () => {
      const data = await request("/groups", { method: "POST", body: JSON.stringify({ name: groupName.trim() }) });
      const next = { code: data.code, name: "Organizer", token: data.organizerToken, role: "organizer" };
      store(next); setCode(data.code); setMessage("Your group is ready. Share the group code with your friends.");
    });
  }

  async function joinGroup(e) {
    e.preventDefault();
    await run(async () => {
      const data = await request(`/groups/${encodeURIComponent(code.trim().toUpperCase())}/join`, {
        method: "POST", body: JSON.stringify({ name: name.trim(), wishlist: wishlist.trim() })
      });
      const next = { code: code.trim().toUpperCase(), name: name.trim(), wishlist: wishlist.trim(), token: data.participantToken, role: "participant" };
      store(next); setMessage("You joined! Your private access is saved in this browser.");
    });
  }

  async function saveWishlist() {
    await run(async () => {
      await request(`/groups/${session.code}/me`, {
        method: "PATCH", headers: { "x-participant-token": session.token },
        body: JSON.stringify({ wishlist })
      });
      const next = { ...session, wishlist }; store(next);
      setMessage("Your wishlist has been saved.");
    });
  }

  async function drawNames() {
    await run(async () => {
      const data = await request(`/groups/${session.code}/draw`, {
        method: "POST", headers: { "x-organizer-token": session.token }
      });
      setResult(data); setMessage("The draw is complete! Each person can privately check their match.");
    });
  }

  async function revealMatch() {
    await run(async () => {
      const data = await request(`/groups/${session.code}/me`, {
        headers: { "x-participant-token": session.token }
      });
      setResult(data);
    });
  }

  async function copyCode() {
    try { await navigator.clipboard.writeText(session.code); setMessage("Group code copied!"); }
    catch { setMessage(`Your group code is ${session.code}`); }
  }

  function leave() {
    localStorage.removeItem("ss-session"); setSession(null); setResult(null);
    setCode(""); setName(""); setWishlist(""); setMessage("Signed out on this browser.");
  }

  return <main className="page">
    <header className="topbar">
      <a className="brand" href="#"><span className="brand-icon"><Gift size={20}/></span> Secret Santa <b>Sorted</b></a>
      <span className="season"><Snowflake size={15}/> A little Christmas magic</span>
    </header>

    <section className="hero">
      <div className="hero-copy">
        <div className="eyebrow"><span/> CHRISTMAS GIFT EXCHANGE, MADE SIMPLE</div>
        <h1>Give a little joy.<br/><em>Keep the surprise.</em></h1>
        <p>Create a group, invite your friends, and let Secret Santa Sorted make a private gift match for everyone.</p>
        <div className="hero-points"><span><CheckCircle2 size={16}/> Easy group setup</span><span><LockKeyhole size={16}/> Private matches</span></div>
      </div>
      <div className="hero-art"><div className="big-gift"><Gift size={82} strokeWidth={1.2}/></div><span className="spark s1">✦</span><span className="spark s2">✧</span><span className="spark s3">❄</span><div className="art-note">Made for sharing<br/>the festive spirit</div></div>
    </section>

    {session ? <section className="panel session-panel">
      <div className="panel-head"><div><div className="eyebrow">YOUR SECRET SANTA GROUP</div><h2>You're in, {session.name}!</h2></div><button className="text-button" onClick={leave}>Sign out</button></div>
      <div className="code-box"><div><small>GROUP CODE</small><strong>{session.code}</strong></div><button className="secondary" onClick={copyCode}><Copy size={16}/> Copy code</button></div>
      {session.role === "organizer" ? <>
        <p className="hint">Share this code with friends. They can join using the “Join a group” tab. Once everyone has joined, draw the names.</p>
        <button className="primary" disabled={busy} onClick={drawNames}><Gift size={17}/> {busy ? "Drawing..." : "Draw Secret Santa names"} <ArrowRight size={17}/></button>
      </> : <>
        <label className="field-label" htmlFor="wishlist">Your wishlist</label>
        <textarea id="wishlist" value={wishlist} onChange={e=>setWishlist(e.target.value)} placeholder="E.g. books, cosy socks, a coffee mug..." rows="3"/>
        <button className="primary" disabled={busy} onClick={saveWishlist}>Save wishlist</button>
        <button className="secondary reveal" disabled={busy} onClick={revealMatch}><LockKeyhole size={16}/> Reveal my Secret Santa match</button>
      </>}
      {result && <div className="result-card">
        {result.assignments ? <><h3>🎉 Names have been drawn!</h3><p>Participants can now sign in on this browser or their own device to reveal their match.</p></> :
          result.match ? <><small>YOU ARE GIFTING TO</small><h2>{result.match.name}</h2><p><b>Their wishlist:</b> {result.match.wishlist || "No wishlist added yet."}</p></> :
          <p>{result.message || "The draw has not happened yet. Check again later."}</p>}
      </div>}
    </section> : <section className="panel">
      <div className="panel-head"><div><div className="eyebrow">LET'S GET STARTED</div><h2>Start the fun</h2></div><div className="people-icon"><Users size={23}/></div></div>
      <div className="tabs"><button className={tab==="create"?"active":""} onClick={()=>{setTab("create");setError("");setMessage("");}}>Create a group</button><button className={tab==="join"?"active":""} onClick={()=>{setTab("join");setError("");setMessage("");}}>Join a group</button></div>
      {tab === "create" ? <form onSubmit={createGroup}>
        <label className="field-label" htmlFor="group">Group name</label><input id="group" value={groupName} onChange={e=>setGroupName(e.target.value)} placeholder="e.g. College Friends Christmas" required maxLength="50"/>
        <button className="primary" disabled={busy}>{busy ? "Creating..." : "Create my group"} <ArrowRight size={17}/></button>
        <p className="hint">You'll get a unique group code to share with everyone.</p>
      </form> : <form onSubmit={joinGroup}>
        <label className="field-label" htmlFor="code">Group code</label><input id="code" value={code} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="Enter the code from your organiser" required maxLength="10"/>
        <label className="field-label" htmlFor="name">Your name</label><input id="name" value={name} onChange={e=>setName(e.target.value)} placeholder="Enter your name" required maxLength="40"/>
        <label className="field-label" htmlFor="wish">Wishlist (optional)</label><textarea id="wish" value={wishlist} onChange={e=>setWishlist(e.target.value)} placeholder="What would you like to receive?" rows="3"/>
        <button className="primary" disabled={busy}>{busy ? "Joining..." : "Join the group"} <ArrowRight size={17}/></button>
      </form>}
    </section>}

    {error && <div className="notice error">{error}</div>}
    {message && <div className="notice success">{message}</div>}
    <section className="how"><h2>How it works</h2><div className="steps"><div><span>01</span><b>Create or join</b><p>Start a group or enter your friend's code.</p></div><div><span>02</span><b>Add a wishlist</b><p>Share a few gift ideas to help your Santa.</p></div><div><span>03</span><b>Reveal the surprise</b><p>Everyone privately sees who they are gifting.</p></div></div></section>
    <footer>Built with care for the festive season · Secret Santa Sorted</footer>
  </main>;
}
