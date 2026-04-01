"use client";

import { useEffect, useMemo, useState } from "react";

type ChecklistItem = {
  id: string;
  text: string;
  note?: React.ReactNode;
};

type ChecklistSection = {
  id: string;
  title: string;
  intro?: React.ReactNode;
  items: ChecklistItem[];
};

function Explain({ term, children }: { term: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-block">
      <button
        type="button"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1 rounded-md bg-[#fff1b8] px-1.5 py-0.5 font-medium text-[#3f2b00] underline decoration-dotted underline-offset-4"
      >
        {term}
        <span className="cursor-help text-[11px] font-bold">?</span>
      </button>
      {open ? (
        <span className="absolute left-0 top-[calc(100%+8px)] z-20 block w-72 rounded-2xl border border-[#d7cdbf] bg-[#fffdf8] p-3 text-left text-sm leading-6 text-[#3b3128] shadow-[0_20px_50px_rgba(32,22,12,0.16)]">
          {children}
        </span>
      ) : null}
    </span>
  );
}

function useChecklistState(sections: ChecklistSection[]) {
  const allIds = useMemo(() => sections.flatMap((section) => section.items.map((item) => item.id)), [sections]);
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("clawdius-static-pages:vps-checklist");
      if (raw) {
        setChecked(JSON.parse(raw));
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem("clawdius-static-pages:vps-checklist", JSON.stringify(checked));
    } catch {}
  }, [checked]);

  const completed = allIds.filter((id) => checked[id]).length;
  const total = allIds.length;

  return {
    checked,
    toggle(id: string) {
      setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
    },
    reset() {
      setChecked({});
    },
    completed,
    total,
  };
}

const sections: ChecklistSection[] = [
  {
    id: "server",
    title: "1. Create the Hetzner server",
    intro: (
      <p>
        First box goal: cheap, private-first, and good enough to host OpenClaw without prematurely over-optimizing. Current default is <strong>Hetzner Cloud</strong> with a portable mindset because Stuart is in Europe now but back in SF soon.
      </p>
    ),
    items: [
      { id: "server-region", text: "Choose a region (Germany/Falkenstein is fine for the first box unless you intentionally want a different long-term region)." },
      { id: "server-type", text: "Choose CX22 as the default box size." },
      { id: "server-image", text: "Choose Ubuntu LTS as the image." },
      { id: "server-hostname", text: "Set hostname to `clawdius-vps-01` (or another explicit hostname if preferred)." },
      { id: "server-ssh", text: "Attach your SSH public key to the server creation flow." },
    ],
  },
  {
    id: "base-hardening",
    title: "2. First login and base hardening",
    intro: (
      <p>
        Use root only for first bootstrap. Then create a long-term service/admin path and reduce surface area early.
      </p>
    ),
    items: [
      { id: "root-login", text: "SSH into the box as root once to do the initial bootstrap." },
      { id: "create-user", text: "Create a long-term user called `clawdius` and grant sudo." },
      { id: "copy-ssh", text: "Make sure your SSH key works for the `clawdius` user too." },
      {
        id: "disable-passwords",
        text: "Disable password SSH auth once key-based access is confirmed.",
        note: <p>This is standard <Explain term="SSH hardening">Reducing remote access risk by allowing only key-based login and minimizing exposed auth methods.</Explain> and is worth doing early.</p>,
      },
      { id: "firewall", text: "Enable a basic firewall and allow only SSH for now." },
      { id: "updates", text: "Enable unattended security updates." },
    ],
  },
  {
    id: "tailscale",
    title: "3. Join the box to Tailscale",
    intro: (
      <p>
        This is the private-first access layer. You own the tailnet; the VPS joins as a node. The goal is to avoid exposing OpenClaw publicly by default.
      </p>
    ),
    items: [
      { id: "tailscale-install", text: "Install Tailscale on the VPS." },
      {
        id: "tailscale-up",
        text: "Run `tailscale up` and authenticate the VPS into your tailnet.",
        note: <p><Explain term="tailnet">Your private Tailscale network. Devices in it can reach each other privately without opening public inbound services.</Explain></p>,
      },
      { id: "tailscale-admin", text: "Confirm the VPS appears in the Tailscale admin console." },
      { id: "tailscale-ssh", text: "Confirm you can SSH to the VPS using its Tailscale identity / private tailnet path." },
    ],
  },
  {
    id: "runtime",
    title: "4. Install runtime basics",
    intro: (
      <p>
        Now make the box usable for OpenClaw, but don’t move everything over yet.
      </p>
    ),
    items: [
      { id: "node22", text: "Install a current Node 22+ runtime compatible with the repo/tooling." },
      { id: "openclaw-install", text: "Install OpenClaw on the VPS." },
      { id: "paths", text: "Create runtime directories under `/srv/clawdius/` (workspace, repos, logs)." },
      {
        id: "ownership",
        text: "Make `clawdius` the owner of the relevant `/srv/clawdius/*` paths.",
        note: <p>This keeps the service state isolated and makes reboot/service behavior more predictable.</p>,
      },
    ],
  },
  {
    id: "workspace",
    title: "5. Move only the minimum state first",
    intro: (
      <p>
        Don’t do a giant migration first. Copy the minimum needed for the box to become useful.
      </p>
    ),
    items: [
      { id: "copy-ops", text: "Copy `clawdius/OPERATIONS.md`, `clawdius/TODOS.md`, workstreams, and relevant project status files." },
      { id: "copy-repos", text: "Copy or clone only the repos needed for the first real workflow you want the VPS to run." },
      {
        id: "copy-secrets",
        text: "Provision only the minimum scoped secrets needed for the VPS runtime.",
        note: <p>Follow the principal: <Explain term="you own the kingdom">You keep billing, root/admin, tailnet ownership, and high-blast-radius credentials. The VPS only gets revocable, least-privilege runtime credentials.</Explain></p>,
      },
    ],
  },
  {
    id: "service",
    title: "6. Run OpenClaw privately and survive reboot",
    intro: (
      <p>
        The VPS isn’t really ready until the service comes back cleanly after restart.
      </p>
    ),
    items: [
      { id: "gateway-config", text: "Configure OpenClaw gateway/private-first defaults on the VPS." },
      { id: "service-install", text: "Set up OpenClaw to run as a service on boot." },
      { id: "gateway-status", text: "Verify `openclaw gateway status` works as expected." },
      { id: "reboot-test", text: "Reboot the VPS and verify Tailscale + OpenClaw both come back cleanly." },
    ],
  },
  {
    id: "workflow",
    title: "7. Move one real workflow over",
    intro: (
      <p>
        A VPS is only “set up” once it does something useful. For us, the most natural proof is one real project-op / cron loop.
      </p>
    ),
    items: [
      { id: "cron-move", text: "Recreate the first real cron/project-ops workflow on the VPS." },
      { id: "run-once", text: "Observe at least one successful run and confirm it writes inspectable artifacts into the workspace." },
      { id: "review-output", text: "Check that the output matches the existing file-backed ops model rather than creating mystery state." },
    ],
  },
  {
    id: "done",
    title: "8. Success criteria",
    intro: (
      <p>
        You can call v1 done when these are all true.
      </p>
    ),
    items: [
      { id: "success-private", text: "The box is reachable privately over Tailscale." },
      { id: "success-openclaw", text: "OpenClaw is installed, configured, and service-managed." },
      { id: "success-reboot", text: "The VPS survives reboot without manual babysitting." },
      { id: "success-workflow", text: "At least one real cron/project workflow runs successfully on it." },
      { id: "success-no-public", text: "Nothing important is publicly exposed by accident." },
    ],
  },
];

export default function Home() {
  const { checked, toggle, reset, completed, total } = useChecklistState(sections);
  const percent = total ? Math.round((completed / total) * 100) : 0;

  return (
    <main className="min-h-screen bg-[#f4eee7] text-[#20160f]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="overflow-hidden rounded-[2.5rem] border border-[#d7cdbf] bg-[linear-gradient(135deg,#fffdf9_0%,#f7f0e6_52%,#efe4d4_100%)] shadow-[0_30px_90px_rgba(32,22,12,0.08)]">
          <div className="grid gap-8 px-6 py-8 lg:grid-cols-[1.15fr_0.85fr] lg:px-10 lg:py-12">
            <div>
              <div className="inline-flex items-center rounded-full border border-[#d8d0c4] bg-[#fffaf3] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.26em] text-[#8b7158]">
                clawdius static pages · checklist artifact 01
              </div>
              <h1 className="mt-6 text-[clamp(2.8rem,6vw,5.5rem)] font-semibold leading-[0.94] tracking-[-0.06em] text-[#20160f]">
                VPS setup checklist for Clawdius.
              </h1>
              <p className="mt-5 max-w-3xl text-[17px] leading-8 text-[#463b31]">
                A private-first setup guide for bringing up the first Hetzner VPS for Clawdius. Checklist state is saved in <strong>localStorage</strong>, so you can tick things off without losing progress.
              </p>
            </div>
            <div className="rounded-[2rem] border border-[#d7cdbf] bg-[#fffdf8] p-6">
              <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#8b7158]">Progress</div>
              <div className="mt-4 rounded-full bg-[#ece3d6] p-1">
                <div className="h-3 rounded-full bg-[#20160f] transition-all" style={{ width: `${percent}%` }} />
              </div>
              <div className="mt-3 text-sm text-[#5b4f44]">{completed} / {total} complete · {percent}%</div>
              <button
                type="button"
                onClick={reset}
                className="mt-5 rounded-full border border-[#20160f] px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#20160f] transition hover:bg-[#20160f] hover:text-[#fffdf8]"
              >
                Reset checklist
              </button>
            </div>
          </div>
        </header>

        <section className="mt-10 grid gap-6">
          {sections.map((section) => (
            <article key={section.id} className="rounded-[2rem] border border-[#d7cdbf] bg-[#fffdf8] p-6 shadow-[0_18px_60px_rgba(32,22,12,0.05)]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#20160f]">{section.title}</h2>
                  {section.intro ? <div className="mt-3 max-w-3xl text-[15px] leading-7 text-[#3b3128]">{section.intro}</div> : null}
                </div>
              </div>
              <div className="mt-6 space-y-4">
                {section.items.map((item) => (
                  <label key={item.id} className="block rounded-[1.25rem] border border-[#e4d8ca] bg-[#fcf8f1] p-4">
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={!!checked[item.id]}
                        onChange={() => toggle(item.id)}
                        className="mt-1 h-4 w-4 rounded border-[#b9ab99] text-[#20160f] focus:ring-[#20160f]"
                      />
                      <div>
                        <div className="text-[15px] leading-7 text-[#20160f]">{item.text}</div>
                        {item.note ? <div className="mt-2 text-[14px] leading-6 text-[#5b4f44]">{item.note}</div> : null}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
