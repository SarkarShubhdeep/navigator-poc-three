# Navigator

A team-based time tracking and project management application. Navigator helps you track work sessions, log time to tickets, and see where your time goes across projects and teams.

![Navigator](public/assets/Navigator.jpeg)

## Purpose

Navigator is built for developers and teams who want to:

-   **Track time** on work items with start/stop timers and manual work logs
-   **Organize work** by teams, projects, and tickets
-   **Visualize effort** with a timeline (Gantt) and statistics (hours, heatmaps, top applications)
-   **Stay in flow** with a single place for sessions, tickets, and (future) AI assistance

The app supports both **personal** use (your own projects and time) and **team** use (shared teams, invite codes, and project collaboration).

## Core Features

### Teams & Projects

-   **Teams** – Create or join teams with a 6-character invite code. Switch between "Personal" and team workspaces from the sidebar.
-   **Projects** – Each team has projects (e.g. "Web App", "API"). Open a project to see its tickets and log time.

### Work Tickets & Time Tracking

-   **Tickets** – Create and manage tickets per project. Each ticket can have a title, description, and status.
-   **Work sessions** – Clock in to start a timer; clock out to end the session. One active session at a time.
-   **Work logs** – Time is logged to tickets (via sessions or manual entries). Work logs store start/end time and optional description.

### Timeline

-   **Gantt-style timeline** – View work logs across a day, week, or month. See which tickets you worked on and for how long.
-   **Zoom** – Use Ctrl/Cmd + scroll to zoom; one horizontal scroll for the whole timeline.

### Statistics

-   **Summary** – Total hours, average per day, longest day, tickets completed.
-   **Activity heatmap** – Calendar-style view of activity over time.
-   **Charts** – Time spent over time, tickets completed, top projects, day-of-week distribution, top applications (mock).
-   **Date range** – Pick a range to filter all stats.

### Agent Jerry

-   **Chat** – Jerry is like a sports agent for the employee: he helps them look good by championing their work, framing impact, and giving advice that makes their contributions shine. Powered by [OpenAI](https://openai.com) when `OPENAI_API_KEY` is set.
-   **Floating button** – Quick access to Jerry from any navigator page. If `OPENAI_API_KEY` is not set, the chat still opens and shows a short setup message.

### Recordings (UI / Future)

-   **Recordings list** – Placeholder list of recordings with ticket title, description, duration, and time range. Intended for future screen/session recordings tied to work logs.

### Settings

-   **Account** – Update display name and change password (Supabase Auth).
-   **App tracking (UI)** – Placeholder to select which applications to track (e.g. VS Code, Chrome) for future automatic time tracking.

## Tech Stack

-   **Framework** – [Next.js](https://nextjs.org) (App Router)
-   **Backend / Auth** – [Supabase](https://supabase.com) (PostgreSQL, Auth, RLS)
-   **UI** – [Tailwind CSS](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com), [Lucide](https://lucide.dev) icons
-   **Charts** – [Recharts](https://recharts.org)
-   **Dates** – [date-fns](https://date-fns.org)

## Getting Started

### Prerequisites

-   Node.js 18+
-   A [Supabase](https://supabase.com) project

### Setup

1. Clone the repo and install dependencies:

    ```bash
    git clone <repository-url>
    cd navigator-poc-three
    npm install
    ```

2. Copy environment variables and add your Supabase credentials:

    ```bash
    cp .env.example .env.local
    ```

    In `.env.local` set:

    - `NEXT_PUBLIC_SUPABASE_URL` – your Supabase project URL
    - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` – your Supabase anon/publishable key

    These are in your [Supabase project API settings](https://supabase.com/dashboard/project/_/settings/api).

    **Optional – Agent Jerry chat:** set `OPENAI_API_KEY` to enable AI. Without it, the chat opens but tells the user to add the key.

3. Run the dev server:

    ```bash
    npm run dev
    ```

    Open [http://localhost:3000](http://localhost:3000). Sign up or log in, then use the navigator at `/navigator`.

### Database

The app expects Supabase tables and RLS policies for teams, projects, tickets, work sessions, and work logs. See `docs/project-schema.md` and `docs/supabase-setup-guide.md` (if present) for schema and setup steps.

## Scripts

-   `npm run dev` – Start development server
-   `npm run build` – Production build
-   `npm run start` – Start production server
-   `npm run lint` – Run ESLint

## License

Private. See repository settings for terms.
