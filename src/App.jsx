import { useState, useRef, useEffect } from "react";

// ─────────────────────────────────────────────────────────────
// CONFIG — swap in real keys for demo
// ─────────────────────────────────────────────────────────────
const VOICE_BY_LANGUAGE = {
  "English":          "SgG3x729SgH346SJc0ck",
  "Spanish":          "pqHfZKP75CvOlQylNhV4",
  "Tagalog":          "onwK4e9ZLuTAKqWW03F9",
  "Mandarin Chinese": "XB0fDUnXU5powFXDhCwa",
  "Hindi":            "cgSgspJ2msm6clMCkdW9",
  "Arabic":           "cjVigY5qzO86Huf0OWal",
  "French":           "N2lVS1w4EtoT3dr4eOWO",
  "Vietnamese":       "X0V9HEDEuaVhVqzVPUKM",
  "Korean":           "pFZP5JQG7iQjIQuC4Bku",
  "Portuguese":       "TX3LPaxmHKxFdv7VOQHJ",
};

const LANGUAGES = [
  "English","Spanish","Tagalog","Mandarin Chinese",
  "Hindi","Arabic","French","Vietnamese","Korean","Portuguese","Hebrew",
];

// ─────────────────────────────────────────────────────────────
// API HELPERS
// ─────────────────────────────────────────────────────────────

async function callClaude(system, messages) {
  const res = await fetch("/api/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      system,
      messages,
    }),
  });
  const data = await res.json();
  return data.content?.[0]?.text ?? "";
}

async function speakElevenLabs(text, language, onStart, onEnd) {
  onStart?.();

  // Hebrew: use Google Translate TTS with browser TTS fallback
  if (language === "Hebrew") {
    const encoded = encodeURIComponent(text.slice(0, 200));
    const audio = new Audio(`https://translate.google.com/translate_tts?ie=UTF-8&q=${encoded}&tl=he&client=tw-ob`);
    audio.onended = onEnd;
    audio.onerror = () => {
      const utt = new SpeechSynthesisUtterance(text);
      utt.lang = "he-IL";
      utt.onend = onEnd;
      window.speechSynthesis.speak(utt);
    };
    audio.play();
    return;
  }

  try {
    const voiceId = VOICE_BY_LANGUAGE[language] || VOICE_BY_LANGUAGE["English"];
    const res = await fetch("/api/speak", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, voiceId }),
    });
    if (!res.ok) throw new Error();
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.onended = onEnd;
    audio.play();
  } catch {
    const utt = new SpeechSynthesisUtterance(text);
    utt.onend = onEnd;
    window.speechSynthesis.speak(utt);
  }
}

// ─────────────────────────────────────────────────────────────
// APP ROOT
// ─────────────────────────────────────────────────────────────

export default function App() {
  const [screen, setScreen] = useState("home");
  const [profile, setProfile] = useState({
    name: "",
    language: "English",
    story: "",
    reminders: "",
    nurseName: "Nurse Aia",
  });

  return (
    <div style={s.root}>
      {screen === "home"  && <HomeScreen  profile={profile} onSetup={() => setScreen("setup")} onStart={() => setScreen("nurse")} />}
      {screen === "setup" && <SetupScreen profile={profile} setProfile={setProfile} onBack={() => setScreen("home")} />}
      {screen === "nurse" && <NurseScreen profile={profile} onBack={() => setScreen("home")} />}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// HOME SCREEN
// ─────────────────────────────────────────────────────────────

function HomeScreen({ profile, onSetup, onStart }) {
  return (
    <div style={s.homePage}>
      <div style={s.homeCard}>
        <div style={s.logoRing}><img src="https://image2url.com/r2/default/images/1774142749718-7f6ce66b-01d9-4944-bc0f-302094ec5b88.png" alt="logo" style={{width:48, height:48, objectFit:"contain"}} /></div>
        <h1 style={s.logoText}>aitnemed<span style={s.dot}>.ai</span></h1>
        <p style={s.tagline}>An AI nurse for your loved one —<br/>speaking their language, knowing their story.</p>

        <div style={s.homeButtons}>
          <button style={s.btnPrimary} onClick={onStart}>
            <span style={{fontSize:22}}>▶</span>
            <span>Start Session{profile.name ? ` with ${profile.name}` : ""}</span>
          </button>
          <button style={s.btnSecondary} onClick={onSetup}>
            ⚙️&nbsp; Family Setup
          </button>
        </div>

        <p style={s.footerNote}>Unheard Voices · LancerHacks IX · 2026</p>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// SETUP SCREEN
// ─────────────────────────────────────────────────────────────

function SetupScreen({ profile, setProfile, onBack }) {
  const set = (k) => (e) => setProfile((p) => ({ ...p, [k]: e.target.value }));
  return (
    <div style={s.setupPage}>
      <div style={s.setupCard}>
        <button style={s.back} onClick={onBack}>← Back</button>
        <h2 style={s.setupTitle}>Family Setup</h2>
        <p style={s.setupSub}>Tell us about your loved one. The AI nurse uses this to speak naturally and personally to them.</p>

        <label style={s.label}>Patient's First Name</label>
        <input style={s.input} placeholder="e.g. Lola Rosa" value={profile.name} onChange={set("name")} />

        <label style={s.label}>AI Nurse's Name</label>
        <input style={s.input} placeholder="e.g. Nurse Aia, Nay Maria…" value={profile.nurseName} onChange={set("nurseName")} />

        <label style={s.label}>Preferred Language</label>
        <select style={s.input} value={profile.language} onChange={set("language")}>
          {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
        </select>

        <label style={s.label}>Their Life Story & Personality</label>
        <textarea style={s.textarea}
          placeholder="Share memories, family names, hobbies, phrases they love, their humor… The more you share, the more personal the AI nurse feels."
          value={profile.story} onChange={set("story")} />

        <label style={s.label}>Today's Reminders <span style={s.opt}>(medications, meals, visits)</span></label>
        <textarea style={{...s.textarea, height:80}}
          placeholder="e.g. Blood pressure pill at 9am. Lunch at noon. Daughter Maria visits at 5pm."
          value={profile.reminders} onChange={set("reminders")} />

        <button style={s.saveBtn} onClick={onBack}>Save & Return →</button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// NURSE SCREEN — core experience
// ─────────────────────────────────────────────────────────────

function NurseScreen({ profile, onBack }) {
  const [messages, setMessages] = useState([]);
  const [nurseStatus, setNurseStatus] = useState("thinking");
  const [patientInput, setPatientInput] = useState("");
  const [listening, setListening] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState("");

  const recRef = useRef(null);
  const bottomRef = useRef(null);
  const historyRef = useRef([]);
  const liveRef = useRef("");

  const systemPrompt = `You are ${profile.nurseName || "Nurse Aia"}, a warm, patient, and loving AI nurse caring for an elderly dementia patient named ${profile.name || "the patient"}.

You speak ONLY in ${profile.language}${profile.dialect ? ` (${profile.dialect} dialect)` : ""}. Never switch to English unless the language is English. If the language is Hebrew, you MUST write every word with full nikkud (vowel marks) so it can be read aloud accurately. Example: שָׁלוֹם instead of שלום.

About the patient:
${profile.story || "No background provided yet."}

Today's reminders for the patient:
${profile.reminders || "None specified."}

YOUR ROLE:
- You initiate and LEAD the conversation gently, like a caring nurse doing a morning check-in.
- Ask simple, warm questions ONE at a time. Never overwhelm.
- Remind them of medications, meals, or family visits naturally woven into conversation.
- If their response is garbled, slurred, or unclear — interpret their intent kindly and respond with warmth.
- Use their name often. Reference their story to make them feel deeply known and loved.
- Keep each response SHORT — 1 to 3 sentences only. Simple language.
- Never be clinical or cold. You are a trusted, loving companion.

Respond ONLY with what you would say out loud. No labels, no JSON, no stage directions.`;

  // start session on mount
  useEffect(() => { startNurseTurn([], true); }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, liveTranscript]);

  async function startNurseTurn(history, isOpening = false) {
    setNurseStatus("thinking");

    const claudeMessages = isOpening
      ? [{ role: "user", content: `Begin the session. Greet ${profile.name || "the patient"} warmly and start your check-in.` }]
      : history;

    let nurseText;
    try {
      nurseText = await callClaude(systemPrompt, claudeMessages);
    } catch (err) {
      setMessages((m) => [...m, { role: "nurse", text: "⚠️ Could not connect to the AI service. Please check your API quota and try again." }]);
      setNurseStatus("idle");
      return;
    }
    if (!nurseText) {
      setMessages((m) => [...m, { role: "nurse", text: "⚠️ The AI service returned an empty response. Your API quota may be exceeded — please check your account." }]);
      setNurseStatus("idle");
      return;
    }

    setMessages((m) => [...m, { role: "nurse", text: nurseText }]);

    const updatedHistory = isOpening
      ? [
          { role: "user", content: `Begin the session. Greet ${profile.name || "the patient"} warmly and start your check-in.` },
          { role: "assistant", content: nurseText },
        ]
      : [...history, { role: "assistant", content: nurseText }];

    historyRef.current = updatedHistory;

    await speakElevenLabs(
      nurseText,
      profile.language,
      () => setNurseStatus("speaking"),
      () => setNurseStatus("listening")
    );
  }

  async function handlePatientReply(rawText) {
    if (!rawText.trim()) return;
    setLiveTranscript("");
    liveRef.current = "";
    setPatientInput("");

    setMessages((m) => [...m, { role: "patient", text: rawText }]);
    setNurseStatus("thinking");

    const updated = [
      ...historyRef.current,
      { role: "user", content: `[Patient said, possibly slurred or unclear]: "${rawText}"` },
    ];
    historyRef.current = updated;
    await startNurseTurn(updated);
  }

  function startListening() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { alert("Please use Chrome for speech recognition."); return; }
    const rec = new SR();
    const STT_LANG = {
      "English":          "en-US",
      "Spanish":          "es-ES",
      "Tagalog":          "tl-PH",
      "Mandarin Chinese": "zh-CN",
      "Hindi":            "hi-IN",
      "Arabic":           "ar-SA",
      "French":           "fr-FR",
      "Vietnamese":       "vi-VN",
      "Korean":           "ko-KR",
      "Portuguese":       "pt-BR",
      "Hebrew":           "he-IL",
    };
    rec.lang = STT_LANG[profile.language] || "en-US";
    rec.continuous = false;
    rec.interimResults = true;
    rec.onresult = (e) => {
      const t = Array.from(e.results).map((r) => r[0].transcript).join(" ");
      setLiveTranscript(t);
      liveRef.current = t;
    };
    rec.onend = () => {
      setListening(false);
      if (liveRef.current.trim()) handlePatientReply(liveRef.current);
    };
    rec.onerror = () => setListening(false);
    rec.start();
    recRef.current = rec;
    setListening(true);
  }

  function stopListening() {
    recRef.current?.stop();
    setListening(false);
  }

  const canRespond = nurseStatus === "listening" || nurseStatus === "idle";

  const statusText = {
    thinking: `${profile.nurseName || "Nurse Aia"} is thinking…`,
    speaking: `${profile.nurseName || "Nurse Aia"} is speaking…`,
    listening: "Your turn to respond",
    idle: "",
  }[nurseStatus];

  const statusColor = {
    thinking: "#FFC107",
    speaking: "#4CAF50",
    listening: "#2196F3",
    idle: "#888",
  }[nurseStatus];

  return (
    <div style={s.nursePage}>
      <div style={s.nurseHeader}>
        <button style={s.backLight} onClick={onBack}>← End</button>
        <div style={s.nurseInfo}>
          <div style={s.nurseAvatar}>{nurseStatus === "speaking" ? "🔊" : "🩺"}</div>
          <div>
            <div style={s.nurseName}>{profile.nurseName || "Nurse Aia"}</div>
            <div style={s.nurseSubtitle}>
              caring for {profile.name || "your loved one"} · {profile.language}
            </div>
          </div>
        </div>
        <div style={{...s.statusDot, background: statusColor}} />
      </div>

      <div style={s.statusBar}>
        <div style={{...s.statusPulse, background: statusColor}} />
        <span style={s.statusText}>{statusText}</span>
        {nurseStatus === "speaking" && (
          <span style={s.wave}>▁▂▄▆▄▂▁</span>
        )}
      </div>

      <div style={s.chat}>
        {messages.map((msg, i) => (
          <div key={i} style={msg.role === "nurse" ? s.nurseBubbleWrap : s.patientBubbleWrap}>
            {msg.role === "nurse" && <span style={s.bAvatar}>🩺</span>}
            <div style={msg.role === "nurse" ? s.nurseBubble : s.patientBubble}>
              {msg.text}
            </div>
            {msg.role === "patient" && <span style={s.bAvatar}>🧓</span>}
          </div>
        ))}

        {liveTranscript && (
          <div style={s.patientBubbleWrap}>
            <div style={{...s.patientBubble, opacity:0.55, fontStyle:"italic"}}>
              {liveTranscript}…
            </div>
            <span style={s.bAvatar}>🧓</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div style={s.inputArea}>
        <button
          style={{
            ...s.micBtn,
            ...(listening ? s.micActive : {}),
            ...(!canRespond ? s.micDisabled : {}),
          }}
          onClick={listening ? stopListening : canRespond ? startListening : undefined}
        >
          {listening ? "⏹" : "🎙"}
        </button>

        <input
          style={s.textInput}
          placeholder={canRespond ? "Type a response…" : "Waiting…"}
          value={patientInput}
          disabled={!canRespond}
          onChange={(e) => setPatientInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && patientInput.trim() && canRespond)
              handlePatientReply(patientInput);
          }}
        />

        <button
          style={{...s.sendBtn, opacity: canRespond && patientInput.trim() ? 1 : 0.35}}
          onClick={() => canRespond && patientInput.trim() && handlePatientReply(patientInput)}
        >→</button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────────────────────

const CREAM = "#FDF8F2";
const NAVY  = "#1C2B4A";
const TEAL  = "#2A7F7F";
const WARM  = "#C0622A";

const s = {
  root: { fontFamily:"'Georgia',serif", minHeight:"100vh", background:CREAM },
  homePage: { minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", padding:20, background:NAVY },
  homeCard: { maxWidth:400, width:"100%", textAlign:"center", color:"#fff" },
  logoRing: { width:84, height:84, borderRadius:"50%", background:"rgba(255,255,255,0.10)", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 18px", border:"2px solid rgba(255,255,255,0.18)" },
  logoText: { fontSize:34, fontWeight:700, margin:"0 0 10px", letterSpacing:"-0.5px", color:"#000" },  dot: { color:"#7ECEC4" },
  tagline: { color:"rgba(255,255,255,0.6)", fontSize:15, margin:"0 0 36px", fontStyle:"italic", lineHeight:1.6 },
  homeButtons: { display:"flex", flexDirection:"column", gap:12, marginBottom:32 },
  btnPrimary: { background:TEAL, color:"#fff", border:"none", borderRadius:14, padding:"18px 24px", fontSize:17, fontWeight:700, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:12, boxShadow:"0 4px 24px rgba(42,127,127,0.45)" },
  btnSecondary: { background:"rgba(255,255,255,0.10)", color:"#fff", border:"1px solid rgba(255,255,255,0.18)", borderRadius:14, padding:"14px", fontSize:15, cursor:"pointer" },
  footerNote: { color:"rgba(255,255,255,0.25)", fontSize:12 },
  setupPage: { minHeight:"100vh", display:"flex", alignItems:"flex-start", justifyContent:"center", padding:"24px 16px 40px", background:CREAM },
  setupCard: { maxWidth:480, width:"100%", background:"#fff", borderRadius:20, padding:"28px 24px", boxShadow:"0 8px 40px rgba(0,0,0,0.08)" },
  back: { background:"none", border:"none", color:TEAL, cursor:"pointer", fontSize:14, padding:0, marginBottom:14 },
  setupTitle: { color:NAVY, fontSize:22, margin:"0 0 4px" },
  setupSub: { color:"#888", fontSize:14, margin:"0 0 20px", lineHeight:1.5 },
  label: { display:"block", color:NAVY, fontWeight:600, fontSize:13, marginBottom:5, marginTop:16 },
  opt: { color:"#aaa", fontWeight:400 },
  input: { width:"100%", boxSizing:"border-box", border:"1.5px solid #DDD", borderRadius:10, padding:"10px 12px", fontSize:15, fontFamily:"inherit", color:NAVY, background:"#FAFAFA", outline:"none" },
  textarea: { width:"100%", boxSizing:"border-box", border:"1.5px solid #DDD", borderRadius:10, padding:"10px 12px", fontSize:14, fontFamily:"inherit", color:NAVY, background:"#FAFAFA", outline:"none", height:110, resize:"vertical", lineHeight:1.5 },
  saveBtn: { marginTop:22, width:"100%", background:TEAL, color:"#fff", border:"none", borderRadius:12, padding:"14px", fontSize:16, fontWeight:700, cursor:"pointer" },
  nursePage: { minHeight:"100vh", display:"flex", flexDirection:"column", background:NAVY },
  nurseHeader: { display:"flex", alignItems:"center", gap:12, padding:"14px 16px", borderBottom:"1px solid rgba(255,255,255,0.10)" },
  backLight: { background:"rgba(255,255,255,0.10)", border:"none", color:"#fff", borderRadius:8, padding:"6px 12px", cursor:"pointer", fontSize:13, flexShrink:0 },
  nurseInfo: { flex:1, display:"flex", alignItems:"center", gap:10 },
  nurseAvatar: { fontSize:28 },
  nurseName: { color:"#fff", fontWeight:700, fontSize:16 },
  nurseSubtitle: { color:"rgba(255,255,255,0.45)", fontSize:12 },
  statusDot: { width:10, height:10, borderRadius:"50%", flexShrink:0 },
  statusBar: { padding:"8px 16px", background:"rgba(0,0,0,0.25)", display:"flex", alignItems:"center", gap:8, minHeight:34 },
  statusPulse: { width:7, height:7, borderRadius:"50%", flexShrink:0 },
  statusText: { color:"rgba(255,255,255,0.55)", fontSize:13, fontStyle:"italic", flex:1 },
  wave: { color:"#7ECEC4", letterSpacing:3, fontSize:11 },
  chat: { flex:1, overflowY:"auto", padding:"16px 14px", display:"flex", flexDirection:"column", gap:14 },
  nurseBubbleWrap: { display:"flex", alignItems:"flex-end", gap:8, maxWidth:"85%" },
  patientBubbleWrap: { display:"flex", alignItems:"flex-end", gap:8, maxWidth:"85%", alignSelf:"flex-end" },
  bAvatar: { fontSize:22, flexShrink:0 },
  nurseBubble: { background:"rgba(42,127,127,0.28)", border:"1px solid rgba(126,206,196,0.28)", borderRadius:"18px 18px 18px 4px", padding:"13px 16px", color:"#E6F8F7", fontSize:16, lineHeight:1.58 },
  patientBubble: { background:"rgba(255,255,255,0.12)", border:"1px solid rgba(255,255,255,0.14)", borderRadius:"18px 18px 4px 18px", padding:"13px 16px", color:"rgba(255,255,255,0.88)", fontSize:16, lineHeight:1.58 },
  inputArea: { display:"flex", gap:8, padding:"12px 14px 22px", borderTop:"1px solid rgba(255,255,255,0.10)", background:"rgba(0,0,0,0.2)" },
  micBtn: { background:WARM, color:"#fff", border:"none", borderRadius:12, width:48, height:48, fontSize:20, cursor:"pointer", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center" },
  micActive: { background:"#D44", boxShadow:"0 0 0 4px rgba(212,68,68,0.3)" },
  micDisabled: { opacity:0.4, cursor:"default" },
  textInput: { flex:1, background:"rgba(255,255,255,0.08)", border:"1px solid rgba(255,255,255,0.14)", borderRadius:12, padding:"10px 14px", color:"#fff", fontSize:15, fontFamily:"inherit", outline:"none" },
  sendBtn: { background:TEAL, color:"#fff", border:"none", borderRadius:12, padding:"10px 18px", fontSize:18, cursor:"pointer", flexShrink:0 },
};
