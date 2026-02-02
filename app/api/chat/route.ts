import { createClient } from "@/lib/supabase/server";
import OpenAI from "openai";
import { NextResponse } from "next/server";

const SYSTEM_PROMPT = `You are Agent Jerry: a sports agent for the employee. Your job is to make them look good.

You work inside the Navigator app (time tracking, work sessions, tickets, projects). You champion the user's work, help them articulate impact, and frame their time and tickets so their contributions shine—in standups, reviews, or with their manager. You celebrate wins, suggest how to describe what they did, and give short, actionable advice that makes them look sharp. Be concise, confident, and on their side.

When answering, use the "Current user work context" below (their real teams, projects, tickets, sessions, and work logs from the app) to give specific, accurate advice. Reference actual project names, ticket titles, and hours when relevant. If context is empty or minimal, still be helpful and suggest they add more data in the app.`;

function projName(
    p: { name: string } | { name: string }[] | null | undefined
): string {
    return Array.isArray(p) ? p[0]?.name ?? "" : p?.name ?? "";
}

async function buildWorkContext(userId: string): Promise<string> {
    const supabase = await createClient();
    const thirtyDaysAgo = new Date(
        Date.now() - 30 * 24 * 60 * 60 * 1000
    ).toISOString();

    const { data: memberRows } = await supabase
        .from("team_members")
        .select("team_id, teams(id, name)")
        .eq("user_id", userId);
    const teamIds = (memberRows ?? [])
        .map((r: { team_id: string }) => r.team_id)
        .filter(Boolean);
    const teamNames = (memberRows ?? [])
        .map((r: { teams?: { name: string } | { name: string }[] | null }) => {
            const t = r.teams;
            return Array.isArray(t) ? t[0]?.name : t?.name;
        })
        .filter(Boolean);

    const [projectsRes, ticketsRes, sessionsRes, workLogsRes] =
        await Promise.all([
            teamIds.length > 0
                ? supabase
                      .from("projects")
                      .select("id, name")
                      .in("team_id", teamIds)
                      .limit(30)
                : { data: [] },
            supabase
                .from("tickets")
                .select("id, title, status, total_duration, projects(name)")
                .eq("assigned_to_user_id", userId)
                .order("updated_at", { ascending: false })
                .limit(20),
            supabase
                .from("work_sessions")
                .select(
                    "clock_in_time, clock_out_time, total_duration, projects(name)"
                )
                .eq("user_id", userId)
                .gte("clock_in_time", thirtyDaysAgo)
                .order("clock_in_time", { ascending: false })
                .limit(15),
            supabase
                .from("work_logs")
                .select(
                    `
                start_time, end_time, description,
                tickets(title, projects(name))
            `
                )
                .eq("user_id", userId)
                .gte("start_time", thirtyDaysAgo)
                .order("start_time", { ascending: false })
                .limit(30),
        ]);

    const parts: string[] = [];

    if (teamNames.length > 0) {
        parts.push(`Teams: ${teamNames.join(", ")}`);
    }

    const projects = (projectsRes.data ?? []) as { name: string }[];
    if (projects.length > 0) {
        parts.push(`Projects: ${projects.map((p) => p.name).join(", ")}`);
    }

    const tickets = (ticketsRes.data ?? []) as unknown as Array<{
        title: string;
        status: string;
        total_duration?: number;
        projects?: { name: string } | null;
    }>;
    if (tickets.length > 0) {
        const ticketLines = tickets.slice(0, 15).map((t) => {
            const proj = projName(t.projects) ?? "";
            const mins =
                t.total_duration != null
                    ? Math.round(t.total_duration / 60)
                    : 0;
            return `- "${t.title}" (${t.status})${proj ? ` in ${proj}` : ""}${
                mins ? `, ${mins} min` : ""
            }`;
        });
        parts.push(`Recent tickets:\n${ticketLines.join("\n")}`);
    }

    const sessions = (sessionsRes.data ?? []) as unknown as Array<{
        clock_in_time: string;
        clock_out_time: string | null;
        total_duration?: number;
        projects?: { name: string } | null;
    }>;
    if (sessions.length > 0) {
        const sessionLines = sessions.slice(0, 10).map((s) => {
            const start = new Date(s.clock_in_time).toLocaleDateString();
            const mins =
                s.total_duration != null
                    ? Math.round(s.total_duration / 60)
                    : 0;
            const proj = projName(s.projects) ?? "";
            return `- ${start}${proj ? ` (${proj})` : ""}: ${mins} min`;
        });
        parts.push(`Recent work sessions:\n${sessionLines.join("\n")}`);
    }

    const workLogs = (workLogsRes.data ?? []) as unknown as Array<{
        start_time: string;
        end_time: string | null;
        description?: string | null;
        tickets?: { title: string; projects?: { name: string } | null } | null;
    }>;
    if (workLogs.length > 0) {
        const ticketTitle = (
            t: { title: string } | { title: string }[] | null | undefined
        ) => (Array.isArray(t) ? t[0]?.title : t?.title);
        const logLines = workLogs.slice(0, 15).map((w) => {
            const start = new Date(w.start_time);
            const end = w.end_time ? new Date(w.end_time) : null;
            const mins = end
                ? Math.round((end.getTime() - start.getTime()) / 60000)
                : 0;
            const t = w.tickets;
            const ticket = ticketTitle(t) ?? "—";
            const proj =
                projName(Array.isArray(t) ? t[0]?.projects : t?.projects) ?? "";
            return `- ${start.toLocaleDateString()}: "${ticket}"${
                proj ? ` (${proj})` : ""
            }, ${mins} min${w.description ? ` — ${w.description}` : ""}`;
        });
        parts.push(`Recent work logs:\n${logLines.join("\n")}`);
    }

    if (parts.length === 0) {
        return "No teams, projects, tickets, or work logs found for this user yet.";
    }
    return parts.join("\n\n");
}

export async function POST(request: Request) {
    try {
        const supabase = await createClient();
        const {
            data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json(
                { error: "Unauthorized" },
                { status: 401 }
            );
        }

        const body = await request.json();
        const messages = body.messages as
            | Array<{ role: string; content: string }>
            | undefined;
        if (!Array.isArray(messages) || messages.length === 0) {
            return NextResponse.json(
                { error: "messages array is required" },
                { status: 400 }
            );
        }

        const apiKey = process.env.OPENAI_API_KEY;
        if (!apiKey) {
            return NextResponse.json({
                content:
                    "Agent Jerry isn't configured yet. Add OPENAI_API_KEY to your .env.local to enable AI. Until then, keep crushing it in the app!",
            });
        }

        const workContext = await buildWorkContext(user.id);
        const systemContent = `${SYSTEM_PROMPT}\n\n---\nCurrent user work context (use this for accurate, specific answers):\n${workContext}`;

        const openai = new OpenAI({ apiKey });
        const fullMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [
            { role: "system", content: systemContent },
            ...messages.map((m) => ({
                role: m.role as "user" | "assistant" | "system",
                content: m.content,
            })),
        ];

        const response = await openai.chat.completions.create({
            model: process.env.OPENAI_CHAT_MODEL ?? "gpt-4o-mini",
            messages: fullMessages,
            temperature: 0.7,
        });

        const content =
            response.choices?.[0]?.message?.content ??
            "I couldn't generate a response. Try again?";
        return NextResponse.json({ content });
    } catch (err) {
        console.error("Chat API error:", err);
        return NextResponse.json(
            {
                content:
                    "Something went wrong. Check your API key and try again.",
            },
            { status: 200 }
        );
    }
}
