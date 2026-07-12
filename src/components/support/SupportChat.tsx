/**
 * VENDY360-DOC — Chat de Suporte
 * Arquivo: src/components/support/SupportChat.tsx
 *
 * Conversa interna entre tenant e suporte da plataforma.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import React, { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Paperclip, Send, Plus, ArrowLeft, LifeBuoy, X, Loader2, Download } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type Ticket = {
  id: string;
  user_id: string;
  subject: string;
  status: "open" | "answered" | "waiting_user" | "closed";
  priority: string;
  last_message_at: string;
  unread_admin: number;
  unread_user: number;
  created_at: string;
};

type Message = {
  id: string;
  ticket_id: string;
  sender_id: string;
  sender_role: "user" | "admin";
  body: string;
  attachments: { name: string; path: string; type?: string }[];
  created_at: string;
};

interface Props {
  /** "user" = lojista vendo seus tickets, "admin" = platform admin */
  role: "user" | "admin";
  /** Esconde o título quando embed em drawer compacto */
  compact?: boolean;
}

const statusLabel: Record<string, string> = {
  open: "Aberto",
  answered: "Respondido",
  waiting_user: "Aguardando você",
  closed: "Fechado",
};
const statusColor: Record<string, string> = {
  open: "bg-amber-100 text-amber-700",
  answered: "bg-blue-100 text-blue-700",
  waiting_user: "bg-purple-100 text-purple-700",
  closed: "bg-slate-100 text-slate-600",
};

export const SupportChat: React.FC<Props> = ({ role, compact }) => {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [newSubject, setNewSubject] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [me, setMe] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setMe(data.user?.id ?? null));
  }, []);

  // Load tickets
  const loadTickets = async () => {
    let q = supabase
      .from("support_tickets")
      .select("*")
      .order("last_message_at", { ascending: false })
      .limit(100);
    if (role === "user" && me) q = q.eq("user_id", me);
    const { data, error } = await q;
    if (error) {
      console.error(error);
      return;
    }
    setTickets((data ?? []) as Ticket[]);
    if (!activeId && data && data.length > 0) setActiveId(data[0].id);
  };

  useEffect(() => {
    if (role === "user" && !me) return;
    loadTickets();
    // realtime: tickets
    const ch = supabase
      .channel(`support-tickets-${role}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "support_tickets" }, () =>
        loadTickets(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me, role]);

  // Load messages for active ticket + realtime
  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      return;
    }
    setLoadingMsgs(true);
    supabase
      .from("support_messages")
      .select("*")
      .eq("ticket_id", activeId)
      .order("created_at", { ascending: true })
      .then(({ data }) => {
        setMessages((data ?? []) as Message[]);
        setLoadingMsgs(false);
      });

    // Reset unread counter for this side
    const resetField = role === "admin" ? { unread_admin: 0 } : { unread_user: 0 };
    supabase
      .from("support_tickets")
      .update(resetField)
      .eq("id", activeId)
      .then(() => {});

    const ch = supabase
      .channel(`support-msg-${activeId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "support_messages",
          filter: `ticket_id=eq.${activeId}`,
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as Message]);
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [activeId, role]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const createTicket = async () => {
    if (!newSubject.trim() || !me) return;
    const { data, error } = await supabase
      .from("support_tickets")
      .insert({ user_id: me, subject: newSubject.trim() })
      .select()
      .single();
    if (error) {
      toast.error("Erro ao criar chamado");
      return;
    }
    setNewSubject("");
    setShowNew(false);
    setActiveId(data.id);
    loadTickets();
  };

  const uploadAttachments = async (ticketId: string) => {
    if (files.length === 0) return [];
    const out: Message["attachments"] = [];
    for (const f of files) {
      const path = `${ticketId}/${Date.now()}-${f.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const { error } = await supabase.storage.from("support-attachments").upload(path, f);
      if (error) {
        toast.error(`Falha no upload: ${f.name}`);
        continue;
      }
      out.push({ name: f.name, path, type: f.type });
    }
    return out;
  };

  const sendMessage = async () => {
    if (!activeId || !me || (!body.trim() && files.length === 0)) return;
    setSending(true);
    try {
      const attachments = await uploadAttachments(activeId);
      const { error } = await supabase.from("support_messages").insert({
        ticket_id: activeId,
        sender_id: me,
        sender_role: role,
        body: body.trim() || "(anexo)",
        attachments,
      });
      if (error) throw error;
      setBody("");
      setFiles([]);
    } catch (e: any) {
      toast.error(e.message || "Erro ao enviar");
    } finally {
      setSending(false);
    }
  };

  const closeTicket = async () => {
    if (!activeId) return;
    const { error } = await supabase
      .from("support_tickets")
      .update({ status: "closed" })
      .eq("id", activeId);
    if (error) {
      toast.error(error.message || "Erro ao fechar chamado");
      return;
    }
    loadTickets();
  };

  const downloadAttachment = async (path: string, name: string) => {
    const { data, error } = await supabase.storage
      .from("support-attachments")
      .createSignedUrl(path, 60);
    if (error || !data) {
      toast.error("Não foi possível abrir anexo");
      return;
    }
    window.open(data.signedUrl, "_blank");
  };

  const active = tickets.find((t) => t.id === activeId);

  return (
    <div className="flex h-full min-h-0 bg-white rounded-2xl border border-slate-100 overflow-hidden">
      {/* SIDEBAR DE TICKETS */}
      <aside
        className={cn("w-72 border-r border-slate-100 flex flex-col min-h-0", compact && "w-60")}
      >
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LifeBuoy className="w-4 h-4 text-blue-600" />
            <p className="font-black text-sm text-slate-900">
              {role === "admin" ? "Suporte" : "Meus chamados"}
            </p>
          </div>
          {role === "user" && (
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              onClick={() => setShowNew((s) => !s)}
            >
              {showNew ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            </Button>
          )}
        </div>

        {showNew && role === "user" && (
          <div className="p-3 border-b border-slate-100 space-y-2 bg-slate-50">
            <Input
              autoFocus
              placeholder="Resumo do problema..."
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && createTicket()}
              className="h-9 text-sm"
            />
            <Button
              onClick={createTicket}
              className="w-full h-9 text-xs font-black bg-blue-600 hover:bg-blue-700"
            >
              Abrir chamado
            </Button>
          </div>
        )}

        <ScrollArea className="flex-1">
          {tickets.length === 0 && (
            <div className="p-6 text-center text-xs text-slate-400 font-semibold">
              {role === "admin" ? "Nenhum chamado ainda." : "Você ainda não abriu chamados."}
            </div>
          )}
          {tickets.map((t) => {
            const unread = role === "admin" ? t.unread_admin : t.unread_user;
            return (
              <button
                key={t.id}
                onClick={() => setActiveId(t.id)}
                className={cn(
                  "w-full text-left p-3 border-b border-slate-50 hover:bg-slate-50 transition-colors",
                  activeId === t.id && "bg-blue-50",
                )}
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <p className="font-black text-xs text-slate-900 line-clamp-1 flex-1">
                    {t.subject}
                  </p>
                  {unread > 0 && (
                    <span className="bg-red-500 text-white text-[9px] font-black rounded-full px-1.5 py-0.5 shrink-0">
                      {unread}
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <Badge
                    className={cn(
                      "text-[9px] font-black border-none rounded",
                      statusColor[t.status],
                    )}
                  >
                    {statusLabel[t.status]}
                  </Badge>
                  <span className="text-[10px] font-semibold text-slate-400">
                    {new Date(t.last_message_at).toLocaleDateString("pt-BR")}
                  </span>
                </div>
              </button>
            );
          })}
        </ScrollArea>
      </aside>

      {/* CHAT */}
      <section className="flex-1 flex flex-col min-h-0">
        {!active ? (
          <div className="flex-1 flex items-center justify-center text-slate-400 text-sm font-semibold p-8 text-center">
            {role === "user"
              ? "Abra um chamado clicando no + ao lado para começar."
              : "Selecione um chamado para visualizar."}
          </div>
        ) : (
          <>
            <header className="px-5 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-black text-sm text-slate-900 truncate">{active.subject}</p>
                <p className="text-[10px] font-bold text-slate-400">
                  #{active.id.slice(0, 8)} • {statusLabel[active.status]}
                </p>
              </div>
              {active.status !== "closed" && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={closeTicket}
                  className="text-xs font-black text-slate-400"
                >
                  Fechar
                </Button>
              )}
            </header>

            <ScrollArea className="flex-1 p-5" ref={scrollRef as any}>
              {loadingMsgs && <Loader2 className="w-4 h-4 animate-spin text-slate-400 mx-auto" />}
              <div className="space-y-3">
                {messages.map((m) => {
                  const mine = m.sender_role === role;
                  return (
                    <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                      <div
                        className={cn(
                          "max-w-[80%] rounded-2xl px-4 py-2 text-sm",
                          mine ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-900",
                        )}
                      >
                        <p className="whitespace-pre-wrap break-words">{m.body}</p>
                        {m.attachments?.length > 0 && (
                          <div className="mt-2 space-y-1">
                            {m.attachments.map((a, i) => (
                              <button
                                key={i}
                                onClick={() => downloadAttachment(a.path, a.name)}
                                className={cn(
                                  "flex items-center gap-1 text-[10px] font-black uppercase underline",
                                  mine ? "text-blue-100" : "text-blue-600",
                                )}
                              >
                                <Download className="w-3 h-3" />
                                {a.name}
                              </button>
                            ))}
                          </div>
                        )}
                        <p
                          className={cn(
                            "text-[9px] font-bold mt-1",
                            mine ? "text-blue-100" : "text-slate-400",
                          )}
                        >
                          {new Date(m.created_at).toLocaleString("pt-BR")}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>

            {active.status !== "closed" && (
              <div className="p-3 border-t border-slate-100 space-y-2">
                {files.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {files.map((f, i) => (
                      <Badge
                        key={i}
                        className="bg-slate-100 text-slate-700 border-none text-[10px] font-bold"
                      >
                        {f.name}
                        <button
                          onClick={() => setFiles(files.filter((_, j) => j !== i))}
                          className="ml-1"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
                <div className="flex items-end gap-2">
                  <label className="cursor-pointer p-2 rounded-lg hover:bg-slate-100">
                    <Paperclip className="w-4 h-4 text-slate-500" />
                    <input
                      type="file"
                      multiple
                      hidden
                      onChange={(e) => setFiles([...files, ...Array.from(e.target.files ?? [])])}
                    />
                  </label>
                  <Textarea
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        sendMessage();
                      }
                    }}
                    placeholder="Escreva sua mensagem..."
                    rows={1}
                    className="resize-none min-h-[40px] max-h-32 text-sm"
                  />
                  <Button
                    onClick={sendMessage}
                    disabled={sending}
                    className="h-10 bg-blue-600 hover:bg-blue-700"
                  >
                    {sending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
};
