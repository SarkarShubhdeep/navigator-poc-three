"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { getUserInitials } from "@/lib/utils/user";
import { Loader2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";

interface Message {
    role: "user" | "assistant";
    content: string;
}

interface JerryChatProps {
    isOpen: boolean;
    onClose: () => void;
}

export function JerryChat({ isOpen, onClose }: JerryChatProps) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [userInitials, setUserInitials] = useState<string>("U");
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isOpen) return;
        const supabase = createClient();
        supabase.auth.getUser().then(({ data: { user } }) => {
            if (user) {
                const name = user.user_metadata?.full_name;
                const email = user.email;
                setUserInitials(
                    getUserInitials(name) ||
                        (email ? email.substring(0, 2).toUpperCase() : "U")
                );
            }
        });
    }, [isOpen]);

    const scrollToBottom = useCallback(() => {
        scrollRef.current?.scrollTo({
            top: scrollRef.current.scrollHeight,
            behavior: "smooth",
        });
    }, []);

    useEffect(() => {
        scrollToBottom();
    }, [messages, scrollToBottom]);

    async function handleSend() {
        const text = input.trim();
        if (!text || loading) return;

        const userMessage: Message = { role: "user", content: text };
        setMessages((prev) => [...prev, userMessage]);
        setInput("");
        setLoading(true);

        try {
            const res = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    messages: [...messages, userMessage].map((m) => ({
                        role: m.role,
                        content: m.content,
                    })),
                }),
            });
            const data = await res.json();
            const content =
                typeof data.content === "string"
                    ? data.content
                    : "Something went wrong. Please try again.";
            setMessages((prev) => [...prev, { role: "assistant", content }]);
        } catch {
            setMessages((prev) => [
                ...prev,
                {
                    role: "assistant",
                    content:
                        "Could not reach Agent Jerry. Please check your connection and try again.",
                },
            ]);
        } finally {
            setLoading(false);
        }
    }

    if (!isOpen) return null;

    return (
        <Card className="fixed bottom-24 right-6 w-96 h-[500px] flex flex-col z-50 shadow-xl rounded-2xl border border-muted/50">
            <CardHeader className="flex flex-row items-center justify-between pb-3 px-4 pt-2 shrink-0">
                <h3 className="font-semibold">Agent Jerry</h3>
                <Button variant="ghost" size="icon" onClick={onClose}>
                    <X className="h-4 w-4" />
                </Button>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col gap-4 p-4 pt-0 min-h-0">
                <div
                    ref={scrollRef}
                    className="flex-1 overflow-y-auto p-4 rounded-lg space-y-3"
                >
                    {messages.length === 0 && (
                        <p className="text-sm text-muted-foreground">
                            Chat with Agent Jerry for help with time tracking,
                            work sessions, and tickets.
                        </p>
                    )}
                    {messages.map((m, i) => (
                        <div
                            key={i}
                            className={`flex gap-2 ${
                                m.role === "user"
                                    ? "flex-row-reverse"
                                    : "flex-row"
                            }`}
                        >
                            {m.role === "assistant" ? (
                                <Avatar className="h-8 w-8 shrink-0">
                                    <AvatarImage
                                        src="/assets/agent-jerry-avatar.svg"
                                        alt="Jerry"
                                    />
                                    <AvatarFallback className="text-xs">
                                        J
                                    </AvatarFallback>
                                </Avatar>
                            ) : (
                                <Avatar className="h-8 w-8 shrink-0">
                                    <AvatarFallback className="text-xs bg-primary/20 text-primary">
                                        {userInitials}
                                    </AvatarFallback>
                                </Avatar>
                            )}
                            <div
                                className={
                                    m.role === "user"
                                        ? "inline-block max-w-[85%] px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-sm"
                                        : "inline-block max-w-[85%] px-3 py-1.5 rounded-lg bg-muted text-sm text-left [&_p]:mb-2 [&_p:last-child]:mb-0 [&_strong]:font-semibold [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-4 [&_li]:my-0.5"
                                }
                            >
                                {m.role === "assistant" ? (
                                    <ReactMarkdown>{m.content}</ReactMarkdown>
                                ) : (
                                    m.content
                                )}
                            </div>
                        </div>
                    ))}
                    {loading && (
                        <div className="flex items-center gap-2 text-muted-foreground text-sm">
                            <Avatar className="h-8 w-8 shrink-0">
                                <AvatarImage
                                    src="/assets/agent-jerry-avatar.svg"
                                    alt="Jerry"
                                />
                                <AvatarFallback className="text-xs">
                                    J
                                </AvatarFallback>
                            </Avatar>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Jerry is typing...</span>
                        </div>
                    )}
                </div>
                <div className="flex gap-2 shrink-0">
                    <Input
                        placeholder="Type your message..."
                        className="flex-1"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                handleSend();
                            }
                        }}
                        disabled={loading}
                    />
                    <Button onClick={handleSend} disabled={loading}>
                        {loading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            "Send"
                        )}
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}
