import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/sobre")({
  component: Sobre,
  head: () => ({
    meta: [
      { title: "Sobre Nós — Vendy360" },
      {
        name: "description",
        content:
          "Conheça a história, propósito, missão, visão e valores do Vendy360, a plataforma de gestão para lojas de moda.",
      },
      { name: "robots", content: "index,follow" },
    ],
    links: [{ rel: "canonical", href: "https://vendy360.com.br/sobre" }],
  }),
});

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap');
  .spg{font-family:'Plus Jakarta Sans',sans-serif;color:#101828;background:#fff;-webkit-font-smoothing:antialiased;line-height:1.5}
  .spg *{box-sizing:border-box;margin:0;padding:0}
  .spg a{text-decoration:none;color:inherit;transition:opacity .18s}
  .spg a:hover{opacity:.75}
  .spg em{font-style:normal;color:#1A56DB}

  /* NAV */
  .spg .snav{position:sticky;top:0;z-index:100;backdrop-filter:blur(16px);background:rgba(255,255,255,.95);border-bottom:1px solid #E5E7EB;padding:12px 0}
  .spg .snav-in{max-width:1200px;margin:0 auto;padding:0 24px;display:flex;justify-content:space-between;align-items:center}
  .spg .slogo{font-size:22px;font-weight:900;letter-spacing:-1px;color:#101828}
  .spg .slogo span{color:#1A56DB}
  .spg .sback{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:700;color:#667085}
  .spg .sback svg{width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}

  /* HERO */
  .spg .hero{position:relative;overflow:hidden;background:linear-gradient(135deg,#fff 0%,#EFF6FF 55%,#fff 100%);padding:104px 0;text-align:center}
  .spg .hero::before{content:"";position:absolute;border-radius:50%;filter:blur(80px);pointer-events:none;width:560px;height:560px;background:radial-gradient(circle,rgba(26,86,219,.16),transparent 70%);top:-170px;right:-150px}
  .spg .hero::after{content:"";position:absolute;border-radius:50%;filter:blur(80px);pointer-events:none;width:400px;height:400px;background:radial-gradient(circle,rgba(14,165,233,.12),transparent 70%);bottom:-100px;left:-100px}
  .spg .hero-in{position:relative;z-index:1;max-width:760px;margin:0 auto;padding:0 24px}
  .spg .hero-badge{display:inline-flex;align-items:center;gap:8px;background:#EFF6FF;border:1px solid #BFDBFE;color:#1A56DB;font-weight:700;font-size:13px;padding:6px 14px;border-radius:100px;margin-bottom:24px}
  .spg .hero h1{font-size:clamp(34px,5vw,52px);font-weight:900;letter-spacing:-2px;line-height:1.08;margin-bottom:20px;color:#101828}
  .spg .hero-sub{font-size:18px;color:#667085;margin-bottom:32px;line-height:1.65}
  .spg .hero-cta{display:flex;gap:14px;flex-wrap:wrap;justify-content:center}
  .spg .bp{background:#1A56DB;color:#fff;padding:13px 24px;border-radius:8px;font-weight:700;font-size:14px;display:inline-flex;align-items:center;gap:8px;transition:all .2s;box-shadow:0 8px 32px rgba(26,86,219,.28)}
  .spg .bp:hover{background:#1e429f;transform:translateY(-2px);opacity:1}
  .spg .bo{border:1.5px solid #E5E7EB;padding:12px 22px;border-radius:8px;font-weight:700;font-size:14px;color:#101828;background:#fff;transition:all .2s}
  .spg .bo:hover{border-color:#1A56DB;color:#1A56DB;opacity:1}

  /* SEÇÕES */
  .spg .sec{padding:96px 0}
  .spg .wrap{max-width:1200px;margin:0 auto;padding:0 24px}
  .spg .s-tag{display:inline-block;background:#EFF6FF;color:#1A56DB;font-weight:700;font-size:12px;text-transform:uppercase;letter-spacing:1.5px;padding:6px 14px;border-radius:100px;margin-bottom:16px}
  .spg .stitle{font-size:clamp(28px,4vw,42px);font-weight:900;letter-spacing:-1px;line-height:1.12;color:#101828;margin-bottom:0}

  /* SPLIT */
  .spg .split{display:grid;grid-template-columns:1fr 1fr;gap:56px;align-items:center}
  .spg .split p{font-size:16px;color:#374151;margin-top:16px;line-height:1.7;max-width:520px}
  .spg .art{border-radius:20px;background:linear-gradient(135deg,#1A56DB,#0EA5E9);min-height:340px;position:relative;overflow:hidden;box-shadow:0 10px 40px rgba(26,86,219,.22)}
  .spg .art::before{content:"";position:absolute;width:200px;height:200px;border-radius:50%;background:rgba(255,255,255,.12);top:-50px;right:-40px}
  .spg .art::after{content:"";position:absolute;width:150px;height:150px;border-radius:50%;background:rgba(255,255,255,.08);bottom:-40px;left:-30px}
  .spg .art-panel{position:relative;z-index:2;background:#fff;border-radius:16px;box-shadow:0 20px 50px rgba(13,15,20,.2);width:100%;max-width:290px;padding:18px;margin:auto}
  .spg .art-panel-h{display:flex;align-items:center;gap:10px;margin-bottom:14px}
  .spg .art-av{width:34px;height:34px;border-radius:10px;background:linear-gradient(135deg,#1A56DB,#0EA5E9);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:15px;flex-shrink:0}
  .spg .art-panel-t{font-weight:800;font-size:14px;color:#101828}
  .spg .art-panel-s{font-size:11px;color:#667085}
  .spg .art-row{display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid #F9FAFB;font-size:13.5px;font-weight:600;color:#374151}
  .spg .art-row:last-child{border-bottom:none}
  .spg .art-ck{width:20px;height:20px;border-radius:6px;background:#DCFCE7;color:#16a34a;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:900;flex-shrink:0}
  .spg .art-tag{position:absolute;z-index:3;background:#fff;border-radius:12px;box-shadow:0 12px 28px rgba(13,15,20,.18);padding:10px 14px;font-size:12px;font-weight:700;color:#1A56DB}

  /* LU BOT */
  .spg .bubble{background:#EFF6FF;border-radius:4px 14px 14px 14px;padding:11px 14px;font-size:13px;line-height:1.45;color:#101828;font-weight:500;margin-bottom:8px}
  .spg .bubble-meta{font-size:11px;color:#667085;font-weight:600;display:flex;align-items:center;gap:6px}
  .spg .online-dot{width:7px;height:7px;border-radius:50%;background:#16a34a;display:inline-block}

  /* GRÁFICO */
  .spg .kpi-row{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:14px}
  .spg .kpi-val{font-size:26px;font-weight:900;letter-spacing:-1px;color:#101828}
  .spg .kpi-up{font-size:13px;font-weight:700;color:#16a34a}
  .spg .bars{display:flex;align-items:flex-end;gap:7px;height:72px}
  .spg .bars i{flex:1;border-radius:4px 4px 0 0;background:linear-gradient(135deg,#1A56DB,#0EA5E9);display:block}

  /* MISSÃO VISÃO */
  .spg .mv{display:grid;grid-template-columns:1fr 1fr;gap:24px}
  .spg .mv-card{background:#fff;border:1px solid #E5E7EB;border-radius:20px;padding:34px;box-shadow:0 1px 4px rgba(0,0,0,.06);transition:all .25s}
  .spg .mv-card:hover{transform:translateY(-4px);box-shadow:0 8px 28px rgba(0,0,0,.08)}
  .spg .mv-ic{width:48px;height:48px;border-radius:14px;background:#EFF6FF;color:#1A56DB;display:flex;align-items:center;justify-content:center;margin-bottom:16px}
  .spg .mv-ic svg{width:22px;height:22px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
  .spg .mv-card h3{font-size:22px;font-weight:900;letter-spacing:-.5px;margin-bottom:10px;color:#101828}
  .spg .mv-card p{font-size:15px;color:#667085;line-height:1.6}

  /* VALORES */
  .spg .vgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin-top:48px}
  .spg .vcard{background:#fff;border:1px solid #E5E7EB;border-radius:16px;padding:24px;transition:all .25s;position:relative;overflow:hidden}
  .spg .vcard::before{content:"";position:absolute;top:0;left:0;right:0;height:3px;background:linear-gradient(135deg,#1A56DB,#0EA5E9);transform:scaleX(0);transform-origin:left;transition:transform .4s}
  .spg .vcard:hover{transform:translateY(-4px);box-shadow:0 8px 24px rgba(0,0,0,.08)}
  .spg .vcard:hover::before{transform:scaleX(1)}
  .spg .vic{width:44px;height:44px;border-radius:12px;background:#EFF6FF;color:#1A56DB;display:flex;align-items:center;justify-content:center;margin-bottom:14px;transition:background .2s,color .2s}
  .spg .vcard:hover .vic{background:linear-gradient(135deg,#1A56DB,#0EA5E9);color:#fff}
  .spg .vic svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
  .spg .vcard h4{font-size:15px;font-weight:800;margin-bottom:6px;color:#101828}
  .spg .vcard p{font-size:13px;color:#667085;line-height:1.5}

  /* COMPROMISSO */
  .spg .shead{text-align:center;margin-bottom:0}

  /* FOOTER */
  .spg .sft{background:#0D1B3E;color:#fff;padding:56px 0 28px;border-top:1px solid rgba(255,255,255,.06)}
  .spg .sftg{max-width:1200px;margin:0 auto;padding:0 24px;display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:48px;margin-bottom:40px}
  .spg .sflogo{font-size:20px;font-weight:900;letter-spacing:-1px;margin-bottom:10px}
  .spg .sflogo span{color:#0EA5E9}
  .spg .sfdesc{font-size:13px;color:#9aa5b4;line-height:1.6;max-width:260px}
  .spg .sft h4{font-size:13px;font-weight:700;margin-bottom:14px;color:#fff}
  .spg .sft ul{list-style:none;display:flex;flex-direction:column;gap:9px}
  .spg .sft ul a{font-size:13px;color:#9aa5b4;transition:color .18s}
  .spg .sft ul a:hover{color:#fff;opacity:1}
  .spg .sftb{max-width:1200px;margin:0 auto;padding:24px 24px 0;border-top:1px solid rgba(255,255,255,.08);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;font-size:12px;color:#667085}
  .spg .sftbs{display:flex;gap:10px;flex-wrap:wrap}
  .spg .sftbs span{background:rgba(255,255,255,.05);padding:3px 9px;border-radius:5px;font-size:11px}

  @media(max-width:820px){.spg .split{grid-template-columns:1fr;gap:36px}.spg .mv{grid-template-columns:1fr}.spg .vgrid{grid-template-columns:repeat(2,1fr)}.spg .sftg{grid-template-columns:1fr 1fr;gap:28px}}
  @media(max-width:560px){.spg .vgrid{grid-template-columns:1fr}.spg .sftg{grid-template-columns:1fr}}
`;

function Sobre() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="spg">
      <style>{CSS}</style>

      {/* NAV */}
      <nav className="snav">
        <div className="snav-in">
          <Link to="/" className="slogo" aria-label="Vendy360">
            <Logo height={108} />
          </Link>
          <Link to="/" className="sback">
            <svg viewBox="0 0 24 24">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            Voltar ao início
          </Link>
        </div>
      </nav>

      {/* HERO */}
      <header className="hero">
        <div className="hero-in">
          <div className="hero-badge">Conheça o Vendy360</div>
          <h1>
            O futuro da gestão para <em>lojas</em> começa aqui.
          </h1>
          <p className="hero-sub">
            Criamos o Vendy360 para simplificar a gestão, aumentar as vendas e ajudar lojistas a
            crescerem com tecnologia, automação e inteligência.
          </p>
          <div className="hero-cta">
            <Link to="/cadastro" className="bp">
              Teste grátis por 7 dias →
            </Link>
            <a href="#historia" className="bo">
              Conheça nossa história
            </a>
          </div>
        </div>
      </header>

      {/* HISTÓRIA */}
      <section className="sec" id="historia" style={{ background: "#FAFAFA" }}>
        <div className="wrap">
          <div className="split">
            <div>
              <span className="s-tag">Nossa história</span>
              <h2 className="stitle" style={{ marginTop: 16 }}>
                Nascemos para resolver um problema <em>real</em> do varejo.
              </h2>
              <p>
                O Vendy360 nasceu ao observar uma realidade comum no varejo de moda: lojas usando
                diversos sistemas separados para controlar vendas, estoque, financeiro, clientes e
                metas.
              </p>
              <p>
                Essa falta de integração consumia tempo, aumentava erros e dificultava o crescimento
                do negócio. Decidimos criar uma plataforma completa, moderna e inteligente, capaz de
                reunir tudo em um único lugar.
              </p>
              <p>
                Hoje seguimos evoluindo diariamente para entregar tecnologia que realmente gera
                resultados.
              </p>
            </div>
            <div style={{ position: "relative" }}>
              <div
                className="art"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: 32,
                }}
              >
                <div className="art-panel">
                  <div className="art-panel-h">
                    <div className="art-av">V</div>
                    <div>
                      <div className="art-panel-t">Tudo em um só lugar</div>
                      <div className="art-panel-s">Operação unificada</div>
                    </div>
                  </div>
                  <div className="art-row">
                    <span className="art-ck">✓</span>PDV e Caixa
                  </div>
                  <div className="art-row">
                    <span className="art-ck">✓</span>Estoque inteligente
                  </div>
                  <div className="art-row">
                    <span className="art-ck">✓</span>CRM e clientes
                  </div>
                  <div className="art-row">
                    <span className="art-ck">✓</span>Financeiro e metas
                  </div>
                </div>
                <div className="art-tag" style={{ top: 24, right: 16 }}>
                  +30 módulos
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PROPÓSITO */}
      <section className="sec" id="proposito">
        <div className="wrap">
          <div className="split">
            <div style={{ position: "relative" }}>
              <div
                className="art"
                style={{
                  background: "linear-gradient(135deg,#8B5CF6,#1A56DB)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: 32,
                }}
              >
                <div className="art-panel">
                  <div className="art-panel-h">
                    <div
                      className="art-av"
                      style={{ background: "linear-gradient(135deg,#8B5CF6,#1A56DB)" }}
                    >
                      L
                    </div>
                    <div>
                      <div className="art-panel-t">Lu Bot</div>
                      <div
                        className="art-panel-s"
                        style={{ display: "flex", alignItems: "center", gap: 5 }}
                      >
                        <span className="online-dot"></span>Automação ativa
                      </div>
                    </div>
                  </div>
                  <div className="bubble">
                    Oi Marina! Seu pedido está pronto para retirada na loja. Qualquer dúvida, estou
                    por aqui.
                  </div>
                  <div className="bubble-meta">Enviado automaticamente · 14:32</div>
                </div>
                <div className="art-tag" style={{ bottom: 20, left: 16, color: "#16a34a" }}>
                  Automação ativa
                </div>
              </div>
            </div>
            <div>
              <span className="s-tag">Nosso propósito</span>
              <h2 className="stitle" style={{ marginTop: 16 }}>
                A tecnologia deve <em>simplificar</em> a rotina de quem empreende.
              </h2>
              <p>
                Acreditamos que a tecnologia deve simplificar a rotina do empreendedor. Nosso
                objetivo é eliminar processos manuais, integrar toda a operação da loja e permitir
                que o lojista foque no que realmente importa.
              </p>
              <p>Vender mais, crescer e oferecer uma melhor experiência aos seus clientes.</p>
            </div>
          </div>
        </div>
      </section>

      {/* MISSÃO / VISÃO */}
      <section className="sec" style={{ background: "#FAFAFA" }}>
        <div className="wrap">
          <div className="mv">
            <div className="mv-card">
              <div className="mv-ic">
                <svg viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="9" />
                  <circle cx="12" cy="12" r="4" />
                </svg>
              </div>
              <h3>Missão</h3>
              <p>
                Transformar a gestão das lojas através da tecnologia. Desenvolvemos soluções que
                simplificam processos, automatizam tarefas e ajudam nossos clientes a vender mais,
                economizar tempo e tomar melhores decisões.
              </p>
            </div>
            <div className="mv-card">
              <div className="mv-ic">
                <svg viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="2" y1="12" x2="22" y2="12" />
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
              </div>
              <h3>Visão</h3>
              <p>
                Ser a plataforma de gestão mais completa e inovadora para o varejo de moda da
                América Latina. Queremos que qualquer lojista consiga administrar seu negócio de
                forma simples, inteligente e escalável.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* VALORES */}
      <section className="sec" id="valores">
        <div className="wrap">
          <div className="shead">
            <span className="s-tag">Nossos valores</span>
            <h2 className="stitle" style={{ marginTop: 12 }}>
              O que nos guia <em>todos os dias.</em>
            </h2>
          </div>
          <div className="vgrid">
            {[
              {
                t: "Simplicidade",
                d: "Criamos soluções intuitivas que qualquer lojista consegue usar.",
                icon: <path d="M5 12l5 5L20 7" />,
              },
              {
                t: "Inovação",
                d: "Estamos em constante evolução para estar sempre à frente.",
                icon: (
                  <>
                    <path d="M13 2L4.5 13H12l-1 9 8.5-11H12l1-9z" />
                  </>
                ),
              },
              {
                t: "Foco no cliente",
                d: "Cada funcionalidade nasceu de um problema real de lojistas.",
                icon: (
                  <>
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                  </>
                ),
              },
              {
                t: "Transparência",
                d: "Construímos relações de confiança com nossos clientes.",
                icon: (
                  <>
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </>
                ),
              },
              {
                t: "Excelência",
                d: "Qualidade e cuidado em cada detalhe do produto.",
                icon: (
                  <path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.3l6.1-.7L12 3z" />
                ),
              },
              {
                t: "Resultado",
                d: "Tecnologia que precisa gerar crescimento mensurável.",
                icon: (
                  <>
                    <line x1="18" y1="20" x2="18" y2="10" />
                    <line x1="12" y1="20" x2="12" y2="4" />
                    <line x1="6" y1="20" x2="6" y2="14" />
                    <line x1="22" y1="20" x2="2" y2="20" />
                  </>
                ),
              },
              {
                t: "Comprometimento",
                d: "O sucesso dos nossos clientes é o nosso sucesso.",
                icon: (
                  <>
                    <path d="M8 12l3 3 5-5" />
                    <path d="M2 10l4-4 4 3 4-3 4 4" />
                  </>
                ),
              },
              {
                t: "Segurança",
                d: "Proteção de dados sempre em primeiro lugar.",
                icon: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
              },
            ].map((v) => (
              <div className="vcard" key={v.t}>
                <div className="vic">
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
                    {v.icon}
                  </svg>
                </div>
                <h4>{v.t}</h4>
                <p>{v.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* COMPROMISSO */}
      <section className="sec" id="compromisso" style={{ background: "#FAFAFA" }}>
        <div className="wrap">
          <div className="split">
            <div>
              <span className="s-tag">Nosso compromisso</span>
              <h2 className="stitle" style={{ marginTop: 16 }}>
                Comprometidos com o <em>sucesso</em> da sua loja.
              </h2>
              <p>
                Mais do que desenvolver um software, queremos construir uma parceria duradoura com
                cada cliente.
              </p>
              <p>
                Evoluímos constantemente nossa plataforma para entregar inovação, estabilidade,
                segurança e ferramentas que realmente ajudam nossos clientes a crescer.
              </p>
            </div>
            <div style={{ position: "relative" }}>
              <div
                className="art"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: 32,
                }}
              >
                <div className="art-panel">
                  <div style={{ fontSize: 12, color: "#667085", fontWeight: 500, marginBottom: 4 }}>
                    Vendas do mês
                  </div>
                  <div className="kpi-row">
                    <div className="kpi-val">R$ 48,2 mil</div>
                    <div className="kpi-up">+23%</div>
                  </div>
                  <div className="bars">
                    <i style={{ height: "40%" }}></i>
                    <i style={{ height: "58%" }}></i>
                    <i style={{ height: "50%" }}></i>
                    <i style={{ height: "72%" }}></i>
                    <i style={{ height: "64%" }}></i>
                    <i style={{ height: "95%" }}></i>
                  </div>
                </div>
                <div className="art-tag" style={{ top: 20, right: 16, color: "#1A56DB" }}>
                  Meta atingida
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="sft">
        <div className="sftg">
          <div>
            <div className="sflogo">
              <Logo height={160} className="brightness-0 invert" />
            </div>
            <p className="sfdesc">
              Sistema de gestão completo para lojas de moda, calçados e cosméticos.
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
        <div className="sftb">
          <div>© 2026 Vendy360 Tecnologia Ltda. Todos os direitos reservados.</div>
          <div className="sftbs">
            <span>SSL Seguro</span>
            <span>LGPD</span>
            <span>Lei Brasileira</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
