import { useState } from "react";
import { Copy, ExternalLink, Plug } from "lucide-react";
import { Button } from "@/components/ui/button";

const existingMcps = [
  {
    id: "sitenova-blog",
    name: "SiteNova Blog MCP",
    website: "https://sitenova.dev/blog",
    purpose: "Create blog drafts, read recent posts, manage the topic queue and retrieve SiteNova writing guidelines.",
    reference: "mcp-servers/sitenova-blog-mcp/index.js",
    endpoint: null,
    connection: "Local stdio",
    status: "Source available",
    detail: "Local stdio server forwarding to the blog-api Edge Function. Connection health has not been checked here.",
  },
  {
    id: "ai-insights",
    name: "AI Insights MCP",
    website: "https://ai-insights.sitenova.dev",
    purpose: "Manage AI Insights articles, drafts and images, with explicit approval for publishing.",
    reference: "ai-insights / supabase/functions/blog-mcp/README.md",
    endpoint: "https://gutvbukqlqutjwlbmfpr.supabase.co/functions/v1/blog-mcp",
    connection: "Streamable HTTP · Authentication: None (documented configuration)",
    status: "Deployment recorded · 13 Nov 2026",
    detail: "11 documented tools for articles and images. Codex chat ‘Make source credits optional’ records deployment of Edge Function version 10 and 29 passing tests on 13 November. Current connection health has not been checked.",
  },
  {
    id: "toolbox-public",
    name: "Toolbox Public MCP",
    website: "https://tools.sitenova.dev",
    purpose: "Run calculators, text utilities, password generation, QR codes and PDF operations. Public tools are separate from site administration.",
    reference: "sitenova-tools-hub / supabase/functions/public-tools-mcp/index.ts",
    endpoint: "https://mxbvbdnuqbsckmnfxtlq.supabase.co/functions/v1/public-tools-mcp",
    connection: "Streamable HTTP · Authentication: None (documented configuration)",
    status: "Live tests recorded · 10 Oct 2026",
    detail: "Codex chat ‘Assess admin page functionality’ and MCP-TEST-REPORT.md record 19 public tools passing live tests on version 3. Current connection health has not been checked.",
  },
  {
    id: "toolbox-admin",
    name: "Toolbox Admin MCP",
    website: "https://tools.sitenova.dev",
    purpose: "Manage tool drafts, publishing, visibility, categories, settings, analytics, revisions, exports, catalogue sync and sharing images.",
    reference: "sitenova-tools-hub / supabase/functions/admin-mcp/index.ts",
    endpoint: "https://mxbvbdnuqbsckmnfxtlq.supabase.co/functions/v1/admin-mcp",
    connection: "Streamable HTTP · Authentication: None (documented configuration)",
    status: "Live tests recorded · 10 Oct 2026",
    detail: "The same chat and test report record 14 admin actions passing live tests on version 3. The recorded endpoint permits management writes without authentication; current configuration has not been rechecked.",
  },
];

export default function ExistingMcpsSection() {
  const [search, setSearch] = useState("");
  const [copyStatus, setCopyStatus] = useState<Record<string, string>>({});
  async function copyEndpoint(id: string, endpoint: string) {
    try {
      await navigator.clipboard.writeText(endpoint);
      setCopyStatus(current => ({ ...current, [id]: "Endpoint copied." }));
    } catch {
      setCopyStatus(current => ({ ...current, [id]: "Copy unavailable. Select the endpoint and copy it manually." }));
    }
  }
  const query = search.trim().toLowerCase();
  const filtered = existingMcps.filter(mcp =>
    `${mcp.name} ${mcp.purpose} ${mcp.reference} ${mcp.endpoint ?? ""} ${mcp.status}`.toLowerCase().includes(query),
  );

  return (
    <section aria-labelledby="existing-mcps-heading" className="min-w-0 space-y-4 rounded-xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="existing-mcps-heading" className="flex items-center gap-2 text-xl font-semibold">
          <Plug className="h-5 w-5 shrink-0" aria-hidden="true" /> Existing MCPs
          <span className="rounded-full bg-muted px-2 py-0.5 text-sm">{existingMcps.length}</span>
        </h2>
        <p className="text-xs text-muted-foreground">Register updated 1 December 2026</p>
      </div>
      <p className="text-sm text-muted-foreground">Your MCP register for SiteNova, AI Insights and Toolbox. Website links open the related project; connection notes are recorded references, not live health checks.</p>
      <label className="grid gap-1 text-sm">
        Search existing MCPs
        <input className="w-full min-w-0 rounded-md border border-input bg-background p-2" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search by name, purpose or status" />
      </label>
      <div className="grid gap-3 md:grid-cols-2">
        {filtered.map(mcp => (
          <article key={mcp.id} className="min-w-0 space-y-3 rounded-lg border p-4">
            <h3 className="font-semibold">{mcp.name}</h3>
            <p className="inline-block rounded-full bg-muted px-2 py-1 text-xs">{mcp.status}</p>
            <p className="text-sm">{mcp.purpose}</p>
            <p className="break-words text-xs font-mono text-muted-foreground">{mcp.reference}</p>
            <p className="text-xs text-muted-foreground">{mcp.connection}</p>
            {mcp.endpoint && <div className="space-y-2">
              <label className="grid gap-1 text-xs font-medium">MCP endpoint
                <textarea aria-label={`${mcp.name} endpoint`} readOnly rows={3} value={mcp.endpoint} onFocus={event => event.currentTarget.select()} className="w-full min-w-0 resize-none rounded-md border border-input bg-background p-2 font-mono text-xs font-normal" />
              </label>
              <Button type="button" variant="outline" size="sm" className="min-h-11 gap-2" aria-label={`Copy ${mcp.name} endpoint`} onClick={() => void copyEndpoint(mcp.id, mcp.endpoint!)}>
                <Copy className="h-4 w-4" aria-hidden="true" /> Copy MCP endpoint
              </Button>
              {copyStatus[mcp.id] && <p role="status" className="text-xs text-muted-foreground">{copyStatus[mcp.id]}</p>}
            </div>}
            <p className="text-xs text-muted-foreground">{mcp.detail}</p>
            <a href={mcp.website} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 text-sm underline underline-offset-4">
              Open {mcp.name.replace(" MCP", "")} website <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </article>
        ))}
      </div>
      {!filtered.length && <p role="status" className="text-sm text-muted-foreground">No matching MCPs. Try another search.</p>}
    </section>
  );
}
