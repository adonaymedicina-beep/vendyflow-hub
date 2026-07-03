/**
 * VENDY360-DOC — Completar cadastro
 * src/routes/completar-cadastro.tsx
 *
 * Rota para usuários autenticados que não possuem tenant vinculado
 * (cadastro interrompido na confirmação de e-mail ou 1º login OAuth).
 * Finaliza a criação da loja via RPC create_tenant_for_signup.
 */

import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  IconBuildingStore,
  IconMapPin,
  IconPhone,
  IconId,
  IconCategory,
  IconRocket,
  IconLoader2,
  IconArrowRight,
} from "@tabler/icons-react";
import { supabase } from "@/integrations/supabase/client";
import { traduzirErro } from "@/lib/erros-pt";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/completar-cadastro")({
  beforeLoad: async () => {
    if (typeof window === "undefined") return;
    const { data } = await supabase.auth.getSession();
    const session = data?.session ?? null;
    if (!session) {
      throw redirect({ to: "/login" });
    }
    const { data: members } = await supabase
      .from("tenant_members")
      .select("tenant_id")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: true })
      .limit(1);
    if (members && members.length > 0) {
      throw redirect({ to: "/app" });
    }
  },
  component: CompletarCadastro,
});

const SEG_OPTIONS: Array<{ id: string; label: string }> = [
  { id: "moda", label: "Moda & Roupas" },
  { id: "calcados", label: "Calçados" },
  { id: "cosmeticos", label: "Cosméticos" },
  { id: "acessorios", label: "Acessórios" },
  { id: "infantil", label: "Moda Infantil" },
  { id: "outros", label: "Outros" },
];

const PLAN_OPTIONS: Array<{ id: string; label: string; desc: string }> = [
  { id: "starter", label: "Starter", desc: "Para começar" },
  { id: "profissional", label: "Profissional", desc: "Mais escolhido" },
  { id: "empresarial", label: "Empresarial", desc: "Multi-loja" },
];

function CompletarCadastro() {
  const navigate = useNavigate();
  const [email, setEmail] = useState<string>("");
  const [ufs, setUfs] = useState<{ sigla: string; nome: string }[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [loadingCities, setLoadingCities] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedSegs, setSelectedSegs] = useState<string[]>(["moda"]);
  const [selectedPlan, setSelectedPlan] = useState("profissional");
  const [form, setForm] = useState({
    nomeLoja: "",
    documento: "",
    telefone: "",
    estado: "",
    cidade: "",
  });

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setEmail(data.user?.email ?? "");
    });
  }, []);

  useEffect(() => {
    fetch("https://servicodados.ibge.gov.br/api/v1/localidades/estados?orderBy=nome")
      .then((r) => r.json())
      .then((d) => setUfs(Array.isArray(d) ? d : []))
      .catch(() => setUfs([]));
  }, []);

  useEffect(() => {
    if (!form.estado) return;
    setLoadingCities(true);
    setCities([]);
    fetch(
      `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${form.estado}/municipios?orderBy=nome`,
    )
      .then((r) => r.json())
      .then((d) => setCities(Array.isArray(d) ? d.map((c: any) => c.nome) : []))
      .catch(() => setCities([]))
      .finally(() => setLoadingCities(false));
  }, [form.estado]);

  const upd = (k: keyof typeof form, v: string) =>
    setForm((p) => ({ ...p, [k]: v }));

  const toggleSeg = (id: string) =>
    setSelectedSegs((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nomeLoja.trim()) {
      toast.error("Informe o nome da loja.");
      return;
    }
    if (!form.estado || !form.cidade) {
      toast.error("Selecione estado e cidade.");
      return;
    }
    if (selectedSegs.length === 0) {
      toast.error("Selecione pelo menos um segmento.");
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.rpc("create_tenant_for_signup", {
        _store_name: form.nomeLoja,
        _document: form.documento,
        _plan: selectedPlan,
        _segments: selectedSegs,
        _address: {
          cidade: form.cidade,
          estado: form.estado,
          telefone: form.telefone,
        },
        _email: email,
      });

      if (error) {
        if (error.message?.includes("já possui uma loja vinculada")) {
          navigate({ to: "/app" });
          return;
        }
        throw error;
      }

      const startDate = new Date().toLocaleDateString("pt-BR");
      const endDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString("pt-BR");
      supabase.functions
        .invoke("welcome-email", {
          body: {
            email,
            name: form.nomeLoja,
            planName: selectedPlan,
            startDate,
            endDate,
            accessLink: window.location.origin,
            supportInfo: "suporte@vendy360.com.br",
          },
        })
        .catch((err) => console.error("welcome-email:", err));

      toast.success("Loja criada com sucesso.");
      navigate({ to: "/onboarding" });
    } catch (err) {
      console.error(err);
      toast.error(traduzirErro(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-10"
      style={{ background: "#EEEDFE" }}
    >
      <div className="w-full max-w-xl">
        <div className="flex justify-center mb-6">
          <Logo height={48} />
        </div>

        <div
          className="rounded-2xl bg-white border"
          style={{ borderColor: "#E4E1FA" }}
        >
          <div className="p-6 sm:p-8 border-b" style={{ borderColor: "#F0EEFB" }}>
            <h1
              className="text-xl sm:text-2xl font-semibold"
              style={{ color: "#3C3489" }}
            >
              Finalize o cadastro da sua loja
            </h1>
            <p className="text-sm mt-2" style={{ color: "#6B6699" }}>
              Falta apenas esta etapa para liberar seus 7 dias de teste gratuito
              no Vendy360.
            </p>
          </div>

          <form onSubmit={submit} className="p-6 sm:p-8 space-y-5">
            <Field
              icon={<IconBuildingStore size={16} stroke={1.75} color="#4F3EF5" />}
              label="Nome da loja"
              required
            >
              <input
                className="input"
                placeholder="Ex: Boutique Elegance"
                value={form.nomeLoja}
                onChange={(e) => upd("nomeLoja", e.target.value)}
              />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field
                icon={<IconId size={16} stroke={1.75} color="#4F3EF5" />}
                label="CNPJ ou CPF"
              >
                <input
                  className="input"
                  placeholder="Opcional"
                  value={form.documento}
                  onChange={(e) => upd("documento", e.target.value)}
                />
              </Field>
              <Field
                icon={<IconPhone size={16} stroke={1.75} color="#4F3EF5" />}
                label="Telefone / WhatsApp"
              >
                <input
                  className="input"
                  placeholder="Opcional"
                  value={form.telefone}
                  onChange={(e) => upd("telefone", e.target.value)}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field
                icon={<IconMapPin size={16} stroke={1.75} color="#4F3EF5" />}
                label="Estado"
                required
              >
                <select
                  className="input bg-white"
                  value={form.estado}
                  onChange={(e) => {
                    upd("estado", e.target.value);
                    upd("cidade", "");
                  }}
                >
                  <option value="">Selecione</option>
                  {ufs.map((uf) => (
                    <option key={uf.sigla} value={uf.sigla}>
                      {uf.nome} ({uf.sigla})
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                icon={<IconMapPin size={16} stroke={1.75} color="#4F3EF5" />}
                label="Cidade"
                required
              >
                <select
                  className="input bg-white disabled:opacity-60"
                  value={form.cidade}
                  onChange={(e) => upd("cidade", e.target.value)}
                  disabled={!form.estado || loadingCities}
                >
                  <option value="">
                    {loadingCities ? "Carregando..." : "Selecione"}
                  </option>
                  {cities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <Field
              icon={<IconCategory size={16} stroke={1.75} color="#4F3EF5" />}
              label="Segmentos de atuação"
              required
            >
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-1">
                {SEG_OPTIONS.map((s) => {
                  const active = selectedSegs.includes(s.id);
                  return (
                    <button
                      type="button"
                      key={s.id}
                      onClick={() => toggleSeg(s.id)}
                      className="text-xs font-semibold rounded-lg border px-3 py-2 transition-colors"
                      style={{
                        borderColor: active ? "#4F3EF5" : "#E4E1FA",
                        background: active ? "#EEEDFE" : "#FFFFFF",
                        color: active ? "#3C3489" : "#6B6699",
                      }}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </Field>

            <Field
              icon={<IconRocket size={16} stroke={1.75} color="#4F3EF5" />}
              label="Plano de interesse"
              required
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-1">
                {PLAN_OPTIONS.map((p) => {
                  const active = selectedPlan === p.id;
                  return (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => setSelectedPlan(p.id)}
                      className="text-left rounded-lg border px-3 py-2 transition-colors"
                      style={{
                        borderColor: active ? "#4F3EF5" : "#E4E1FA",
                        background: active ? "#EEEDFE" : "#FFFFFF",
                      }}
                    >
                      <div
                        className="text-sm font-semibold"
                        style={{ color: "#3C3489" }}
                      >
                        {p.label}
                      </div>
                      <div className="text-xs" style={{ color: "#6B6699" }}>
                        {p.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs mt-2" style={{ color: "#6B6699" }}>
                Todos começam com 7 dias grátis. A escolha do plano é apenas
                registro de intenção.
              </p>
            </Field>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-lg py-3 text-sm font-semibold text-white transition-opacity disabled:opacity-60"
              style={{ background: "#4F3EF5" }}
            >
              {loading ? (
                <IconLoader2 size={16} stroke={1.75} className="animate-spin" />
              ) : (
                <>
                  Ativar meus 7 dias grátis
                  <IconArrowRight size={16} stroke={1.75} />
                </>
              )}
            </button>

            <p
              className="text-xs text-center"
              style={{ color: "#0F6E56" }}
            >
              Sem cartão de crédito. Cancele quando quiser.
            </p>
          </form>
        </div>
      </div>

      <style>{`
        .input {
          width: 100%;
          font-size: 14px;
          font-weight: 500;
          color: #3C3489;
          background: #FFFFFF;
          border: 1px solid #E4E1FA;
          border-radius: 10px;
          padding: 12px 14px;
          outline: none;
          transition: border-color .15s;
        }
        .input:focus { border-color: #4F3EF5; }
      `}</style>
    </div>
  );
}

function Field({
  icon,
  label,
  required,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label
        className="flex items-center gap-1.5 text-xs font-semibold"
        style={{ color: "#3C3489" }}
      >
        {icon}
        {label}
        {required && <span style={{ color: "#4F3EF5" }}>*</span>}
      </label>
      {children}
    </div>
  );
}
