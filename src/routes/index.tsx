import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ArrowRight, Shield, Zap, MessageSquare, BarChart3, Users, Star, Smartphone, HelpCircle } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Vendy360 — Sistema de Gestão Inteligente para Lojistas" },
      {
        name: "description",
        content: "PDV, estoque, CRM, financeiro e IA no WhatsApp. O sistema completo para lojistas que querem crescer com tecnologia de ponta.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const [annual, setAnnual] = useState(false);

  return (
    <div className="min-h-screen bg-[#FFF0F7] font-['Plus_Jakarta_Sans',sans-serif] text-[#101828]">
      {/* Urgency Bar */}
      <div className="bg-gradient-to-r from-[#FF2D8D] to-[#FF8E53] py-2 px-4 text-center text-white text-sm font-bold animate-pulse">
        OFERTA DE LANÇAMENTO: 50% DE DESCONTO NAS 3 PRIMEIRAS MENSALIDADES · ACABA EM 23:59:59
      </div>

      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-pink-100 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-[#FF2D8D] rounded-lg flex items-center justify-center text-white font-bold">V</div>
          <span className="text-xl font-extrabold tracking-tight text-[#0D1B3E]">Vendy<span className="text-[#FF2D8D]">360</span></span>
        </div>
        
        <div className="hidden md:flex items-center gap-8 text-sm font-semibold text-[#101828]/70">
          <a href="#features" className="hover:text-[#FF2D8D] transition-colors">Funcionalidades</a>
          <a href="#tour" className="hover:text-[#FF2D8D] transition-colors">Tour</a>
          <a href="#planos" className="hover:text-[#FF2D8D] transition-colors">Planos</a>
          <a href="#faq" className="hover:text-[#FF2D8D] transition-colors">FAQ</a>
        </div>

        <div className="flex items-center gap-4">
          <Link to="/" className="text-sm font-bold hover:text-[#FF2D8D] transition-colors">Entrar</Link>
          <Link to="/" className="bg-[#FF2D8D] text-white px-5 py-2.5 rounded-[10px] text-sm font-bold hover:shadow-lg hover:shadow-pink-200 transition-all">
            Testar Grátis
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="px-6 pt-20 pb-32 max-w-7xl mx-auto text-center relative">
        <div className="inline-flex items-center gap-2 bg-pink-100 border border-pink-200 px-3 py-1 rounded-full text-[#FF2D8D] text-xs font-bold mb-8 uppercase tracking-wider">
          <Zap className="w-3 h-3 fill-current" /> O único com IA integrada ao WhatsApp
        </div>
        
        <h1 className="text-5xl md:text-7xl font-[900] text-[#0D1B3E] leading-[1.1] mb-8 max-w-4xl mx-auto">
          Gerencie sua loja de forma <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF2D8D] to-[#FF8E53]">inteligente</span>
        </h1>
        
        <p className="text-xl text-[#101828]/60 max-w-2xl mx-auto mb-10 leading-relaxed">
          PDV, estoque, CRM, financeiro e IA no WhatsApp. O sistema completo para lojistas que querem crescer com tecnologia de ponta.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Link to="/" className="w-full sm:w-auto bg-[#FF2D8D] text-white px-8 py-4 rounded-[12px] text-lg font-bold hover:scale-105 transition-transform shadow-xl shadow-pink-200">
            Começar 7 dias grátis
          </Link>
          <a href="#tour" className="w-full sm:w-auto bg-white text-[#0D1B3E] border-2 border-pink-100 px-8 py-4 rounded-[12px] text-lg font-bold hover:bg-pink-50 transition-colors">
            Ver demonstração
          </a>
        </div>

        {/* Hero Visual Elements */}
        <div className="mt-20 relative bg-white rounded-[24px] shadow-2xl border border-pink-100 overflow-hidden aspect-video max-w-5xl mx-auto group">
           <div className="absolute inset-0 bg-gradient-to-br from-pink-500/5 to-transparent"></div>
           <div className="p-8 h-full flex items-center justify-center text-pink-200">
             <BarChart3 className="w-48 h-48 opacity-20" />
           </div>
           {/* Floating Badges */}
           <div className="absolute top-10 right-10 bg-white p-4 rounded-xl shadow-lg border border-pink-50 flex items-center gap-3 animate-bounce">
              <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center text-green-600">
                <Zap className="w-5 h-5 fill-current" />
              </div>
              <div className="text-left">
                <div className="text-[10px] font-bold text-gray-400 uppercase">Venda realizada</div>
                <div className="text-sm font-extrabold">+ R$ 1.250,00</div>
              </div>
           </div>
        </div>
      </section>

      {/* Social Proof */}
      <section className="bg-[#0D1B3E] py-16 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { label: "Lojistas Ativos", value: "2.500+" },
            { label: "Vendas Processadas", value: "R$ 50M+" },
            { label: "Avaliação App Store", value: "4.9/5" },
            { label: "Satisfação (NPS)", value: "98%" },
          ].map((stat, i) => (
            <div key={i} className="text-center">
              <div className="text-3xl md:text-4xl font-black text-[#FF2D8D] mb-1">{stat.value}</div>
              <div className="text-sm font-bold text-white/60 uppercase tracking-widest">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-32 px-6 max-w-7xl mx-auto">
        <div className="text-center mb-20">
          <h2 className="text-4xl md:text-5xl font-black text-[#0D1B3E] mb-6">Tudo o que você precisa em <span className="text-[#FF2D8D]">um só lugar</span></h2>
          <p className="text-[#101828]/60 max-w-2xl mx-auto text-lg">Substitua 5 ferramentas diferentes por uma solução 360 integrada.</p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {[
            { icon: <Smartphone />, title: "PDV Ultra Rápido", desc: "Venda no balcão ou pelo celular em segundos com emissão de nota fiscal." },
            { icon: <Zap />, title: "IA no WhatsApp", desc: "A Lu-Bot vende por você: consulta estoque e fecha pedidos no WhatsApp 24h." },
            { icon: <BarChart3 />, title: "Estoque Inteligente", desc: "Controle absoluto com alertas de reposição e análise de giro automático." },
            { icon: <Users />, title: "CRM & Fidelidade", desc: "Conheça seus clientes e crie campanhas automáticas de recompra." },
            { icon: <Shield />, title: "Financeiro Completo", desc: "Fluxo de caixa, DRE, contas a pagar/receber e conciliação bancária." },
            { icon: <MessageSquare />, title: "Malinha (Atendimento)", desc: "Gestão completa de envios de peças para clientes provarem em casa." },
          ].map((feature, i) => (
            <div key={i} className="bg-white p-8 rounded-[24px] border border-pink-100 hover:border-[#FF2D8D] transition-all group">
              <div className="w-12 h-12 bg-pink-50 rounded-xl flex items-center justify-center text-[#FF2D8D] mb-6 group-hover:bg-[#FF2D8D] group-hover:text-white transition-colors">
                {feature.icon}
              </div>
              <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
              <p className="text-[#101828]/60 text-sm leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing Section */}
      <section id="planos" className="py-32 px-6 bg-white">
        <div className="max-w-7xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-black text-[#0D1B3E] mb-12">O investimento certo para <span className="text-[#FF2D8D]">cada fase</span></h2>
          
          <div className="flex items-center justify-center gap-4 mb-16">
            <span className={`text-sm font-bold ${!annual ? 'text-[#FF2D8D]' : 'text-gray-400'}`}>Mensal</span>
            <button 
              onClick={() => setAnnual(!annual)}
              className="w-14 h-8 bg-pink-100 rounded-full p-1 relative transition-colors"
            >
              <div className={`w-6 h-6 bg-[#FF2D8D] rounded-full shadow-md transition-transform ${annual ? 'translate-x-6' : 'translate-x-0'}`}></div>
            </button>
            <span className={`text-sm font-bold ${annual ? 'text-[#FF2D8D]' : 'text-gray-400'}`}>Anual <span className="bg-green-100 text-green-600 px-2 py-0.5 rounded-full text-[10px]">Economize 15%</span></span>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              { 
                name: "Starter", 
                price: annual ? "109" : "129", 
                desc: "Para quem está começando.",
                features: ["PDV Básico", "Estoque Simplificado", "1 Usuário", "CRM Essencial"] 
              },
              { 
                name: "Profissional", 
                price: annual ? "159" : "189", 
                desc: "O favorito dos lojistas.",
                featured: true,
                features: ["Tudo no Starter", "IA Lu-Bot Vendas", "Fidelidade & Campanhas", "5 Usuários", "Relatórios Avançados"] 
              },
              { 
                name: "Empresarial", 
                price: annual ? "249" : "297", 
                desc: "Para grandes operações.",
                features: ["Tudo no Profissional", "Multi-loja (Enterprise)", "IA Central Completa", "Usuários Ilimitados", "Suporte VIP"] 
              },
            ].map((plan, i) => (
              <div key={i} className={`p-10 rounded-[32px] border transition-all ${plan.featured ? 'border-[#FF2D8D] shadow-2xl shadow-pink-100 relative bg-white scale-105 z-10' : 'border-gray-100 bg-gray-50'}`}>
                {plan.featured && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-[#FF2D8D] text-white text-[10px] font-black uppercase px-4 py-1.5 rounded-full">Mais popular</div>
                )}
                <div className="text-xl font-black mb-2">{plan.name}</div>
                <div className="text-sm text-gray-500 mb-6">{plan.desc}</div>
                <div className="flex items-end justify-center gap-1 mb-8">
                  <span className="text-lg font-bold mb-2">R$</span>
                  <span className="text-5xl font-black">{plan.price}</span>
                  <span className="text-gray-400 font-bold">/mês</span>
                </div>
                <ul className="text-left space-y-4 mb-10">
                  {plan.features.map((f, j) => (
                    <li key={j} className="flex items-center gap-3 text-sm font-semibold">
                      <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center text-green-600">
                        <Check className="w-3 h-3" />
                      </div>
                      {f}
                    </li>
                  ))}
                </ul>
                <Link to="/" className={`block w-full py-4 rounded-[16px] font-bold transition-all ${plan.featured ? 'bg-[#FF2D8D] text-white hover:bg-[#D9156B]' : 'bg-white border-2 border-gray-200 text-[#0D1B3E] hover:bg-gray-50'}`}>
                  Começar Grátis
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-32 px-6 max-w-3xl mx-auto">
        <h2 className="text-3xl md:text-4xl font-black text-center mb-16">Perguntas <span className="text-[#FF2D8D]">Frequentes</span></h2>
        <div className="space-y-6">
          {[
            { q: "Preciso pagar para testar?", a: "Não! Você tem 7 dias de acesso total e gratuito para testar todas as funcionalidades do plano escolhido." },
            { q: "A Lu-Bot funciona mesmo sozinha?", a: "Sim! A nossa IA é treinada com os dados do seu estoque e atende seus clientes no WhatsApp, tira dúvidas e até fecha o pedido." },
            { q: "Posso cancelar quando quiser?", a: "Sim, não existe fidelidade. Se não estiver satisfeito, pode cancelar a qualquer momento direto pelo painel." },
          ].map((item, i) => (
            <div key={i} className="bg-white border border-pink-50 p-6 rounded-[20px] hover:border-pink-200 transition-colors">
              <h4 className="font-bold mb-2 flex items-center gap-3">
                <HelpCircle className="w-5 h-5 text-[#FF2D8D]" /> {item.q}
              </h4>
              <p className="text-sm text-gray-500 leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0D1B3E] text-white py-20 px-6">
        <div className="max-w-7xl mx-auto grid md:grid-cols-4 gap-12">
          <div className="col-span-2">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-8 h-8 bg-[#FF2D8D] rounded-lg flex items-center justify-center text-white font-bold">V</div>
              <span className="text-2xl font-black">Vendy<span className="text-[#FF2D8D]">360</span></span>
            </div>
            <p className="text-white/50 max-w-sm mb-8 leading-relaxed font-medium">
              A revolução na gestão de lojas físicas e digitais. Tecnologia brasileira feita por quem entende de varejo.
            </p>
          </div>
          
          <div>
            <h5 className="font-bold mb-6 text-pink-400 uppercase tracking-widest text-xs">Empresa</h5>
            <ul className="space-y-4 text-sm font-semibold text-white/70">
              <li><a href="#" className="hover:text-white transition-colors">Sobre nós</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Carreiras</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Blog</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Contato</a></li>
            </ul>
          </div>

          <div>
            <h5 className="font-bold mb-6 text-pink-400 uppercase tracking-widest text-xs">Legal</h5>
            <ul className="space-y-4 text-sm font-semibold text-white/70">
              <li><a href="#" className="hover:text-white transition-colors">Termos de Uso</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Privacidade</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Contrato</a></li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto mt-20 pt-8 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-4 text-xs font-bold text-white/30 uppercase tracking-widest">
          <div>© 2026 Vendy360 Soluções Digitais Ltda.</div>
          <div className="flex gap-8">
            <Shield className="w-5 h-5 opacity-50" />
            <Shield className="w-5 h-5 opacity-50" />
            <Shield className="w-5 h-5 opacity-50" />
          </div>
        </div>
      </footer>
    </div>
  );
}
