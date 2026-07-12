import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/etica")({
  component: Etica,
  head: () => ({
    meta: [
      { title: "Código de Ética e Conduta — Vendy360" },
      {
        name: "description",
        content:
          "Código de Ética e Conduta do Vendy360. Conheça os princípios que guiam nossas decisões e comportamentos.",
      },
      { name: "robots", content: "index,follow" },
    ],
    links: [{ rel: "canonical", href: "https://vendy360.com.br/etica" }],
  }),
});

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap');
  .epg{font-family:'Plus Jakarta Sans',sans-serif;color:#101828;background:#fff;-webkit-font-smoothing:antialiased;line-height:1.6}
  .epg *{box-sizing:border-box;margin:0;padding:0}
  .epg a{color:#1A56DB;text-decoration:none;transition:opacity .18s}
  .epg a:hover{opacity:.75}

  .epg .enav{position:sticky;top:0;z-index:100;backdrop-filter:blur(16px);background:rgba(255,255,255,.95);border-bottom:1px solid #E5E7EB;padding:12px 0}
  .epg .enav-in{max-width:1200px;margin:0 auto;padding:0 24px;display:flex;justify-content:space-between;align-items:center}
  .epg .elogo{font-size:22px;font-weight:900;letter-spacing:-1px;color:#101828;text-decoration:none}
  .epg .elogo span{color:#1A56DB}
  .epg .eback{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:700;color:#667085;text-decoration:none}
  .epg .eback svg{width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
  .epg .eback:hover{color:#101828;opacity:1}

  .epg .ehero{background:linear-gradient(135deg,#fff 0%,#EFF6FF 55%,#fff 100%);border-bottom:1px solid #E5E7EB;padding:60px 0 52px;position:relative;overflow:hidden}
  .epg .ehero::before{content:"";position:absolute;width:440px;height:440px;border-radius:50%;background:radial-gradient(circle,rgba(26,86,219,.13),transparent 70%);top:-160px;right:-100px;filter:blur(60px);pointer-events:none}
  .epg .ehero::after{content:"";position:absolute;width:340px;height:340px;border-radius:50%;background:radial-gradient(circle,rgba(14,165,233,.10),transparent 70%);bottom:-100px;left:-80px;filter:blur(60px);pointer-events:none}
  .epg .ehero-in{max-width:1200px;margin:0 auto;padding:0 24px;position:relative;z-index:1}
  .epg .etag{display:inline-block;background:#EFF6FF;color:#1A56DB;font-weight:700;font-size:11px;text-transform:uppercase;letter-spacing:1.5px;padding:5px 13px;border-radius:100px;margin-bottom:14px}
  .epg .ehero h1{font-size:clamp(28px,4vw,44px);font-weight:900;letter-spacing:-1.5px;line-height:1.1;margin-bottom:14px;color:#101828}
  .epg .ehero-sub{font-size:16px;color:#667085;max-width:640px;line-height:1.65}
  .epg .emeta{display:flex;align-items:center;gap:20px;flex-wrap:wrap;margin-top:18px}
  .epg .emeta span{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:#667085;font-weight:600}
  .epg .emeta svg{width:15px;height:15px;stroke:#1A56DB;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
  .epg .emeta-dot{width:4px;height:4px;border-radius:50%;background:#E5E7EB}
  .epg .evbadge{display:inline-flex;align-items:center;gap:8px;background:#F9FAFB;border:1px solid #E5E7EB;border-radius:6px;padding:6px 12px;font-size:12px;font-weight:600;color:#667085;margin-top:16px}

  .epg .ebody{max-width:1200px;margin:0 auto;padding:48px 24px 96px;display:grid;grid-template-columns:252px 1fr;gap:56px;align-items:start}
  .epg .esidebar{position:sticky;top:84px}
  .epg .escard{background:#fff;border:1px solid #E5E7EB;border-radius:16px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.06)}
  .epg .escard-head{background:linear-gradient(135deg,#1A56DB,#0EA5E9);padding:16px 20px}
  .epg .escard-head h3{font-size:13px;font-weight:800;color:#fff;text-transform:uppercase;letter-spacing:1px}
  .epg .etoc{list-style:none;padding:12px 0}
  .epg .etoc li a{display:flex;align-items:center;gap:10px;padding:8px 18px;font-size:12.5px;font-weight:600;color:#667085;text-decoration:none;transition:all .18s;border-left:3px solid transparent;line-height:1.35}
  .epg .etoc li a:hover,.epg .etoc li a.active{color:#1A56DB;background:#EFF6FF;border-left-color:#1A56DB;opacity:1}
  .epg .etoc li a .etn{font-size:11px;font-weight:700;color:#98A2B3;min-width:20px;flex-shrink:0;transition:color .18s}
  .epg .etoc li a:hover .etn,.epg .etoc li a.active .etn{color:#1A56DB}
  .epg .escta{padding:14px 18px;border-top:1px solid #E5E7EB;background:#F9FAFB}
  .epg .escta p{font-size:11.5px;color:#667085;margin-bottom:10px;line-height:1.5}
  .epg .escta a{display:flex;align-items:center;justify-content:center;gap:6px;background:#1A56DB;color:#fff;font-size:12.5px;font-weight:700;padding:9px 14px;border-radius:8px;text-decoration:none;transition:background .18s;opacity:1}
  .epg .escta a:hover{background:#1e429f;opacity:1}

  .epg .section{margin-bottom:56px;padding-bottom:56px;border-bottom:1px solid #E5E7EB}
  .epg .section:last-child{border-bottom:none;margin-bottom:0;padding-bottom:0}
  .epg .esec-num{display:block;font-size:11px;font-weight:800;color:#1A56DB;text-transform:uppercase;letter-spacing:2px;margin-bottom:10px}
  .epg .esec-h2{font-size:clamp(20px,2.5vw,25px);font-weight:900;letter-spacing:-.5px;line-height:1.15;margin-bottom:20px;color:#101828}
  .epg .section p{font-size:15px;color:#374151;line-height:1.75;margin-bottom:14px}
  .epg .section p:last-child{margin-bottom:0}

  .epg .callout{border-radius:12px;padding:18px 20px;display:flex;gap:14px;margin-top:16px}
  .epg .callout svg{width:20px;height:20px;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0;margin-top:2px}
  .epg .callout p{font-size:14px;line-height:1.6;font-weight:500;margin:0}
  .epg .callout.blue{background:#EFF6FF;border:1px solid #BFDBFE}.epg .callout.blue svg{stroke:#1A56DB}.epg .callout.blue p{color:#1e40af}
  .epg .callout.green{background:#F0FDF4;border:1px solid #BBF7D0}.epg .callout.green svg{stroke:#16a34a}.epg .callout.green p{color:#166534}
  .epg .callout.warn{background:#FEF3F2;border:1px solid #FECDCA}.epg .callout.warn svg{stroke:#D92D20}.epg .callout.warn p{color:#B42318}
  .epg .callout.amber{background:#FFFBEB;border:1px solid #FDE68A}.epg .callout.amber svg{stroke:#B45309}.epg .callout.amber p{color:#B45309}

  .epg .rule-list{list-style:none;display:flex;flex-direction:column;gap:10px;margin-top:4px}
  .epg .rule-list li{display:flex;align-items:flex-start;gap:12px;font-size:15px;color:#374151;line-height:1.65}
  .epg .rule-list li svg{width:18px;height:18px;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0;margin-top:3px}
  .epg .rule-list.ok li svg{stroke:#1A56DB}
  .epg .rule-list.no li svg{stroke:#D92D20}

  .epg .culture-timeline{display:grid;grid-template-columns:repeat(6,1fr);gap:0;margin-top:32px;position:relative}
  .epg .culture-timeline::before{content:"";position:absolute;top:24px;left:8.3%;right:8.3%;height:2px;background:linear-gradient(135deg,#1A56DB,#0EA5E9);z-index:0}
  .epg .ct-step{text-align:center;padding:0 8px;position:relative;z-index:1}
  .epg .ct-dot{width:48px;height:48px;border-radius:50%;background:linear-gradient(135deg,#1A56DB,#0EA5E9);color:#fff;display:flex;align-items:center;justify-content:center;margin:0 auto 16px;box-shadow:0 0 0 4px #fff,0 0 0 6px rgba(26,86,219,.15)}
  .epg .ct-dot svg{width:20px;height:20px;stroke:#fff;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
  .epg .ct-label{font-size:13px;font-weight:800;color:#101828;margin-bottom:4px}
  .epg .ct-desc{font-size:11px;color:#667085;line-height:1.4}

  .epg .commit-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:8px}
  .epg .commit-card{background:#fff;border:1px solid #E5E7EB;border-radius:14px;padding:20px;position:relative;overflow:hidden;transition:all .22s}
  .epg .commit-card::before{content:"";position:absolute;top:0;left:0;right:0;height:3px;background:linear-gradient(135deg,#1A56DB,#0EA5E9);transform:scaleX(0);transform-origin:left;transition:transform .35s}
  .epg .commit-card:hover{transform:translateY(-3px);box-shadow:0 8px 24px rgba(0,0,0,.08)}
  .epg .commit-card:hover::before{transform:scaleX(1)}
  .epg .commit-card .cic{width:40px;height:40px;border-radius:12px;background:#EFF6FF;color:#1A56DB;display:flex;align-items:center;justify-content:center;margin-bottom:14px;transition:background .2s,color .2s}
  .epg .commit-card:hover .cic{background:linear-gradient(135deg,#1A56DB,#0EA5E9);color:#fff}
  .epg .commit-card .cic svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
  .epg .commit-card h4{font-size:14px;font-weight:800;margin-bottom:5px;color:#101828}
  .epg .commit-card p{font-size:13px;color:#667085;line-height:1.55}

  .epg .no-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:12px}
  .epg .no-card{background:#FEF3F2;border:1px solid #FECDCA;border-radius:12px;padding:14px 16px;display:flex;align-items:center;gap:10px;font-size:13.5px;font-weight:700;color:#B42318}
  .epg .no-card svg{width:18px;height:18px;stroke:#D92D20;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0}

  .epg .split-2{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:8px}
  .epg .principle-card{background:#F9FAFB;border:1px solid #E5E7EB;border-radius:14px;padding:20px;transition:border-color .18s}
  .epg .principle-card:hover{border-color:#1A56DB}
  .epg .principle-card h4{font-size:14px;font-weight:800;color:#101828;margin-bottom:6px;display:flex;align-items:center;gap:8px}
  .epg .principle-card h4 svg{width:16px;height:16px;stroke:#1A56DB;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
  .epg .principle-card p{font-size:13px;color:#667085;line-height:1.55}

  .epg .ethics-canal{background:linear-gradient(135deg,#0D1B3E,#1a2d5e);border-radius:20px;padding:48px;position:relative;overflow:hidden;color:#fff}
  .epg .ethics-canal::before{content:"";position:absolute;width:320px;height:320px;border-radius:50%;background:radial-gradient(circle,rgba(14,165,233,.25),transparent 65%);top:-100px;right:-60px}
  .epg .ec-in{position:relative;z-index:1}
  .epg .ec-tag{display:inline-block;background:rgba(255,255,255,.14);color:rgba(255,255,255,.9);font-weight:700;font-size:11px;text-transform:uppercase;letter-spacing:1.5px;padding:5px 13px;border-radius:100px;margin-bottom:16px}
  .epg .ethics-canal h3{font-size:clamp(20px,3vw,28px);font-weight:900;letter-spacing:-.5px;margin-bottom:12px;color:#fff}
  .epg .ethics-canal p{font-size:15px;color:rgba(255,255,255,.75);line-height:1.65;max-width:560px;margin-bottom:28px}
  .epg .canal-items{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:32px}
  .epg .canal-item{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:18px}
  .epg .canal-item svg{width:22px;height:22px;stroke:rgba(255,255,255,.8);fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;margin-bottom:10px;display:block}
  .epg .canal-item h4{font-size:14px;font-weight:800;color:#fff;margin-bottom:4px}
  .epg .canal-item p{font-size:12px;color:rgba(255,255,255,.62);line-height:1.5;margin:0}
  .epg .btn-w{display:inline-flex;align-items:center;gap:8px;background:#fff;color:#1A56DB;font-size:14px;font-weight:800;padding:13px 24px;border-radius:8px;transition:background .18s;text-decoration:none;opacity:1}
  .epg .btn-w:hover{background:#EFF6FF;opacity:1}

  .epg .final-card{background:linear-gradient(135deg,#1A56DB,#0EA5E9);border-radius:20px;padding:56px;text-align:center;position:relative;overflow:hidden}
  .epg .final-card::before{content:"";position:absolute;inset:0;background:radial-gradient(circle at 30% 20%,rgba(255,255,255,.18),transparent 50%)}
  .epg .final-card-in{position:relative;z-index:1}
  .epg .final-card h3{font-size:clamp(20px,3vw,30px);font-weight:900;letter-spacing:-.8px;color:#fff;margin-bottom:14px}
  .epg .final-card p{font-size:16px;color:rgba(255,255,255,.85);max-width:580px;margin:0 auto;line-height:1.65}

  .epg .eft{background:#0D1B3E;color:#fff;padding:56px 0 28px}
  .epg .eftg{max-width:1200px;margin:0 auto;padding:0 24px;display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:48px;margin-bottom:40px}
  .epg .eflogo{font-size:20px;font-weight:900;letter-spacing:-1px;margin-bottom:10px}
  .epg .eflogo span{color:#0EA5E9}
  .epg .efdesc{font-size:13px;color:#9aa5b4;line-height:1.6;max-width:260px}
  .epg .eft h4{font-size:13px;font-weight:700;margin-bottom:14px;color:#fff}
  .epg .eft ul{list-style:none;display:flex;flex-direction:column;gap:9px}
  .epg .eft ul a{font-size:13px;color:#9aa5b4;transition:color .18s}
  .epg .eft ul a:hover{color:#fff;opacity:1}
  .epg .eftb{max-width:1200px;margin:0 auto;padding:24px 24px 0;border-top:1px solid rgba(255,255,255,.08);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;font-size:12px;color:#667085}
  .epg .eftbs{display:flex;gap:10px}
  .epg .eftbs span{background:rgba(255,255,255,.05);padding:3px 9px;border-radius:5px;font-size:11px}

  @media(max-width:900px){.epg .ebody{grid-template-columns:1fr}.epg .esidebar{position:static}.epg .escard{margin-bottom:32px}.epg .culture-timeline{grid-template-columns:repeat(3,1fr);gap:24px}.epg .culture-timeline::before{display:none}.epg .commit-grid{grid-template-columns:1fr 1fr}.epg .canal-items{grid-template-columns:1fr}.epg .eftg{grid-template-columns:1fr 1fr;gap:28px}.epg .ethics-canal{padding:28px 20px}}
  @media(max-width:560px){.epg .culture-timeline{grid-template-columns:1fr 1fr}.epg .commit-grid{grid-template-columns:1fr}.epg .no-grid{grid-template-columns:1fr 1fr}.epg .split-2{grid-template-columns:1fr}.epg .eftg{grid-template-columns:1fr}.epg .final-card{padding:36px 24px}}
`;

const chk = (
  <svg viewBox="0 0 24 24">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);
const x = (
  <svg viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="10" />
    <line x1="15" y1="9" x2="9" y2="15" />
    <line x1="9" y1="9" x2="15" y2="15" />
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
const amber = (
  <svg viewBox="0 0 24 24">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

const tocItems = [
  "Introdução",
  "Nossa cultura",
  "Compromisso com clientes",
  "Compromisso com colaboradores",
  "Compromisso com parceiros",
  "Uso responsável da tecnologia",
  "Segurança da informação",
  "Conflito de interesses",
  "Combate à corrupção",
  "Sustentabilidade",
  "Canal de ética",
  "Compromisso final",
];

function Etica() {
  useEffect(() => {
    window.scrollTo(0, 0);
    const sections = document.querySelectorAll(".section[id]");
    const links = document.querySelectorAll(".epg .etoc a");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            links.forEach((l) => l.classList.remove("active"));
            const a = document.querySelector(`.epg .etoc a[href="#${e.target.id}"]`);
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
    <div className="epg">
      <style>{CSS}</style>
      <nav className="enav">
        <div className="enav-in">
          <Link to="/" className="elogo" aria-label="Vendy360">
            <Logo height={108} />
          </Link>
          <Link to="/" className="eback">
            <svg viewBox="0 0 24 24">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            Voltar ao início
          </Link>
        </div>
      </nav>
      <div className="ehero">
        <div className="ehero-in">
          <span className="etag">Documento Institucional</span>
          <h1>Código de Ética e Conduta</h1>
          <p className="ehero-sub">
            Este documento orienta todas as decisões e comportamentos do Vendy360, definindo os
            princípios que guiam nossa relação com clientes, colaboradores, parceiros e a sociedade.
          </p>
          <div className="emeta">
            <span>
              <svg viewBox="0 0 24 24">
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              Última atualização: 26 de junho de 2026
            </span>
            <span className="emeta-dot"></span>
            <span>{shield}Aplica-se a toda a organização</span>
            <span className="emeta-dot"></span>
            <span>
              <svg viewBox="0 0 24 24">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              Colaboradores, parceiros e clientes
            </span>
          </div>
          <div className="evbadge">Versão 1.0 — Publicado em 26 de junho de 2026</div>
        </div>
      </div>
      <div className="ebody">
        <aside className="esidebar">
          <div className="escard">
            <div className="escard-head">
              <h3>Índice</h3>
            </div>
            <ul className="etoc">
              {tocItems.map((label, i) => (
                <li key={i}>
                  <a href={`#es${i + 1}`}>
                    <span className="etn">{String(i + 1).padStart(2, "0")}</span>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="escta">
              <p>Testemunhou conduta inadequada? Denuncie com segurança.</p>
              <a href="mailto:etica@vendy360.com.br">
                <svg
                  style={{
                    width: 14,
                    height: 14,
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
                Canal de ética
              </a>
            </div>
          </div>
        </aside>
        <div>
          <div className="section" id="es1">
            <span className="esec-num">01 — Introdução</span>
            <h2 className="esec-h2">Introdução</h2>
            <p>
              O Código de Ética e Conduta do Vendy360 define os princípios, valores e diretrizes que
              orientam todas as decisões, comportamentos e relações da empresa — sejam elas internas
              ou externas.
            </p>
            <p>
              Este código se aplica a todos: fundadores, colaboradores, prestadores de serviço,
              parceiros comerciais e qualquer pessoa que atue em nome do Vendy360, independentemente
              do nível hierárquico ou da natureza do vínculo.
            </p>
            <p>
              Agir com ética não é uma exigência formal — é uma convicção que está na base da nossa
              cultura. Acreditamos que empresas sólidas são construídas sobre relacionamentos de
              confiança, e que a integridade é inegociável em cada decisão que tomamos.
            </p>
            <div className="callout blue">
              {info}
              <p>
                O descumprimento das diretrizes deste código pode resultar em medidas disciplinares,
                incluindo o encerramento da relação comercial ou do vínculo contratual com o
                Vendy360.
              </p>
            </div>
          </div>
          <div className="section" id="es2">
            <span className="esec-num">02 — Nossa cultura</span>
            <h2 className="esec-h2">Nossa Cultura</h2>
            <p>
              A cultura do Vendy360 é construída sobre valores que guiam cada decisão do dia a dia.
              Não são palavras em uma parede — são práticas que vivemos e cobramos mutuamente.
            </p>
            <div className="culture-timeline">
              {[
                {
                  label: "Inovação",
                  desc: "Evoluir constantemente é uma responsabilidade",
                  icon: <path d="M13 2L4.5 13H12l-1 9 8.5-11H12l1-9z" />,
                },
                {
                  label: "Respeito",
                  desc: "Com cada pessoa, em cada interação",
                  icon: (
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                  ),
                },
                {
                  label: "Transparência",
                  desc: "Clareza em todas as comunicações",
                  icon: (
                    <>
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </>
                  ),
                },
                {
                  label: "Honestidade",
                  desc: "Dizer a verdade, mesmo quando é difícil",
                  icon: <polyline points="20 6 9 17 4 12" />,
                },
                {
                  label: "Responsabilidade",
                  desc: "Assumir as consequências das próprias ações",
                  icon: (
                    <>
                      <path d="M12 2L2 7l10 5 10-5-10-5z" />
                      <path d="M2 17l10 5 10-5" />
                      <path d="M2 12l10 5 10-5" />
                    </>
                  ),
                },
                {
                  label: "Evolução",
                  desc: "Aprender, melhorar e crescer sempre",
                  icon: <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />,
                },
              ].map((c) => (
                <div className="ct-step" key={c.label}>
                  <div className="ct-dot">
                    <svg
                      viewBox="0 0 24 24"
                      style={{
                        width: 20,
                        height: 20,
                        stroke: "#fff",
                        fill: "none",
                        strokeWidth: 1.8,
                        strokeLinecap: "round",
                        strokeLinejoin: "round",
                      }}
                    >
                      {c.icon}
                    </svg>
                  </div>
                  <div className="ct-label">{c.label}</div>
                  <div className="ct-desc">{c.desc}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="section" id="es3">
            <span className="esec-num">03 — Compromisso com clientes</span>
            <h2 className="esec-h2">Compromisso com Clientes</h2>
            <p>
              Nossos clientes são a razão do Vendy360 existir. Cada funcionalidade que desenvolvemos
              parte do compromisso de fazer a diferença real na operação de cada loja.
            </p>
            <div className="commit-grid">
              {[
                {
                  t: "Atendimento com respeito",
                  d: "Cada cliente é tratado com atenção, cordialidade e empatia, independentemente do plano ou tamanho da loja.",
                  icon: (
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                  ),
                },
                {
                  t: "Ouvir e evoluir",
                  d: "Sugestões e feedbacks dos clientes são levados a sério e orientam o desenvolvimento do produto.",
                  icon: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
                },
                {
                  t: "Qualidade em tudo",
                  d: "Entregamos funcionalidades estáveis, seguras e bem projetadas. Qualidade não é opcional — é o padrão mínimo.",
                  icon: (
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  ),
                },
                {
                  t: "Transparência total",
                  d: "Comunicamos mudanças, manutenções e eventuais problemas com clareza e antecedência.",
                  icon: (
                    <>
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </>
                  ),
                },
                {
                  t: "Dados protegidos",
                  d: "As informações dos clientes são tratadas com sigilo, responsabilidade e em conformidade com a LGPD.",
                  icon: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
                },
                {
                  t: "Evolução contínua",
                  d: "A plataforma melhora constantemente. Cada atualização é uma entrega de valor para quem confia em nós.",
                  icon: <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />,
                },
              ].map((c) => (
                <div className="commit-card" key={c.t}>
                  <div className="cic">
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
                      {c.icon}
                    </svg>
                  </div>
                  <h4>{c.t}</h4>
                  <p>{c.d}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="section" id="es4">
            <span className="esec-num">04 — Compromisso com colaboradores</span>
            <h2 className="esec-h2">Compromisso com Colaboradores</h2>
            <p>
              O Vendy360 promove um ambiente de trabalho saudável, inclusivo e orientado ao
              crescimento de cada pessoa.
            </p>
            <ul className="rule-list ok" style={{ marginBottom: 20 }}>
              <li>{chk}Ambiente baseado em respeito mútuo e comunicação honesta.</li>
              <li>
                {chk}Igualdade de oportunidades independentemente de gênero, raça, orientação
                sexual, origem ou crença.
              </li>
              <li>
                {chk}Valorização da diversidade como fator estratégico de inovação e criatividade.
              </li>
              <li>
                {chk}Inclusão ativa: acessibilidade, pertencimento e representatividade em todos os
                níveis.
              </li>
              <li>
                {chk}Investimento no desenvolvimento profissional contínuo de cada colaborador.
              </li>
            </ul>
            <p style={{ fontSize: 14, fontWeight: 800, color: "#101828", marginBottom: 12 }}>
              O Vendy360 não tolera, em nenhuma circunstância:
            </p>
            <div className="no-grid">
              <div className="no-card">{x}Assédio de qualquer natureza</div>
              <div className="no-card">{x}Discriminação</div>
              <div className="no-card">{x}Violência ou ameaças</div>
              <div className="no-card">{x}Intimidação ou coerção</div>
            </div>
            <div className="callout green" style={{ marginTop: 16 }}>
              {chk}
              <p>
                Condutas inadequadas devem ser reportadas pelo Canal de Ética (seção 11). Todas as
                denúncias são investigadas com seriedade, imparcialidade e garantia de sigilo ao
                denunciante.
              </p>
            </div>
          </div>
          <div className="section" id="es5">
            <span className="esec-num">05 — Compromisso com parceiros</span>
            <h2 className="esec-h2">Compromisso com Parceiros</h2>
            <p>
              Valorizamos relações comerciais construídas sobre bases sólidas de ética, honestidade
              e respeito mútuo.
            </p>
            <ul className="rule-list ok">
              <li>
                {chk}Cumprimos os acordos e contratos estabelecidos dentro dos prazos e condições
                pactuados.
              </li>
              <li>
                {chk}Comunicamos mudanças relevantes com antecedência e clareza, sem decisões
                unilaterais surpresa.
              </li>
              <li>
                {chk}Exigimos que nossos parceiros adotem práticas compatíveis com este Código de
                Ética.
              </li>
              <li>
                {chk}Não aceitamos vantagens indevidas, presentes ou benefícios que possam
                comprometer a imparcialidade.
              </li>
              <li>
                {chk}Mantemos negociações transparentes, com critérios objetivos de seleção e
                avaliação.
              </li>
            </ul>
          </div>
          <div className="section" id="es6">
            <span className="esec-num">06 — Uso responsável da tecnologia</span>
            <h2 className="esec-h2">Uso Responsável da Tecnologia</h2>
            <p>
              A tecnologia é a principal ferramenta do Vendy360, e o desenvolvimento responsável é
              um compromisso que assumimos com nossos clientes, colaboradores e com a sociedade.
            </p>
            <div className="split-2">
              <div className="principle-card">
                <h4>
                  <svg
                    viewBox="0 0 24 24"
                    style={{
                      width: 16,
                      height: 16,
                      stroke: "#1A56DB",
                      fill: "none",
                      strokeWidth: 2,
                      strokeLinecap: "round",
                      strokeLinejoin: "round",
                    }}
                  >
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                  Privacidade por design
                </h4>
                <p>
                  A proteção de dados é considerada desde a concepção de cada funcionalidade, não
                  como correção posterior.
                </p>
              </div>
              <div className="principle-card">
                <h4>
                  <svg
                    viewBox="0 0 24 24"
                    style={{
                      width: 16,
                      height: 16,
                      stroke: "#1A56DB",
                      fill: "none",
                      strokeWidth: 2,
                      strokeLinecap: "round",
                      strokeLinejoin: "round",
                    }}
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  Transparência algorítmica
                </h4>
                <p>
                  Os recursos de IA (Lu Bot) são desenvolvidos com clareza sobre suas limitações e
                  nunca substituem a decisão humana em questões críticas.
                </p>
              </div>
              <div className="principle-card">
                <h4>
                  <svg
                    viewBox="0 0 24 24"
                    style={{
                      width: 16,
                      height: 16,
                      stroke: "#1A56DB",
                      fill: "none",
                      strokeWidth: 2,
                      strokeLinecap: "round",
                      strokeLinejoin: "round",
                    }}
                  >
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                  </svg>
                  Tecnologia inclusiva
                </h4>
                <p>
                  Desenvolvemos para ser acessível e funcional para lojistas de diferentes perfis e
                  regiões do Brasil.
                </p>
              </div>
              <div className="principle-card">
                <h4>
                  <svg
                    viewBox="0 0 24 24"
                    style={{
                      width: 16,
                      height: 16,
                      stroke: "#1A56DB",
                      fill: "none",
                      strokeWidth: 2,
                      strokeLinecap: "round",
                      strokeLinejoin: "round",
                    }}
                  >
                    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                  </svg>
                  Uso ético dos dados
                </h4>
                <p>
                  Os dados dos clientes são utilizados exclusivamente para melhorar a plataforma,
                  nunca para fins comerciais não autorizados.
                </p>
              </div>
            </div>
          </div>
          <div className="section" id="es7">
            <span className="esec-num">07 — Segurança da informação</span>
            <h2 className="esec-h2">Segurança da Informação</h2>
            <p>
              Toda pessoa que tenha acesso a informações do Vendy360 tem a responsabilidade de
              protegê-las com o mesmo cuidado que protegeria informações próprias.
            </p>
            <ul className="rule-list ok">
              <li>
                {chk}Informações confidenciais não devem ser compartilhadas com terceiros sem
                autorização expressa.
              </li>
              <li>
                {chk}Credenciais de acesso são pessoais e intransferíveis — jamais devem ser
                compartilhadas.
              </li>
              <li>
                {chk}Dados de clientes tratados no Vendy360 são protegidos por obrigação legal e
                ética.
              </li>
              <li>
                {chk}Suspeitas de violação devem ser reportadas imediatamente ao time técnico.
              </li>
              <li>
                {chk}O uso de sistemas do Vendy360 para fins pessoais ou não autorizados é proibido.
              </li>
            </ul>
            <div className="callout amber" style={{ marginTop: 16 }}>
              {amber}
              <p>
                A obrigação de sigilo sobre informações confidenciais permanece válida mesmo após o
                encerramento do vínculo com o Vendy360.
              </p>
            </div>
          </div>
          <div className="section" id="es8">
            <span className="esec-num">08 — Conflito de interesses</span>
            <h2 className="esec-h2">Conflito de Interesses</h2>
            <p>
              Um conflito de interesses ocorre quando interesses pessoais podem influenciar — ou
              parecer influenciar — decisões profissionais no Vendy360.
            </p>
            <ul className="rule-list ok">
              <li>
                {chk}Toda situação de potencial conflito deve ser declarada proativamente ao gestor
                responsável.
              </li>
              <li>
                {chk}A pessoa envolvida deve se afastar do processo de decisão enquanto o caso for
                avaliado.
              </li>
              <li>
                {chk}Decisões que beneficiem partes relacionadas ao colaborador precisam ser
                aprovadas formalmente.
              </li>
              <li>
                {chk}Não é permitido utilizar informações privilegiadas do Vendy360 em benefício
                próprio ou de terceiros.
              </li>
            </ul>
            <div className="callout blue" style={{ marginTop: 16 }}>
              {info}
              <p>
                Em caso de dúvida sobre uma situação, o princípio é simples: transparência antes da
                ação. Declare primeiro, decida depois.
              </p>
            </div>
          </div>
          <div className="section" id="es9">
            <span className="esec-num">09 — Combate à corrupção</span>
            <h2 className="esec-h2">Combate à Corrupção e Práticas Ilícitas</h2>
            <p>
              O Vendy360 tem posição de tolerância zero em relação a qualquer prática ilícita,
              independentemente do contexto, justificativa ou benefício aparente.
            </p>
            <div className="no-grid" style={{ gridTemplateColumns: "repeat(5,1fr)" }}>
              <div className="no-card">{x}Corrupção</div>
              <div className="no-card">{x}Fraudes</div>
              <div className="no-card">{x}Suborno</div>
              <div className="no-card">{x}Lavagem de dinheiro</div>
              <div className="no-card">{x}Práticas ilícitas</div>
            </div>
            <ul className="rule-list ok" style={{ marginTop: 16 }}>
              <li>
                {chk}Não oferecemos, prometemos ou concedemos vantagens indevidas a nenhuma parte.
              </li>
              <li>
                {chk}Não aceitamos presentes ou benefícios que possam criar qualquer tipo de
                obrigação não declarada.
              </li>
              <li>
                {chk}Todas as transações financeiras do Vendy360 são registradas com transparência e
                rastreabilidade.
              </li>
            </ul>
            <div className="callout warn" style={{ marginTop: 16 }}>
              {warn}
              <p>
                O Vendy360 coopera plenamente com autoridades competentes em qualquer investigação
                sobre práticas ilegais, sem exceções.
              </p>
            </div>
          </div>
          <div className="section" id="es10">
            <span className="esec-num">10 — Sustentabilidade</span>
            <h2 className="esec-h2">Sustentabilidade e Responsabilidade Social</h2>
            <p>
              Acreditamos que empresas de tecnologia têm um papel importante na construção de uma
              sociedade mais justa, inclusiva e sustentável.
            </p>
            <div className="commit-grid">
              <div className="commit-card">
                <div className="cic">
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
                    <circle cx="12" cy="12" r="10" />
                    <line x1="2" y1="12" x2="22" y2="12" />
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                  </svg>
                </div>
                <h4>Infraestrutura eficiente</h4>
                <p>
                  Utilizamos provedores de nuvem comprometidos com metas de carbono neutro e energia
                  renovável.
                </p>
              </div>
              <div className="commit-card">
                <div className="cic">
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
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                  </svg>
                </div>
                <h4>Impacto social positivo</h4>
                <p>
                  Democratizamos tecnologia de gestão para pequenos lojistas que, sem o Vendy360,
                  não teriam acesso a essas ferramentas.
                </p>
              </div>
              <div className="commit-card">
                <div className="cic">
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
                    <path d="M12 2L2 7l10 5 10-5-10-5z" />
                    <path d="M2 17l10 5 10-5" />
                    <path d="M2 12l10 5 10-5" />
                  </svg>
                </div>
                <h4>Tecnologia inclusiva</h4>
                <p>
                  Desenvolvemos com foco em acessibilidade, independentemente do nível de instrução
                  digital do usuário.
                </p>
              </div>
            </div>
          </div>
          <div className="section" id="es11">
            <span className="esec-num">11 — Canal de ética</span>
            <h2 className="esec-h2">Canal de Ética</h2>
            <div className="ethics-canal">
              <div className="ec-in">
                <span className="ec-tag">Canal Seguro e Confidencial</span>
                <h3>Viu algo errado? Fale com segurança.</h3>
                <p>
                  O Canal de Ética do Vendy360 é um espaço seguro para qualquer pessoa reportar
                  condutas que violem este Código de Ética ou a legislação vigente.
                </p>
                <div className="canal-items">
                  <div className="canal-item">
                    <svg viewBox="0 0 24 24">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </svg>
                    <h4>Sigilo garantido</h4>
                    <p>Todas as denúncias são tratadas com absoluta confidencialidade.</p>
                  </div>
                  <div className="canal-item">
                    <svg viewBox="0 0 24 24">
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                    </svg>
                    <h4>Sem retaliação</h4>
                    <p>
                      É expressamente proibida qualquer forma de retaliação a quem utilize o canal
                      de boa-fé.
                    </p>
                  </div>
                  <div className="canal-item">
                    <svg viewBox="0 0 24 24">
                      <polyline points="9 11 12 14 22 4" />
                      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                    </svg>
                    <h4>Investigação séria</h4>
                    <p>Toda denúncia é investigada com imparcialidade por equipe responsável.</p>
                  </div>
                </div>
                <a href="mailto:etica@vendy360.com.br" className="btn-w">
                  Acessar o Canal de Ética →
                </a>
              </div>
            </div>
          </div>
          <div className="section" id="es12">
            <span className="esec-num">12 — Compromisso final</span>
            <h2 className="esec-h2">Compromisso Final</h2>
            <div className="final-card">
              <div className="final-card-in">
                <h3>A ética não é um departamento. É a nossa forma de trabalhar.</h3>
                <p>
                  No Vendy360, cada linha de código, cada atendimento, cada decisão de negócio e
                  cada parceria são guiados pelos mesmos princípios que fundaram esta empresa:
                  respeito, honestidade, responsabilidade e transparência.
                </p>
              </div>
            </div>
            <div className="callout blue" style={{ marginTop: 24 }}>
              {info}
              <p>
                Este Código de Ética pode ser revisado periodicamente. Mudanças significativas serão
                comunicadas com antecedência. Para dúvidas:{" "}
                <a
                  href="mailto:etica@vendy360.com.br"
                  style={{ color: "#1e40af", fontWeight: 700 }}
                >
                  etica@vendy360.com.br
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>
      <footer className="eft">
        <div className="eftg">
          <div>
            <div className="eflogo">
              <Logo height={160} className="brightness-0 invert" />
            </div>
            <p className="efdesc">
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
        <div className="eftb">
          <div>© 2026 Vendy360 Tecnologia Ltda. Todos os direitos reservados.</div>
          <div className="eftbs">
            <span>SSL Seguro</span>
            <span>LGPD</span>
            <span>Lei Brasileira</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
