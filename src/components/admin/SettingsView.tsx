/**
 * VENDY360-DOC — View do Painel Admin — SettingsView
 * Arquivo: src/components/admin/SettingsView.tsx
 *
 * Visão do super admin (acessível apenas via /admin).
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Settings as SettingsIcon, Save, Database, Lock, Smartphone } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export function SettingsView() {
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    const { data, error } = await supabase.from("platform_settings").select("*").single();

    if (error) console.error(error);
    else setSettings(data);
    setLoading(false);
  };

  const handleSave = async () => {
    const { error } = await supabase
      .from("platform_settings")
      .update(settings)
      .eq("id", settings.id);

    if (error) toast.error("Erro ao salvar configurações");
    else toast.success("Configurações salvas com sucesso");
  };

  if (loading)
    return (
      <div className="p-8 animate-pulse text-slate-400 font-black uppercase text-xs">
        Carregando configurações...
      </div>
    );

  return (
    <div className="max-w-4xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
        <CardHeader className="px-0 pt-0 mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center text-white">
              <SettingsIcon className="w-5 h-5" />
            </div>
            <CardTitle className="text-xl font-black text-slate-900">
              Configurações da Plataforma
            </CardTitle>
          </div>
          <CardDescription className="font-bold">
            Parâmetros globais do sistema Vendy360
          </CardDescription>
        </CardHeader>

        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-1">
                Limite de Tenants (Slots)
              </label>
              <div className="relative">
                <Database className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  type="number"
                  value={settings?.max_tenants || 60}
                  onChange={(e) =>
                    setSettings({ ...settings, max_tenants: parseInt(e.target.value) })
                  }
                  className="h-12 pl-12 bg-slate-50 border-none font-bold rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-1">
                WhatsApp de Suporte
              </label>
              <div className="relative">
                <Smartphone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  value={settings?.support_whatsapp || ""}
                  onChange={(e) => setSettings({ ...settings, support_whatsapp: e.target.value })}
                  className="h-12 pl-12 bg-slate-50 border-none font-bold rounded-xl"
                  placeholder="55..."
                />
              </div>
            </div>
          </div>

          <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
            <div>
              <p className="font-black text-slate-900">Modo de Manutenção</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                Bloqueia o acesso de todos os lojistas
              </p>
            </div>
            <Switch
              checked={settings?.maintenance_mode}
              onCheckedChange={(val) => setSettings({ ...settings, maintenance_mode: val })}
              className="data-[state=checked]:bg-red-500"
            />
          </div>

          <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
            <div>
              <p className="font-black text-slate-900">Novos Cadastros</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                Habilita/Desabilita a página de signup pública
              </p>
            </div>
            <Switch
              checked={settings?.signup_enabled}
              onCheckedChange={(val) => setSettings({ ...settings, signup_enabled: val })}
              className="data-[state=checked]:bg-slate-900"
            />
          </div>

          <Button
            className="w-full h-14 bg-slate-900 hover:bg-slate-800 text-white font-black text-sm uppercase tracking-widest gap-2 rounded-2xl shadow-xl shadow-slate-200 transition-all active:scale-[0.98]"
            onClick={handleSave}
          >
            <Save className="w-4 h-4" />
            Salvar Alterações Globais
          </Button>
        </div>
      </Card>
    </div>
  );
}
