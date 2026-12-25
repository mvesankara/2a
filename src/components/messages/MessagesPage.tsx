"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquare, Search, Send, X, Users } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface ConversationItem {
  id: string;
  type: string;
  title: string;
  project: { id: string; name: string } | null;
  participants: { id: string; firstName: string | null; lastName: string | null; avatarUrl: string | null }[];
  lastMessage: { content: string; createdAt: string; senderId: string } | null;
  unread: boolean;
  updatedAt: string;
}

interface MessageItem {
  id: string;
  content: string;
  createdAt: string;
  senderId: string;
  sender: { id: string; firstName: string | null; lastName: string | null; avatarUrl: string | null };
}

interface ContactItem {
  id: string;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
  role: string | null;
}

function getAuthHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function displayName(p: { firstName: string | null; lastName: string | null }): string {
  return [p.firstName, p.lastName].filter(Boolean).join(" ") || "Membre";
}

function initials(p: { firstName: string | null; lastName: string | null }): string {
  return [p.firstName?.[0], p.lastName?.[0]].filter(Boolean).join("").toUpperCase() || "M";
}

export default function MessagesPage({ currentProfileId }: { currentProfileId: string }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [newMessageOpen, setNewMessageOpen] = useState(false);
  const [contactSearch, setContactSearch] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: conversations = [], isLoading, isError, refetch } = useQuery<ConversationItem[]>({
    queryKey: ["conversations"],
    queryFn: async () => {
      const res = await fetch("/api/conversations", { headers: getAuthHeaders() });
      if (!res.ok) throw new Error("Impossible de charger les conversations");
      return res.json();
    },
    refetchInterval: 8000,
  });

  useEffect(() => {
    if (!activeId && conversations.length > 0) {
      setActiveId(conversations[0].id);
    }
  }, [conversations, activeId]);

  const filteredConversations = useMemo(() => {
    if (!search.trim()) return conversations;
    const q = search.trim().toLowerCase();
    return conversations.filter((c) => c.title.toLowerCase().includes(q));
  }, [conversations, search]);

  const { data: messages = [] } = useQuery<MessageItem[]>({
    queryKey: ["conversation-messages", activeId],
    queryFn: async () => {
      const res = await fetch(`/api/conversations/${activeId}/messages`, { headers: getAuthHeaders() });
      if (!res.ok) throw new Error("Impossible de charger les messages");
      return res.json();
    },
    enabled: Boolean(activeId),
    refetchInterval: activeId ? 5000 : false,
  });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const { data: contacts = [] } = useQuery<ContactItem[]>({
    queryKey: ["message-contacts", contactSearch],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (contactSearch.trim()) params.set("search", contactSearch.trim());
      const res = await fetch(`/api/conversations/contacts?${params.toString()}`, { headers: getAuthHeaders() });
      if (!res.ok) throw new Error("Impossible de charger les membres");
      return res.json();
    },
    enabled: newMessageOpen,
  });

  const activeConversation = conversations.find((c) => c.id === activeId) ?? null;

  async function sendMessage() {
    if (!draft.trim() || !activeId) return;
    const content = draft.trim();
    setDraft("");
    const res = await fetch(`/api/conversations/${activeId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify({ content }),
    });
    if (!res.ok) {
      toast({ title: "Erreur", description: "Le message n'a pas pu être envoyé.", variant: "destructive" });
      setDraft(content);
      return;
    }
    queryClient.invalidateQueries({ queryKey: ["conversation-messages", activeId] });
    queryClient.invalidateQueries({ queryKey: ["conversations"] });
  }

  async function startConversation(profileId: string) {
    const res = await fetch("/api/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify({ profileId }),
    });
    if (!res.ok) {
      toast({ title: "Erreur", description: "Impossible de démarrer la conversation.", variant: "destructive" });
      return;
    }
    const data = await res.json();
    setNewMessageOpen(false);
    setContactSearch("");
    await queryClient.invalidateQueries({ queryKey: ["conversations"] });
    setActiveId(data.id);
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center gap-3 mb-4">
        <MessageSquare className="text-primary" size={24} />
        <h1 className="text-2xl font-black text-gray-800">Messages</h1>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[320px_1fr] gap-4">
        {/* Conversation list */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col min-h-0">
          <div className="p-3 border-b border-gray-50 flex items-center gap-2">
            <div className="flex-1 flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
              <Search size={14} className="text-gray-400 flex-shrink-0" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher..."
                className="bg-transparent text-sm outline-none w-full text-gray-600 placeholder-gray-400"
              />
            </div>
            <button
              type="button"
              onClick={() => setNewMessageOpen(true)}
              aria-label="Nouveau message"
              className="p-2 rounded-xl bg-primary text-white hover:bg-primary/90 transition-colors flex-shrink-0"
            >
              <MessageSquare size={16} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="p-6 text-center text-sm text-gray-400">Chargement…</div>
            ) : isError ? (
              <div className="p-6 text-center">
                <p className="text-sm text-gray-500 mb-2">Erreur de chargement.</p>
                <button onClick={() => refetch()} className="text-sm font-semibold text-primary hover:underline">
                  Réessayer
                </button>
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-6 text-center">
                <MessageSquare size={24} className="text-gray-200 mx-auto mb-2" />
                <p className="text-sm text-gray-400 mb-3">Aucune conversation.</p>
                <button
                  onClick={() => setNewMessageOpen(true)}
                  className="text-sm font-semibold text-primary hover:underline"
                >
                  Démarrer une conversation
                </button>
              </div>
            ) : (
              filteredConversations.map((c) => {
                const other = c.participants[0];
                return (
                  <button
                    key={c.id}
                    onClick={() => setActiveId(c.id)}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors border-b border-gray-50",
                      activeId === c.id && "bg-primary/5"
                    )}
                  >
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 overflow-hidden">
                      {c.type === "project" ? (
                        <Users size={16} className="text-primary" />
                      ) : other?.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={other.avatarUrl} alt={c.title} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-primary text-xs font-bold">{other ? initials(other) : "?"}</span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={cn("text-sm truncate", c.unread ? "font-bold text-gray-800" : "font-semibold text-gray-700")}>
                        {c.title}
                      </p>
                      <p className="text-xs text-gray-400 truncate">
                        {c.lastMessage ? c.lastMessage.content : "Aucun message"}
                      </p>
                    </div>
                    {c.unread && <div className="w-2 h-2 rounded-full bg-amber-400 flex-shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Thread */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col min-h-0">
          {!activeConversation ? (
            <div className="flex-1 flex items-center justify-center text-center p-6">
              <div>
                <MessageSquare size={32} className="text-gray-200 mx-auto mb-2" />
                <p className="text-sm text-gray-400">Sélectionnez une conversation pour commencer.</p>
              </div>
            </div>
          ) : (
            <>
              <div className="px-5 py-3.5 border-b border-gray-50 flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  {activeConversation.type === "project" ? (
                    <Users size={15} className="text-primary" />
                  ) : (
                    <span className="text-primary text-xs font-bold">
                      {activeConversation.participants[0] ? initials(activeConversation.participants[0]) : "?"}
                    </span>
                  )}
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-800">{activeConversation.title}</p>
                  {activeConversation.type === "project" && (
                    <p className="text-xs text-gray-400">Conversation de projet</p>
                  )}
                </div>
              </div>

              <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
                {messages.length === 0 ? (
                  <p className="text-center text-sm text-gray-400 mt-6">Aucun message pour l&apos;instant. Dites bonjour !</p>
                ) : (
                  messages.map((m) => {
                    const mine = m.senderId === currentProfileId;
                    return (
                      <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                        <div className={cn("max-w-[70%] rounded-2xl px-4 py-2.5", mine ? "bg-primary text-white" : "bg-gray-100 text-gray-800")}>
                          {!mine && activeConversation.type === "project" && (
                            <p className="text-[11px] font-semibold mb-0.5 opacity-70">{displayName(m.sender)}</p>
                          )}
                          <p className="text-sm whitespace-pre-wrap break-words">{m.content}</p>
                          <p className={cn("text-[10px] mt-1", mine ? "text-white/60" : "text-gray-400")}>
                            {format(new Date(m.createdAt), "HH:mm", { locale: fr })}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
                className="p-3 border-t border-gray-50 flex items-center gap-2"
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Écrire un message..."
                  maxLength={4000}
                  className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-primary/40"
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  aria-label="Envoyer"
                  className="p-2.5 rounded-xl bg-primary text-white hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <Send size={16} />
                </button>
              </form>
            </>
          )}
        </div>
      </div>

      {newMessageOpen && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4" onClick={() => setNewMessageOpen(false)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm max-h-[70vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
              <h2 className="text-sm font-bold text-gray-800">Nouveau message</h2>
              <button onClick={() => setNewMessageOpen(false)} aria-label="Fermer" className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>
            <div className="p-3 border-b border-gray-50">
              <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
                <Search size={14} className="text-gray-400" />
                <input
                  value={contactSearch}
                  onChange={(e) => setContactSearch(e.target.value)}
                  placeholder="Rechercher un membre..."
                  className="bg-transparent text-sm outline-none w-full"
                  autoFocus
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto">
              {contacts.length === 0 ? (
                <p className="text-center text-sm text-gray-400 p-6">Aucun membre trouvé.</p>
              ) : (
                contacts.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => startConversation(c.id)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 text-left"
                  >
                    <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 overflow-hidden">
                      {c.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={c.avatarUrl} alt={displayName(c)} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-primary text-xs font-bold">{initials(c)}</span>
                      )}
                    </div>
                    <span className="text-sm font-medium text-gray-700">{displayName(c)}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
