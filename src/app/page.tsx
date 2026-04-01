"use client";

import { useEffect, useMemo, useState } from "react";

type ChecklistItem = {
  id: string;
  text: string;
  owner: "stuart" | "shared" | "clawdius";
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
    <span className="relative inline-block align-baseline">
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
        <span className="absolute left-0 top-[calc(100%+8px)] z-20 block w-80 rounded-2xl border border-[#d7cdbf] bg-[#fffdf8] p-3 text-left text-sm leading-6 text-[#3b3128] shadow-[0_20px_50px_rgba(32,22,12,0.16)]">
          {children}
        </span>
      ) : null}
    </span>
  );
}

function OwnerBadge({ owner }: { owner: ChecklistItem["owner"] }) {
  const styles = {
    stuart: "border-[#d2c0ff] bg-[#f3eeff] text-[#53358f]",
    shared: "border-[#d9ccb8] bg-[#f7f0e6] text-[#6a4d2f]",
    clawdius: "border-[#c6dfd0] bg-[#edf8f1] text-[#216144]",
  } as const;

  const label = {
    stuart: "Stuart-owned",
    shared: "Shared step",
    clawdius: "Clawdius-assisted",
  } as const;

  return (
    <span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] ${styles[owner]}`}>
      {label[owner]}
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
    id: "principles",
    title: "0. Control boundaries first",
    intro: (
      <p>
        Before touching infra, make the ownership model explicit so we don’t accidentally give the VPS or the assistant broader access than intended.
      </p>
    ),
    items: [
      {
        id: "principle-kingdom",
        owner: "stuart",
        text: "Keep billing, provider admin, root-level account ownership, and high-blast-radius credentials under Stuart’s direct control.",
        note: (
          <p>
            This follows <Explain term="you own the kingdom">You retain the keys that can delete machines, change billing, move domains, own the tailnet, or impersonate core personal identity. I only get the minimum runtime access needed to help.</Explain>
          </p>
        ),
      },
      {
        id: "principle-runtime-creds",
        owner: "shared",
        text: "Provision only revocable, scoped, machine/service-specific credentials on the VPS wherever possible.",
      },
      {
        id: "principle-private-first",
        owner: "shared",
        text: "Prefer private-first networking and avoid exposing the OpenClaw gateway publicly by default.",
      },
    ],
  },
  {
    id: "accounts",
    title: "1. Account and access setup",
    intro: (
      <p>
        These are the control-plane accounts the first VPS-hosted Clawdius setup may depend on. Not all of them have to live on the VPS, but the checklist should make the dependencies visible.
      </p>
    ),
    items: [
      {
        id: "account-hetzner",
        owner: "stuart",
        text: "Have working Hetzner Cloud access under Stuart’s account and confirm billing/admin ownership stays with Stuart.",
      },
      {
        id: "account-tailscale",
        owner: "stuart",
        text: "Have working Tailscale admin access so the VPS can join Stuart’s tailnet.",
      },
      {
        id: "account-github",
        owner: "stuart",
        text: "Decide what GitHub access the VPS needs: read-only clones, repo-scoped PAT, deploy key, or GitHub App path — and choose the least-privilege option that works.",
        note: (
          <p>
            <Explain term="deploy key">A repo-specific SSH key attached to a single repository. Cleaner and safer than dropping a broad personal GitHub key onto the VPS when only one repo needs access.</Explain>
          </p>
        ),
      },
      {
        id: "account-vercel",
        owner: "stuart",
        text: "Decide whether Vercel deployment should remain Stuart-owned/laptop-driven or whether the VPS needs limited Vercel deploy access for specific projects.",
      },
      {
        id: "account-telegram",
        owner: "stuart",
        text: "Decide whether the VPS-hosted OpenClaw instance should own the active Telegram bot connection, or whether Telegram remains on the current local instance until cutover day.",
        note: (
          <p>
            Telegram bot tokens are effectively production credentials for the messaging surface, so this deserves an explicit migration decision rather than accidental drift.
          </p>
        ),
      },
      {
        id: "account-models",
        owner: "shared",
        text: "Inventory which model/API keys the VPS genuinely needs for day-one automation and keep the set minimal.",
      },
    ],
  },
  {
    id: "server",
    title: "2. Create the Hetzner server",
    intro: (
      <p>
        First box goal: cheap, private-first, and good enough to host OpenClaw without prematurely over-optimizing. Current default is <strong>Hetzner Cloud</strong> with a portable mindset because Stuart is in Europe now but back in SF soon.
      </p>
    ),
    items: [
      { id: "server-region", owner: "stuart", text: "Choose a region (Germany/Falkenstein is fine for the first box unless you intentionally want a different long-term region)." },
      { id: "server-type", owner: "stuart", text: "Choose CX22 as the default box size." },
      { id: "server-image", owner: "stuart", text: "Choose Ubuntu LTS as the image." },
      { id: "server-hostname", owner: "stuart", text: "Set hostname to `clawdius-vps-01` (or another explicit hostname if preferred)." },
      { id: "server-ssh", owner: "stuart", text: "Attach your SSH public key to the server creation flow." },
    ],
  },
  {
    id: "base-hardening",
    title: "3. First login and base hardening",
    intro: (
      <p>
        Use root only for first bootstrap. Then create a long-term service/admin path and reduce surface area early.
      </p>
    ),
    items: [
      { id: "root-login", owner: "stuart", text: "SSH into the box as root once to do the initial bootstrap." },
      { id: "create-user", owner: "shared", text: "Create a long-term user called `clawdius` and grant sudo." },
      { id: "copy-ssh", owner: "shared", text: "Make sure your SSH key works for the `clawdius` user too." },
      {
        id: "disable-passwords",
        owner: "shared",
        text: "Disable password SSH auth once key-based access is confirmed.",
        note: <p>This is standard <Explain term="SSH hardening">Reducing remote access risk by allowing only key-based login and minimizing exposed auth methods.</Explain> and is worth doing early.</p>,
      },
      { id: "firewall", owner: "shared", text: "Enable a basic firewall and allow only SSH for now." },
      { id: "updates", owner: "shared", text: "Enable unattended security updates." },
    ],
  },
  {
    id: "tailscale",
    title: "4. Join the box to Tailscale",
    intro: (
      <p>
        This is the private-first access layer. You own the tailnet; the VPS joins as a node. The goal is to avoid exposing OpenClaw publicly by default.
      </p>
    ),
    items: [
      { id: "tailscale-install", owner: "shared", text: "Install Tailscale on the VPS." },
      {
        id: "tailscale-up",
        owner: "stuart",
        text: "Run `tailscale up` and authenticate the VPS into your tailnet.",
        note: <p><Explain term="tailnet">Your private Tailscale network. Devices in it can reach each other privately without opening public inbound services.</Explain></p>,
      },
      { id: "tailscale-admin", owner: "stuart", text: "Confirm the VPS appears in the Tailscale admin console." },
      { id: "tailscale-ssh", owner: "shared", text: "Confirm you can SSH to the VPS using its Tailscale identity / private tailnet path." },
    ],
  },
  {
    id: "runtime",
    title: "5. Install runtime basics",
    intro: (
      <p>
        Now make the box usable for OpenClaw, but don’t move everything over yet.
      </p>
    ),
    items: [
      { id: "node22", owner: "shared", text: "Install a current Node 22+ runtime compatible with the repo/tooling." },
      { id: "openclaw-install", owner: "shared", text: "Install OpenClaw on the VPS." },
      { id: "paths", owner: "shared", text: "Create runtime directories under `/srv/clawdius/` (workspace, repos, logs)." },
      {
        id: "ownership",
        owner: "shared",
        text: "Make `clawdius` the owner of the relevant `/srv/clawdius/*` paths.",
        note: <p>This keeps the service state isolated and makes reboot/service behavior more predictable.</p>,
      },
    ],
  },
  {
    id: "workspace",
    title: "6. Move only the minimum state first",
    intro: (
      <p>
        Don’t do a giant migration first. Copy the minimum needed for the box to become useful.
      </p>
    ),
    items: [
      { id: "copy-ops", owner: "shared", text: "Copy `clawdius/OPERATIONS.md`, `clawdius/TODOS.md`, workstreams, and relevant project status files." },
      { id: "copy-repos", owner: "shared", text: "Copy or clone only the repos needed for the first real workflow you want the VPS to run." },
      {
        id: "copy-secrets",
        owner: "stuart",
        text: "Provision only the minimum scoped secrets needed for the VPS runtime.",
        note: <p>Use revocable runtime secrets, not Stuart’s broad personal credential bundle.</p>,
      },
    ],
  },
  {
    id: "telegram-cutover",
    title: "7. Messaging and cutover plan",
    intro: (
      <p>
        Messaging is where migrations stop being abstract. We should decide explicitly how Telegram moves from the local instance to the VPS-hosted instance.
      </p>
    ),
    items: [
      {
        id: "telegram-mode",
        owner: "shared",
        text: "Choose the Telegram migration mode: blue/green-style validation path if the plugin/runtime supports parallel non-conflicting testing, otherwise explicit hard cutover.",
        note: (
          <p>
            <Explain term="blue/green">Run the new environment alongside the old one long enough to validate it, then switch traffic cleanly.</Explain> This is ideal when supported. If Telegram bot polling/webhook ownership can’t be shared safely, we do a deliberate <Explain term="hard cutover">Stop the old instance from owning the live bot connection, switch the token/runtime to the new instance, verify, and keep rollback steps ready.</Explain>.
          </p>
        ),
      },
      {
        id: "telegram-validate",
        owner: "shared",
        text: "Before switching the live bot, validate the VPS instance with non-critical checks: gateway health, outbound messaging path, and any safe test channel/surface available." ,
      },
      {
        id: "telegram-cutover-runbook",
        owner: "shared",
        text: "Write a short cutover runbook: what gets disabled locally, what gets enabled on the VPS, how success is checked, and how rollback works if Telegram behaves oddly.",
      },
    ],
  },
  {
    id: "service",
    title: "8. Run OpenClaw privately and survive reboot",
    intro: (
      <p>
        The VPS isn’t really ready until the service comes back cleanly after restart.
      </p>
    ),
    items: [
      { id: "gateway-config", owner: "shared", text: "Configure OpenClaw gateway/private-first defaults on the VPS." },
      { id: "service-install", owner: "shared", text: "Set up OpenClaw to run as a service on boot." },
      { id: "gateway-status", owner: "shared", text: "Verify `openclaw gateway status` works as expected." },
      { id: "reboot-test", owner: "shared", text: "Reboot the VPS and verify Tailscale + OpenClaw both come back cleanly." },
    ],
  },
  {
    id: "workflow",
    title: "9. Move one real workflow over",
    intro: (
      <p>
        A VPS is only “set up” once it does something useful. For us, the most natural proof is one real project-op / cron loop.
      </p>
    ),
    items: [
      { id: "cron-move", owner: "shared", text: "Recreate the first real cron/project-ops workflow on the VPS." },
      { id: "run-once", owner: "shared", text: "Observe at least one successful run and confirm it writes inspectable artifacts into the workspace." },
      { id: "review-output", owner: "shared", text: "Check that the output matches the existing file-backed ops model rather than creating mystery state." },
    ],
  },
  {
    id: "done",
    title: "10. Success criteria",
    intro: (
      <p>
        You can call v1 done when these are all true.
      </p>
    ),
    items: [
      { id: "success-private", owner: "shared", text: "The box is reachable privately over Tailscale." },
      { id: "success-openclaw", owner: "shared", text: "OpenClaw is installed, configured, and service-managed." },
      { id: "success-reboot", owner: "shared", text: "The VPS survives reboot without manual babysitting." },
      { id: "success-workflow", owner: "shared", text: "At least one real cron/project workflow runs successfully on it." },
      { id: "success-messaging", owner: "shared", text: "Telegram cutover is either safely completed or intentionally postponed with clear ownership documented." },
      { id: "success-no-public", owner: "shared", text: "Nothing important is publicly exposed by accident." },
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

        <section className="mt-8 grid gap-4 md:grid-cols-3">
          <div className="rounded-[1.75rem] border border-[#d2c0ff] bg-[#f3eeff] p-5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7d62b2]">Stuart-owned</div>
            <p className="mt-2 text-sm leading-6 text-[#4f3b7d]">Accounts, billing, root/admin ownership, tailnet control, bot-token ownership, and other high-blast-radius credentials stay with Stuart.</p>
          </div>
          <div className="rounded-[1.75rem] border border-[#d9ccb8] bg-[#f7f0e6] p-5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8c6b49]">Shared steps</div>
            <p className="mt-2 text-sm leading-6 text-[#644a31]">Configuration, machine bootstrap, validation, and migration planning can be done together with explicit checkpoints.</p>
          </div>
          <div className="rounded-[1.75rem] border border-[#c6dfd0] bg-[#edf8f1] p-5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#3f7b5d]">Clawdius-assisted</div>
            <p className="mt-2 text-sm leading-6 text-[#2e5e48]">Operational help, structure, docs, commands, validation logic, and low-risk setup guidance are what I’m for.</p>
          </div>
        </section>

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
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <OwnerBadge owner={item.owner} />
                        </div>
                        <div className="mt-2 text-[15px] leading-7 text-[#20160f]">{item.text}</div>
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
