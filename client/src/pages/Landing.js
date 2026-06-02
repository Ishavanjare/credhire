import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";

const TABS = {
  uni: [
    { num: "01", icon: "📝", title: "Register Institution", desc: "Create a verified university account with digital signature credentials." },
    { num: "02", icon: "🔐", title: "Sign & Upload", desc: "Cryptographically sign degree certificates before anchoring to the blockchain." },
    { num: "03", icon: "⛓️", title: "Anchor to Chain", desc: "Certificates are immutably stored — no alterations, ever." },
  ],
  student: [
    { num: "01", icon: "👤", title: "Create Profile", desc: "Sign up and link your student ID to your verified institution." },
    { num: "02", icon: "📥", title: "Claim Credentials", desc: "Your university-issued certificates appear in your digital wallet automatically." },
    { num: "03", icon: "🔗", title: "Share Anywhere", desc: "Send a verification link to any recruiter — no paperwork, no delays." },
  ],
  recruiter: [
    { num: "01", icon: "🔍", title: "Receive a Link", desc: "Candidates share a unique verification URL directly from their wallet." },
    { num: "02", icon: "✅", title: "One-Click Verify", desc: "Click verify — our system cross-checks the blockchain in under a second." },
    { num: "03", icon: "🤝", title: "Hire with Confidence", desc: "Make offers knowing qualifications are 100% authentic and tamper-proof." },
  ],
};

const FAQS = [
  { q: "Why blockchain over a central database?", a: "Blockchains are decentralized and immutable — no single party can alter a record. A central database can be hacked, corrupted, or manipulated. Blockchain removes that single point of failure entirely." },
  { q: "Who can join CredHire?", a: "Students, accredited universities, and recruiters (individual or enterprise) can all register. Universities go through a brief verification process before they can issue credentials." },
  { q: "How long does verification take?", a: "Typically under one second. Once a credential is on-chain, any recruiter with a verification link gets an instant cryptographic confirmation — no back-and-forth with the university required." },
  { q: "Is my data private?", a: "Yes. Only a cryptographic hash is stored on-chain — never personal data. Students control access through permissioned sharing links that can be revoked at any time." },
  { q: "What does it cost?", a: "Free for students. Universities pay a small per-issuance fee. Recruiters get 10 free verifications per month, with enterprise plans available for high-volume hiring." },
];

const FEATURES = [
  { icon: "⚡", title: "Instant Verification", desc: "Sub-second blockchain queries replace weeks of manual checks." },
  { icon: "🛡️", title: "Tamper-Proof", desc: "Cryptographic seals make credential forgery mathematically impossible." },
  { icon: "🌐", title: "Global Standard", desc: "Compatible with international hiring workflows and ATS platforms." },
  { icon: "🔒", title: "Privacy First", desc: "Students control what data is shared and with whom, always." },
];

function useCountUp(target, started, suffix = "") {
  const [value, setValue] = useState("0");
  useEffect(() => {
    if (!started) return;
    const duration = 1800;
    const start = performance.now();
    const format = (n) =>
      n >= 1000 ? (n / 1000).toFixed(1) + "k" + suffix : Math.round(n) + suffix;
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      setValue(format(Math.round(ease * target)));
      if (p < 1) requestAnimationFrame(tick);
      else setValue(format(target));
    };
    requestAnimationFrame(tick);
  }, [started, target, suffix]);
  return value;
}

function StepCard({ num, icon, title, desc }) {
  return (
    <div className="ch-step-card">
      <div className="ch-step-num">{num}</div>
      <div className="ch-step-icon">{icon}</div>
      <div className="ch-step-title">{title}</div>
      <div className="ch-step-desc">{desc}</div>
    </div>
  );
}

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`ch-faq-item${open ? " open" : ""}`}>
      <button className="ch-faq-q" onClick={() => setOpen((o) => !o)}>
        <span>{q}</span>
        <span className="ch-faq-icon">{open ? "×" : "+"}</span>
      </button>
      {open && <div className="ch-faq-a">{a}</div>}
    </div>
  );
}

function Landing() {
  const [active, setActive] = useState("home");
  const [tab, setTab] = useState("uni");
  const [statsStarted, setStatsStarted] = useState(false);
  const statsRef = useRef(null);

  const count1 = useCountUp(12000, statsStarted);
  const count2 = useCountUp(340, statsStarted);
  const count3 = useCountUp(98, statsStarted, "%");

  useEffect(() => {
    const handleScroll = () => {
      const sections = ["home", "action", "faq", "contact"];
      sections.forEach((id) => {
        const el = document.getElementById(id);
        if (el) {
          const top = el.offsetTop - 120;
          const bottom = top + el.offsetHeight;
          if (window.scrollY >= top && window.scrollY < bottom) setActive(id);
        }
      });
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setStatsStarted(true); observer.disconnect(); } },
      { threshold: 0.3 }
    );
    if (statsRef.current) observer.observe(statsRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;600;700;800&family=DM+Mono:wght@400;500&display=swap');

        .ch-wrap { background: #020b18; color: #f0f6ff; font-family: 'Sora', sans-serif; min-height: 100vh; overflow-x: hidden; }

        .ch-bg-grid {
          position: fixed; top: 0; left: 0; width: 100%; height: 100%;
          background-image: linear-gradient(rgba(59,130,246,0.04) 1px, transparent 1px), linear-gradient(90deg,rgba(59,130,246,0.04) 1px,transparent 1px);
          background-size: 40px 40px; pointer-events: none; z-index: 0;
        }
        .ch-bg-glow {
          position: fixed; top: -200px; left: 50%; transform: translateX(-50%);
          width: 800px; height: 600px;
          background: radial-gradient(ellipse, rgba(59,130,246,0.12) 0%, transparent 70%);
          pointer-events: none; z-index: 0;
        }

        /* NAV */
        .ch-nav {
          position: fixed; top: 0; width: 100%; z-index: 100;
          background: rgba(2,11,24,0.75); backdrop-filter: blur(20px);
          border-bottom: 1px solid rgba(59,130,246,0.2);
        }
        .ch-nav-inner {
          max-width: 1100px; margin: 0 auto;
          display: flex; justify-content: space-between; align-items: center;
          height: 64px; padding: 0 1.5rem;
        }
        .ch-logo { font-size: 1.4rem; font-weight: 800; letter-spacing: -0.5px; background: linear-gradient(135deg,#fff 40%,#60a5fa); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .ch-logo span { -webkit-text-fill-color: #3b82f6; }
        .ch-nav-links { display: flex; align-items: center; gap: 2rem; }
        .ch-nav-links a { font-size: 0.875rem; color: #7ca3cc; text-decoration: none; transition: color 0.2s; }
        .ch-nav-links a:hover, .ch-nav-links a.active { color: #f0f6ff; }
        .ch-nav-links a.active { border-bottom: 2px solid #3b82f6; padding-bottom: 2px; }
        .ch-btn-nav { padding: 0.45rem 1.1rem; background: #3b82f6; color: #fff; border: none; border-radius: 8px; font-family: 'Sora',sans-serif; font-size: 0.85rem; font-weight: 600; cursor: pointer; text-decoration: none; transition: all 0.2s; }
        .ch-btn-nav:hover { background: #2563eb; transform: translateY(-1px); }

        /* HERO */
        .ch-hero {
          min-height: 100vh; display: flex; flex-direction: column; justify-content: center;
          align-items: center; text-align: center; padding: 6rem 2rem 4rem;
          position: relative; z-index: 1;
        }
        .ch-badge {
          display: inline-flex; align-items: center; gap: 0.5rem;
          padding: 0.35rem 1rem; margin-bottom: 2rem;
          border: 1px solid rgba(59,130,246,0.4); border-radius: 999px;
          font-size: 0.75rem; color: #93c5fd; background: rgba(59,130,246,0.08);
          font-family: 'DM Mono', monospace; letter-spacing: 0.05em;
        }
        .ch-badge-dot { width: 6px; height: 6px; border-radius: 50%; background: #22d3ee; animation: ch-pulse 2s infinite; }
        @keyframes ch-pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
        .ch-hero-title { font-size: clamp(3rem,8vw,5.5rem); font-weight: 800; line-height: 1.0; letter-spacing: -2px; margin-bottom: 1.5rem; }
        .ch-hero-title .blue { background: linear-gradient(135deg,#60a5fa,#818cf8); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .ch-hero-sub { font-size: clamp(0.95rem,2vw,1.1rem); color: #7ca3cc; max-width: 540px; line-height: 1.8; margin-bottom: 3rem; font-weight: 300; }
        .ch-hero-btns { display: flex; gap: 1rem; flex-wrap: wrap; justify-content: center; margin-bottom: 4rem; }
        .ch-btn-primary { padding: 0.75rem 2rem; background: #3b82f6; color: #fff; border: none; border-radius: 10px; font-family: 'Sora',sans-serif; font-size: 0.95rem; font-weight: 600; cursor: pointer; transition: all 0.25s; text-decoration: none; display: inline-block; }
        .ch-btn-primary:hover { background: #2563eb; transform: translateY(-2px); }
        .ch-btn-outline { padding: 0.75rem 2rem; background: transparent; color: #f0f6ff; border: 1px solid rgba(59,130,246,0.2); border-radius: 10px; font-family: 'Sora',sans-serif; font-size: 0.95rem; font-weight: 500; cursor: pointer; transition: all 0.25s; text-decoration: none; display: inline-block; }
        .ch-btn-outline:hover { border-color: #3b82f6; color: #60a5fa; }
        .ch-stats { display: flex; gap: 2.5rem; flex-wrap: wrap; justify-content: center; padding-top: 2rem; border-top: 1px solid rgba(59,130,246,0.2); max-width: 600px; }
        .ch-stat-num { font-size: 1.6rem; font-weight: 700; }
        .ch-stat-label { font-size: 0.75rem; color: #7ca3cc; margin-top: 2px; letter-spacing: 0.04em; }
        .ch-scroll-down { position: absolute; bottom: 2.5rem; left: 50%; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: 6px; opacity: 0.5; animation: ch-bounce 2s infinite; }
        @keyframes ch-bounce { 0%,100%{transform:translateX(-50%) translateY(0);opacity:0.4} 50%{transform:translateX(-50%) translateY(6px);opacity:0.7} }
        .ch-scroll-line { width: 1px; height: 36px; background: linear-gradient(to bottom,transparent,#3b82f6); }
        .ch-scroll-text { font-size: 0.65rem; color: #7ca3cc; letter-spacing: 0.15em; text-transform: uppercase; }

        /* SECTIONS */
        .ch-section { position: relative; z-index: 1; padding: 7rem 2rem; }
        .ch-section-dark { background: #061222; }
        .ch-max { max-width: 1100px; margin: 0 auto; }
        .ch-section-label { font-family: 'DM Mono',monospace; font-size: 0.72rem; color: #3b82f6; letter-spacing: 0.15em; text-transform: uppercase; margin-bottom: 0.75rem; text-align: center; }
        .ch-section-title { font-size: clamp(1.8rem,4vw,2.8rem); font-weight: 700; text-align: center; margin-bottom: 1rem; letter-spacing: -0.5px; }
        .ch-section-sub { text-align: center; color: #7ca3cc; font-weight: 300; max-width: 480px; margin: 0 auto 4rem; font-size: 0.95rem; line-height: 1.7; }

        /* TABS */
        .ch-tabs { display: flex; justify-content: center; gap: 0.5rem; margin-bottom: 3rem; flex-wrap: wrap; }
        .ch-tab { padding: 0.5rem 1.25rem; border: 1px solid rgba(59,130,246,0.2); background: transparent; color: #7ca3cc; border-radius: 999px; font-family: 'Sora',sans-serif; font-size: 0.82rem; font-weight: 500; cursor: pointer; transition: all 0.2s; }
        .ch-tab:hover, .ch-tab.active { background: rgba(59,130,246,0.12); border-color: rgba(59,130,246,0.5); color: #f0f6ff; }
        .ch-tab.active { color: #60a5fa; }

        /* STEP CARDS */
        .ch-steps-grid { display: grid; grid-template-columns: repeat(auto-fit,minmax(260px,1fr)); gap: 1.25rem; }
        .ch-step-card { background: rgba(6,18,34,0.8); border: 1px solid rgba(59,130,246,0.2); border-radius: 16px; padding: 2rem 1.75rem; transition: all 0.3s; cursor: default; position: relative; overflow: hidden; }
        .ch-step-card::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 2px; background: linear-gradient(90deg,transparent,#3b82f6,transparent); opacity: 0; transition: opacity 0.3s; }
        .ch-step-card:hover { border-color: rgba(59,130,246,0.4); transform: translateY(-4px); }
        .ch-step-card:hover::before { opacity: 1; }
        .ch-step-num { font-family: 'DM Mono',monospace; font-size: 0.7rem; color: #3b82f6; letter-spacing: 0.1em; margin-bottom: 1.25rem; }
        .ch-step-icon { width: 44px; height: 44px; border-radius: 12px; background: rgba(59,130,246,0.12); border: 1px solid rgba(59,130,246,0.2); display: flex; align-items: center; justify-content: center; font-size: 1.2rem; margin-bottom: 1.25rem; }
        .ch-step-title { font-size: 1rem; font-weight: 600; margin-bottom: 0.5rem; }
        .ch-step-desc { font-size: 0.85rem; color: #7ca3cc; line-height: 1.7; }

        /* FEATURES */
        .ch-features-grid { display: grid; grid-template-columns: repeat(auto-fit,minmax(220px,1fr)); border: 1px solid rgba(59,130,246,0.2); border-radius: 20px; overflow: hidden; }
        .ch-feat { padding: 2rem 1.75rem; background: #061222; transition: background 0.3s; position: relative; }
        .ch-feat:not(:last-child) { border-right: 1px solid rgba(59,130,246,0.15); }
        .ch-feat:hover { background: rgba(59,130,246,0.05); }
        .ch-feat-icon { font-size: 1.3rem; margin-bottom: 1rem; }
        .ch-feat-title { font-size: 0.9rem; font-weight: 600; margin-bottom: 0.4rem; }
        .ch-feat-desc { font-size: 0.8rem; color: #7ca3cc; line-height: 1.65; }

        /* FAQ */
        .ch-faq-list { max-width: 680px; margin: 0 auto; }
        .ch-faq-item { border-bottom: 1px solid rgba(59,130,246,0.2); }
        .ch-faq-q { width: 100%; background: none; border: none; display: flex; justify-content: space-between; align-items: center; padding: 1.25rem 0; color: #f0f6ff; font-family: 'Sora',sans-serif; font-size: 0.95rem; font-weight: 500; cursor: pointer; text-align: left; gap: 1rem; transition: color 0.2s; }
        .ch-faq-q:hover { color: #60a5fa; }
        .ch-faq-icon { width: 26px; height: 26px; border-radius: 50%; border: 1px solid rgba(59,130,246,0.3); display: flex; align-items: center; justify-content: center; font-size: 1rem; flex-shrink: 0; color: #3b82f6; transition: all 0.3s; }
        .ch-faq-item.open .ch-faq-icon { background: #3b82f6; color: #fff; border-color: #3b82f6; }
        .ch-faq-a { font-size: 0.87rem; color: #7ca3cc; line-height: 1.8; padding-bottom: 1.25rem; }

        /* CONTACT */
        .ch-contact-card { max-width: 540px; margin: 0 auto; background: rgba(6,18,34,0.8); border: 1px solid rgba(59,130,246,0.2); border-radius: 24px; padding: 3rem; text-align: center; }
        .ch-contact-icon { width: 56px; height: 56px; border-radius: 16px; background: rgba(59,130,246,0.12); border: 1px solid rgba(59,130,246,0.25); display: flex; align-items: center; justify-content: center; font-size: 1.5rem; margin: 0 auto 1.5rem; }
        .ch-contact-title { font-size: 1.5rem; font-weight: 700; margin-bottom: 0.75rem; }
        .ch-contact-note { font-size: 0.82rem; color: #7ca3cc; margin-top: 0.75rem; }
        .ch-email-link { font-family: 'DM Mono',monospace; font-size: 0.95rem; color: #60a5fa; border: 1px solid rgba(59,130,246,0.2); border-radius: 8px; padding: 0.6rem 1.25rem; display: inline-block; background: rgba(59,130,246,0.06); transition: all 0.2s; text-decoration: none; }
        .ch-email-link:hover { border-color: #3b82f6; background: rgba(59,130,246,0.12); }
        .ch-contact-actions { margin-top: 2rem; padding-top: 1.5rem; border-top: 1px solid rgba(59,130,246,0.15); display: flex; gap: 0.75rem; justify-content: center; flex-wrap: wrap; }

        /* FOOTER */
        .ch-footer { padding: 2rem; text-align: center; border-top: 1px solid rgba(59,130,246,0.15); font-size: 0.78rem; color: #7ca3cc; position: relative; z-index: 1; }
        .ch-footer-name { font-weight: 600; color: #f0f6ff; margin-bottom: 0.4rem; }

        @media (max-width: 640px) {
          .ch-nav-links { gap: 1rem; }
          .ch-nav-links a:not(.ch-btn-nav) { display: none; }
          .ch-feat:not(:last-child) { border-right: none; border-bottom: 1px solid rgba(59,130,246,0.15); }
        }
      `}</style>

      <div className="ch-wrap">
        <div className="ch-bg-grid" />
        <div className="ch-bg-glow" />

        {/* NAV */}
        <nav className="ch-nav">
          <div className="ch-nav-inner">
            <div className="ch-logo">Cred<span>Hire</span></div>
            <div className="ch-nav-links">
              {[["home", "Home"], ["action", "How It Works"], ["faq", "FAQ"], ["contact", "Contact"]].map(([id, label]) => (
                <a key={id} href={`#${id}`} className={active === id ? "active" : ""}>{label}</a>
              ))}
              <Link to="/login" className="ch-btn-nav">Login</Link>
            </div>
          </div>
        </nav>

        {/* HERO */}
        <section id="home" className="ch-hero">
          <div className="ch-badge"><span className="ch-badge-dot" /> Blockchain-Verified Credentials</div>
          <h1 className="ch-hero-title">Hire with<br /><span className="blue">Zero Doubt</span></h1>
          <p className="ch-hero-sub">CredHire connects students, recruiters, and universities through tamper-proof blockchain credentials — verified instantly, trusted forever.</p>
          <div className="ch-hero-btns">
            <Link to="/signup" className="ch-btn-primary">Get Started Free</Link>
            <a href="#action" className="ch-btn-outline">See How It Works</a>
          </div>
          <div className="ch-stats" ref={statsRef}>
            {[
              [count1, "Credentials Issued"],
              [count2, "Universities"],
              [count3, "Verified Instantly"],
            ].map(([num, label]) => (
              <div key={label} style={{ textAlign: "center" }}>
                <div className="ch-stat-num">{num}</div>
                <div className="ch-stat-label">{label}</div>
              </div>
            ))}
          </div>
          <div className="ch-scroll-down">
            <div className="ch-scroll-line" />
            <div className="ch-scroll-text">Scroll</div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="action" className="ch-section">
          <div className="ch-max">
            <div className="ch-section-label">How It Works</div>
            <h2 className="ch-section-title">Three roles, one truth</h2>
            <p className="ch-section-sub">Every credential on CredHire is cryptographically sealed. Pick your role to see the journey.</p>
            <div className="ch-tabs">
              {[["uni", "🏛️ Universities"], ["student", "🎓 Students"], ["recruiter", "💼 Recruiters"]].map(([key, label]) => (
                <button key={key} className={`ch-tab${tab === key ? " active" : ""}`} onClick={() => setTab(key)}>{label}</button>
              ))}
            </div>
            <div className="ch-steps-grid">
              {TABS[tab].map((s) => <StepCard key={s.num} {...s} />)}
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section className="ch-section ch-section-dark" style={{ padding: "5rem 2rem" }}>
          <div className="ch-max">
            <div className="ch-features-grid">
              {FEATURES.map((f) => (
                <div className="ch-feat" key={f.title}>
                  <div className="ch-feat-icon">{f.icon}</div>
                  <div className="ch-feat-title">{f.title}</div>
                  <div className="ch-feat-desc">{f.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="ch-section">
          <div className="ch-max">
            <div className="ch-section-label">FAQ</div>
            <h2 className="ch-section-title">Common questions</h2>
            <p className="ch-section-sub">Everything you need to know before joining.</p>
            <div className="ch-faq-list">
              {FAQS.map((f) => <FaqItem key={f.q} {...f} />)}
            </div>
          </div>
        </section>

        {/* CONTACT */}
        <section id="contact" className="ch-section ch-section-dark">
          <div className="ch-max">
            <div className="ch-contact-card">
              <div className="ch-contact-icon">✉️</div>
              <div className="ch-contact-title">Get in touch</div>
              <p style={{ color: "#7ca3cc", fontSize: "0.9rem", marginBottom: "1.25rem" }}>
                Have questions? Our team is always ready to help.
              </p>
              <a href="mailto:support@credhire.com" className="ch-email-link">support@credhire.com</a>
              <div className="ch-contact-note">We typically respond within 24 hours on business days.</div>
              <div className="ch-contact-actions">
                <Link to="/signup" className="ch-btn-primary" style={{ fontSize: "0.875rem", padding: "0.6rem 1.5rem" }}>Create Account</Link>
                <Link to="/login" className="ch-btn-outline" style={{ fontSize: "0.875rem", padding: "0.6rem 1.5rem" }}>Login</Link>
              </div>
            </div>
          </div>
        </section>

        <footer className="ch-footer">
          <div className="ch-footer-name">CredHire</div>
          <div>© 2025 CredHire. Blockchain-verified credentials for the modern workforce.</div>
        </footer>
      </div>
    </>
  );
}

export default Landing;