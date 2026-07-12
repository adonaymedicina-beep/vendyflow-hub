import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/termos")({
  component: Termos,
  head: () => ({
    meta: [
      { title: "Termos de Uso — Vendy360" },
      {
        name: "description",
        content:
          "Termos de Uso do Vendy360. Condições para uso da plataforma de gestão para lojas de moda.",
      },
      { name: "robots", content: "index,follow" },
    ],
    links: [{ rel: "canonical", href: "https://vendy360.com.br/termos" }],
  }),
});

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap');
  .tpg *{box-sizing:border-box;margin:0;padding:0}
  .tpg{font-family:'Plus Jakarta Sans',sans-serif;color:#101828;background:#fff;-webkit-font-smoothing:antialiased;line-height:1.6}
  .tpg a{color:#1A56DB;text-decoration:none;transition:opacity .18s}
  .tpg a:hover{opacity:.75}
  .tpg em{font-style:normal;color:#1A56DB}

  /* NAV */
  .tpg .tnav{position:sticky;top:0;z-index:100;backdrop-filter:blur(16px);background:rgba(255,255,255,.95);border-bottom:1px solid #E5E7EB;padding:12px 0}
  .tpg .tnav-in{max-width:1200px;margin:0 auto;padding:0 24px;display:flex;justify-content:space-between;align-items:center}
  .tpg .tlogo{font-size:22px;font-weight:900;letter-spacing:-1px;color:#101828;text-decoration:none}
  .tpg .tlogo span{color:#1A56DB}
  .tpg .tback{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:700;color:#667085;text-decoration:none;transition:color .18s}
  .tpg .tback:hover{color:#101828;opacity:1}
  .tpg .tback svg{width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}

  /* HERO */
  .tpg .phero{background:linear-gradient(135deg,#fff 0%,#EFF6FF 60%,#fff 100%);border-bottom:1px solid #E5E7EB;padding:56px 0 48px;position:relative;overflow:hidden}
  .tpg .phero::before{content:"";position:absolute;width:400px;height:400px;border-radius:50%;background:radial-gradient(circle,rgba(26,86,219,.12),transparent 70%);top:-160px;right:-100px;filter:blur(60px);pointer-events:none}
  .tpg .phero-in{max-width:1200px;margin:0 auto;padding:0 24px;position:relative;z-index:1}
  .tpg .ptag{display:inline-block;background:#EFF6FF;color:#1A56DB;font-weight:700;font-size:11px;text-transform:uppercase;letter-spacing:1.5px;padding:5px 13px;border-radius:100px;margin-bottom:14px}
  .tpg .phero h1{font-size:clamp(28px,4vw,42px);font-weight:900;letter-spacing:-1px;line-height:1.12;margin-bottom:12px;color:#101828}
  .tpg .phero-sub{font-size:16px;color:#667085;max-width:620px;line-height:1.65}
  .tpg .pmeta{display:flex;align-items:center;gap:20px;flex-wrap:wrap;margin-top:16px}
  .tpg .pmeta span{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:#667085;font-weight:600}
  .tpg .pmeta svg{width:15px;height:15px;stroke:#1A56DB;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
  .tpg .pmeta-dot{width:4px;height:4px;border-radius:50%;background:#E5E7EB}
  .tpg .pvbadge{display:inline-flex;align-items:center;gap:8px;background:#F9FAFB;border:1px solid #E5E7EB;border-radius:6px;padding:6px 12px;font-size:12px;font-weight:600;color:#667085;margin-top:16px}

  /* LAYOUT */
  .tpg .pbody{max-width:1200px;margin:0 auto;padding:48px 24px 96px;display:grid;grid-template-columns:260px 1fr;gap:56px;align-items:start}

  /* SIDEBAR */
  .tpg .sidebar{position:sticky;top:84px}
  .tpg .scard{background:#fff;border:1px solid #E5E7EB;border-radius:16px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.06)}
  .tpg .scard-head{background:linear-gradient(135deg,#1A56DB,#0EA5E9);padding:16px 20px}
  .tpg .scard-head h3{font-size:13px;font-weight:800;color:#fff;text-transform:uppercase;letter-spacing:1px}
  .tpg .toc{list-style:none;padding:12px 0}
  .tpg .toc li a{display:flex;align-items:center;gap:10px;padding:9px 20px;font-size:13px;font-weight:600;color:#667085;text-decoration:none;transition:all .18s;border-left:3px solid transparent}
  .tpg .toc li a:hover,.tpg .toc li a.active{color:#1A56DB;background:#EFF6FF;border-left-color:#1A56DB;opacity:1}
  .tpg .toc li a .tnum{font-size:12px;font-weight:700;color:#98A2B3;min-width:22px;flex-shrink:0;transition:color .18s}
  .tpg .toc li a:hover .tnum,.tpg .toc li a.active .tnum{color:#1A56DB}
  .tpg .scta{padding:16px 20px;border-top:1px solid #E5E7EB;background:#F9FAFB}
  .tpg .scta p{font-size:12px;color:#667085;margin-bottom:10px;line-height:1.5}
  .tpg .scta a{display:flex;align-items:center;justify-content:center;gap:6px;background:#1A56DB;color:#fff;font-size:13px;font-weight:700;padding:10px 16px;border-radius:8px;text-decoration:none;transition:background .18s;opacity:1}
  .tpg .scta a:hover{background:#1e429f;opacity:1}

  /* CONTEÚDO */
  .tpg .section{margin-bottom:56px;padding-bottom:56px;border-bottom:1px solid #E5E7EB}
  .tpg .section:last-child{border-bottom:none;margin-bottom:0;padding-bottom:0}
  .tpg .sec-num{display:block;font-size:11px;font-weight:800;color:#1A56DB;text-transform:uppercase;letter-spacing:2px;margin-bottom:10px}
  .tpg .sec-h2{font-size:clamp(20px,2.5vw,24px);font-weight:900;letter-spacing:-.5px;line-height:1.15;margin-bottom:24px;color:#101828}
  .tpg .section p{font-size:15px;color:#374151;line-height:1.75;margin-bottom:14px}
  .tpg .section p:last-child{margin-bottom:0}

  /* DEFINIÇÕES */
  .tpg .def-list{display:flex;flex-direction:column;gap:12px;margin-top:4px}
  .tpg .def-item{background:#F9FAFB;border:1px solid #E5E7EB;border-radius:12px;padding:16px 18px;display:flex;gap:14px;align-items:flex-start}
  .tpg .def-term{font-size:12px;font-weight:800;color:#1A56DB;text-transform:uppercase;letter-spacing:.8px;min-width:110px;padding-top:2px;flex-shrink:0}
  .tpg .def-desc{font-size:14px;color:#374151;line-height:1.6}

  /* LISTAS */
  .tpg .rule-list{list-style:none;display:flex;flex-direction:column;gap:10px;margin-top:4px}
  .tpg .rule-list li{display:flex;align-items:flex-start;gap:12px;font-size:15px;color:#374151;line-height:1.65}
  .tpg .rule-list li svg{width:18px;height:18px;stroke:#1A56DB;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0;margin-top:3px}
  .tpg .rule-list.warn li svg{stroke:#D92D20}

  /* FEATURE GRID */
  .tpg .feat-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:4px}
  .tpg .feat-card{background:#fff;border:1px solid #E5E7EB;border-radius:12px;padding:14px 16px;display:flex;align-items:center;gap:10px;font-size:14px;font-weight:700;color:#101828;transition:border-color .18s}
  .tpg .feat-card:hover{border-color:#1A56DB}
  .tpg .feat-card .fic{width:32px;height:32px;border-radius:9px;background:#EFF6FF;color:#1A56DB;display:flex;align-items:center;justify-content:center;flex-shrink:0}
  .tpg .feat-card .fic svg{width:17px;height:17px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}

  /* PLANOS */
  .tpg .plan-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:4px}
  .tpg .plan-card{background:#fff;border:1px solid #E5E7EB;border-radius:14px;padding:18px;text-align:center;transition:all .2s}
  .tpg .plan-card:hover{border-color:#1A56DB;box-shadow:0 4px 20px rgba(0,0,0,.08)}
  .tpg .plan-name{font-size:13px;font-weight:800;text-transform:uppercase;letter-spacing:1px;color:#667085;margin-bottom:6px}
  .tpg .plan-price{font-size:24px;font-weight:900;letter-spacing:-1px;color:#101828}
  .tpg .plan-price span{font-size:13px;font-weight:600;color:#667085}
  .tpg .plan-desc{font-size:12px;color:#667085;margin-top:6px;line-height:1.5}

  /* CALLOUTS */
  .tpg .callout{background:#EFF6FF;border:1px solid #BFDBFE;border-radius:12px;padding:18px 20px;display:flex;gap:14px;margin-top:16px}
  .tpg .callout svg{width:20px;height:20px;stroke:#1A56DB;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0;margin-top:2px}
  .tpg .callout p{font-size:14px;color:#1e40af;line-height:1.6;font-weight:500;margin:0}
  .tpg .callout.warn{background:#FEF3F2;border-color:#FECDCA}
  .tpg .callout.warn svg{stroke:#D92D20}
  .tpg .callout.warn p{color:#B42318}
  .tpg .callout.green{background:#F0FDF4;border-color:#BBF7D0}
  .tpg .callout.green svg{stroke:#16a34a}
  .tpg .callout.green p{color:#166534}

  /* CONTATO */
  .tpg .contact-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:4px}
  .tpg .contact-card{background:#fff;border:1px solid #E5E7EB;border-radius:14px;padding:22px;display:flex;align-items:flex-start;gap:14px;transition:all .2s}
  .tpg .contact-card:hover{border-color:#1A56DB;box-shadow:0 4px 20px rgba(0,0,0,.08)}
  .tpg .contact-card .cic{width:42px;height:42px;border-radius:12px;background:#EFF6FF;color:#1A56DB;display:flex;align-items:center;justify-content:center;flex-shrink:0}
  .tpg .contact-card .cic svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
  .tpg .contact-card h4{font-size:14px;font-weight:800;margin-bottom:4px;color:#101828}
  .tpg .contact-card p{font-size:13px;color:#667085;line-height:1.5;margin:0}
  .tpg .contact-card a{font-size:13px;color:#1A56DB;font-weight:600}

  /* FOOTER */
  .tpg .tft{background:#0D1B3E;color:#fff;padding:56px 0 28px;border-top:1px solid rgba(255,255,255,.06)}
  .tpg .tftg{max-width:1200px;margin:0 auto;padding:0 24px;display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:48px;margin-bottom:40px}
  .tpg .tflogo{font-size:20px;font-weight:900;letter-spacing:-1px;margin-bottom:10px}
  .tpg .tflogo span{color:#0EA5E9}
  .tpg .tfdesc{font-size:13px;color:#9aa5b4;line-height:1.6;max-width:260px}
  .tpg .tft h4{font-size:13px;font-weight:700;margin-bottom:14px;color:#fff}
  .tpg .tft ul{list-style:none;display:flex;flex-direction:column;gap:9px}
  .tpg .tft ul a{font-size:13px;color:#9aa5b4;transition:color .18s;text-decoration:none}
  .tpg .tft ul a:hover{color:#fff;opacity:1}
  .tpg .tftb{max-width:1200px;margin:0 auto;padding:24px 24px 0;border-top:1px solid rgba(255,255,255,.08);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;font-size:12px;color:#667085}
  .tpg .tftbs{display:flex;gap:10px;flex-wrap:wrap}
  .tpg .tftbs span{background:rgba(255,255,255,.05);padding:3px 9px;border-radius:5px;font-size:11px}

  /* RESPONSIVO */
  @media(max-width:900px){
    .tpg .pbody{grid-template-columns:1fr}
    .tpg .sidebar{position:static}
    .tpg .scard{margin-bottom:32px}
    .tpg .tftg{grid-template-columns:1fr 1fr;gap:28px}
  }
  @media(max-width:640px){
    .tpg .feat-grid{grid-template-columns:1fr 1fr}
    .tpg .plan-grid{grid-template-columns:1fr}
    .tpg .contact-grid{grid-template-columns:1fr}
    .tpg .tftg{grid-template-columns:1fr}
  }
`;

function Termos() {
  const sectionsRef = useRef<NodeListOf<Element> | null>(null);

  useEffect(() => {
    sectionsRef.current = document.querySelectorAll(".section[id]");
    const links = document.querySelectorAll(".toc a");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            links.forEach((l) => l.classList.remove("active"));
            const active = document.querySelector(`.toc a[href="#${e.target.id}"]`);
            if (active) active.classList.add("active");
          }
        });
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );
    sectionsRef.current.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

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
  const warn = (
    <svg viewBox="0 0 24 24">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
  const info = (
    <svg viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
  const shield = (
    <svg viewBox="0 0 24 24">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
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
    "Definições",
    "Cadastro",
    "Utilização da plataforma",
    "Responsabilidades do usuário",
    "Planos e assinaturas",
    "Disponibilidade",
    "Segurança",
    "Propriedade intelectual",
    "Limitação de responsabilidade",
    "Cancelamento",
    "Alterações",
    "Legislação aplicável",
    "Contato",
  ];

  return (
    <div className="tpg">
      <style>{CSS}</style>

      {/* NAV */}
      <nav className="tnav">
        <div className="tnav-in">
          <Link to="/" className="tlogo" aria-label="Vendy360">
            <Logo height={108} />
          </Link>
          <Link to="/" className="tback">
            <svg viewBox="0 0 24 24">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            Voltar ao início
          </Link>
        </div>
      </nav>

      {/* HERO */}
      <div className="phero">
        <div className="phero-in">
          <span className="ptag">Documento Legal</span>
          <h1>Termos de Uso</h1>
          <p className="phero-sub">
            Ao utilizar a plataforma Vendy360, você concorda com as condições descritas neste
            documento. Leia com atenção antes de criar sua conta.
          </p>
          <div className="pmeta">
            <span>
              <svg viewBox="0 0 24 24">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              Última atualização: 26 de junho de 2026
            </span>
            <span className="pmeta-dot" />
            <span>{doc}14 seções</span>
            <span className="pmeta-dot" />
            <span>{shield}Lei Brasileira — LGPD</span>
          </div>
          <div className="pvbadge">Versão 2.0 — Atualizada em 26 de junho de 2026</div>
        </div>
      </div>

      {/* BODY */}
      <div className="pbody">
        {/* SIDEBAR */}
        <aside className="sidebar">
          <div className="scard">
            <div className="scard-head">
              <h3>Sumário</h3>
            </div>
            <ul className="toc">
              {tocItems.map((label, i) => (
                <li key={i}>
                  <a href={`#s${i + 1}`}>
                    <span className="tnum">{String(i + 1).padStart(2, "0")}</span>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="scta">
              <p>Dúvidas sobre estes termos? Fale com nosso time jurídico.</p>
              <a href="mailto:juridico@vendy360.com.br">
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
                Falar com o jurídico
              </a>
            </div>
          </div>
        </aside>

        {/* CONTEÚDO */}
        <div>
          {/* 1 */}
          <div className="section" id="s1">
            <span className="sec-num">01 — Introdução</span>
            <h2 className="sec-h2">Introdução</h2>
            <p>
              Estes Termos de Uso ("Termos") regulam o acesso e a utilização da plataforma Vendy360,
              desenvolvida e operada pela <strong>Vendy360 Tecnologia Ltda.</strong>, com sede no
              Brasil ("Vendy360", "nós" ou "nosso").
            </p>
            <p>
              Ao criar uma conta, acessar ou utilizar qualquer funcionalidade da plataforma, o
              usuário declara ter lido, compreendido e concordado integralmente com estes Termos e
              com nossa <Link to="/privacidade">Política de Privacidade</Link>, que é parte
              integrante deste documento.
            </p>
            <p>
              Caso não concorde com alguma das condições, não prossiga com o cadastro ou a
              utilização da plataforma.
            </p>
            <div className="callout">
              {info}
              <p>
                O Vendy360 é destinado exclusivamente a pessoas jurídicas e empresários individuais
                que atuam no varejo. O uso por menores de 18 anos não é permitido sem representação
                legal.
              </p>
            </div>
          </div>

          {/* 2 */}
          <div className="section" id="s2">
            <span className="sec-num">02 — Definições</span>
            <h2 className="sec-h2">Definições</h2>
            <p>Para fins destes Termos, os termos a seguir têm os significados indicados:</p>
            <div className="def-list">
              {[
                [
                  "Plataforma",
                  "O sistema Vendy360 acessado via navegador web ou aplicativo, incluindo todas as suas funcionalidades, interfaces e serviços associados.",
                ],
                [
                  "Assinante",
                  "A pessoa jurídica ou empresário individual que contrata um dos planos pagos do Vendy360 e é responsável financeiro pela conta.",
                ],
                [
                  "Usuário",
                  "Qualquer pessoa com acesso autorizado à conta do Assinante, incluindo administradores, vendedoras, gerentes e outros colaboradores cadastrados.",
                ],
                [
                  "Loja",
                  "Estabelecimento comercial cadastrado pelo Assinante na plataforma, podendo haver múltiplas lojas em planos que permitem multi-filiais.",
                ],
                [
                  "Conta",
                  "Ambiente isolado criado para o Assinante na plataforma, protegido por credenciais de acesso e separado dos demais tenants.",
                ],
                [
                  "Sistema",
                  "Conjunto de código, banco de dados, infraestrutura e serviços que compõem o Vendy360.",
                ],
                [
                  "Serviços",
                  "Todas as funcionalidades disponibilizadas pela plataforma ao Assinante conforme o plano contratado.",
                ],
              ].map(([term, desc]) => (
                <div className="def-item" key={term}>
                  <span className="def-term">{term}</span>
                  <span className="def-desc">{desc}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 3 */}
          <div className="section" id="s3">
            <span className="sec-num">03 — Cadastro</span>
            <h2 className="sec-h2">Cadastro e Acesso</h2>
            <p>
              Para utilizar o Vendy360, é necessário criar uma conta fornecendo informações
              verdadeiras, completas e atualizadas. O Assinante é integralmente responsável por
              todos os dados informados no cadastro.
            </p>
            <ul className="rule-list">
              <li>
                {chk}Fornecer dados verdadeiros, completos e atualizados, incluindo CNPJ, razão
                social e informações de contato.
              </li>
              <li>
                {chk}Manter suas credenciais de acesso (e-mail e senha) em sigilo, sendo responsável
                por qualquer uso feito com sua conta.
              </li>
              <li>
                {chk}Utilizar senha segura e, preferencialmente, habilitar a autenticação em dois
                fatores quando disponível.
              </li>
              <li>
                {chk}Comunicar imediatamente ao Vendy360 qualquer acesso não autorizado à sua conta.
              </li>
              <li>
                {chk}Autorizar formalmente o acesso de colaboradores, definindo papéis e permissões
                adequados dentro da plataforma.
              </li>
            </ul>
            <div className="callout warn">
              {warn}
              <p>
                O compartilhamento de credenciais fora dos mecanismos oficiais da plataforma é
                vedado e pode resultar em suspensão da conta sem aviso prévio.
              </p>
            </div>
          </div>

          {/* 4 */}
          <div className="section" id="s4">
            <span className="sec-num">04 — Utilização</span>
            <h2 className="sec-h2">Utilização da Plataforma</h2>
            <p>
              O Vendy360 oferece um ecossistema completo de gestão para lojas de moda, calçados e
              varejo em geral. As funcionalidades disponíveis variam de acordo com o plano
              contratado:
            </p>
            <div className="feat-grid">
              {[
                ["PDV Inteligente", "M 2 3h20v14H2z M8 21h8 M12 17v4"],
                [
                  "Estoque",
                  "M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z",
                ],
                [
                  "CRM",
                  "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 7a4 4 0 1 0 0-8 M23 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75",
                ],
                ["Financeiro", "M12 1v22 M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"],
                [
                  "Fidelidade",
                  "M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z",
                ],
                ["Lu Bot IA", "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"],
                ["Relatórios", "M18 20V10 M12 20V4 M6 20v-6"],
                [
                  "Malinha Fashion",
                  "M1 3h15v13H1z M16 8h4l3 3v5h-7z M5.5 21a2.5 2.5 0 1 0 0-5 M18.5 21a2.5 2.5 0 1 0 0-5",
                ],
                [
                  "Etiquetas",
                  "M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z M7 7h.01",
                ],
              ].map(([label]) => (
                <div className="feat-card" key={label as string}>
                  <div className="fic">
                    <svg viewBox="0 0 24 24">
                      <circle cx="12" cy="12" r="4" />
                    </svg>
                  </div>
                  {label}
                </div>
              ))}
            </div>
            <p style={{ marginTop: 18 }}>
              O Vendy360 reserva-se o direito de adicionar, modificar ou descontinuar
              funcionalidades a qualquer momento, comunicando os Assinantes com prazo razoável.
            </p>
          </div>

          {/* 5 */}
          <div className="section" id="s5">
            <span className="sec-num">05 — Responsabilidades</span>
            <h2 className="sec-h2">Responsabilidades do Usuário</h2>
            <p>
              O uso da plataforma deve ocorrer de forma legal, ética e nos limites estabelecidos por
              estes Termos. São expressamente vedadas as seguintes condutas:
            </p>
            <ul className="rule-list warn">
              <li>
                {x}Utilizar a plataforma para fins ilícitos, fraudulentos ou que violem direitos de
                terceiros.
              </li>
              <li>
                {x}Tentar acessar áreas restritas do sistema, realizar engenharia reversa ou
                explorar vulnerabilidades da plataforma.
              </li>
              <li>
                {x}Copiar, reproduzir ou distribuir o código-fonte, layout, design ou qualquer
                componente protegido do sistema.
              </li>
              <li>
                {x}Utilizar robôs, scrapers, crawlers ou qualquer ferramenta automatizada para
                coletar dados da plataforma sem autorização prévia.
              </li>
              <li>
                {x}Compartilhar credenciais de acesso com pessoas não autorizadas ou fora dos
                mecanismos oficiais de convite da plataforma.
              </li>
              <li>
                {x}Inserir dados falsos, maliciosos ou que violem direitos de privacidade de
                terceiros na plataforma.
              </li>
            </ul>
            <p style={{ marginTop: 16 }}>
              O descumprimento pode resultar em suspensão imediata do acesso à conta, sem direito a
              reembolso pelo período restante da assinatura.
            </p>
          </div>

          {/* 6 */}
          <div className="section" id="s6">
            <span className="sec-num">06 — Planos</span>
            <h2 className="sec-h2">Planos e Assinaturas</h2>
            <p>
              O Vendy360 é oferecido em planos pagos com cobrança recorrente, após um período de
              avaliação gratuita de <strong>7 dias</strong>, sem necessidade de cartão de crédito.
            </p>
            <div className="plan-grid">
              <div className="plan-card">
                <div className="plan-name">Starter</div>
                <div className="plan-price">
                  R$ 149<span>/mês</span>
                </div>
                <div className="plan-desc">Ideal para lojas iniciando a digitalização</div>
              </div>
              <div className="plan-card" style={{ borderColor: "#1A56DB" }}>
                <div className="plan-name" style={{ color: "#1A56DB" }}>
                  Profissional
                </div>
                <div className="plan-price">
                  R$ 249<span>/mês</span>
                </div>
                <div className="plan-desc">Para lojas em crescimento com equipe</div>
              </div>
              <div className="plan-card">
                <div className="plan-name">Empresarial</div>
                <div className="plan-price">
                  R$ 399<span>/mês</span>
                </div>
                <div className="plan-desc">Multi-lojas e recursos avançados</div>
              </div>
            </div>
            <ul className="rule-list" style={{ marginTop: 18 }}>
              <li>
                {chk}A cobrança é realizada mensalmente ou anualmente, de forma recorrente, conforme
                o ciclo escolhido pelo Assinante.
              </li>
              <li>
                {chk}O cancelamento pode ser feito a qualquer momento em{" "}
                <strong>Configurações → Cancelamento</strong>, sem multa rescisória.
              </li>
              <li>
                {chk}Após o cancelamento, o acesso é mantido até o fim do período já pago. Não há
                reembolso proporcional.
              </li>
              <li>
                {chk}A falta de pagamento resultará em suspensão do acesso após notificação prévia
                por e-mail e WhatsApp.
              </li>
              <li>
                {chk}Contas suspensas por inadimplência têm os dados preservados por até 30 dias
                para regularização.
              </li>
            </ul>
            <div className="callout green">
              {shield}
              <p>
                Planos anuais têm desconto de 20% sobre o valor mensal. O desconto é aplicado
                automaticamente no momento da contratação.
              </p>
            </div>
          </div>

          {/* 7 */}
          <div className="section" id="s7">
            <span className="sec-num">07 — Disponibilidade</span>
            <h2 className="sec-h2">Disponibilidade do Serviço</h2>
            <p>
              O Vendy360 empreende esforços para manter a plataforma disponível 24 horas por dia, 7
              dias por semana, com meta de disponibilidade (SLA) de <strong>99,5% ao mês</strong>.
            </p>
            <ul className="rule-list">
              <li>
                {chk}
                <strong>Manutenções programadas:</strong> comunicadas com antecedência mínima de 48
                horas por e-mail e/ou notificação na plataforma.
              </li>
              <li>
                {chk}
                <strong>Manutenções emergenciais:</strong> necessárias para correção de falhas
                críticas de segurança ou estabilidade, sem aviso prévio quando a urgência não
                permitir.
              </li>
              <li>
                {chk}
                <strong>Instabilidades de infraestrutura:</strong> relacionadas a serviços de
                terceiros (provedores de nuvem, redes de internet, gateways de pagamento).
              </li>
            </ul>
          </div>

          {/* 8 */}
          <div className="section" id="s8">
            <span className="sec-num">08 — Segurança</span>
            <h2 className="sec-h2">Segurança da Informação</h2>
            <p>
              O Vendy360 adota práticas modernas de segurança da informação para proteger os dados
              dos Assinantes e dos clientes finais das lojas, incluindo:
            </p>
            <ul className="rule-list">
              <li>
                {chk}Criptografia de dados em trânsito via protocolo TLS/HTTPS em todas as
                comunicações.
              </li>
              <li>
                {chk}Isolamento de dados entre tenants (Row Level Security), garantindo que cada
                Assinante acesse apenas suas próprias informações.
              </li>
              <li>{chk}Backups automáticos diários com retenção de 30 dias.</li>
              <li>{chk}Monitoramento contínuo de acessos e atividades suspeitas.</li>
              <li>
                {chk}Tratamento de dados pessoais em conformidade com a LGPD (Lei nº 13.709/2018).
              </li>
            </ul>
          </div>

          {/* 9 */}
          <div className="section" id="s9">
            <span className="sec-num">09 — Propriedade Intelectual</span>
            <h2 className="sec-h2">Propriedade Intelectual</h2>
            <p>
              Todos os elementos que compõem o Vendy360 são de propriedade exclusiva da{" "}
              <strong>Vendy360 Tecnologia Ltda.</strong> e estão protegidos pelas leis brasileiras
              de propriedade intelectual.
            </p>
            <ul className="rule-list">
              <li>
                {chk}Marca "Vendy360" e todas as suas variações, logotipos e símbolos associados.
              </li>
              <li>
                {chk}Código-fonte, algoritmos, estruturas de banco de dados e arquitetura do
                sistema.
              </li>
              <li>{chk}Interfaces gráficas, design, layout e experiência do usuário.</li>
              <li>{chk}Documentações, manuais, materiais de suporte e conteúdos de treinamento.</li>
              <li>{chk}Funcionalidades, fluxos e regras de negócio implementadas na plataforma.</li>
            </ul>
            <div className="callout green">
              {doc}
              <p>
                Os dados inseridos pelo Assinante na plataforma — cadastro de clientes, produtos e
                vendas — pertencem ao próprio Assinante e podem ser exportados a qualquer momento.
              </p>
            </div>
          </div>

          {/* 10 */}
          <div className="section" id="s10">
            <span className="sec-num">10 — Limitação de Responsabilidade</span>
            <h2 className="sec-h2">Limitação de Responsabilidade</h2>
            <p>O Vendy360 não se responsabiliza por:</p>
            <ul className="rule-list warn">
              <li>
                {warn}Uso inadequado ou indevido da plataforma pelo Assinante ou por seus
                colaboradores.
              </li>
              <li>
                {warn}Veracidade, exatidão ou legalidade dos dados inseridos pelo Assinante no
                sistema.
              </li>
              <li>
                {warn}Falhas, instabilidades ou indisponibilidades de serviços de terceiros
                (gateways de pagamento, WhatsApp, APIs fiscais).
              </li>
              <li>
                {warn}Qualidade ou velocidade da conexão de internet utilizada pelo Assinante para
                acessar a plataforma.
              </li>
              <li>
                {warn}Compatibilidade ou desempenho dos equipamentos e dispositivos do Assinante.
              </li>
              <li>
                {warn}Decisões de negócio tomadas com base em sugestões geradas pela inteligência
                artificial da plataforma sem revisão humana.
              </li>
            </ul>
            <p style={{ marginTop: 14 }}>
              Em nenhuma hipótese a responsabilidade total do Vendy360 perante o Assinante por danos
              diretos excederá o valor das mensalidades pagas nos últimos 3 meses, ressalvados os
              casos de dolo, culpa grave ou de violação de dados decorrente de falha comprovada de
              segurança atribuível exclusivamente ao Vendy360, nos quais se aplicará a
              responsabilidade prevista em lei.
            </p>
          </div>

          {/* 11 */}
          <div className="section" id="s11">
            <span className="sec-num">11 — Cancelamento</span>
            <h2 className="sec-h2">Cancelamento e Encerramento</h2>
            <p>
              O Assinante pode encerrar sua conta a qualquer momento, sem cobrança de multa
              rescisória:
            </p>
            <ul className="rule-list">
              <li>
                {chk}Acesse <strong>Configurações → Cancelamento</strong> dentro da plataforma e
                siga as instruções.
              </li>
              <li>
                {chk}O acesso é mantido até o último dia do período já pago, mesmo após a
                solicitação de cancelamento.
              </li>
              <li>
                {chk}Os dados do Assinante ficam disponíveis para exportação por{" "}
                <strong>30 dias</strong> após o encerramento da conta.
              </li>
              <li>
                {chk}Após os 30 dias, os dados são permanentemente excluídos de nossos servidores,
                exceto nas hipóteses legais de retenção.
              </li>
            </ul>
          </div>

          {/* 12 */}
          <div className="section" id="s12">
            <span className="sec-num">12 — Alterações</span>
            <h2 className="sec-h2">Alterações nestes Termos</h2>
            <p>
              O Vendy360 pode atualizar estes Termos periodicamente para refletir mudanças nas
              funcionalidades, na legislação aplicável ou nas práticas do serviço.
            </p>
            <ul className="rule-list">
              <li>
                {chk}Alterações significativas serão comunicadas com antecedência mínima de{" "}
                <strong>30 dias</strong> por e-mail e notificação dentro da plataforma.
              </li>
              <li>
                {chk}A data da última atualização no topo deste documento sempre indicará quando os
                Termos foram revisados pela última vez.
              </li>
              <li>
                {chk}O uso continuado da plataforma após a entrada em vigor das alterações constitui
                concordância com os novos Termos.
              </li>
              <li>
                {chk}Caso o Assinante não concorde com as alterações, poderá cancelar a conta sem
                ônus dentro do prazo de notificação.
              </li>
            </ul>
          </div>

          {/* 13 */}
          <div className="section" id="s13">
            <span className="sec-num">13 — Legislação</span>
            <h2 className="sec-h2">Legislação Aplicável e Foro</h2>
            <p>
              Estes Termos são regidos e interpretados exclusivamente pela legislação brasileira,
              com destaque para:
            </p>
            <ul className="rule-list">
              <li>
                {chk}
                <strong>Lei nº 13.709/2018</strong> — Lei Geral de Proteção de Dados (LGPD)
              </li>
              <li>
                {chk}
                <strong>Lei nº 12.965/2014</strong> — Marco Civil da Internet
              </li>
              <li>
                {chk}
                <strong>Lei nº 8.078/1990</strong> — Código de Defesa do Consumidor (CDC)
              </li>
              <li>
                {chk}
                <strong>Lei nº 9.610/1998</strong> — Lei de Direitos Autorais
              </li>
              <li>
                {chk}
                <strong>Lei nº 10.406/2002</strong> — Código Civil Brasileiro
              </li>
            </ul>
            <p style={{ marginTop: 14 }}>
              Para dirimir quaisquer controvérsias oriundas destes Termos, fica eleito o foro do
              domicílio do consumidor, conforme previsto no artigo 101 do Código de Defesa do
              Consumidor.
            </p>
          </div>

          {/* 14 */}
          <div className="section" id="s14">
            <span className="sec-num">14 — Contato</span>
            <h2 className="sec-h2">Contato</h2>
            <p>
              Para dúvidas, solicitações ou comunicações relacionadas a estes Termos de Uso, utilize
              os canais abaixo:
            </p>
            <div className="contact-grid">
              <div className="contact-card">
                <div className="cic">
                  <svg viewBox="0 0 24 24">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </div>
                <div>
                  <h4>Jurídico e Compliance</h4>
                  <p>Para questões legais e notificações formais.</p>
                  <a href="mailto:juridico@vendy360.com.br">juridico@vendy360.com.br</a>
                </div>
              </div>
              <div className="contact-card">
                <div className="cic">
                  <svg viewBox="0 0 24 24">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                    <polyline points="22,6 12,13 2,6" />
                  </svg>
                </div>
                <div>
                  <h4>Suporte Geral</h4>
                  <p>Para dúvidas sobre a plataforma e planos.</p>
                  <a href="mailto:contato@vendy360.com.br">contato@vendy360.com.br</a>
                </div>
              </div>
              <div className="contact-card">
                <div className="cic">{shield}</div>
                <div>
                  <h4>DPO — Proteção de Dados</h4>
                  <p>Responsável pelo tratamento de dados pessoais (LGPD).</p>
                  <a href="mailto:privacidade@vendy360.com.br">privacidade@vendy360.com.br</a>
                </div>
              </div>
              <div className="contact-card">
                <div className="cic">
                  <svg viewBox="0 0 24 24">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                </div>
                <div>
                  <h4>Canal de Ética</h4>
                  <p>Denúncias e comunicações relacionadas à conduta ética.</p>
                  <a href="mailto:etica@vendy360.com.br">etica@vendy360.com.br</a>
                </div>
              </div>
            </div>
            <div className="callout" style={{ marginTop: 24 }}>
              {info}
              <p>
                Tentaremos responder todas as solicitações em até <strong>5 dias úteis</strong>.
                Para solicitações relacionadas à LGPD, o prazo máximo de resposta é de{" "}
                <strong>15 dias</strong>, conforme previsto em lei.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <footer className="tft">
        <div className="tftg">
          <div>
            <div className="tflogo">
              <Logo height={160} className="brightness-0 invert" />
            </div>
            <p className="tfdesc">
              Sistema de gestão completo para lojas de moda, calçados e cosméticos. Tudo em um só
              lugar.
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
                <a href="mailto:juridico@vendy360.com.br">Jurídico</a>
              </li>
            </ul>
          </div>
        </div>
        <div className="tftb">
          <div>© 2026 Vendy360 Tecnologia Ltda. Todos os direitos reservados.</div>
          <div className="tftbs">
            <span>SSL Seguro</span>
            <span>LGPD</span>
            <span>Lei Brasileira</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
