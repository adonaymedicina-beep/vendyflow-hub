/**
 * VENDY360-DOC — Landing page pública
 * Arquivo: src/routes/index.tsx
 *
 * Página inicial do site Vendy360 (marketing): hero, features, preços e CTAs de cadastro/login.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
const dashboardPreview = { url: "/vendy-dashboard-preview-upload.png" };

// Landing oculta por enquanto (só a loja própria usa o sistema).
// Para voltar a exibir: defina VITE_LANDING_ENABLED=true na Vercel e faça um novo deploy.
const LANDING_ENABLED = import.meta.env.VITE_LANDING_ENABLED === "true";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    if (!LANDING_ENABLED) throw redirect({ to: "/app" });
  },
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
        content: "PDV, Estoque, CRM, Financeiro, Fidelidade e muito mais. Teste grátis por 7 dias.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://vendy360.com.br/" },
      {
        property: "og:image",
        content: "https://vendy360.com.br/vendy-dashboard-preview-upload.png",
      },
      {
        name: "twitter:image",
        content: "https://vendy360.com.br/vendy-dashboard-preview-upload.png",
      },
    ],
    links: [{ rel: "canonical", href: "https://vendy360.com.br/" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "Vendy360",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          url: "https://vendy360.com.br/",
          description:
            "Sistema completo de gestão para lojas de moda: PDV, estoque, CRM, financeiro, fidelidade e IA no WhatsApp.",
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "BRL",
            description: "Teste grátis por 7 dias",
          },
        }),
      },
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
.pricing-toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-bottom: 40px;
}
.pricing-toggle span {
  font-size: 14px;
  font-weight: 700;
  color: var(--muted);
}
.pricing-toggle span.active {
  color: var(--text);
}
.toggle-btn {
  width: 50px;
  height: 26px;
  background: var(--border);
  border-radius: 100px;
  position: relative;
  transition: all .2s;
  cursor: pointer;
}
.toggle-btn::after {
  content: "";
  position: absolute;
  top: 3px;
  left: 3px;
  width: 20px;
  height: 20px;
  background: #fff;
  border-radius: 50%;
  transition: all .2s;
  box-shadow: 0 1px 3px rgba(0,0,0,.1);
}
.toggle-btn.annual {
  background: var(--pink);
}
.toggle-btn.annual::after {
  left: calc(100% - 23px);
}
.discount-badge {
  background: #DCFCE7;
  color: #166534;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 100px;
  font-weight: 800;
  margin-left: 4px;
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
.vendy-landing .hamburger{display:none;flex-direction:column;gap:4px;padding:8px;cursor:pointer;background:transparent;border:none;align-items:center;justify-content:center}
.vendy-landing .hamburger span{width:22px;height:2px;background:var(--text);border-radius:2px;display:block}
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
.vendy-landing .tab-screen h3{font-size:22px;font-weight:800}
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

.vendy-landing .plans{background:#FAFAFA}
.vendy-landing .plans-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:0;margin:48px auto 0;max-width:1280px}
.vendy-landing .plan{background:#fff;border:1px solid var(--border);padding:36px 28px;text-align:center;transition:all .25s;position:relative}
.vendy-landing .plan:first-child{border-radius:var(--r-lg) 0 0 var(--r-lg)}
.vendy-landing .plan:last-child{border-radius:0 var(--r-lg) var(--r-lg) 0}
.vendy-landing .plan.featured{border:2px solid var(--pink);border-radius:var(--r-lg);transform:scale(1.04);box-shadow:var(--shadow-lg);z-index:2}
.vendy-landing .plan-pop{position:absolute;top:-14px;left:50%;transform:translateX(-50%);background:var(--pink);color:#fff;font-size:11px;font-weight:800;padding:5px 14px;border-radius:100px;text-transform:uppercase;letter-spacing:1px;box-shadow:var(--shadow-pink)}
.vendy-landing .plan-icon{font-size:40px;margin-bottom:10px}
.vendy-landing .plan h3{font-size:20px;font-weight:900;margin-bottom:4px}
.vendy-landing .plan-users{font-size:12px;color:var(--muted);background:var(--border);padding:3px 10px;border-radius:6px;display:inline-block;margin-bottom:18px;font-weight:600}
.vendy-landing .plan-price{font-size:38px;font-weight:900;letter-spacing:-1px;margin-bottom:4px}
.vendy-landing .plan-price small{font-size:14px;color:var(--muted);font-weight:600}
.vendy-landing .plan-period{font-size:12px;color:var(--muted);margin-bottom:24px}
.vendy-landing .plan-list{text-align:left;margin-bottom:24px;display:flex;flex-direction:column;gap:10px}
.vendy-landing .plan-list li{font-size:13px;display:flex;gap:8px;align-items:flex-start}
.vendy-landing .plan-list li::before{content:"✓";color:var(--pink);font-weight:900;flex:0 0 14px}
.vendy-landing .plan .btn-pink,.vendy-landing .plan .btn-outline{width:100%;justify-content:center}
.vendy-landing .plans-footer{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-top:40px;text-align:center}
.vendy-landing .pf-item{font-size:13px;font-weight:700;color:var(--muted)}
.vendy-landing .pf-item .pfi{font-size:22px;display:block;margin-bottom:4px}

.vendy-landing .guarantee{background:#F0FFF4;text-align:center}
.vendy-landing .guar-seal{width:180px;height:180px;border-radius:50%;border:6px solid #12B76A;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;margin:0 auto 32px;box-shadow:0 12px 40px rgba(18,183,106,.25)}
.vendy-landing .guar-seal .gs-i{font-size:42px;margin-bottom:4px}
.vendy-landing .guar-seal .gs-d{font-size:24px;font-weight:900;color:#039855;line-height:1}
.vendy-landing .guar-seal .gs-l{font-size:11px;font-weight:800;color:#039855;letter-spacing:2px;margin-top:4px}
.vendy-landing .guar-bullets{display:flex;justify-content:center;gap:24px;margin:24px 0 32px;flex-wrap:wrap}
.vendy-landing .guar-bullets li{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:700;color:#039855}
.vendy-landing .guar-bullets li::before{content:"✓";font-weight:900}

.vendy-landing .faq-list{max-width:780px;margin:48px auto 0;display:flex;flex-direction:column;gap:12px}
.vendy-landing .faq-item{background:#fff;border:1px solid var(--border);border-radius:var(--r-md);overflow:hidden;transition:all .2s}
.vendy-landing .faq-item.open{border-color:var(--pink);box-shadow:var(--shadow-sm)}
.vendy-landing .faq-q{padding:20px 24px;width:100%;text-align:left;display:flex;justify-content:space-between;align-items:center;font-size:15px;font-weight:700;color:var(--text)}
.vendy-landing .faq-q .faq-icon{font-size:20px;color:var(--pink);transition:transform .3s;font-weight:900}
.vendy-landing .faq-item.open .faq-icon{transform:rotate(45deg)}
.vendy-landing .faq-a{max-height:0;overflow:hidden;transition:max-height .3s ease-out, padding .3s ease;padding:0 24px;font-size:14px;color:var(--muted);line-height:1.6}
.vendy-landing .faq-item.open .faq-a{max-height:1000px;padding:0 24px 20px}


.vendy-landing .urg-block{background:var(--navy);color:#fff;text-align:center}
.vendy-landing .urg-block h2{font-size:38px;font-weight:900;letter-spacing:-1px;margin-bottom:8px}
.vendy-landing .urg-cd{display:inline-flex;gap:12px;margin:24px 0 40px;justify-content:center}
.vendy-landing .urg-cd .cd-box{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.15);border-radius:var(--r-md);padding:16px 22px;min-width:90px}
.vendy-landing .urg-cd .cd-num{font-size:36px;font-weight:900;color:var(--pink);font-variant-numeric:tabular-nums;line-height:1}
.vendy-landing .urg-cd .cd-lbl{font-size:11px;color:#cfd4dc;text-transform:uppercase;letter-spacing:1px;margin-top:6px;font-weight:700}
.vendy-landing .urg-plans{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;max-width:1080px;margin:0 auto 32px}
.vendy-landing .urg-pl{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:var(--r-md);padding:24px;text-align:left}
.vendy-landing .urg-pl.feat{border-color:var(--pink);background:rgba(26,86,219,.1)}
.vendy-landing .urg-pl h4{font-size:16px;font-weight:800;margin-bottom:6px}
.vendy-landing .urg-pl .pr{font-size:24px;font-weight:900;color:var(--pink)}

.vendy-landing .cta-final{background:linear-gradient(135deg,#1A56DB,#0EA5E9);color:#fff;text-align:center;padding:96px 0}
.vendy-landing .cta-final h2{font-size:48px;font-weight:900;letter-spacing:-2px;line-height:1.1;margin-bottom:14px}
.vendy-landing .cta-final p{font-size:18px;margin-bottom:32px;opacity:.95}
.vendy-landing .cta-form{display:flex;gap:10px;max-width:520px;margin:0 auto 16px;flex-wrap:wrap}
.vendy-landing .cta-form input{flex:1;min-width:240px;padding:16px 18px;border-radius:var(--r-md);border:none;font-size:15px;font-family:inherit}
.vendy-landing .cta-form button{background:#0D1B3E;color:#fff;padding:16px 26px;border-radius:var(--r-md);font-weight:800;font-size:15px;transition:all .2s;display:inline-flex;align-items:center;gap:8px}
.vendy-landing .cta-form button:hover{background:#000;transform:translateY(-2px)}
.vendy-landing .cta-trust{display:flex;justify-content:center;gap:14px;font-size:13px;opacity:.9;flex-wrap:wrap;margin-top:14px}

.vendy-landing .vfooter{background:#0D1B3E;color:#fff;padding:64px 0 32px}
.vendy-landing .footer-grid{display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr;gap:40px;margin-bottom:40px}
.vendy-landing .vfooter h4{font-size:14px;font-weight:800;text-transform:uppercase;letter-spacing:1px;margin-bottom:16px;color:#fff}
.vendy-landing .vfooter ul{display:flex;flex-direction:column;gap:10px}
.vendy-landing .vfooter a{color:#cfd4dc;font-size:14px;transition:color .2s}
.vendy-landing .vfooter a:hover{color:#fff}
.vendy-landing .vfooter .f-logo{font-size:24px;font-weight:900;margin-bottom:12px;color:#fff}
.vendy-landing .vfooter .f-logo span{color:var(--pink)}
.vendy-landing .vfooter .f-desc{font-size:14px;color:#cfd4dc;line-height:1.6;margin-bottom:12px}
.vendy-landing .vfooter .f-cnpj{font-size:12px;color:#8a93a5}
.vendy-landing .footer-bottom{border-top:1px solid rgba(255,255,255,.1);padding-top:24px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:16px;font-size:13px;color:#8a93a5}
.vendy-landing .f-badges{display:flex;gap:18px;flex-wrap:wrap;font-size:12px;color:#cfd4dc;font-weight:600}

@media (max-width:768px){
  .vendy-landing .nav-links,.vendy-landing .nav-actions{display:none}
  .vendy-landing .hamburger{display:flex}
  .vendy-landing .section{padding:64px 0}
  .vendy-landing .hero{padding:48px 0 64px}
  .vendy-landing .hero-grid{grid-template-columns:1fr;gap:48px}
  .vendy-landing .hero h1{font-size:34px;letter-spacing:-1px}
  .vendy-landing .sp-grid{grid-template-columns:1fr 1fr;gap:24px 0}
  .vendy-landing .sp-item{padding:8px 16px;border-bottom:1px solid var(--border)}
  .vendy-landing .sp-item:nth-child(2){border-right:none}
  .vendy-landing .sp-item:nth-child(3),.vendy-landing .sp-item:nth-child(4){border-bottom:none}
  .vendy-landing .problems-grid{grid-template-columns:repeat(2,1fr)}
  .vendy-landing .ba-grid,.vendy-landing .feat-grid,.vendy-landing .roi-grid,.vendy-landing .test-grid{grid-template-columns:1fr}
  .vendy-landing .plans-grid{grid-template-columns:1fr;gap:16px}
  .vendy-landing .plan{border-radius:var(--r-lg) !important}
  .vendy-landing .plan.featured{transform:none}
  .vendy-landing .plans-footer{grid-template-columns:1fr 1fr}
  .vendy-landing .footer-grid{grid-template-columns:1fr;gap:32px}
  .vendy-landing .s-title{font-size:30px}
  .vendy-landing .cta-final h2{font-size:34px}
  .vendy-landing .urg-block h2{font-size:28px}
  .vendy-landing .cmp-table{font-size:12px}
  .vendy-landing .cmp-table th,.vendy-landing .cmp-table td{padding:10px 8px}
  .vendy-landing .cta-inline{grid-template-columns:1fr;text-align:center}
  .vendy-landing .float-badge.bl{left:10px;bottom:10px}
  .vendy-landing .float-badge.tr{right:10px;top:10px}
}
`;

const PROBLEMS = [
  [
    "",
    "Estoque que ninguém confia",
    "O sistema diz que tem quatro, você vai na arara e encontra uma. Ou pior: vende uma peça que já foi embora ontem.",
    "Peça parada é dinheiro dormindo",
  ],
  [
    "",
    "Cliente que compra e some",
    "Sem histórico e sem um jeito simples de voltar a falar, cada mês é começar do zero atrás de gente nova.",
    "Vender para quem já te conhece custa menos",
  ],
  [
    "",
    "Caixa embolado entre PIX, cartão e fiado",
    "No fim do mês você olha o extrato e não sabe dizer se sobrou ou se ficou no vermelho.",
    "Sem número, sem clareza",
  ],
  [
    "",
    "Vendedor sem meta e sem placar",
    "Ninguém sabe se o dia tá bom ou ruim antes de fechar o caixa — e aí já era.",
    "Meta clara muda o clima da equipe",
  ],
  [
    "",
    "Relatório que ninguém entende",
    "Você quer saber quem vendeu mais e em qual horário, e acaba brigando com uma planilha travada.",
    "Decisão no escuro",
  ],
  [
    "",
    "Fila no caixa em dia de movimento",
    "Código de barras que não bate, sistema lento, cliente bufando na fila. Aí ele desiste e vai embora.",
    "Cliente cansado não volta",
  ],
  [
    "",
    "Comissão feita na mão toda semana",
    "Você perde a tarde de segunda-feira conferindo planilha e ainda ouve reclamação.",
    "Discussão de comissão desgasta",
  ],
  [
    "",
    "Cada dia um improviso diferente",
    "Nada anotado, nada padronizado — se você tira uma folga, a loja balança.",
    "Loja não pode depender só de você",
  ],
];

const FEATURES = [
  [
    "",
    "PDV que acompanha o ritmo da loja",
    "Leitor de código, várias formas de pagamento no mesmo cupom, troco calculado e recibo pronto sem travar em dia cheio.",
    "Venda em segundos",
  ],
  [
    "",
    "Estoque que bate com a arara",
    "Entrada por nota, saída por venda, transferência entre lojas e aviso antes de a peça acabar.",
    "Sem surpresa no inventário",
  ],
  [
    "",
    "CRM e fidelidade que funcionam de verdade",
    "Ficha completa por cliente, pontos, cashback e a mensagem certa na hora certa pelo WhatsApp.",
    "Cliente volta mais",
  ],
  [
    "",
    "Financeiro do jeito de quem tem loja",
    "Contas a pagar e a receber, conciliação e um DRE que você entende sem precisar ligar pro contador.",
    "Você no controle",
  ],
  [
    "",
    "Relatórios que respondem sua pergunta",
    "Quem vendeu mais, o que saiu mais, qual dia rendeu — em telas curtas, sem exportar pra Excel.",
    "Decidir com dado, não com achismo",
  ],
  [
    "",
    "WhatsApp integrado ao sistema",
    "Confirmação de compra, cobrança de crediário e campanha de recompra saem sozinhas, com a sua marca.",
    "Atendimento no automático",
  ],
  [
    "",
    "Equipe com meta, comissão e ponto",
    "Placar de vendas ao vivo, comissão calculada na hora e controle de ponto sem planilha paralela.",
    "Time engajado",
  ],
  [
    "",
    "Multi-loja com visão consolidada",
    "Cada filial no seu ritmo e você enxergando o todo — sem abrir três sistemas em três abas.",
    "Do plano Empresarial",
  ],
  [
    "",
    "Assistente de IA no dia a dia",
    "Sugere o que repor, aponta o cliente sumido e antecipa demanda usando a sua própria venda como base.",
    "IA que trabalha pra você",
  ],
];

const TABS = [
  [
    "pdv",
    "PDV",
    "",
    "A tela onde a venda acontece",
    "Uma linha só, atalhos no teclado e nada que trave na hora do movimento.",
  ],
  [
    "estoque",
    "Estoque",
    "",
    "Estoque em tempo real",
    "Você vê o que tem, o que tá acabando e o que empacou — sem abrir planilha.",
  ],
  [
    "relatorios",
    "Relatórios",
    "",
    "Dashboards que cabem na sua cabeça",
    "Poucos números certos, no lugar de dez gráficos que ninguém lê.",
  ],
  [
    "crm",
    "CRM",
    "",
    "Ficha do cliente completa",
    "Compras, preferências, aniversário e a última conversa no WhatsApp, tudo junto.",
  ],
  [
    "financeiro",
    "Financeiro",
    "",
    "Fluxo de caixa sem enrolar",
    "Entradas, saídas, contas do mês e DRE numa tela só.",
  ],
];

const TESTIMONIALS = [
  [
    "A",
    "Ana Paula",
    "Boutique Elegance · São Paulo",
    "Levei uma semana pra confiar de verdade. Hoje abro o dashboard antes do café e já sei como foi o dia anterior — e o que preciso puxar hoje.",
    "+45% no faturamento",
  ],
  [
    "C",
    "Carlos Silva",
    "Calçados Estilo · Belo Horizonte",
    "Parei de comprar no feeling. Compro o que gira e coloco em promoção o que empaca antes de virar prejuízo.",
    "+28% na margem",
  ],
  [
    "F",
    "Fernanda Costa",
    "Cosméticos Belle · Rio de Janeiro",
    "Eu tinha três sistemas que não conversavam. Agora é um só, e sobra tempo pra atender de verdade quem entra na loja.",
    "2h a mais no meu dia",
  ],
  [
    "R",
    "Roberto Almeida",
    "Moda Masculina RS · Porto Alegre",
    "A automação de WhatsApp trouxe gente que eu já tinha dado como perdida. Simples, sem soar robô.",
    "+60% de recompra",
  ],
  [
    "J",
    "Juliana Martins",
    "Fashion Kids · Brasília",
    "Descobri que meu melhor horário era justamente o que eu menos investia. Ajustei a escala e o mês virou.",
    "+38% de lucro",
  ],
  [
    "M",
    "Marcos Oliveira",
    "Outlet Modas · Fortaleza",
    "Comissão automática acabou com a discussão de sexta. A equipe passou a olhar o placar e correr atrás da meta.",
    "Meta batida em 3 meses",
  ],
];

const CMP = [
  ["PDV Completo", "v", "x", "p", "v"],
  ["Estoque em Tempo Real", "v", "x", "p", "p"],
  ["CRM + Fidelidade", "v", "x", "x", "p"],
  ["Financeiro", "v", "p", "v", "v"],
  ["Relatórios BI", "v", "x", "p", "p"],
  ["WhatsApp Integrado", "v", "x", "x", "p"],
  ["IA e Insights", "v", "x", "x", "x"],
  ["Multi-loja", "v", "x", "p", "v"],
  ["Suporte em PT", "v", "x", "v", "p"],
  ["Preço justo", "v", "v", "x", "x"],
];

const FAQS = [
  [
    "Funciona no celular e no tablet?",
    "Sim. O Vendy360 roda no navegador do computador, do tablet e do celular. Você acompanha caixa, estoque, financeiro e metas de qualquer lugar, desde que tenha internet.",
  ],
  [
    "Preciso instalar alguma coisa?",
    "Não. É tudo online, pelo navegador. Abre a conta, faz login e já começa — não tem instalador, licença de máquina nem servidor pra manter.",
  ],
  [
    "E se eu travar no meio do caminho?",
    "A gente te acompanha na implantação e responde no chat quando surgir dúvida. Você também tem tutoriais em vídeo e uma central de ajuda escrita em português direto.",
  ],
  [
    "Consigo trazer meus dados do sistema antigo?",
    "Sim. A gente ajuda a importar clientes, produtos, estoque e histórico de venda pra você não recomeçar do zero.",
  ],
  [
    "Como é o teste grátis?",
    "Você usa o sistema inteiro por 7 dias, sem cartão de crédito. Se fizer sentido, contrata. Se não, é só não seguir — sem cobrança, sem ligação de cobrador.",
  ],
  [
    "O sistema emite nota fiscal?",
    "Temos integração para emissão de nota fiscal de venda, conforme a configuração fiscal da sua loja e da sua região. Fale com a gente pra confirmar o que se aplica ao seu caso.",
  ],
  [
    "Dá pra usar em mais de uma loja?",
    "Dá. O Vendy360 é multi-loja: cada filial trabalha no seu ritmo e você enxerga o consolidado numa única conta.",
  ],
  [
    "Quais formas de pagamento vocês aceitam?",
    "Aceitamos cartão de crédito e boleto bancário. Você escolhe entre plano mensal ou anual — no anual, sai com 20% de desconto.",
  ],
];

function cmpCell(v: string) {
  if (v === "v") return <td className="cv">✓</td>;
  if (v === "x") return <td className="cx">✗</td>;
  return <td className="cp">Parcial</td>;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function Landing() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [tab, setTab] = useState("pdv");
  const [faqOpen, setFaqOpen] = useState<number | null>(null);
  const [navCd, setNavCd] = useState({ h: "00", m: "00", s: "00" });
  const [urgCd, setUrgCd] = useState({ h: "23", m: "59", s: "59" });
  const [isAnnual, setIsAnnual] = useState(false);
  const navigate = useNavigate();

  // Cronômetro diário: zera todo dia às 00:00 (mesma fonte para os 2 blocos)
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const end = new Date(now);
      end.setHours(24, 0, 0, 0); // próximo 00:00
      const diff = end.getTime() - now.getTime();
      if (diff <= 0) return;
      const payload = {
        h: pad(Math.floor(diff / 3600000)),
        m: pad(Math.floor((diff % 3600000) / 60000)),
        s: pad(Math.floor((diff % 60000) / 1000)),
      };
      setNavCd(payload);
      setUrgCd(payload);
    };
    tick();
    const id = setInterval(tick, 1000);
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
      { threshold: 0.1 },
    );
    document.querySelectorAll(".vendy-landing .reveal").forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  return (
    <div className="vendy-landing">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      {/* Urgency Bar */}
      <div className="urgency-bar">
        <span>Condição de lançamento válida hoje até:</span>
        <span className="urgency-tag">TEMPO LIMITADO</span>
        <span className="cd">
          <span className="cd-unit">{navCd.h}</span>:<span className="cd-unit">{navCd.m}</span>:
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
            <Link to="/login" className="btn-outline">
              Entrar
            </Link>
            <Link to="/cadastro" className="btn-pink">
              Teste grátis →
            </Link>
          </div>
          <button
            type="button"
            className="hamburger"
            aria-label="Menu de navegação"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <span></span>
            <span></span>
            <span></span>
          </button>
        </div>
      </nav>
      <div className={`mobile-menu${menuOpen ? " open" : ""}`}>
        <a href="#features" onClick={() => setMenuOpen(false)}>
          Funcionalidades
        </a>
        <a href="#how" onClick={() => setMenuOpen(false)}>
          Como funciona
        </a>
        <a href="#planos" onClick={() => setMenuOpen(false)}>
          Planos
        </a>
        <a href="#depo" onClick={() => setMenuOpen(false)}>
          Depoimentos
        </a>
        <Link to="/login" className="btn-outline" onClick={() => setMenuOpen(false)}>
          Entrar
        </Link>
        <Link to="/cadastro" className="btn-pink" onClick={() => setMenuOpen(false)}>
          Teste grátis →
        </Link>
      </div>

      <main>
        {/* Hero */}
        <section className="hero">
          <div className="container">
            <div className="hero-grid">
              <div className="reveal">
                <div className="hero-badge">
                  <span className="dot"></span>Feito no Brasil para lojas de moda que querem crescer
                </div>
                <h1>
                  Toda a operação da <em>sua loja em um só sistema</em>
                </h1>
                <p className="hero-sub">
                  PDV, estoque, financeiro, CRM, WhatsApp e equipe conversando entre si num sistema
                  só. Você para de correr atrás de número e volta a olhar pra frente da loja.
                </p>
                <ul className="hero-bullets">
                  <li>
                    <span className="check-circle">✓</span>Você sabe, em tempo real, o que entrou no
                    caixa e o que saiu do estoque
                  </li>
                  <li>
                    <span className="check-circle">✓</span>Cada peça vendida atualiza estoque,
                    comissão e ficha do cliente na hora
                  </li>
                  <li>
                    <span className="check-circle">✓</span>Relatórios curtos, do jeito que dono de
                    loja gosta: direto ao ponto
                  </li>
                </ul>
                <div className="hero-cta">
                  <Link to="/cadastro" className="btn-hero">
                    Começar teste grátis de 7 dias →
                  </Link>
                  <a href="#how" className="btn-hero-ghost">
                    Ver como funciona
                  </a>
                </div>
                <div className="hero-trust">
                  <span>Sem cartão de crédito</span>
                  <span className="tdot"></span>
                  <span>Cancele quando quiser</span>
                  <span className="tdot"></span>
                  <span>Atendimento em português</span>
                </div>
              </div>
              <div className="hero-visual reveal reveal-delay-2">
                <div
                  className="hero-screen"
                  style={{ padding: 0, overflow: "hidden", background: "#fff" }}
                >
                  <img
                    src={dashboardPreview.url}
                    alt="Painel do Vendy360 — visão geral da loja"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="float-badge bl">
                  <div>
                    <div className="fb-val">Tempo real</div>
                    <div className="fb-label">estoque e caixa sempre em dia</div>
                  </div>
                </div>
                <div className="float-badge tr">
                  <span className="fb-icon">★</span>
                  <div>
                    <div className="fb-val">4.9/5</div>
                    <div className="fb-label">avaliação dos lojistas</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Problems */}
        <section className="section problems" id="how">
          <div className="container">
            <div className="s-head reveal">
              <span className="s-tag">A rotina que a gente conhece</span>
              <h2 className="s-title">
                Alguma dessas cenas <em>parece com o seu dia?</em>
              </h2>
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
                <h3>Com o Vendy360, tudo isso passa a ficar no mesmo lugar — e no seu controle.</h3>
                <div className="price">
                  A partir de <strong>R$49,90/mês</strong> · sem fidelidade · configuração em até
                  24h
                </div>
              </div>
              <Link to="/cadastro" className="btn-pink">
                Testar grátis por 7 dias →
              </Link>
            </div>
          </div>
        </section>

        {/* Before / After */}
        <section className="section">
          <div className="container">
            <div className="s-head reveal">
              <span className="s-tag">Antes e depois</span>
              <h2 className="s-title">
                Como muda a rotina da sua loja <em>com o Vendy360</em>
              </h2>
            </div>
            <div className="ba-grid">
              <div className="ba-card before reveal">
                <div className="ba-label">ANTES — a rotina sem o Vendy360</div>
                <ul className="ba-list">
                  {[
                    "Planilhas espalhadas em vários arquivos",
                    "Estoque no achismo, peças que somem sem explicação",
                    "Caixa embolado, sem noção do fluxo real",
                    "Cliente que compra uma vez e some",
                    "Vendedor sem meta clara nem placar do dia",
                    "Horas por semana perdidas em retrabalho manual",
                    "Decisão no feeling, sem número pra sustentar",
                  ].map((t, i) => (
                    <li key={i}>
                      <span className="ba-mark">✕</span>
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="ba-card after reveal reveal-delay-2">
                <div className="ba-label">DEPOIS — a rotina com o Vendy360</div>
                <ul className="ba-list">
                  {[
                    "Tudo num sistema só, sem abrir mil abas",
                    "Estoque em tempo real, com aviso antes de faltar",
                    "Caixa, contas e DRE claros na mesma tela",
                    "CRM com fidelidade e WhatsApp saindo no automático",
                    "Meta, comissão e ranking do time atualizados ao vivo",
                    "Processos automatizados que devolvem tempo pro seu dia",
                    "Decisões apoiadas em dado da sua própria loja",
                  ].map((t, i) => (
                    <li key={i}>
                      <span className="ba-mark">✓</span>
                      {t}
                    </li>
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
              <span className="s-tag">O que tem dentro</span>
              <h2 className="s-title">
                Tudo que sua loja usa no dia a dia, <em>num sistema só</em>
              </h2>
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
              <span className="s-tag">Por dentro do sistema</span>
              <h2 className="s-title">
                Uma interface simples que <em>qualquer vendedor domina</em>
              </h2>
            </div>
            <div className="tab-nav reveal">
              {TABS.map(([id, label]) => (
                <button
                  key={id}
                  className={`tab-btn${tab === id ? " active" : ""}`}
                  onClick={() => setTab(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="reveal">
              {TABS.map(([id, , icon, title, desc]) => (
                <div key={id} className={`tab-panel${tab === id ? " active" : ""}`}>
                  <div className="tab-screen">
                    <div className="tsi">{icon}</div>
                    <h3>{title}</h3>
                    <p>{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section className="section" id="depo">
          <div className="container">
            <div className="s-head reveal">
              <span className="s-tag">Quem já usa</span>
              <h2 className="s-title">
                Lojistas contando como o Vendy360 <em>mudou o dia a dia</em>
              </h2>
            </div>
            <div className="test-grid">
              {TESTIMONIALS.map(([i, name, loc, quote, result], k) => (
                <div key={k} className={`test-card reveal reveal-delay-${k % 3}`}>
                  <div className="stars">★★★★★</div>
                  <p className="test-quote">"{quote}"</p>
                  <div className="test-author">
                    <div className="avatar">{i}</div>
                    <div>
                      <div className="ti">{name}</div>
                      <div className="tl">{loc}</div>
                    </div>
                  </div>
                  <span className="test-result">{result}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Plans */}
        <section className="section plans" id="planos">
          <div className="container">
            <div className="s-head reveal">
              <span className="s-tag">Planos</span>
              <h2 className="s-title">
                Escolha o tamanho certo <em>pra sua loja</em>
              </h2>
            </div>
            <div
              className="pricing-toggle reveal"
              onClick={() => setIsAnnual(!isAnnual)}
              style={{ cursor: "pointer" }}
            >
              <span className={!isAnnual ? "active" : ""}>Mensal</span>
              <div className={`toggle-btn ${isAnnual ? "annual" : ""}`}></div>
              <span className={isAnnual ? "active" : ""}>
                Anual <span className="discount-badge">20% OFF</span>
              </span>
            </div>

            <div className="plans-grid">
              <div className="plan reveal">
                <div className="plan-icon"></div>
                <h3>Básico</h3>
                <div className="plan-users">1 usuário</div>
                <div className="plan-price">
                  {isAnnual ? "R$ 39,92" : "R$ 49,90"}
                  <small>/mês</small>
                </div>
                <div className="plan-period">
                  {isAnnual
                    ? "cobrança anual · 20% de desconto"
                    : "cobrança mensal · sem fidelidade"}
                </div>
                <ul className="plan-list">
                  <li>PDV completo</li>
                  <li>Caixa + histórico de vendas</li>
                  <li>Estoque básico (até 200 produtos)</li>
                  <li>CRM básico de clientes</li>
                  <li>Financeiro básico</li>
                  <li>Suporte por e-mail</li>
                </ul>
                <Link
                  to="/checkout"
                  search={{ plano: "basico", ciclo: isAnnual ? "anual" : "mensal" }}
                  className="btn-outline"
                >
                  Assinar agora
                </Link>
              </div>
              <div className="plan reveal reveal-delay-1">
                <div className="plan-icon"></div>
                <h3>Starter</h3>
                <div className="plan-users">até 2 usuários</div>
                <div className="plan-price">
                  {isAnnual ? "R$ 103,90" : "R$ 129,90"}
                  <small>/mês</small>
                </div>
                <div className="plan-period">
                  {isAnnual
                    ? "cobrança anual · 20% de desconto"
                    : "cobrança mensal · sem fidelidade"}
                </div>
                <ul className="plan-list">
                  <li>Tudo do Básico</li>
                  <li>NFC-e + Portal do contador</li>
                  <li>Estoque avançado + variantes</li>
                  <li>RH + Ponto + Folha</li>
                  <li>DRE + Crediário</li>
                  <li>1 loja · até 500 produtos</li>
                </ul>
                <Link to="/cadastro" className="btn-outline">
                  Testar grátis
                </Link>
              </div>
              <div className="plan featured reveal reveal-delay-2">
                <div className="plan-pop">Mais escolhido</div>
                <div className="plan-icon"></div>
                <h3>Profissional</h3>
                <div className="plan-users">até 5 usuários</div>
                <div className="plan-price">
                  {isAnnual ? "R$ 199,90" : "R$ 249,90"}
                  <small>/mês</small>
                </div>
                <div className="plan-period">
                  {isAnnual
                    ? "cobrança anual · 20% de desconto"
                    : "cobrança mensal · sem fidelidade"}
                </div>
                <ul className="plan-list">
                  <li>Tudo do Starter</li>
                  <li>CRM completo + Fidelidade</li>
                  <li>WhatsApp + Lu-Bot IA</li>
                  <li>Metas e comissões</li>
                  <li>Automações de marketing</li>
                  <li>Produtos ilimitados</li>
                </ul>
                <Link to="/cadastro" className="btn-pink">
                  Começar agora →
                </Link>
              </div>
              <div className="plan reveal reveal-delay-3">
                <div className="plan-icon"></div>
                <h3>Empresarial</h3>
                <div className="plan-users">usuários ilimitados</div>
                <div className="plan-price">
                  {isAnnual ? "R$ 319,90" : "R$ 399,90"}
                  <small>/mês</small>
                </div>
                <div className="plan-period">
                  {isAnnual
                    ? "cobrança anual · 20% de desconto"
                    : "cobrança mensal · sem fidelidade"}
                </div>
                <ul className="plan-list">
                  <li>Tudo do Profissional</li>
                  <li>Multi-loja</li>
                  <li>Central IA e insights</li>
                  <li>API e webhooks</li>
                  <li>Gerente de conta</li>
                  <li>SLA prioritário</li>
                </ul>
                <a href="#cta-final" className="btn-outline">
                  Falar com um consultor
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Guarantee */}
        <section className="section guarantee">
          <div className="container">
            <div className="reveal">
              <div className="guar-seal">
                <div className="gs-i"></div>
                <div className="gs-d">7 DIAS</div>
                <div className="gs-l">GRÁTIS</div>
              </div>
              <h2 className="s-title">
                Sete dias pra testar sem <em>pressa nenhuma</em>
              </h2>
              <p className="s-sub">
                Você abre a conta, usa o sistema inteiro por sete dias e decide. Não pedimos cartão
                de crédito, não tem letra miúda. Se não fizer sentido pra sua loja, é só não seguir
                — a gente entende.
              </p>
              <ul className="guar-bullets">
                <li>Acesso completo durante os 7 dias</li>
                <li>Sem cartão de crédito para começar</li>
                <li>Cancelamento na hora, sem multa nem ligação</li>
              </ul>
              <Link to="/cadastro" className="btn-pink">
                Quero testar sem risco →
              </Link>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="section" style={{ background: "#fff" }}>
          <div className="container">
            <div className="s-head reveal">
              <span className="s-tag">Perguntas frequentes</span>
              <h2 className="s-title">
                Aquilo que a gente <em>sempre ouve</em>
              </h2>
            </div>
            <div className="faq-list">
              {FAQS.map(([q, a], i) => (
                <div key={i} className={`faq-item reveal visible${faqOpen === i ? " open" : ""}`}>
                  <button
                    type="button"
                    className="faq-q"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setFaqOpen(faqOpen === i ? null : i);
                    }}
                  >
                    {q}
                    <span className="faq-icon">+</span>
                  </button>
                  <div className="faq-a">{a}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Urgency block */}
        <section className="section urg-block">
          <div className="container">
            <div className="reveal">
              <h2>
                A condição de lançamento vale por <em>tempo limitado</em>
              </h2>
              <p style={{ color: "#cfd4dc" }}>
                Depois desse período, os planos voltam ao valor cheio. Se hoje faz sentido pra sua
                loja, aproveita — a gente reserva a condição no seu cadastro.
              </p>
              <div className="urg-cd">
                <div className="cd-box">
                  <div className="cd-num">{urgCd.h}</div>
                  <div className="cd-lbl">Horas</div>
                </div>
                <div className="cd-box">
                  <div className="cd-num">{urgCd.m}</div>
                  <div className="cd-lbl">Minutos</div>
                </div>
                <div className="cd-box">
                  <div className="cd-num">{urgCd.s}</div>
                  <div className="cd-lbl">Segundos</div>
                </div>
              </div>
              <div className="urg-plans">
                <div className="urg-pl">
                  <h4>Básico</h4>
                  <div className="pr">
                    {isAnnual ? "R$ 39,92" : "R$ 49,90"}
                    <small style={{ fontSize: 13, color: "#cfd4dc", fontWeight: 600 }}>/mês</small>
                  </div>
                </div>
                <div className="urg-pl">
                  <h4>Starter</h4>
                  <div className="pr">
                    {isAnnual ? "R$ 103,90" : "R$ 129,90"}
                    <small style={{ fontSize: 13, color: "#cfd4dc", fontWeight: 600 }}>/mês</small>
                  </div>
                </div>
                <div className="urg-pl feat">
                  <h4>Profissional</h4>
                  <div className="pr">
                    {isAnnual ? "R$ 199,90" : "R$ 249,90"}
                    <small style={{ fontSize: 13, color: "#cfd4dc", fontWeight: 600 }}>/mês</small>
                  </div>
                </div>
                <div className="urg-pl">
                  <h4>Empresarial</h4>
                  <div className="pr">
                    {isAnnual ? "R$ 319,90" : "R$ 399,90"}
                    <small style={{ fontSize: 13, color: "#cfd4dc", fontWeight: 600 }}>/mês</small>
                  </div>
                </div>
              </div>

              <Link to="/cadastro" className="btn-hero">
                Garantir a condição agora →
              </Link>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="cta-final" id="cta-final">
          <div className="container reveal">
            <h2>Bora conhecer o Vendy360 na sua loja?</h2>
            <p>
              Deixe seu e-mail. Em menos de dois minutos você abre a conta e já começa a testar —
              sem cartão, sem instalação.
            </p>
            <form
              className="cta-form"
              onSubmit={(e) => {
                e.preventDefault();
                navigate({ to: "/cadastro" });
              }}
            >
              <input type="email" placeholder="Seu melhor e-mail" required />
              <button type="submit">Começar meu teste grátis →</button>
            </form>
            <div className="cta-trust">
              <span>Sem cartão</span>
              <span>·</span>
              <span>7 dias grátis</span>
              <span>·</span>
              <span>Cancele quando quiser</span>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="vfooter">
        <div className="container">
          <div className="footer-grid">
            <div>
              <Logo height={160} className="brightness-0 invert mb-3" />
              <p className="f-desc">
                Um sistema pensado do começo ao fim para simplificar a gestão do seu negócio. Tudo o
                que a sua operação precisa, em um só lugar.
              </p>
              <p className="f-cnpj">CNPJ: 56.190.634/0001-09</p>
            </div>
            <div>
              <h4>Produto</h4>
              <ul>
                <li>
                  <a href="#features">Funcionalidades</a>
                </li>
                <li>
                  <a href="#planos">Planos</a>
                </li>
                <li>
                  <a href="#integracoes">Integrações</a>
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
              <h4>Legal & Suporte</h4>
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
                <li>
                  <a href="mailto:contato@vendy360.com.br">Contato</a>
                </li>
              </ul>
            </div>
          </div>
          <div className="footer-bottom">
            <div>© 2026 Vendy360 Tecnologia Ltda. Todos os direitos reservados.</div>
            <div className="f-badges">
              <span>SSL Seguro</span>
              <span>99,9% uptime</span>
              <span>LGPD</span>
              <span>Dados protegidos</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
