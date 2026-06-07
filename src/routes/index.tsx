import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Shield, Zap, MessageSquare, BarChart3, Users, HelpCircle, ArrowRight, Star } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  const [annual, setAnnual] = useState(false);

  return (
    <div className="min-h-screen bg-white font-['Plus_Jakarta_Sans',sans-serif] text-[#101828]">
      {/* 4.1 Urgency Bar */}
      <div className="bg-gradient-to-r from-[#FF2D8D] via-[#FF6B35] to-[#FF2D8D] py-3 text-center text-white text-sm font-black animate-[gradientShift_4s_infinite]">
        🔥 OPORTUNIDADE: Desconto de Lançamento — Acaba em 23:59:59
      </div>
      
      {/* 4.2 Navbar */}
      <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#F2F4F7] h-[72px] flex items-center justify-between px-6">
        <div className="text-2xl font-black">Vendy<span className="text-[#FF2D8D]">360</span></div>
        <div className="hidden md:flex gap-8 text-sm font-bold text-[#667085]">
          <a href="#features" className="hover:text-[#FF2D8D]">Funcionalidades</a>
          <a href="#planos" className="hover:text-[#FF2D8D]">Planos</a>
        </div>
        <div className="flex gap-4">
          <Link to="/" className="text-sm font-bold border border-[#F2F4F7] px-5 py-2.5 rounded-[8px]">Entrar</Link>
          <Link to="/" className="bg-[#FF2D8D] text-white px-5 py-2.5 rounded-[8px] text-sm font-bold shadow-lg shadow-pink-200">Teste grátis →</Link>
        </div>
      </nav>

      {/* 4.3 Hero */}
      <section className="container mx-auto px-6 py-24 grid md:grid-cols-2 gap-16 items-center">
        <div>
          <div className="inline-block bg-[#FFF0F7] text-[#FF2D8D] px-4 py-1 rounded-full text-xs font-black uppercase mb-6 border border-[#FF2D8D]">🚀 Novidade 2024</div>
          <h1 className="text-6xl font-black leading-[1.1] mb-6">O Sistema Completo que sua Loja de Moda Precisa para <em className="text-[#FF2D8D] not-italic">Vender Mais</em></h1>
          <p className="text-lg text-[#667085] mb-8">Gestão inteligente de PDV, estoque, clientes, financeiro e IA — tudo em um só lugar. Simples, rápido e feito para lojas de moda.</p>
          <div className="flex gap-4">
            <Link to="/" className="bg-[#FF2D8D] text-white px-8 py-4 rounded-[12px] font-black shadow-xl shadow-pink-200">Começar teste grátis de 7 dias →</Link>
          </div>
        </div>
        <div className="bg-[#FFF0F7] h-[400px] rounded-[20px] flex items-center justify-center border border-[#FF2D8D]/20">
          📱 [Preview do Sistema Vendy360]
        </div>
      </section>

      {/* 4.7 Features */}
      <section id="features" className="py-24 bg-[#FAFAFA]">
        <div className="container mx-auto px-6 text-center">
          <h2 className="text-5xl font-black mb-16">Tudo que sua loja precisa em <em className="text-[#FF2D8D] not-italic">um só lugar</em></h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: <Zap/>, t: "PDV Inteligente", d: "Venda rápido com leitor e múltiplos pagamentos." },
              { icon: <BarChart3/>, t: "Estoque em Tempo Real", d: "Controle entradas, saídas e rupturas." },
              { icon: <Users/>, t: "CRM & Fidelidade", d: "Cashback e campanhas automáticas." },
              { icon: <Shield/>, t: "Financeiro Completo", d: "Fluxo de caixa e DRE simplificado." },
              { icon: <MessageSquare/>, t: "IA no WhatsApp", d: "Venda automatizada com Lu-Bot." },
              { icon: <Star/>, t: "Relatórios BI", d: "Decisões baseadas em dados." }
            ].map((f, i) => (
              <div key={i} className="bg-white p-8 rounded-[20px] border border-[#F2F4F7] hover:border-[#FF2D8D] transition-all hover:-translate-y-2">
                <div className="text-[#FF2D8D] mb-4">{f.icon}</div>
                <h3 className="font-black text-xl mb-2">{f.t}</h3>
                <p className="text-[#667085] text-sm">{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4.12 Plans */}
      <section id="planos" className="py-24">
        <div className="container mx-auto px-6 text-center">
          <h2 className="text-5xl font-black mb-16">Escolha o plano ideal para <em className="text-[#FF2D8D] not-italic">sua loja</em></h2>
          <div className="grid md:grid-cols-3 gap-0">
            {['Starter', 'Profissional', 'Empresarial'].map((p, i) => (
              <div key={i} className={`p-10 border ${i === 1 ? 'border-[#FF2D8D] shadow-2xl scale-105 z-10 bg-white' : 'border-[#F2F4F7] bg-[#FAFAFA]'}`}>
                <h3 className="font-black text-2xl mb-4">{p}</h3>
                <div className="text-4xl font-black mb-8">R$ {i === 0 ? '129' : i === 1 ? '249' : '399'},90</div>
                <ul className="space-y-4 mb-8">
                  <li className="flex gap-2">✅ PDV Completo</li>
                  <li className="flex gap-2">✅ Estoque</li>
                  <li className="flex gap-2">✅ Financeiro</li>
                </ul>
                <Link to="/" className="block py-3 rounded border font-black">Escolher</Link>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
