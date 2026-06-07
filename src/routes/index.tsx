import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import dashboardPreview from "@/assets/dashboard-preview.png.asset.json";

export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: "Vendy360 — Gestão Completa para Lojas de Moda" },
      {
        name: "description",
        content:
          "Vendy360 — Sistema completo para lojas de moda. PDV, Estoque, CRM, Financeiro, Fidelidade e muito mais. Teste grátis por 7 dias.",
      },
      { property: "og:title", content: "Vendy360 — Gestão Completa para Lojas de Moda" },
      {
        property: "og:description",
        content:
          "PDV, Estoque, CRM, Financeiro, Fidelidade e muito mais. Teste grátis por 7 dias.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://vendyflow-hub.lovable.app/" },
    ],
    links: [
      { rel: "canonical", href: "https://vendyflow-hub.lovable.app/" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap" }
    ],
  }),
});

const CSS = `
:root{
  --pink:#1A56DB;--pink2:#0EA5E9;--pink-bg:#EFF6FF;
  --navy:#0D1B3E;--text:#101828;--muted:#667085;--border:#F2F4F7;--white:#fff;
  --r-sm:8px;--r-md:14px;--r-lg:20px;--r-xl:28px;
  --shadow-sm:0 1px 4px rgba(0,0,0,.06),0 1px 2px rgba(0,0,0,.04);
  --shadow-md:0 4px 20px rgba(0,0,0,.08),0 2px 8px rgba(0,0,0,.04);
  --shadow-lg:0 12px 48px rgba(0,0,0,.12),0 4px 16px rgba(0,0,0,.06);
  --shadow-pink:0 8px 32px rgba(26,86,219,.25);
}
.vendy-landing *{box-sizing:border-box}
.vendy-landing{font-family:'Plus Jakarta Sans',sans-serif;color:var(--text);line-height:1.5;background:#fff;-webkit-font-smoothing:antialiased}
.vendy-landing a{text-decoration:none;color:inherit}
.vendy-landing button{font-family:inherit;cursor:pointer;border:none;background:none}
.vendy-landing em{font-style:normal;color:var(--pink)}
.vendy-landing h1,.vendy-landing h2,.vendy-landing h3,.vendy-landing h4{margin:0}
.vendy-landing p,.vendy-landing ul{margin:0;padding:0}
.vendy-landing ul{list-style:none}

@keyframes vfadeUp{from{opacity:0;transform:translateY(32px)}to{opacity:1;transform:translateY(0)}}
@keyframes vfadeIn{from{opacity:0}to{opacity:1}}
@keyframes vfloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}
@keyframes vpulse{0%,100%{transform:scale(1)}50%{transform:scale(1.04)}}
@keyframes vshimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}
@keyframes vcountDown{from{transform:scale(.8);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes vgradientShift{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}

.vendy-landing .reveal{opacity:0;transform:translateY(28px);transition:opacity .7s ease, transform .7s ease}
.vendy-landing .reveal.visible{opacity:1;transform:translateY(0)}
.vendy-landing .reveal-delay-1{transition-delay:.1s}
.vendy-landing .reveal-delay-2{transition-delay:.2s}
.vendy-landing .reveal-delay-3{transition-delay:.3s}
.vendy-landing .reveal-delay-4{transition-delay:.4s}

.vendy-landing .container{max-width:1200px;margin:0 auto;padding:0 24px}
.vendy-landing .section{padding:96px 0}
.vendy-landing .s-tag{display:inline-block;background:var(--pink-bg);color:var(--pink);font-weight:700;font-size:12px;text-transform:uppercase;letter-spacing:1.5px;padding:6px 14px;border-radius:100px;margin-bottom:16px}
.vendy-landing .s-title{font-size:42px;font-weight:900;letter-spacing:-1px;line-height:1.15;margin-bottom:16px}
.vendy-landing .s-sub{font-size:18px;color:var(--muted);max-width:680px;margin:0 auto 48px}
.vendy-landing .s-head{text-align:center}

.vendy-landing .btn-pink{background:var(--pink);color:#fff;padding:12px 22px;border-radius:var(--r-sm);font-weight:700;font-size:14px;box-shadow:0 4px 20px rgba(255,45,141,.35);transition:all .2s;display:inline-flex;align-items:center;gap:8px}
.vendy-landing .btn-pink:hover{background:#1e429f;transform:translateY(-2px)}
.vendy-landing .btn-outline{border:1.5px solid var(--border);padding:11px 20px;border-radius:var(--r-sm);font-weight:700;font-size:14px;color:var(--text);transition:all .2s;display:inline-flex;align-items:center;gap:8px}
.vendy-landing .btn-outline:hover{border-color:var(--pink);color:var(--pink)}
.vendy-landing .btn-hero{background:var(--pink);color:#fff;padding:18px 30px;border-radius:var(--r-md);font-weight:800;font-size:16px;box-shadow:var(--shadow-pink);transition:all .2s;display:inline-flex;align-items:center;gap:8px}
.vendy-landing .btn-hero:hover{background:#1e429f;transform:translateY(-2px)}
.vendy-landing .btn-hero-ghost{padding:18px 30px;border-radius:var(--r-md);font-weight:800;font-size:16px;color:var(--text);border:1.5px solid var(--border);display:inline-flex;align-items:center;gap:8px;transition:all .2s}
.vendy-landing .btn-hero-ghost:hover{border-color:var(--text)}

.vendy-landing .urgency-bar{background:linear-gradient(90deg,#1A56DB,#0EA5E9,#1A56DB);background-size:200% 100%;animation:vgradientShift 4s ease infinite;color:#fff;padding:10px 24px;display:flex;justify-content:center;align-items:center;gap:16px;flex-wrap:wrap;font-size:14px;font-weight:700}
.vendy-landing .urgency-tag{background:rgba(255,255,255,.25);padding:4px 10px;border-radius:6px;font-size:11px;letter-spacing:1px}
.vendy-landing .cd{display:inline-flex;gap:6px;align-items:center}
.vendy-landing .cd-unit{background:rgba(255,255,255,.2);border-radius:6px;padding:4px 10px;font-weight:800;min-width:42px;text-align:center;font-variant-numeric:tabular-nums}

.vendy-landing .nav{position:sticky;top:0;z-index:100;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);background:rgba(255,255,255,.95);border-bottom:1px solid var(--border);display:flex;align-items:center;padding:12px 0}
.vendy-landing .nav-inner{display:flex;justify-content:space-between;align-items:center;width:100%}
.vendy-landing .logo{font-size:24px;font-weight:900;letter-spacing:-1px}
.vendy-landing .logo span{color:var(--pink);font-weight:900}
.vendy-landing .nav-links{display:flex;gap:32px;font-size:14px;font-weight:600}
.vendy-landing .nav-links a{color:var(--muted);transition:color .2s}
.vendy-landing .nav-links a:hover{color:var(--text)}
.vendy-landing .nav-actions{display:flex;gap:12px;align-items:center}
.vendy-landing .hamburger{display:none;flex-direction:column;gap:4px;padding:8px;cursor:pointer}
.vendy-landing .hamburger span{width:22px;height:2px;background:var(--text);border-radius:2px}
.vendy-landing .mobile-menu{display:none;position:fixed;top:72px;left:0;right:0;background:#fff;border-bottom:1px solid var(--border);padding:24px;flex-direction:column;gap:18px;z-index:99;box-shadow:var(--shadow-md)}
.vendy-landing .mobile-menu.open{display:flex}
.vendy-landing .mobile-menu a{font-size:16px;font-weight:700;color:var(--text)}

.vendy-landing .hero{position:relative;overflow:hidden;background:linear-gradient(135deg,#fff 0%,#EFF6FF 50%,#fff 100%);padding:80px 0 96px}
.vendy-landing .hero::before,.vendy-landing .hero::after{content:"";position:absolute;border-radius:50%;filter:blur(80px);pointer-events:none}
.vendy-landing .hero::before{width:500px;height:500px;background:radial-gradient(circle,rgba(26,86,219,.18),transparent 70%);top:-150px;right:-150px}
.vendy-landing .hero::after{width:400px;height:400px;background:radial-gradient(circle,rgba(255,107,53,.12),transparent 70%);bottom:-100px;left:-100px}
.vendy-landing .hero-grid{display:grid;grid-template-columns:1fr 1fr;gap:64px;align-items:center;position:relative;z-index:1}
.vendy-landing .hero-badge{display:inline-flex;align-items:center;gap:8px;background:var(--pink-bg);border:1px solid #BFDBFE;color:var(--pink);font-weight:700;font-size:13px;padding:6px 14px;border-radius:100px;margin-bottom:24px}
.vendy-landing .hero-badge .dot{width:8px;height:8px;background:var(--pink);border-radius:50%;animation:vpulse 2s infinite}
.vendy-landing .hero h1{font-size:52px;font-weight:900;letter-spacing:-2px;line-height:1.1;margin-bottom:20px}
.vendy-landing .hero-sub{font-size:18px;color:var(--muted);margin-bottom:28px;line-height:1.6}
.vendy-landing .hero-bullets{margin-bottom:32px;display:flex;flex-direction:column;gap:12px}
.vendy-landing .hero-bullets li{display:flex;align-items:flex-start;gap:10px;font-size:15px;font-weight:600}
.vendy-landing .check-circle{flex:0 0 22px;width:22px;height:22px;border-radius:50%;background:var(--pink);color:#fff;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:900;margin-top:1px}
.vendy-landing .hero-cta{display:flex;gap:14px;flex-wrap:wrap;margin-bottom:24px}
.vendy-landing .hero-trust{display:flex;align-items:center;gap:12px;color:var(--muted);font-size:13px;flex-wrap:wrap}
.vendy-landing .hero-trust .tdot{width:4px;height:4px;background:#cfd4dc;border-radius:50%}
.vendy-landing .hero-visual{position:relative}
.vendy-landing .hero-screen{background:linear-gradient(135deg,var(--pink-bg),#fff);border-radius:var(--r-xl);display:flex;align-items:center;justify-content:center;font-size:15px;color:var(--muted);box-shadow:var(--shadow-lg);transform:perspective(1200px) rotateY(-6deg) rotateX(3deg);transition:transform .5s ease;font-weight:600;border:1px solid #BFDBFE;aspect-ratio:16/10}
.vendy-landing .hero-screen:hover{transform:perspective(1200px) rotateY(-2deg) rotateX(1deg)}
.vendy-landing .float-badge{position:absolute;background:#fff;border-radius:var(--r-md);padding:14px 18px;box-shadow:var(--shadow-lg);display:flex;align-items:center;gap:12px;animation:vfloat 4s ease-in-out infinite}
.vendy-landing .float-badge.bl{bottom:30px;left:-20px}
.vendy-landing .float-badge.tr{top:20px;right:-20px;animation-delay:1.5s}
.vendy-landing .fb-icon{font-size:24px}
.vendy-landing .fb-val{font-size:18px;font-weight:900;color:var(--pink)}
.vendy-landing .fb-label{font-size:11px;color:var(--muted);font-weight:600}

.vendy-landing .social-proof{background:#FAFAFA;border-top:1px solid var(--border);border-bottom:1px solid var(--border);padding:32px 0}
.vendy-landing .sp-grid{display:grid;grid-template-columns:repeat(4,1fr)}
.vendy-landing .sp-item{padding:0 24px;text-align:center;font-size:14px;font-weight:700;color:var(--text);border-right:1px solid var(--border)}
.vendy-landing .sp-item:last-child{border-right:none}
.vendy-landing .sp-item .sp-i{font-size:22px;display:block;margin-bottom:6px}

.vendy-landing .problems{background:#FAFAFA}
.vendy-landing .problems-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:20px;margin-top:48px}
.vendy-landing .prob-card{background:#fff;border:1px solid var(--border);border-radius:var(--r-lg);padding:24px;transition:all .25s}
.vendy-landing .prob-card:hover{transform:translateY(-4px);box-shadow:var(--shadow-md);border-color:#BFDBFE}
.vendy-landing .prob-icon{font-size:32px;margin-bottom:12px}
.vendy-landing .prob-card h3{font-size:16px;font-weight:800;margin-bottom:8px}
.vendy-landing .prob-card p{font-size:13px;color:var(--muted);line-height:1.5;margin-bottom:14px}
.vendy-landing .prob-tag{font-size:12px;color:#D92D20;background:#FEF3F2;padding:4px 10px;border-radius:6px;font-weight:700;display:inline-block}
.vendy-landing .cta-inline{margin-top:48px;background:#fff;border:1px solid var(--border);border-radius:var(--r-lg);padding:32px;display:grid;grid-template-columns:1fr auto;gap:24px;align-items:center;box-shadow:var(--shadow-sm)}
.vendy-landing .cta-inline h3{font-size:22px;font-weight:800;margin-bottom:6px}
.vendy-landing .cta-inline .price{font-size:14px;color:var(--muted);font-weight:600}
.vendy-landing .cta-inline .price strong{color:var(--pink);font-size:18px;font-weight:900}

.vendy-landing .ba-grid{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:48px}
.vendy-landing .ba-card{border-radius:var(--r-lg);padding:32px}
.vendy-landing .ba-card.before{background:#FFF5F5;border:1px solid #FFD5D5}
.vendy-landing .ba-card.after{background:#F0FFF4;border:1px solid #BBF7D0}
.vendy-landing .ba-label{font-weight:900;font-size:14px;text-transform:uppercase;letter-spacing:1px;margin-bottom:20px}
.vendy-landing .ba-card.before .ba-label{color:#D92D20}
.vendy-landing .ba-card.after .ba-label{color:#039855}
.vendy-landing .ba-list{display:flex;flex-direction:column;gap:12px}
.vendy-landing .ba-list li{display:flex;align-items:flex-start;gap:10px;font-size:14px;font-weight:600}
.vendy-landing .ba-card.before .ba-mark{color:#D92D20}
.vendy-landing .ba-card.after .ba-mark{color:#039855}
.vendy-landing .ba-mark{flex:0 0 20px;font-weight:900}

.vendy-landing .feat-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:48px}
.vendy-landing .feat-card{background:#fff;border:1px solid var(--border);border-radius:var(--r-lg);padding:28px;position:relative;transition:all .25s;overflow:hidden}
.vendy-landing .feat-card::before{content:"";position:absolute;top:0;left:0;right:0;height:3px;background:var(--pink);transform:scaleX(0);transform-origin:left;transition:transform .4s}
.vendy-landing .feat-card:hover{transform:translateY(-4px);box-shadow:var(--shadow-md)}
.vendy-landing .feat-card:hover::before{transform:scaleX(1)}
.vendy-landing .feat-icon{font-size:36px;margin-bottom:14px}
.vendy-landing .feat-card h3{font-size:18px;font-weight:800;margin-bottom:8px}
.vendy-landing .feat-card p{font-size:14px;color:var(--muted);line-height:1.55;margin-bottom:14px}
.vendy-landing .feat-badge{display:inline-block;background:var(--pink-bg);color:var(--pink);font-size:11px;font-weight:800;padding:4px 10px;border-radius:6px;text-transform:uppercase;letter-spacing:.5px}

.vendy-landing .tabs-section{background:#FAFAFA}
.vendy-landing .tab-nav{display:flex;justify-content:center;gap:8px;margin-bottom:40px;flex-wrap:wrap}
.vendy-landing .tab-btn{padding:10px 22px;border-radius:100px;font-weight:700;font-size:14px;color:var(--muted);background:#fff;border:1px solid var(--border);transition:all .2s}
.vendy-landing .tab-btn.active{background:var(--pink);color:#fff;border-color:var(--pink)}
.vendy-landing .tab-panel{display:none;background:#fff;border-radius:var(--r-lg);padding:48px;box-shadow:var(--shadow-md);text-align:center}
.vendy-landing .tab-panel.active{display:block;animation:vfadeIn .4s}
.vendy-landing .tab-screen{background:linear-gradient(135deg,var(--pink-bg),#fff);border-radius:var(--r-lg);min-height:340px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:32px}
.vendy-landing .tab-screen .tsi{font-size:64px}
.vendy-landing .tab-screen h4{font-size:22px;font-weight:800}
.vendy-landing .tab-screen p{font-size:14px;color:var(--muted)}

.vendy-landing .roi{background:linear-gradient(135deg,#0D1B3E 0%,#1a2d5e 100%);color:#fff;padding:96px 0}
.vendy-landing .roi-grid{display:grid;grid-template-columns:1fr 1fr;gap:48px;align-items:center}
.vendy-landing .roi-form{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:var(--r-lg);padding:36px;backdrop-filter:blur(10px)}
.vendy-landing .roi-form h3{font-size:22px;font-weight:800;margin-bottom:24px}
.vendy-landing .roi-field{margin-bottom:16px}
.vendy-landing .roi-field label{display:block;font-size:13px;color:#cfd4dc;font-weight:600;margin-bottom:6px}
.vendy-landing .roi-field input{width:100%;padding:12px 14px;border-radius:var(--r-sm);background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.15);color:#fff;font-size:15px;font-family:inherit}
.vendy-landing .roi-field input:focus{outline:none;border-color:var(--pink)}
.vendy-landing .roi-result{margin-top:24px;padding-top:20px;border-top:1px solid rgba(255,255,255,.1);text-align:center}
.vendy-landing .roi-result .lbl{font-size:13px;color:#cfd4dc;margin-bottom:6px}
.vendy-landing .roi-result .val{font-size:40px;font-weight:900;color:var(--pink);line-height:1}
.vendy-landing .roi-msg{font-size:13px;color:#cfd4dc;margin-top:10px}
.vendy-landing .roi-text h3{font-size:36px;font-weight:900;line-height:1.15;margin-bottom:14px;letter-spacing:-1px}
.vendy-landing .roi-text p{font-size:15px;color:#cfd4dc;margin-bottom:28px;line-height:1.6}
.vendy-landing .roi-stats{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.vendy-landing .roi-stat{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:var(--r-md);padding:18px;text-align:center}
.vendy-landing .roi-stat .sv{font-size:28px;font-weight:900;color:var(--pink);line-height:1}
.vendy-landing .roi-stat .sl{font-size:12px;color:#cfd4dc;margin-top:6px;font-weight:600}

.vendy-landing .test-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:48px}
.vendy-landing .test-card{background:#fff;border:1px solid var(--border);border-radius:var(--r-lg);padding:28px;transition:all .25s}
.vendy-landing .test-card:hover{transform:translateY(-4px);box-shadow:var(--shadow-md)}
.vendy-landing .stars{color:#F79009;font-size:16px;margin-bottom:12px;letter-spacing:2px}
.vendy-landing .test-quote{font-style:italic;font-size:14px;color:var(--text);line-height:1.6;margin-bottom:20px}
.vendy-landing .test-author{display:flex;align-items:center;gap:12px;margin-bottom:14px}
.vendy-landing .avatar{width:44px;height:44px;border-radius:50%;background:linear-gradient(135deg,var(--pink),#0EA5E9);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:18px}
.vendy-landing .test-author .ti{font-size:14px;font-weight:800}
.vendy-landing .test-author .tl{font-size:12px;color:var(--muted);font-weight:600}
.vendy-landing .test-result{display:inline-block;background:#F0FFF4;color:#039855;font-size:12px;font-weight:800;padding:4px 10px;border-radius:6px}

.vendy-landing .cmp-wrap{margin-top:48px;border:1px solid var(--border);border-radius:var(--r-lg);overflow:hidden;box-shadow:var(--shadow-sm);background:#fff}
.vendy-landing .cmp-table{width:100%;border-collapse:collapse;font-size:14px}
.vendy-landing .cmp-table th,.vendy-landing .cmp-table td{padding:14px 16px;text-align:center;border-bottom:1px solid var(--border)}
.vendy-landing .cmp-table th{background:#FAFAFA;font-weight:800;font-size:13px}
.vendy-landing .cmp-table th.h-pink{background:var(--pink);color:#fff}
.vendy-landing .cmp-table td:first-child,.vendy-landing .cmp-table th:first-child{text-align:left;font-weight:700}
.vendy-landing .cmp-table tr:last-child td{border-bottom:none}
.vendy-landing .cv{color:#039855;font-weight:900}
.vendy-landing .cx{color:#D92D20;font-weight:900}
.vendy-landing .cp{color:#F79009;font-weight:700;font-size:12px}


/* New Pricing Styles */
.pricing-section {
  background: #F0F4FF;
  background-image: 
    radial-gradient(ellipse 70% 50% at 50% -10%, rgba(26,86,219,.10) 0%, transparent 60%),
    radial-gradient(ellipse 50% 40% at 0% 80%, rgba(26,86,219,.06) 0%, transparent 55%);
  padding: 64px 24px;
  font-family: 'Plus Jakarta Sans', sans-serif;
  text-align: center;
}

.pricing-header {
  margin-bottom: 52px;
}

.badge-pill {
  display: inline-flex;
  background: #EBF5FF;
  border: 1px solid #B5D4F4;
  border-radius: 20px;
  padding: 5px 14px;
  font-size: 12px;
  font-weight: 700;
  color: #0C447C;
  margin-bottom: 16px;
}

.pricing-title {
  font-size: 44px;
  font-weight: 900;
  letter-spacing: -1.2px;
  line-height: 1.1;
  margin-bottom: 14px;
  color: #0D1117;
}

.pricing-title span {
  background: linear-gradient(135deg, #1A56DB, #60A5FA);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  color: transparent;
}

.pricing-subtitle {
  font-size: 16px;
  color: #475569;
  max-width: 480px;
  margin: 0 auto 28px;
  line-height: 1.6;
}

.toggle-container {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: #FFFFFF;
  border: 1px solid #E2E8F0;
  border-radius: 20px;
  padding: 5px 8px;
  margin-bottom: 52px;
}

.toggle-btn {
  padding: 4px 16px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  border-radius: 14px;
  transition: all .2s;
  color: #475569;
  border: none;
  background: transparent;
}

.toggle-btn.active {
  background: #1A56DB;
  color: #fff;
}

.save-badge {
  background: #EAF3DE;
  color: #27500A;
  font-size: 10px;
  font-weight: 800;
  border-radius: 10px;
  padding: 2px 8px;
  margin-left: 4px;
}

.pricing-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
  max-width: 1040px;
  margin: 0 auto 40px;
  align-items: start;
}

@keyframes fadeUp {
  from { opacity: 0; transform: translateY(24px); }
  to   { opacity: 1; transform: translateY(0); }
}

.pricing-card {
  background: #FFFFFF;
  border: 1px solid #E2E8F0;
  border-radius: 24px;
  padding: 32px;
  position: relative;
  overflow: hidden;
  transition: transform .25s ease, box-shadow .25s ease;
  animation: fadeUp .5s ease both;
  text-align: left;
}

.pricing-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 20px 60px rgba(0,0,0,.10);
}

.pricing-card.popular {
  border: 2px solid #1A56DB;
  margin-top: -16px;
  padding-top: 40px;
  box-shadow: 0 0 0 1px rgba(26,86,219,.12), 0 24px 64px rgba(26,86,219,.18);
}

.popular-badge {
  position: absolute;
  top: -14px;
  left: 50%;
  transform: translateX(-50%);
  background: linear-gradient(135deg, #1A56DB 0%, #1240B8 100%);
  color: #fff;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: .08em;
  text-transform: uppercase;
  padding: 5px 16px;
  border-radius: 20px;
  box-shadow: 0 4px 14px rgba(26,86,219,.4);
  white-space: nowrap;
}

.plan-name {
  font-size: 22px;
  font-weight: 800;
  color: #0D1117;
  letter-spacing: -0.3px;
  margin-bottom: 8px;
}

.plan-tag {
  display: inline-flex;
  font-size: 11px;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 20px;
  margin-bottom: 18px;
}

.price-block {
  border-top: 1px solid #E2E8F0;
  padding: 20px 0;
}

.price-label {
  font-size: 10px;
  font-weight: 600;
  color: #94A3B8;
  text-transform: uppercase;
  letter-spacing: .05em;
  margin-bottom: 4px;
}

.price-value {
  display: flex;
  align-items: flex-start;
  gap: 2px;
}

.currency {
  font-size: 18px;
  font-weight: 700;
  color: #0D1117;
  margin-top: 8px;
}

.price-num {
  font-size: 46px;
  font-weight: 900;
  letter-spacing: -2px;
  line-height: 1;
  color: #0D1117;
}

.pricing-card.popular .price-num {
  color: #1A56DB;
}

.price-suffix {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding-bottom: 6px;
}

.price-cents {
  font-size: 13px;
  font-weight: 600;
  color: #94A3B8;
}

.price-period {
  font-size: 11px;
  font-weight: 500;
  color: #94A3B8;
}

.economy-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: #EAF3DE;
  color: #27500A;
  border-radius: 20px;
  padding: 3px 9px;
  font-size: 11px;
  font-weight: 700;
  margin-top: 6px;
}

.annual-note {
  font-size: 11px;
  color: #94A3B8;
  margin-top: 4px;
}

.monthly-note {
  font-size: 13px;
  color: #94A3B8;
  margin-top: 4px;
}

.features-label {
  font-size: 10px;
  font-weight: 700;
  color: #94A3B8;
  text-transform: uppercase;
  letter-spacing: .07em;
  margin: 20px 0 10px;
}

.features-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin-bottom: 28px;
}

.feature-item {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  font-size: 13.5px;
  color: #475569;
  line-height: 1.45;
}

.check-box {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  flex-shrink: 0;
  margin-top: 1px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.cta-btn {
  width: 100%;
  height: 50px;
  border-radius: 14px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: all .2s;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.trust-note {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  font-size: 11.5px;
  color: #94A3B8;
  margin-top: 10px;
}

.trust-badges {
  display: flex;
  justify-content: center;
  gap: 48px;
  margin-top: 40px;
  opacity: 0.6;
}

.trust-badges img, .trust-badges svg {
  height: 24px;
}

@media (max-width: 1024px) {
  .pricing-grid {
    grid-template-columns: 1fr;
    max-width: 400px;
  }
  .pricing-card.popular {
    margin-top: 0;
  }
  .trust-badges {
    gap: 20px;
    flex-wrap: wrap;
  }
}
`;

function pad(n: number) {
  return String(n).padStart(2, "0");
}

const PROBLEMS = [
  ["📦", "Estoque Bagunçado", "Você não sabe o que tem, compra errado e fica com peças paradas.", "✕ Produtos parados e prejuízo"],
  ["👥", "Clientes que Não Voltam", "Sem histórico nem comunicação, o cliente compra uma vez e some.", "✕ Você vive atrás de novos clientes"],
  ["💸", "Caixa sem Controle", "Entradas e saídas misturadas, sem saber a real margem de lucro.", "✕ Decisões no achismo"],
  ["🎯", "Falta de Metas", "Sem números claros, vendedores trabalham sem direção.", "✕ Equipe perdida"],
  ["📋", "Falta de Organização", "Cada dia uma improvisação, processos não documentados.", "✕ Retrabalho constante"],
  ["⚡", "Atendimento Lento", "Fila no caixa, processos manuais, clientes impacientes.", "✕ Clientes desistem da compra"],
  ["👔", "Equipe sem Acompanhamento", "Comissões na planilha, conflitos toda semana.", "✕ Comissões no escuro"],
  ["🔄", "Falta de Organização", "Cada dia uma improvisação, processos não documentados.", "✕ Retrabalho constante"],
];

const FEATURES = [
  ["🛒", "PDV Inteligente", "Venda rápido com leitor de código, múltiplos pagamentos e troco automático.", "Velocidade máxima"],
  ["📦", "Gestão de Estoque", "Controle entradas, saídas, alertas de ruptura e inventário em tempo real.", "Tempo real"],
  ["👥", "CRM & Fidelidade", "Histórico completo, pontos, cashback e campanhas automáticas no WhatsApp.", "Retenção +40%"],
  ["💰", "Financeiro Completo", "Contas a pagar/receber, fluxo de caixa e DRE simplificado.", "Controle total"],
  ["📊", "Relatórios & BI", "Dashboards visuais com ranking de produtos, vendedores e horários.", "Decisão baseada em dados"],
  ["📱", "WhatsApp Integrado", "Envio automático de cobranças, confirmações e promoções via Z-API.", "Automação Z-API"],
  ["👔", "Gestão de Equipe", "Controle de ponto, metas por vendedor e comissões automáticas.", "Equipe motivada"],
  ["🔗", "Multi-loja", "Gerencie várias filiais em uma única conta com consolidação automática.", "Plano Empresarial"],
  ["🤖", "IA Integrada", "Sugestões de recompra, previsão de demanda e insights com Gemini AI.", "Powered by Gemini"],
];

const TABS = [
  ["pdv", "PDV", "🛒", "Tela de Venda", "Interface limpa e rápida para finalizar vendas em segundos"],
  ["estoque", "Estoque", "📦", "Painel de Estoque", "Visualize tudo em tempo real com alertas automáticos"],
  ["relatorios", "Relatórios", "📊", "Dashboard Executivo", "Gráficos e métricas que mostram onde crescer"],
  ["crm", "CRM", "👥", "Gestão de Clientes", "Histórico completo e automações de fidelidade"],
  ["financeiro", "Financeiro", "💰", "Controle Financeiro", "Fluxo de caixa e DRE ao alcance de um clique"],
];

function Landing() {

  const [menuOpen, setMenuOpen] = useState(false);
  const [tab, setTab] = useState("pdv");
  const [billingCycle, setBillingCycle] = useState<'mensal' | 'anual'>('mensal');
  const [faqOpen, setFaqOpen] = useState<number | null>(null);
  const [navCd, setNavCd] = useState({ h: "00", m: "00", s: "00" });
  const [urgCd, setUrgCd] = useState({ h: "23", m: "59", s: "59" });
  const [roiPerda, setRoiPerda] = useState("R$ 0");
  const [roiMsg, setRoiMsg] = useState("Preencha os dados acima para ver seu potencial");
  const navigate = useNavigate();

  // Countdown to midnight
  useEffect(() => {
    const end = new Date();
    end.setHours(23, 59, 59, 0);
    const tick = () => {
      const diff = end.getTime() - Date.now();
      if (diff <= 0) return;
      setNavCd({
        h: pad(Math.floor(diff / 3600000)),
        m: pad(Math.floor((diff % 3600000) / 60000)),
        s: pad(Math.floor((diff % 60000) / 1000)),
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  // Urgency block decremental countdown
  useEffect(() => {
    let total = 23 * 3600 + 59 * 60 + 59;
    const id = setInterval(() => {
      if (total <= 0) return;
      total--;
      setUrgCd({
        h: pad(Math.floor(total / 3600)),
        m: pad(Math.floor((total % 3600) / 60)),
        s: pad(total % 60),
      });
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Scroll reveal
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) e.target.classList.add("visible");
        });
      },
      { threshold: 0.1 }
    );
    document.querySelectorAll(".vendy-landing .reveal").forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  const calcROI = () => {
    const fat = parseFloat((document.getElementById("roi-fat") as HTMLInputElement)?.value) || 0;
    const cli = parseFloat((document.getElementById("roi-cli") as HTMLInputElement)?.value) || 0;
    if (fat === 0 && cli === 0) return;
    const perda = fat * 0.18;
    const fmt = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
    setRoiPerda(fmt.format(perda));
    const rec = perda * 0.1;
    setRoiMsg(
      `Com 10% de recuperação: +${fmt.format(rec)}/mês — o Vendy360 já se paga ${Math.floor(rec / 189.9)}x vezes!`
    );
  };

  return (
    <div className="vendy-landing">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      {/* Urgency Bar */}
      <div className="urgency-bar">
        <span>🔥 Oferta Black Friday encerra em:</span>
        <span className="urgency-tag">ÚLTIMAS VAGAS</span>
        <span className="cd">
          <span className="cd-unit">{navCd.h}</span>:
          <span className="cd-unit">{navCd.m}</span>:
          <span className="cd-unit">{navCd.s}</span>
        </span>
      </div>



      {/* Navbar */}
      <nav className="nav">
        <div className="container nav-inner">
          <Logo height={108} className="logo-img" />
          <div className="nav-links">
            <a href="#features">Funcionalidades</a>
            <a href="#how">Como funciona</a>
            <a href="#planos">Planos</a>
            <a href="#depo">Depoimentos</a>
          </div>
          <div className="nav-actions">
            <Link to="/login" className="btn-outline">Entrar</Link>
            <Link to="/cadastro" className="btn-pink">Teste grátis →</Link>
          </div>
          <div className="hamburger" onClick={() => setMenuOpen(!menuOpen)}>
            <span></span><span></span><span></span>
          </div>
        </div>
      </nav>
      <div className={`mobile-menu${menuOpen ? " open" : ""}`}>
        <a href="#features" onClick={() => setMenuOpen(false)}>Funcionalidades</a>
        <a href="#how" onClick={() => setMenuOpen(false)}>Como funciona</a>
        <a href="#planos" onClick={() => setMenuOpen(false)}>Planos</a>
        <a href="#depo" onClick={() => setMenuOpen(false)}>Depoimentos</a>
        <Link to="/login" className="btn-outline" onClick={() => setMenuOpen(false)}>Entrar</Link>
        <Link to="/cadastro" className="btn-pink" onClick={() => setMenuOpen(false)}>Teste grátis →</Link>
      </div>

      {/* Hero */}
      <section className="hero">
        <div className="container">
          <div className="hero-grid">
            <div className="reveal">
              <div className="hero-badge"><span className="dot"></span>🚀 Novidade 2024 · Exclusivo para lojas de moda</div>
              <h1>O Sistema Completo que sua Loja de Moda Precisa para <em>Vender Mais</em></h1>
              <p className="hero-sub">Gestão inteligente de PDV, estoque, clientes, financeiro, equipe e fidelidade — tudo em um só lugar. Simples, rápido e feito para lojas de moda, calçados e cosméticos.</p>
              <ul className="hero-bullets">
                <li><span className="check-circle">✓</span>Sem planilhas, sem retrabalho, sem dor de cabeça</li>
                <li><span className="check-circle">✓</span>Controle total do estoque em tempo real</li>
                <li><span className="check-circle">✓</span>Relatórios automáticos que mostram onde crescer</li>
              </ul>
              <div className="hero-cta">
                <Link to="/cadastro" className="btn-hero">Começar teste grátis de 7 dias →</Link>
                <a href="#how" className="btn-hero-ghost">Ver demonstração ▶</a>
              </div>
              <div className="hero-trust">
                <span>Sem cartão de crédito</span><span className="tdot"></span>
                <span>Cancele quando quiser</span><span className="tdot"></span>
                <span>Suporte em português</span>
              </div>
            </div>
            <div className="hero-visual reveal reveal-delay-2">
              <div className="hero-screen" style={{ padding: 0, overflow: 'hidden', background: '#fff' }}>
                <img 
                  src={dashboardPreview.url}
                  alt="Dashboard Vendy360 — Preview do Sistema" 
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="float-badge bl">
                <span className="fb-icon">📈</span>
                <div><div className="fb-val">+32%</div><div className="fb-label">vendas em 60 dias</div></div>
              </div>
              <div className="float-badge tr">
                <span className="fb-icon">⭐</span>
                <div><div className="fb-val">4.9/5</div><div className="fb-label">+500 avaliações</div></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Social proof */}
      <section className="social-proof">
        <div className="container">
          <div className="sp-grid">
            <div className="sp-item"><span className="sp-i">🛒</span>+500.000 vendas registradas</div>
            <div className="sp-item"><span className="sp-i">🏪</span>+1.200 lojistas atendidos</div>
            <div className="sp-item"><span className="sp-i">💰</span>R$50M+ movimentados</div>
            <div className="sp-item"><span className="sp-i">⭐</span>★★★★★ · 4.9/5 · 98% de satisfação</div>
          </div>
        </div>
      </section>

      {/* Problems */}
      <section className="section problems" id="how">
        <div className="container">
          <div className="s-head reveal">
            <span className="s-tag">O problema que resolvemos</span>
            <h2 className="s-title">Sua loja sofre com algum desses <em>problemas?</em></h2>
          </div>
          <div className="problems-grid">
            {PROBLEMS.map(([icon, title, desc, tag], i) => (
              <div key={i} className={`prob-card reveal reveal-delay-${i % 4}`}>
                <div className="prob-icon">{icon}</div>
                <h3>{title}</h3>
                <p>{desc}</p>
                <span className="prob-tag">{tag}</span>
              </div>
            ))}
          </div>
          <div className="cta-inline reveal">
            <div>
              <h3>Com o Vendy360 você ganha controle de tudo isso em um só lugar</h3>
              <div className="price">A partir de <strong>R$129,90/mês</strong> · sem fidelidade · setup em 24h</div>
            </div>
            <Link to="/cadastro" className="btn-pink">Testar grátis por 7 dias →</Link>
          </div>
        </div>
      </section>

      {/* Before / After */}
      <section className="section">
        <div className="container">
          <div className="s-head reveal">
            <span className="s-tag">Transformação</span>
            <h2 className="s-title">Como fica a sua loja <em>antes e depois</em></h2>
          </div>
          <div className="ba-grid">
            <div className="ba-card before reveal">
              <div className="ba-label">❌ ANTES — Sem o Vendy360</div>
              <ul className="ba-list">
                {["Planilhas desorganizadas em vários arquivos","Estoque sem controle, perdas frequentes","Caixa sem visibilidade do fluxo real","Clientes esquecidos depois da primeira compra","Equipe sem metas claras nem incentivo","Horas perdidas em retrabalho manual","Decisões no achismo, sem dados"].map((t,i)=>(
                  <li key={i}><span className="ba-mark">✕</span>{t}</li>
                ))}
              </ul>
            </div>
            <div className="ba-card after reveal reveal-delay-2">
              <div className="ba-label">✅ DEPOIS — Com o Vendy360</div>
              <ul className="ba-list">
                {["Tudo centralizado em um único sistema","Estoque em tempo real com alertas automáticos","Caixa completo com DRE e fluxo claro","CRM com fidelidade e WhatsApp automático","Metas, comissões e ranking de vendedores","Processos automatizados, +2h livres por dia","Dashboards e relatórios para decidir com dados"].map((t,i)=>(
                  <li key={i}><span className="ba-mark">✓</span>{t}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="section" id="features" style={{ background: "#fff" }}>
        <div className="container">
          <div className="s-head reveal">
            <span className="s-tag">Funcionalidades</span>
            <h2 className="s-title">Tudo que sua loja precisa em <em>um só lugar</em></h2>
          </div>
          <div className="feat-grid">
            {FEATURES.map(([icon, title, desc, badge], i) => (
              <div key={i} className={`feat-card reveal reveal-delay-${i % 3}`}>
                <div className="feat-icon">{icon}</div>
                <h3>{title}</h3>
                <p>{desc}</p>
                <span className="feat-badge">{badge}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tabs */}
      <section className="section tabs-section">
        <div className="container">
          <div className="s-head reveal">
            <span className="s-tag">Veja em ação</span>
            <h2 className="s-title">Interface simples que <em>qualquer vendedor domina</em></h2>
          </div>
          <div className="tab-nav reveal">
            {TABS.map(([id, label]) => (
              <button key={id} className={`tab-btn${tab === id ? " active" : ""}`} onClick={() => setTab(id)}>{label}</button>
            ))}
          </div>
          <div className="reveal">
            {TABS.map(([id, , icon, title, desc]) => (
              <div key={id} className={`tab-panel${tab === id ? " active" : ""}`}>
                <div className="tab-screen">
                  <div className="tsi">{icon}</div>
                  <h4>{title}</h4>
                  <p>{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ROI */}
      <section className="roi">
        <div className="container">
          <div className="roi-grid">
            <div className="roi-form reveal">
              <h3>Calcule seu retorno com o Vendy360</h3>
              <div className="roi-field"><label>Faturamento mensal (R$)</label><input type="number" id="roi-fat" placeholder="Ex: 50000" /></div>
              <div className="roi-field"><label>Nº de clientes ativos</label><input type="number" id="roi-cli" placeholder="Ex: 300" /></div>
              <div className="roi-field"><label>Ticket médio (R$)</label><input type="number" id="roi-tic" placeholder="Ex: 180" /></div>
              <button className="btn-pink" style={{ width: "100%", justifyContent: "center", marginTop: 8 }} onClick={calcROI}>Calcular meu ROI →</button>
              <div className="roi-result">
                <div className="lbl">Você pode estar perdendo:</div>
                <div className="val">{roiPerda}</div>
                <div className="roi-msg">{roiMsg}</div>
              </div>
            </div>
            <div className="roi-text reveal reveal-delay-2">
              <h3>Cada real investido no Vendy360 retorna multiplicado</h3>
              <p>Lojistas que usam o Vendy360 recuperam o investimento em menos de 30 dias graças à organização, automação e redução de perdas.</p>
              <div className="roi-stats">
                <div className="roi-stat"><div className="sv">+32%</div><div className="sl">vendas em 60 dias</div></div>
                <div className="roi-stat"><div className="sv">−18%</div><div className="sl">perdas de estoque</div></div>
                <div className="roi-stat"><div className="sv">3x</div><div className="sl">mais retenção</div></div>
                <div className="roi-stat"><div className="sv">2h/dia</div><div className="sl">economizadas</div></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="pricing-section" id="planos">
        <div className="pricing-header reveal">
          <div className="badge-pill">Sem fidelidade · Cancele quando quiser</div>
          <h2 className="pricing-title">O plano certo para o seu <span>negócio crescer</span></h2>
          <p className="pricing-subtitle">7 dias grátis em todos os planos. Sem cartão de crédito. Ative e comece a vender hoje.</p>
        </div>

        <div className="pricing-toggle reveal">
          <div className="toggle-container">
            <button 
              className={`toggle-btn ${billingCycle === 'mensal' ? 'active' : ''}`}
              onClick={() => setBillingCycle('mensal')}
            >
              Mensal
            </button>
            <button 
              className={`toggle-btn ${billingCycle === 'anual' ? 'active' : ''}`}
              onClick={() => setBillingCycle('anual')}
            >
              Anual
              <span className="save-badge">-20%</span>
            </button>
          </div>
        </div>

        <div className="pricing-grid">
          {/* Starter Plan */}
          <div className="pricing-card reveal" style={{ animationDelay: '0.05s' }}>
            <div className="plan-name">Starter</div>
            <div className="plan-tag" style={{ background: '#F1F5F9', color: '#475569' }}>Até 2 usuários</div>
            
            <div className="price-block">
              <div className="price-label">A PARTIR DE</div>
              <div className="price-value">
                <span className="currency">R$</span>
                <span className="price-num">{billingCycle === 'mensal' ? '129' : '103'}</span>
                <div className="price-suffix">
                  <span className="price-cents">{billingCycle === 'mensal' ? ',90' : ',92'}</span>
                  <span className="price-period">/mês</span>
                </div>
              </div>
              
              {billingCycle === 'anual' ? (
                <>
                  <div className="economy-chip">Economize R$ 311,76/ano</div>
                  <div className="annual-note">cobrado anualmente · R$ 1.247,04/ano</div>
                </>
              ) : (
                <div className="monthly-note">cobrança mensal · sem fidelidade</div>
              )}
            </div>

            <div className="features-label">O que está incluído</div>
            <ul className="features-list">
              <li className="feature-item">
                <div className="check-box" style={{ background: '#F1F5F9' }}>
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#1D9E75" strokeWidth="2.5"><path d="M2.5 6L5 8.5L9.5 3.5" /></svg>
                </div>
                <span><strong>PDV completo</strong></span>
              </li>
              <li className="feature-item">
                <div className="check-box" style={{ background: '#F1F5F9' }}>
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#1D9E75" strokeWidth="2.5"><path d="M2.5 6L5 8.5L9.5 3.5" /></svg>
                </div>
                <span><strong>Estoque e variantes</strong></span>
              </li>
              {[
                "CRM básico de clientes", "Financeiro e contas a receber", "Boletos automáticos (30/mês)",
                "Portal do contador", "Alertas fiscais automáticos", "RH básico · Até 500 produtos"
              ].map(f => (
                <li key={f} className="feature-item">
                  <div className="check-box" style={{ background: '#F1F5F9' }}>
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#1D9E75" strokeWidth="2.5"><path d="M2.5 6L5 8.5L9.5 3.5" /></svg>
                  </div>
                  <span>{f}</span>
                </li>
              ))}
            </ul>

            <Link to="/cadastro" className="cta-btn" style={{ background: 'transparent', border: '1.5px solid #E2E8F0', color: '#0D1117' }}>
              Testar 7 dias grátis
            </Link>
            <div className="trust-note">
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="#1D9E75" strokeWidth="2"><path d="M8 1.5L2 4v4.5c0 3.5 2.5 6.8 6 7.5 3.5-.7 6-4 6-7.5V4l-6-2.5z" /></svg>
              <span style={{ marginLeft: '4px' }}><strong>Sem cartão</strong> · sem cobrança agora</span>
            </div>
          </div>

          {/* Professional Plan */}
          <div className="pricing-card popular reveal" style={{ animationDelay: '0.12s' }}>
            <div className="popular-badge">MAIS POPULAR</div>
            <div className="plan-name">Profissional</div>
            <div className="plan-tag" style={{ background: '#EBF5FF', color: '#0C447C' }}>Até 5 usuários</div>
            
            <div className="price-block">
              <div className="price-label">A PARTIR DE</div>
              <div className="price-value">
                <span className="currency">R$</span>
                <span className="price-num">{billingCycle === 'mensal' ? '249' : '199'}</span>
                <div className="price-suffix">
                  <span className="price-cents">{billingCycle === 'mensal' ? ',90' : ',92'}</span>
                  <span className="price-period">/mês</span>
                </div>
              </div>
              
              {billingCycle === 'anual' ? (
                <>
                  <div className="economy-chip">Economize R$ 599,76/ano</div>
                  <div className="annual-note">cobrado anualmente · R$ 2.399,04/ano</div>
                </>
              ) : (
                <div className="monthly-note">cobrança mensal · sem fidelidade</div>
              )}
            </div>

            <div className="features-label">Tudo do Starter, mais:</div>
            <ul className="features-list">
              <li className="feature-item">
                <div className="check-box" style={{ background: '#EBF5FF' }}>
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#1A56DB" strokeWidth="2.5"><path d="M2.5 6L5 8.5L9.5 3.5" /></svg>
                </div>
                <span><strong>Z-API WhatsApp da loja inclusa</strong></span>
              </li>
              <li className="feature-item">
                <div className="check-box" style={{ background: '#EBF5FF' }}>
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#1A56DB" strokeWidth="2.5"><path d="M2.5 6L5 8.5L9.5 3.5" /></svg>
                </div>
                <span><strong>Lu-Bot IA de vendas no WhatsApp</strong></span>
              </li>
              {[
                "CRM completo + Fidelidade", "Malinha Fashion", "Metas, comissões e ranking",
                "RH completo + Controle de ponto", "Folha de pagamento", "Boletos ilimitados · Produtos ilimitados"
              ].map(f => (
                <li key={f} className="feature-item">
                  <div className="check-box" style={{ background: '#EBF5FF' }}>
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#1A56DB" strokeWidth="2.5"><path d="M2.5 6L5 8.5L9.5 3.5" /></svg>
                  </div>
                  <span>{f}</span>
                </li>
              ))}
            </ul>

            <Link to="/cadastro" className="cta-btn" style={{ background: 'linear-gradient(135deg, #1A56DB 0%, #1240B8 100%)', color: '#fff', boxShadow: '0 4px 20px rgba(26,86,219,.38)' }}>
              Começar agora →
            </Link>
            <div className="trust-note">
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="#1D9E75" strokeWidth="2"><path d="M8 1.5L2 4v4.5c0 3.5 2.5 6.8 6 7.5 3.5-.7 6-4 6-7.5V4l-6-2.5z" /></svg>
              <span style={{ marginLeft: '4px' }}><strong>7 dias grátis</strong> · sem cartão agora</span>
            </div>
          </div>

          {/* Empresarial Plan */}
          <div className="pricing-card reveal" style={{ animationDelay: '0.18s' }}>
            <div className="plan-name">Empresarial</div>
            <div className="plan-tag" style={{ background: '#EDE9FE', color: '#7C3AED' }}>Usuários ilimitados</div>
            
            <div className="price-block">
              <div className="price-label">A PARTIR DE</div>
              <div className="price-value">
                <span className="currency">R$</span>
                <span className="price-num">{billingCycle === 'mensal' ? '399' : '319'}</span>
                <div className="price-suffix">
                  <span className="price-cents">{billingCycle === 'mensal' ? ',90' : ',92'}</span>
                  <span className="price-period">/mês</span>
                </div>
              </div>
              
              {billingCycle === 'anual' ? (
                <>
                  <div className="economy-chip">Economize R$ 959,76/ano</div>
                  <div className="annual-note">cobrado anualmente · R$ 3.839,04/ano</div>
                </>
              ) : (
                <div className="monthly-note">cobrança mensal · sem fidelidade</div>
              )}
            </div>

            <div className="features-label">Tudo do Profissional, mais:</div>
            <ul className="features-list">
              <li className="feature-item">
                <div className="check-box" style={{ background: '#EDE9FE' }}>
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#7C3AED" strokeWidth="2.5"><path d="M2.5 6L5 8.5L9.5 3.5" /></svg>
                </div>
                <span><strong>Multi-loja com dashboard consolidado</strong></span>
              </li>
              <li className="feature-item">
                <div className="check-box" style={{ background: '#EDE9FE' }}>
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#7C3AED" strokeWidth="2.5"><path d="M2.5 6L5 8.5L9.5 3.5" /></svg>
                </div>
                <span><strong>Central IA — insights e previsões</strong></span>
              </li>
              {[
                "API + Webhooks para integrações", "Gerente de conta dedicado", "SLA prioritário e suporte VIP",
                "Personalização e onboarding guiado", "Backup diário + exportação de dados", "Portal do contador avançado"
              ].map(f => (
                <li key={f} className="feature-item">
                  <div className="check-box" style={{ background: '#EDE9FE' }}>
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#7C3AED" strokeWidth="2.5"><path d="M2.5 6L5 8.5L9.5 3.5" /></svg>
                  </div>
                  <span>{f}</span>
                </li>
              ))}
            </ul>

            <a href="#cta-final" className="cta-btn" style={{ background: 'transparent', border: '1.5px solid #D4C8FA', color: '#7C3AED', textDecoration: 'none' }}>
              Falar com consultor
            </a>
            <div className="trust-note">
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="#1D9E75" strokeWidth="2"><path d="M8 1.5L2 4v4.5c0 3.5 2.5 6.8 6 7.5 3.5-.7 6-4 6-7.5V4l-6-2.5z" /></svg>
              <span style={{ marginLeft: '4px' }}><strong>7 dias grátis</strong> · implantação assistida</span>
            </div>
          </div>
        </div>

        <div className="trust-badges reveal">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            <span style={{ fontSize: '13px', fontWeight: 600 }}>SSL Seguro</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.5 19c.7 0 1.3-.2 1.8-.7.5-.4.7-1 .7-1.7 0-1-.7-1.8-1.7-2-.1-2.2-1.9-4-4.2-4-.8 0-1.6.2-2.3.6C11 9.8 9.2 9 7.2 9 4.9 9 3 10.8 3 13.1c0 .4.1.8.2 1.2-1.1.2-1.9 1.1-1.9 2.2 0 1.2 1 2.2 2.2 2.2h14z"/></svg>
            <span style={{ fontSize: '13px', fontWeight: 600 }}>99,9% Uptime</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            <span style={{ fontSize: '13px', fontWeight: 600 }}>LGPD Protegido</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
            <span style={{ fontSize: '13px', fontWeight: 600 }}>Dados Criptografados</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
            <span style={{ fontSize: '13px', fontWeight: 600 }}>Satisfação Garantida</span>
          </div>
        </div>
      </section>



      {/* Final CTA */}
      <section className="cta-final" id="cta-final">
        <div className="container reveal">
          <h2>Pronto para transformar sua loja?</h2>
          <p>Junte-se a +1.200 lojistas que já vendem mais com o Vendy360</p>
          <form className="cta-form" onSubmit={(e) => { e.preventDefault(); navigate({ to: "/cadastro" }); }}>
            <input type="email" placeholder="Seu melhor e-mail" required />
            <button type="submit">Começar grátis agora →</button>
          </form>
          <div className="cta-trust">
            <span>Sem cartão</span><span>·</span>
            <span>7 dias grátis</span><span>·</span>
            <span>Cancele quando quiser</span>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="vfooter">
        <div className="container">
          <div className="footer-grid">
            <div>
              <Logo height={160} className="brightness-0 invert mb-3" />
              <p className="f-desc">Sistema de gestão completo para lojas de moda, calçados e cosméticos. Tudo o que você precisa para vender mais, em um só lugar.</p>
              <p className="f-cnpj">CNPJ: 00.000.000/0001-00</p>
            </div>
            <div>
              <h4>Produto</h4>
              <ul><li><a href="#features">Funcionalidades</a></li><li><a href="#planos">Planos</a></li><li><a href="#">Integrações</a></li><li><a href="#">Novidades</a></li></ul>
            </div>
            <div>
              <h4>Empresa</h4>
              <ul><li><a href="#">Sobre</a></li><li><a href="#">Blog</a></li><li><a href="#">Carreiras</a></li><li><a href="#">Imprensa</a></li></ul>
            </div>
            <div>
              <h4>Legal & Suporte</h4>
              <ul><li><a href="#">Central de ajuda</a></li><li><a href="#">Termos de uso</a></li><li><a href="#">Privacidade (LGPD)</a></li><li><a href="#">Contato</a></li></ul>
            </div>
          </div>
          <div className="footer-bottom">
            <div>© 2024 Vendy360. Todos os direitos reservados.</div>
            <div className="f-badges">
              <span>🔒 SSL Seguro</span><span>☁️ 99,9% uptime</span><span>🛡️ LGPD</span><span>✅ Dados protegidos</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
