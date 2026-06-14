import React, { useEffect, useState } from "react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { LifeBuoy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SupportChat } from "./SupportChat";

export const HelpFloatingButton: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let userId: string | null = null;

    const refresh = async () => {
      if (!userId) {
        const { data } = await supabase.auth.getUser();
        userId = data.user?.id ?? null;
        if (!userId) return;
      }
      const { data } = await supabase
        .from("support_tickets")
        .select("unread_user")
        .eq("user_id", userId);
      const total = (data ?? []).reduce((s, t: any) => s + (t.unread_user || 0), 0);
      setUnread(total);
    };

    refresh();
    const ch = supabase
      .channel("help-fab-tickets")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "support_tickets" },
        () => refresh(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, []);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          className="fixed bottom-6 right-6 h-14 w-14 rounded-full bg-blue-600 hover:bg-blue-700 shadow-xl shadow-blue-600/30 z-40"
          aria-label="Suporte"
        >
          <LifeBuoy className="w-6 h-6 text-white" />
          {unread > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-black rounded-full px-1.5 py-0.5">
              {unread}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full sm:max-w-3xl p-0 flex flex-col h-screen">
        <div className="p-4 border-b border-slate-100">
          <h2 className="font-black text-lg text-slate-900">Central de Ajuda</h2>
          <p className="text-xs font-semibold text-slate-400">
            Envie sua dúvida ou erro e nossa equipe responde aqui mesmo.
          </p>
        </div>
        <div className="flex-1 min-h-0 p-4">
          <SupportChat role="user" compact />
        </div>
      </SheetContent>
    </Sheet>
  );
};
