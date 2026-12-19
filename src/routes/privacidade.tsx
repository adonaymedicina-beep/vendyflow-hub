import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/privacidade")({
  component: Privacidade,
  head: () => ({
    meta: [
      { title: "Política de Privacidade — Vendy360" },
      {
        name: "description",
        content:
          "Política de Privacidade do Vendy360. Saiba como tratamos seus dados pessoais conforme a LGPD (Lei 13.709/2018).",
      },
      { name: "robots", content: "index,follow" },
    ],
    links: [{ rel: "canonical", href: "https://vendy360.com.br/privacidade" }],
  }),
});

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap');
  .ppg{font-family:'Plus Jakarta Sans',sans-serif;color:#101828;background:#fff;-webkit-font-smoothing:antialiased;line-height:1.6}
  .ppg *{box-sizing:border-box;margin:0;padding:0}
  .ppg a{color:#1A56DB;text-decoration:none;transition:opacity .18s}
  .ppg a:hover{opacity:.75}

  .ppg .pnav{position:sticky;top:0;z-index:100;backdrop-filter:blur(16px);background:rgba(255,255,255,.95);border-bottom:1px solid #E5E7EB;padding:12px 0}
  .ppg .pnav-in{max-width:1200px;margin:0 auto;padding:0 24px;display:flex;justify-content:space-between;align-items:center}
  .ppg .plogo{font-size:22px;font-weight:900;letter-spacing:-1px;color:#101828;text-decoration:none}
  .ppg .plogo span{color:#1A56DB}
  .ppg .pback{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:700;color:#667085;text-decoration:none}
  .ppg .pback svg{width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
  .ppg .pback:hover{color:#101828;opacity:1}

  .ppg .phero{background:linear-gradient(135deg,#fff 0%,#EFF6FF 60%,#fff 100%);border-bottom:1px solid #E5E7EB;padding:56px 0 48px;position:relative;overflow:hidden}
  .ppg .phero::before{content:"";position:absolute;width:400px;height:400px;border-radius:50%;background:radial-gradient(circle,rgba(26,86,219,.12),transparent 70%);top:-160px;right:-100px;filter:blur(60px);pointer-events:none}
  .ppg .phero-in{max-width:1200px;margin:0 auto;padding:0 24px;position:relative;z-index:1}
  .ppg .ptag{display:inline-block;background:#EFF6FF;color:#1A56DB;font-weight:700;font-size:11px;text-transform:uppercase;letter-spacing:1.5px;padding:5px 13px;border-radius:100px;margin-bottom:14px}
  .ppg .phero h1{font-size:clamp(28px,4vw,42px);font-weight:900;letter-spacing:-1px;line-height:1.12;margin-bottom:12px;color:#101828}
  .ppg .phero-sub{font-size:16px;color:#667085;max-width:620px;line-height:1.65}
  .ppg .pmeta{display:flex;align-items:center;gap:20px;flex-wrap:wrap;margin-top:16px}
  .ppg .pmeta span{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:#667085;font-weight:600}
  .ppg .pmeta svg{width:15px;height:15px;stroke:#1A56DB;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
  .ppg .pmeta-dot{width:4px;height:4px;border-radius:50%;background:#E5E7EB}
  .ppg .pvbadge{display:inline-flex;align-items:center;gap:8px;background:#F9FAFB;border:1px solid #E5E7EB;border-radius:6px;padding:6px 12px;font-size:12px;font-weight:600;color:#667085;margin-top:16px}
  .ppg .lgpd-pill{display:inline-flex;align-items:center;gap:10px;background:#fff;border:1.5px solid #BBF7D0;border-radius:100px;padding:8px 16px 8px 10px;margin-top:20px;box-shadow:0 1px 4px rgba(0,0,0,.06)}
  .ppg .ldot{width:10px;height:10px;border-radius:50%;background:#16a34a}
  .ppg .lgpd-pill span{font-size:13px;font-weight:700;color:#16a34a}

  .ppg .pbody{max-width:1200px;margin:0 auto;padding:48px 24px 96px;display:grid;grid-template-columns:260px 1fr;gap:56px;align-items:start}
  .ppg .sidebar{position:sticky;top:84px}
  .ppg .scard{background:#fff;border:1px solid #E5E7EB;border-radius:16px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.06)}
  .ppg .scard-head{background:linear-gradient(135deg,#1A56DB,#0EA5E9);padding:16px 20px}
  .ppg .scard-head h3{font-size:13px;font-weight:800;color:#fff;text-transform:uppercase;letter-spacing:1px}
  .ppg .toc{list-style:none;padding:12px 0}
  .ppg .toc li a{display:flex;align-items:center;gap:10px;padding:9px 20px;font-size:13px;font-weight:600;color:#667085;text-decoration:none;transition:all .18s;border-left:3px solid transparent}
  .ppg .toc li a:hover,.ppg .toc li a.active{color:#1A56DB;background:#EFF6FF;border-left-color:#1A56DB;opacity:1}
  .ppg .toc li a .tnum{font-size:12px;font-weight:700;color:#98A2B3;min-width:22px;flex-shrink:0;transition:color .18s}
  .ppg .toc li a:hover .tnum,.ppg .toc li a.active .tnum{color:#1A56DB}
  .ppg .scta{padding:14px 18px;border-top:1px solid #E5E7EB;background:#F9FAFB}
  .ppg .scta p{font-size:11.5px;color:#667085;margin-bottom:10px;line-height:1.5}
  .ppg .scta a{display:flex;align-items:center;justify-content:center;gap:6px;background:#1A56DB;color:#fff;font-size:12.5px;font-weight:700;padding:9px 14px;border-radius:8px;text-decoration:none;transition:background .18s;opacity:1}
  .ppg .scta a:hover{background:#1e429f;opacity:1}

  .ppg .section{margin-bottom:56px;padding-bottom:56px;border-bottom:1px solid #E5E7EB}
  .ppg .section:last-child{border-bottom:none;margin-bottom:0;padding-bottom:0}
  .ppg .sec-num{display:block;font-size:11px;font-weight:800;color:#1A56DB;text-transform:uppercase;letter-spacing:2px;margin-bottom:10px}
  .ppg .sec-h2{font-size:clamp(20px,2.5vw,24px);font-weight:900;letter-spacing:-.5px;line-height:1.15;margin-bottom:24px;color:#101828}
  .ppg .section p{font-size:15px;color:#374151;line-height:1.75;margin-bottom:14px}
  .ppg .section p:last-child{margin-bottom:0}

  .ppg .rule-list{list-style:none;display:flex;flex-direction:column;gap:10px;margin-top:4px}
  .ppg .rule-list li{display:flex;align-items:flex-start;gap:12px;font-size:15px;color:#374151;line-height:1.65}
  .ppg .rule-list li svg{width:18px;height:18px;stroke:#1A56DB;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0;margin-top:3px}

  .ppg .data-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:4px}
  .ppg .data-chip{background:#F9FAFB;border:1px solid #E5E7EB;border-radius:12px;padding:14px 16px;display:flex;align-items:flex-start;gap:12px;transition:border-color .18s}
  .ppg .data-chip:hover{border-color:#1A56DB}
  .ppg .data-chip .dic{width:32px;height:32px;border-radius:9px;background:#EFF6FF;color:#1A56DB;display:flex;align-items:center;justify-content:center;flex-shrink:0}
  .ppg .data-chip .dic svg{width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
  .ppg .data-chip .dlbl{font-size:13px;font-weight:700;color:#101828;margin-bottom:3px}
  .ppg .data-chip .ddesc{font-size:12px;color:#667085;line-height:1.45}

  .ppg .fin-list{display:flex;flex-direction:column;gap:0;border:1px solid #E5E7EB;border-radius:14px;overflow:hidden;margin-top:4px}
  .ppg .fin-item{display:flex;align-items:flex-start;gap:16px;padding:16px 20px;border-bottom:1px solid #E5E7EB;background:#fff;transition:background .18s}
  .ppg .fin-item:last-child{border-bottom:none}
  .ppg .fin-item:hover{background:#EFF6FF}
  .ppg .fin-num{width:26px;height:26px;border-radius:8px;background:#EFF6FF;color:#1A56DB;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center;flex-shrink:0;transition:background .18s,color .18s}
  .ppg .fin-item:hover .fin-num{background:#1A56DB;color:#fff}
  .ppg .fin-title{font-size:14px;font-weight:700;color:#101828;margin-bottom:3px}
  .ppg .fin-desc{font-size:13px;color:#667085;line-height:1.5}

  .ppg .base-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:4px}
  .ppg .base-card{background:#fff;border:1px solid #E5E7EB;border-radius:12px;padding:16px 18px;transition:all .2s}
  .ppg .base-card:hover{border-color:#1A56DB;box-shadow:0 4px 20px rgba(0,0,0,.08)}
  .ppg .base-card .bart{font-size:11px;font-weight:800;color:#1A56DB;text-transform:uppercase;letter-spacing:.8px;margin-bottom:6px}
  .ppg .base-card .btitle{font-size:14px;font-weight:700;color:#101828;margin-bottom:4px}
  .ppg .base-card .bdesc{font-size:13px;color:#667085;line-height:1.5}

  .ppg .share-list{display:flex;flex-direction:column;gap:10px;margin-top:4px}
  .ppg .share-item{background:#fff;border:1px solid #E5E7EB;border-radius:12px;padding:14px 18px;display:flex;align-items:center;gap:14px;transition:border-color .18s}
  .ppg .share-item:hover{border-color:#1A56DB}
  .ppg .share-item .sic{width:36px;height:36px;border-radius:10px;background:#EFF6FF;color:#1A56DB;display:flex;align-items:center;justify-content:center;flex-shrink:0}
  .ppg .share-item .sic svg{width:17px;height:17px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
  .ppg .share-item .stitle{font-size:14px;font-weight:700;color:#101828;margin-bottom:2px}
  .ppg .share-item .sdesc{font-size:12px;color:#667085}

  .ppg .sec-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:4px}
  .ppg .sec-card{background:#0D1B3E;border-radius:14px;padding:20px}
  .ppg .sec-card .sic2{width:40px;height:40px;border-radius:12px;background:rgba(255,255,255,.1);display:flex;align-items:center;justify-content:center;margin-bottom:14px}
  .ppg .sec-card .sic2 svg{width:20px;height:20px;stroke:rgba(255,255,255,.85);fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
  .ppg .sec-card h4{font-size:14px;font-weight:800;margin-bottom:6px;color:#fff}
  .ppg .sec-card p{font-size:12px;color:rgba(255,255,255,.62);line-height:1.55}

  .ppg .cookie-list{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:4px}
  .ppg .cookie-card{background:#F9FAFB;border:1px solid #E5E7EB;border-radius:12px;padding:16px 18px;transition:border-color .18s}
  .ppg .cookie-card:hover{border-color:#1A56DB}
  .ppg .cookie-card .ctype{font-size:11px;font-weight:800;color:#1A56DB;text-transform:uppercase;letter-spacing:.8px;margin-bottom:6px}
  .ppg .cookie-card h4{font-size:14px;font-weight:700;color:#101828;margin-bottom:4px}
  .ppg .cookie-card p{font-size:13px;color:#667085;line-height:1.5}

  .ppg .rights-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:4px}
  .ppg .right-card{background:#fff;border:1px solid #E5E7EB;border-radius:12px;padding:16px;text-align:center;position:relative;overflow:hidden;transition:all .25s}
  .ppg .right-card::before{content:"";position:absolute;top:0;left:0;right:0;height:3px;background:linear-gradient(135deg,#1A56DB,#0EA5E9);transform:scaleX(0);transform-origin:left;transition:transform .35s}
  .ppg .right-card:hover{transform:translateY(-3px);box-shadow:0 8px 20px rgba(0,0,0,.08)}
  .ppg .right-card:hover::before{transform:scaleX(1)}
  .ppg .right-card .ric{width:40px;height:40px;border-radius:12px;background:#EFF6FF;color:#1A56DB;display:flex;align-items:center;justify-content:center;margin:0 auto 12px;transition:background .2s,color .2s}
  .ppg .right-card:hover .ric{background:linear-gradient(135deg,#1A56DB,#0EA5E9);color:#fff}
  .ppg .right-card .ric svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
  .ppg .right-card h4{font-size:13px;font-weight:800;color:#101828;margin-bottom:4px}
  .ppg .right-card p{font-size:12px;color:#667085;line-height:1.45}

  .ppg .callout{border-radius:12px;padding:18px 20px;display:flex;gap:14px;margin-top:16px}
  .ppg .callout svg{width:20px;height:20px;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0;margin-top:2px}
  .ppg .callout p{font-size:14px;line-height:1.6;font-weight:500;margin:0}
  .ppg .callout.blue{background:#EFF6FF;border:1px solid #BFDBFE}
  .ppg .callout.blue svg{stroke:#1A56DB}
  .ppg .callout.blue p{color:#1e40af}
  .ppg .callout.green{background:#F0FDF4;border:1px solid #BBF7D0}
  .ppg .callout.green svg{stroke:#16a34a}
  .ppg .callout.green p{color:#166534}
  .ppg .callout.warn{background:#FEF3F2;border:1px solid #FECDCA}
  .ppg .callout.warn svg{stroke:#D92D20}
  .ppg .callout.warn p{color:#B42318}

  .ppg .timeline{display:flex;flex-direction:column;gap:0;margin-top:4px;position:relative}
  .ppg .timeline::before{content:"";position:absolute;left:19px;top:20px;bottom:20px;width:2px;background:linear-gradient(180deg,#1A56DB,#0EA5E9)}
  .ppg .tl-item{display:flex;gap:20px;align-items:flex-start;padding:16px 0;position:relative;z-index:1}
  .ppg .tl-dot{width:38px;height:38px;border-radius:50%;background:linear-gradient(135deg,#1A56DB,#0EA5E9);color:#fff;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 0 0 3px #fff,0 0 0 5px rgba(26,86,219,.2)}
  .ppg .tl-title{font-size:15px;font-weight:800;color:#101828;margin-bottom:4px}
  .ppg .tl-desc{font-size:14px;color:#667085;line-height:1.55}

  .ppg .contact-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:4px}
  .ppg .contact-card{background:#fff;border:1px solid #E5E7EB;border-radius:14px;padding:22px;display:flex;align-items:flex-start;gap:14px;transition:all .2s}
  .ppg .contact-card:hover{border-color:#1A56DB;box-shadow:0 4px 20px rgba(0,0,0,.08)}
  .ppg .contact-card .cic{width:42px;height:42px;border-radius:12px;background:#EFF6FF;color:#1A56DB;display:flex;align-items:center;justify-content:center;flex-shrink:0}
  .ppg .contact-card .cic svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
  .ppg .contact-card h4{font-size:14px;font-weight:800;margin-bottom:4px;color:#101828}
  .ppg .contact-card p{font-size:13px;color:#667085;line-height:1.5;margin:0 0 4px}
  .ppg .contact-card a{font-size:13px;color:#1A56DB;font-weight:600}

  .ppg .pft{background:#0D1B3E;color:#fff;padding:56px 0 28px}
  .ppg .pftg{max-width:1200px;margin:0 auto;padding:0 24px;display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:48px;margin-bottom:40px}
  .ppg .pflogo{font-size:20px;font-weight:900;letter-spacing:-1px;margin-bottom:10px}
  .ppg .pflogo span{color:#0EA5E9}
  .ppg .pfdesc{font-size:13px;color:#9aa5b4;line-height:1.6;max-width:260px}
  .ppg .pft h4{font-size:13px;font-weight:700;margin-bottom:14px;color:#fff}
  .ppg .pft ul{list-style:none;display:flex;flex-direction:column;gap:9px}
  .ppg .pft ul a{font-size:13px;color:#9aa5b4;transition:color .18s}
  .ppg .pft ul a:hover{color:#fff;opacity:1}
  .ppg .pftb{max-width:1200px;margin:0 auto;padding:24px 24px 0;border-top:1px solid rgba(255,255,255,.08);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;font-size:12px;color:#667085}
  .ppg .pftbs{display:flex;gap:10px}
  .ppg .pftbs span{background:rgba(255,255,255,.05);padding:3px 9px;border-radius:5px;font-size:11px}

  @media(max-width:900px){.ppg .pbody{grid-template-columns:1fr}.ppg .sidebar{position:static}.ppg .scard{margin-bottom:32px}.ppg .pftg{grid-template-columns:1fr 1fr;gap:28px}}
  @media(max-width:640px){.ppg .data-grid{grid-template-columns:1fr 1fr}.ppg .sec-grid{grid-template-columns:1fr}.ppg .rights-grid{grid-template-columns:1fr 1fr}.ppg .cookie-list{grid-template-columns:1fr}.ppg .contact-grid{grid-template-columns:1fr}.ppg .base-grid{grid-template-columns:1fr}.ppg .pftg{grid-template-columns:1fr}}
`;

const chk = (
  <svg viewBox="0 0 24 24">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);
const shield = (
  <svg viewBox="0 0 24 24">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </svg>
);
const info = (
  <svg viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="12" />
    <line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
);
const warn = (
  <svg viewBox="0 0 24 24">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);
const doc = (
  <svg viewBox="0 0 24 24">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
  </svg>
);

const tocItems = [
  "Introdução",
  "Dados coletados",
  "Como utilizamos",
  "Base legal",
  "Compartilhamento",
  "Segurança",
  "Cookies",
  "Seus direitos",
  "Retenção de dados",
  "Contato e DPO",
];

function Privacidade() {
  useEffect(() => {
    const sections = document.querySelectorAll(".section[id]");
    const links = document.querySelectorAll(".ppg .toc a");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            links.forEach((l) => l.classList.remove("active"));
            const a = document.querySelector(`.ppg .toc a[href="#${e.target.id}"]`);
            if (a) a.classList.add("active");
          }
        });
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  return (
    <div className="ppg">
      <style>{CSS}</style>
      <nav className="pnav">
        <div className="pnav-in">
          <Link to="/" className="plogo" aria-label="Vendy360">
            <Logo height={108} />
          </Link>
          <Link to="/" className="pback">
            <svg viewBox="0 0 24 24">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            Voltar ao início
          </Link>
        </div>
      </nav>
      <div className="phero">
        <div className="phero-in">
          <span className="ptag">LGPD — Lei 13.709/2018</span>
          <h1>Política de Privacidade</h1>
          <p className="phero-sub">
            A privacidade dos nossos clientes é tratada com seriedade. Este documento explica como
            coletamos, utilizamos e protegemos seus dados pessoais, com total transparência.
          </p>
          <div className="pmeta">
            <span>
              <svg viewBox="0 0 24 24">
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              Última atualização: 26 de junho de 2026
            </span>
            <span className="pmeta-dot"></span>
            <span>{doc}10 seções</span>
            <span className="pmeta-dot"></span>
            <span>{shield}Em conformidade com a LGPD</span>
          </div>
          <div className="lgpd-pill">
            <span className="ldot"></span>
            <span>Conforme à LGPD — Lei nº 13.709/2018</span>
          </div>
          <div className="pvbadge" style={{ marginTop: 10 }}>
            Versão 2.0 — Atualizada em 26 de junho de 2026
          </div>
        </div>
      </div>
      <div className="pbody">
        <aside className="sidebar">
          <div className="scard">
            <div className="scard-head">
              <h3>Índice</h3>
            </div>
            <ul className="toc">
              {tocItems.map((label, i) => (
                <li key={i}>
                  <a href={`#ps${i + 1}`}>
                    <span className="tnum">{String(i + 1).padStart(2, "0")}</span>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="scta">
              <p>Dúvidas sobre seus dados? Fale com nosso DPO.</p>
              <a href="mailto:privacidade@vendy360.com.br">
                <svg
                  style={{
                    width: 16,
                    height: 16,
                    stroke: "#fff",
                    fill: "none",
                    strokeWidth: 2,
                    strokeLinecap: "round",
                    strokeLinejoin: "round",
                  }}
                  viewBox="0 0 24 24"
                >
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                  <polyline points="22,6 12,13 2,6" />
                </svg>
                Falar com o DPO
              </a>
            </div>
          </div>
        </aside>
        <div>
          <div className="section" id="ps1">
            <span className="sec-num">01 — Introdução</span>
            <h2 className="sec-h2">Introdução</h2>
            <p>
              A <strong>Vendy360 Tecnologia Ltda.</strong> tem a privacidade como um valor central.
              Este documento descreve como coletamos, usamos, armazenamos e protegemos os dados
              pessoais de nossos Assinantes, Usuários e visitantes, em total conformidade com a{" "}
              <strong>Lei Geral de Proteção de Dados (Lei nº 13.709/2018 — LGPD)</strong>.
            </p>
            <p>
              O Vendy360 atua como <strong>Controlador</strong> dos dados de cadastro e uso da
              plataforma, e como <strong>Operador</strong> dos dados que o Assinante insere sobre
              seus clientes finais.
            </p>
            <div className="callout green">
              {shield}
              <p>
                O Vendy360 jamais vende, aluga ou comercializa informações pessoais de Assinantes ou
                de seus clientes. Nosso compromisso é com a proteção e o uso responsável dos dados.
              </p>
            </div>
          </div>
          <div className="section" id="ps2">
            <span className="sec-num">02 — Dados coletados</span>
            <h2 className="sec-h2">Quais dados coletamos</h2>
            <p>
              Os dados coletados variam conforme o tipo de interação com a plataforma. Coletamos
              apenas o necessário para prestar os serviços contratados.
            </p>
            <div className="data-grid">
              {[
                {
                  dlbl: "Identificação",
                  ddesc: "Nome completo, razão social, CPF e CNPJ",
                  icon: (
                    <>
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </>
                  ),
                },
                {
                  dlbl: "Contato",
                  ddesc: "E-mail, telefone e WhatsApp",
                  icon: (
                    <>
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </>
                  ),
                },
                {
                  dlbl: "Endereço",
                  ddesc: "Logradouro, cidade, estado e CEP",
                  icon: (
                    <>
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                      <circle cx="12" cy="10" r="3" />
                    </>
                  ),
                },
                {
                  dlbl: "Financeiros",
                  ddesc: "Dados de pagamento e histórico de assinatura",
                  icon: (
                    <>
                      <rect x="2" y="5" width="20" height="14" rx="2" />
                      <line x1="2" y1="10" x2="22" y2="10" />
                    </>
                  ),
                },
                {
                  dlbl: "Acesso",
                  ddesc: "E-mail e senha (criptografada) de login",
                  icon: (
                    <>
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </>
                  ),
                },
                {
                  dlbl: "Logs e IP",
                  ddesc: "Endereço IP, navegador e horários de acesso",
                  icon: <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />,
                },
                {
                  dlbl: "Navegação",
                  ddesc: "Páginas visitadas e tempo de sessão",
                  icon: (
                    <>
                      <circle cx="12" cy="12" r="10" />
                      <line x1="2" y1="12" x2="22" y2="12" />
                      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                    </>
                  ),
                },
                {
                  dlbl: "Operacionais",
                  ddesc: "Dados inseridos na plataforma (vendas, clientes, produtos)",
                  icon: (
                    <>
                      <path d="M12 2L2 7l10 5 10-5-10-5z" />
                      <path d="M2 17l10 5 10-5" />
                      <path d="M2 12l10 5 10-5" />
                    </>
                  ),
                },
                {
                  dlbl: "Cookies",
                  ddesc: "Cookies de sessão, autenticação e preferências",
                  icon: (
                    <>
                      <circle cx="12" cy="12" r="10" />
                      <path d="M8.56 2.75c4.37 6.03 6.02 9.42 8.03 17.72m2.54-15.38c-3.72 4.35-8.94 5.66-16.88 5.85m19.5 1.9c-3.5-.93-6.63-.82-8.94 0-2.58.92-5.01 2.86-7.44 6.32" />
                    </>
                  ),
                },
              ].map((d) => (
                <div className="data-chip" key={d.dlbl}>
                  <div className="dic">
                    <svg
                      viewBox="0 0 24 24"
                      style={{
                        width: 16,
                        height: 16,
                        stroke: "currentColor",
                        fill: "none",
                        strokeWidth: 1.8,
                        strokeLinecap: "round",
                        strokeLinejoin: "round",
                      }}
                    >
                      {d.icon}
                    </svg>
                  </div>
                  <div>
                    <div className="dlbl">{d.dlbl}</div>
                    <div className="ddesc">{d.ddesc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="section" id="ps3">
            <span className="sec-num">03 — Como utilizamos</span>
            <h2 className="sec-h2">Como utilizamos os dados</h2>
            <p>
              Utilizamos os dados coletados exclusivamente para as finalidades descritas abaixo, sem
              desvio de finalidade:
            </p>
            <div className="fin-list">
              {[
                [
                  "Prestação dos serviços",
                  "Operar todos os módulos da plataforma (PDV, estoque, CRM, financeiro, fiscal, Lu Bot e demais recursos).",
                ],
                [
                  "Gestão da assinatura",
                  "Processar pagamentos, emitir cobranças e gerenciar o ciclo de vida da conta do Assinante.",
                ],
                [
                  "Atendimento e suporte",
                  "Responder dúvidas, resolver problemas técnicos e prestar suporte via chat, WhatsApp e e-mail.",
                ],
                [
                  "Segurança e prevenção a fraudes",
                  "Identificar e bloquear acessos não autorizados e monitorar atividades suspeitas.",
                ],
                [
                  "Emissão de documentos fiscais",
                  "Processar dados necessários para emissão de NFC-e, NF-e e outros documentos fiscais via APIs homologadas.",
                ],
                [
                  "Melhoria da plataforma",
                  "Analisar padrões de uso (dados agregados e pseudonimizados) para aprimorar funcionalidades.",
                ],
                [
                  "Comunicação e marketing",
                  "Enviar atualizações e comunicados relevantes. O Assinante pode cancelar o recebimento a qualquer momento.",
                ],
                [
                  "Obrigações legais",
                  "Cumprir exigências de autoridades competentes, obrigações fiscais e determinações judiciais.",
                ],
              ].map(([t, d], i) => (
                <div className="fin-item" key={i}>
                  <div className="fin-num">{i + 1}</div>
                  <div>
                    <div className="fin-title">{t}</div>
                    <div className="fin-desc">{d}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="section" id="ps4">
            <span className="sec-num">04 — Base legal</span>
            <h2 className="sec-h2">Base Legal do Tratamento (Art. 7º LGPD)</h2>
            <div className="base-grid">
              {[
                [
                  "Art. 7º, V",
                  "Execução de contrato",
                  "Tratamento necessário para a execução do contrato de assinatura.",
                ],
                [
                  "Art. 7º, II",
                  "Obrigação legal",
                  "Cumprimento de exigências fiscais, trabalhistas e regulatórias.",
                ],
                [
                  "Art. 7º, IX",
                  "Legítimo interesse",
                  "Prevenção a fraudes, segurança da plataforma e melhoria dos serviços.",
                ],
                [
                  "Art. 7º, I",
                  "Consentimento",
                  "Para comunicações de marketing e cookies não essenciais.",
                ],
              ].map(([art, t, d]) => (
                <div className="base-card" key={art}>
                  <div className="bart">{art}</div>
                  <div className="btitle">{t}</div>
                  <div className="bdesc">{d}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="section" id="ps5">
            <span className="sec-num">05 — Compartilhamento</span>
            <h2 className="sec-h2">Compartilhamento de Dados</h2>
            <p>
              O Vendy360 compartilha dados apenas quando estritamente necessário, com parceiros sob
              acordos de confidencialidade:
            </p>
            <div className="share-list">
              {[
                {
                  t: "Gateways de pagamento",
                  d: "Provedores de pagamento contratados — para processamento das cobranças (cartão, PIX e boleto).",
                  icon: (
                    <>
                      <rect x="2" y="5" width="20" height="14" rx="2" />
                      <line x1="2" y1="10" x2="22" y2="10" />
                    </>
                  ),
                },
                {
                  t: "Serviços fiscais",
                  d: "Focus NFe — para emissão de notas fiscais eletrônicas (NFC-e e NF-e).",
                  icon: (
                    <>
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                    </>
                  ),
                },
                {
                  t: "Infraestrutura e hospedagem",
                  d: "Supabase (banco de dados) e Lovable Cloud (infraestrutura de aplicação).",
                  icon: (
                    <>
                      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                    </>
                  ),
                },
                {
                  t: "Comunicação via WhatsApp",
                  d: "Z-API — para envio de mensagens automatizadas pelo Lu Bot e campanhas autorizadas.",
                  icon: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
                },
                {
                  t: "Integrações autorizadas",
                  d: "Outras integrações ativadas explicitamente pelo Assinante em Configurações.",
                  icon: (
                    <>
                      <circle cx="12" cy="12" r="10" />
                      <line x1="2" y1="12" x2="22" y2="12" />
                      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                    </>
                  ),
                },
                {
                  t: "Autoridades competentes",
                  d: "Quando exigido por determinação judicial ou obrigação regulatória.",
                  icon: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
                },
              ].map((s) => (
                <div className="share-item" key={s.t}>
                  <div className="sic">
                    <svg
                      viewBox="0 0 24 24"
                      style={{
                        width: 17,
                        height: 17,
                        stroke: "currentColor",
                        fill: "none",
                        strokeWidth: 1.8,
                        strokeLinecap: "round",
                        strokeLinejoin: "round",
                      }}
                    >
                      {s.icon}
                    </svg>
                  </div>
                  <div>
                    <div className="stitle">{s.t}</div>
                    <div className="sdesc">{s.d}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="callout warn" style={{ marginTop: 16 }}>
              {warn}
              <p>
                O Vendy360 jamais vende, aluga ou cede dados pessoais de Assinantes ou de seus
                clientes para fins comerciais de terceiros.
              </p>
            </div>
          </div>
          <div className="section" id="ps6">
            <span className="sec-num">06 — Segurança</span>
            <h2 className="sec-h2">Segurança dos Dados</h2>
            <div className="sec-grid">
              {[
                {
                  t: "Criptografia TLS",
                  d: "Todos os dados em trânsito são protegidos por HTTPS. Senhas nunca armazenadas em texto puro.",
                  icon: (
                    <>
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </>
                  ),
                },
                {
                  t: "Isolamento por tenant",
                  d: "Row Level Security (RLS) garante que cada Assinante acesse exclusivamente seus próprios dados.",
                  icon: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
                },
                {
                  t: "Controle de acesso",
                  d: "Permissões granulares por papel. MFA disponível para administradores.",
                  icon: <polyline points="20 6 9 17 4 12" />,
                },
                {
                  t: "Backups automáticos",
                  d: "Cópias de segurança diárias com retenção de 30 dias em ambiente redundante.",
                  icon: (
                    <>
                      <polyline points="1 4 1 10 7 10" />
                      <path d="M3.51 15a9 9 0 1 0 .49-4.51" />
                    </>
                  ),
                },
                {
                  t: "Monitoramento contínuo",
                  d: "Logs de acesso monitorados em tempo real. Alertas para comportamentos suspeitos.",
                  icon: <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />,
                },
                {
                  t: "Ambientes protegidos",
                  d: "Infraestrutura em nuvem com proteção contra DDoS, firewalls e políticas rígidas.",
                  icon: (
                    <>
                      <rect x="2" y="3" width="20" height="14" rx="2" />
                      <line x1="8" y1="21" x2="16" y2="21" />
                      <line x1="12" y1="17" x2="12" y2="21" />
                    </>
                  ),
                },
              ].map((s) => (
                <div className="sec-card" key={s.t}>
                  <div className="sic2">
                    <svg
                      viewBox="0 0 24 24"
                      style={{
                        width: 20,
                        height: 20,
                        stroke: "rgba(255,255,255,.85)",
                        fill: "none",
                        strokeWidth: 1.8,
                        strokeLinecap: "round",
                        strokeLinejoin: "round",
                      }}
                    >
                      {s.icon}
                    </svg>
                  </div>
                  <h4>{s.t}</h4>
                  <p>{s.d}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="section" id="ps7">
            <span className="sec-num">07 — Cookies</span>
            <h2 className="sec-h2">Cookies e Tecnologias Similares</h2>
            <div className="cookie-list">
              {[
                {
                  ctype: "Essenciais",
                  t: "Sessão e autenticação",
                  d: "Necessários para manter o usuário autenticado. Não podem ser desativados.",
                },
                {
                  ctype: "Funcionais",
                  t: "Preferências do usuário",
                  d: "Armazenam configurações como loja selecionada e preferências de exibição.",
                },
                {
                  ctype: "Segurança",
                  t: "Proteção contra fraudes",
                  d: "Auxiliam na identificação de sessões suspeitas e proteção contra ataques CSRF.",
                },
                {
                  ctype: "Analíticos",
                  t: "Melhoria da plataforma",
                  d: "Coletam dados agregados de uso. Ativados apenas com consentimento.",
                },
              ].map((c) => (
                <div className="cookie-card" key={c.t}>
                  <div className="ctype">{c.ctype}</div>
                  <h4>{c.t}</h4>
                  <p>{c.d}</p>
                </div>
              ))}
            </div>
            <div className="callout blue" style={{ marginTop: 16 }}>
              {info}
              <p>
                O Vendy360 não utiliza cookies de rastreamento publicitário sem o consentimento
                explícito do usuário.
              </p>
            </div>
          </div>
          <div className="section" id="ps8">
            <span className="sec-num">08 — Seus direitos</span>
            <h2 className="sec-h2">Direitos do Titular (Art. 18 LGPD)</h2>
            <div className="rights-grid">
              {[
                {
                  t: "Acesso",
                  d: "Solicitar confirmação e acesso completo aos dados que temos sobre você.",
                  icon: (
                    <>
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </>
                  ),
                },
                {
                  t: "Correção",
                  d: "Corrigir dados incompletos, inexatos ou desatualizados.",
                  icon: (
                    <>
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                    </>
                  ),
                },
                {
                  t: "Exclusão",
                  d: "Solicitar a exclusão dos dados tratados com base em consentimento.",
                  icon: (
                    <>
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                    </>
                  ),
                },
                {
                  t: "Portabilidade",
                  d: "Exportar seus dados em formato estruturado.",
                  icon: (
                    <>
                      <polyline points="8 17 12 21 16 17" />
                      <line x1="12" y1="12" x2="12" y2="21" />
                      <path d="M20.88 18.09A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.29" />
                    </>
                  ),
                },
                {
                  t: "Revogação",
                  d: "Revogar o consentimento para tratamentos baseados nessa base legal.",
                  icon: (
                    <>
                      <circle cx="12" cy="12" r="10" />
                      <line x1="15" y1="9" x2="9" y2="15" />
                      <line x1="9" y1="9" x2="15" y2="15" />
                    </>
                  ),
                },
                {
                  t: "Oposição",
                  d: "Opor-se ao tratamento realizado com base em legítimo interesse.",
                  icon: (
                    <>
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="16" />
                      <line x1="8" y1="12" x2="16" y2="12" />
                    </>
                  ),
                },
                {
                  t: "Informação",
                  d: "Saber com quem compartilhamos seus dados e a finalidade.",
                  icon: (
                    <>
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </>
                  ),
                },
                {
                  t: "Reclamação",
                  d: "Registrar reclamação junto à ANPD quando cabível.",
                  icon: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
                },
              ].map((r) => (
                <div className="right-card" key={r.t}>
                  <div className="ric">
                    <svg
                      viewBox="0 0 24 24"
                      style={{
                        width: 18,
                        height: 18,
                        stroke: "currentColor",
                        fill: "none",
                        strokeWidth: 1.8,
                        strokeLinecap: "round",
                        strokeLinejoin: "round",
                      }}
                    >
                      {r.icon}
                    </svg>
                  </div>
                  <h4>{r.t}</h4>
                  <p>{r.d}</p>
                </div>
              ))}
            </div>
            <div className="callout green" style={{ marginTop: 20 }}>
              {chk}
              <p>
                Exerça seus direitos em <strong>Configurações → LGPD</strong> dentro da plataforma,
                ou pelo e-mail{" "}
                <a
                  href="mailto:privacidade@vendy360.com.br"
                  style={{ color: "#166534", fontWeight: 700 }}
                >
                  privacidade@vendy360.com.br
                </a>
                . Respondemos em até 15 dias.
              </p>
            </div>
          </div>
          <div className="section" id="ps9">
            <span className="sec-num">09 — Retenção de dados</span>
            <h2 className="sec-h2">Por Quanto Tempo Mantemos os Dados</h2>
            <div className="timeline">
              {[
                {
                  d: "A",
                  t: "Conta ativa",
                  desc: "Todos os dados operacionais são mantidos enquanto a conta do Assinante estiver ativa.",
                },
                {
                  d: "30d",
                  t: "Após o cancelamento",
                  desc: "Dados disponíveis para exportação por 30 dias após o cancelamento ou encerramento.",
                },
                {
                  d: "5a",
                  t: "Dados fiscais",
                  desc: "Notas fiscais e registros contábeis são mantidos por 5 anos conforme o Código Tributário Nacional.",
                },
                {
                  d: "Ex",
                  t: "Exclusão definitiva",
                  desc: "Após o prazo aplicável, todos os dados são permanentemente excluídos de nossos servidores.",
                },
              ].map((t) => (
                <div className="tl-item" key={t.d}>
                  <div className="tl-dot">{t.d}</div>
                  <div>
                    <div className="tl-title">{t.t}</div>
                    <div className="tl-desc">{t.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="section" id="ps10">
            <span className="sec-num">10 — Contato e DPO</span>
            <h2 className="sec-h2">Contato e Encarregado de Dados (DPO)</h2>
            <p>
              Em conformidade com o Art. 41 da LGPD, o Vendy360 designou um Encarregado pelo
              Tratamento de Dados Pessoais (DPO).
            </p>
            <div className="contact-grid">
              <div className="contact-card">
                <div className="cic">{shield}</div>
                <div>
                  <h4>DPO — Encarregado de Dados</h4>
                  <p>Canal oficial para solicitações LGPD e incidentes de segurança.</p>
                  <a href="mailto:privacidade@vendy360.com.br">privacidade@vendy360.com.br</a>
                </div>
              </div>
              <div className="contact-card">
                <div className="cic">
                  <svg
                    viewBox="0 0 24 24"
                    style={{
                      width: 20,
                      height: 20,
                      stroke: "currentColor",
                      fill: "none",
                      strokeWidth: 1.8,
                      strokeLinecap: "round",
                      strokeLinejoin: "round",
                    }}
                  >
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </div>
                <div>
                  <h4>Jurídico e Compliance</h4>
                  <p>Notificações formais e questões legais.</p>
                  <a href="mailto:juridico@vendy360.com.br">juridico@vendy360.com.br</a>
                </div>
              </div>
              <div className="contact-card">
                <div className="cic">
                  <svg
                    viewBox="0 0 24 24"
                    style={{
                      width: 20,
                      height: 20,
                      stroke: "currentColor",
                      fill: "none",
                      strokeWidth: 1.8,
                      strokeLinecap: "round",
                      strokeLinejoin: "round",
                    }}
                  >
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                    <polyline points="22,6 12,13 2,6" />
                  </svg>
                </div>
                <div>
                  <h4>Suporte Geral</h4>
                  <p>Dúvidas sobre a plataforma e configurações.</p>
                  <a href="mailto:contato@vendy360.com.br">contato@vendy360.com.br</a>
                </div>
              </div>
              <div className="contact-card">
                <div className="cic">
                  <svg
                    viewBox="0 0 24 24"
                    style={{
                      width: 20,
                      height: 20,
                      stroke: "currentColor",
                      fill: "none",
                      strokeWidth: 1.8,
                      strokeLinecap: "round",
                      strokeLinejoin: "round",
                    }}
                  >
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                </div>
                <div>
                  <h4>Endereço</h4>
                  <p>
                    Vendy360 Tecnologia Ltda.
                    <br />
                    Brasil — São Luís, MA
                  </p>
                  <a href="https://vendy360.com.br">vendy360.com.br</a>
                </div>
              </div>
            </div>
            <div className="callout blue" style={{ marginTop: 24 }}>
              {info}
              <p>
                Esta Política pode ser atualizada periodicamente. Mudanças significativas serão
                comunicadas com antecedência mínima de <strong>30 dias</strong> por e-mail e
                notificação na plataforma.
              </p>
            </div>
          </div>
        </div>
      </div>
      <footer className="pft">
        <div className="pftg">
          <div>
            <div className="pflogo">
              <Logo height={160} className="brightness-0 invert" />
            </div>
            <p className="pfdesc">
              Sistema de gestão completo para lojas de moda. Tudo em um só lugar.
            </p>
            <p style={{ fontSize: 11, color: "#667085", marginTop: 8 }}>CNPJ: 56.190.634/0001-09</p>
          </div>
          <div>
            <h4>Produto</h4>
            <ul>
              <li>
                <a href="/#features">Funcionalidades</a>
              </li>
              <li>
                <a href="/#planos">Planos</a>
              </li>
            </ul>
          </div>
          <div>
            <h4>Empresa</h4>
            <ul>
              <li>
                <a href="/sobre">Sobre nós</a>
              </li>
            </ul>
          </div>
          <div>
            <h4>Legal</h4>
            <ul>
              <li>
                <a href="/termos">Termos de uso</a>
              </li>
              <li>
                <a href="/privacidade">Privacidade (LGPD)</a>
              </li>
              <li>
                <a href="/etica">Código de Ética</a>
              </li>
            </ul>
          </div>
        </div>
        <div className="pftb">
          <div>© 2026 Vendy360 Tecnologia Ltda. Todos os direitos reservados.</div>
          <div className="pftbs">
            <span>SSL Seguro</span>
            <span>LGPD</span>
            <span>Lei Brasileira</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
