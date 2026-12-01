import ScheduledCallsTab from "./tabs/ScheduledCallsTab";
import { useScheduledCalls } from "./hooks/useScheduledCalls";
import { useEffect, useState, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { supabase } from "@/lib/supabaseClient";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { AnimatePresence, m as motion } from "framer-motion";
import "./admin.css";

// Shared components
import AdminSidebar, { AdminTab } from "./components/AdminSidebar";
import AdminHeader, { TAB_LABELS, TAB_DESCRIPTIONS } from "./components/AdminHeader";
import ConfirmDialog from "./components/ConfirmDialog";
import CommandPalette from "./components/CommandPalette";

// Tab components
import OverviewTab from "./tabs/OverviewTab";
import LeadsTab from "./tabs/LeadsTab";
import AdLeadsTab from "./tabs/AdLeadsTab";
import AdsInquiriesTab from "./tabs/AdsInquiriesTab";
import AnalyticsTab from "./tabs/AnalyticsTab";
import BlogsTab from "./tabs/BlogsTab";
import DraftsTab from "./tabs/DraftsTab";
import TopicsTab from "./tabs/TopicsTab";
import QuoteRequestsTab from "./tabs/QuoteRequestsTab";
import SettingsTab from "./tabs/SettingsTab";
import ActivityLogTab from "./tabs/ActivityLogTab";
import PaymentsTab from "./tabs/PaymentsTab";
import PortfolioTab from "./tabs/PortfolioTab";
import ExistingMcpsSection from "./components/ExistingMcpsSection";
import {usePackagePricing} from "@/lib/package-pricing";
import PaymentAlerts from "./components/PaymentAlerts";
import {usePaymentHealth} from "./hooks/usePaymentHealth";
import {paymentAlertCount} from "@/lib/payment-health";

// Realtime hook
import { useRealtimeLeads } from "./hooks/useRealtimeLeads";


// ─── Shared types (exported so tab files can import them) ────────────────────
export type AuditRequest = {
  id: string;
  name: string;
  email: string;
  mobile: string;
  website_url: string;
  status: "pending" | "completed";
  source?: string | null;
  created_at: string;
};

export type BlankMeta = {
  id: string;
  label: string;
  guideline: string;
  location: string;
  filled: boolean;
  filled_content: string | null;
};

export type BlogPost = {
  id: string;
  title: string;
  slug: string;
  excerpt?: string;
  canonical_url?: string | null;
  content?: string;
  tags?: string[];
  status: "draft" | "review" | "published" | "archived";
  source: "manual" | "ai";
  blanks_metadata: BlankMeta[];
  ai_model?: string | null;
  ai_prompt_used?: string | null;
  reviewed_at?: string | null;
  reviewed_by?: string | null;
  updated_at?: string | null;
  published_at?: string | null;
  created_at: string;
};

export type AdsInquiry = {
  id: string;
  name: string;
  phone: string;
  business_name: string;
  platform: string;
  monthly_budget: string;
  industry: string;
  goals: string;
  status: "new" | "contacted" | "closed";
  created_at: string;
};

export type PageView = {
  id: string;
  page: string;
  referrer: string | null;
  created_at: string;
};

export type QuoteRequest = {
  id: string;
  name: string;
  email: string;
  mobile?: string | null;
  business_name?: string | null;
  source?: string | null;
  package_name?: string | null;
  submission_id?: string | null;
  project_type?: string | null;
  budget?: string | null;
  timeline?: string | null;
  requirements?: string | null;
  status: "new" | "contacted" | "converted" | "lost";
  created_at: string;
};

export type LeadNote = {
  id: string;
  lead_type: string;
  lead_id: string;
  note: string;
  created_at: string;
};
// ────────────────────────────────────────────────────────────────────────────

export default function AdminDashboard() {
  const {checkoutOrigin}=usePackagePricing();
  const [tabParams, setTabParams] = useSearchParams();
  const requestedTab = tabParams.get("tab") || "overview";
  const activeTab: AdminTab = Object.prototype.hasOwnProperty.call(TAB_LABELS, requestedTab)
    ? requestedTab as AdminTab
    : "overview";
  const setActiveTab = useCallback((tab: AdminTab) => {
    setTabParams(previous => {
      const next = new URLSearchParams(previous);
      next.set("tab", tab);
      return next;
    }, { replace: true });
  }, [setTabParams]);
  const paymentHealth=usePaymentHealth();
  const scheduled = useScheduledCalls(activeTab === "overview" || activeTab === "scheduled_calls");
  const upcomingCalls = scheduled.calls.filter(c => c.status === "scheduled" && Date.parse(c.ends_at) >= Date.now()).length;
  const [requests, setRequests] = useState<AuditRequest[]>([]);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [pageViews, setPageViews] = useState<PageView[]>([]);
  const [adsInquiries, setAdsInquiries] = useState<AdsInquiry[]>([]);
  const [quoteRequests, setQuoteRequests] = useState<QuoteRequest[]>([]);
  const [loading, setLoading] = useState(true);

  // ── Confirm dialog state (reusable for single + bulk deletes) ────────────
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState<{
    title: string;
    description: string;
    onConfirm: () => Promise<void>;
  }>({ title: "", description: "", onConfirm: async () => {} });

  // ── Command palette ────────────────────────────────────────────────────
  const [cmdOpen, setCmdOpen] = useState(false);

  const navigate = useNavigate();
  const { toast } = useToast();

  // Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // ── Activity log helper ────────────────────────────────────────────────
  const logActivity = useCallback(async (
    action: string,
    entity_type: string,
    entity_id?: string,
    details?: Record<string, unknown>
  ) => {
    try {
      await supabase.from("activity_log").insert([{ action, entity_type, entity_id, details }]);
    } catch {
      // non-blocking — log failures silently
    }
  }, []);


  // ── Realtime subscriptions ─────────────────────────────────────────────
  useRealtimeLeads({
    onNewAuditRequest: (record) => {
      setRequests((prev) => [record, ...prev]);
      const label = record.source === "paid_ad" ? "Ad Lead" : "Audit Request";
      toast({ title: `🔔 New ${label}`, description: `${record.name} just submitted.` });
    },
    onNewQuoteRequest: (record) => {
      setQuoteRequests((prev) => [record, ...prev]);
      toast({ title: "🔔 New Quote Request", description: `${record.name} just submitted.` });
    },
    onNewAdsInquiry: (record) => {
      setAdsInquiries((prev) => [record, ...prev]);
      toast({ title: "🔔 New Ads Inquiry", description: `${record.name} just submitted.` });
    },
  });

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Data fetching ──────────────────────────────────────────────────────────
  const fetchData = async () => {
    setLoading(true);
    try {
      const [reqRes, postsRes, pvRes, adsRes, quoteRes] = await Promise.all([
        supabase.from("audit_requests").select("*").order("created_at", { ascending: false }),
        supabase.from("blog_posts").select("*").order("created_at", { ascending: false }),
        supabase.from("page_views").select("*").eq("page", "/lp/web-design").order("created_at", { ascending: false }),
        supabase.from("ads_inquiries").select("*").order("created_at", { ascending: false }),
        supabase.from("quote_requests").select("*").order("created_at", { ascending: false }),
      ]);

      if (reqRes.error) throw reqRes.error;
      if (postsRes.error) throw postsRes.error;
      if (!pvRes.error) setPageViews(pvRes.data ?? []);
      if (!adsRes.error) setAdsInquiries(adsRes.data ?? []);
      if (!quoteRes.error) setQuoteRequests(quoteRes.data ?? []);

      setRequests(reqRes.data ?? []);
      setPosts(postsRes.data ?? []);
    } catch (error) {
      console.error("Error fetching admin data:", error);
      toast({ title: "Error", description: "Failed to load dashboard data.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // ── Single-row mutations ───────────────────────────────────────────────────
  const updateRequestStatus = async (id: string, newStatus: "pending" | "completed") => {
    const prev = requests.find((r) => r.id === id);
    try {
      const { data, error } = await supabase
        .from("audit_requests").update({ status: newStatus }).eq("id", id).select();
      if (error) throw error;
      if (!data || data.length === 0)
        throw new Error("Update failed — check Supabase RLS policies for 'audit_requests'.");
      setRequests((prev2) => prev2.map((r) => (r.id === id ? { ...r, status: newStatus } : r)));
      toast({ title: "Success", description: `Request marked as ${newStatus}.` });
      logActivity("status_change", "audit_request", id, {
        old_status: prev?.status, new_status: newStatus, lead_name: prev?.name,
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Failed to update request.";
      toast({ title: "Update Failed", description: msg, variant: "destructive" });
    }
  };

  const updateInquiryStatus = async (id: string, newStatus: AdsInquiry["status"]) => {
    try {
      const { error } = await supabase.from("ads_inquiries").update({ status: newStatus }).eq("id", id);
      if (error) throw error;
      setAdsInquiries((prev) => prev.map((i) => (i.id === id ? { ...i, status: newStatus } : i)));
      toast({ title: "Updated", description: `Inquiry status set to "${newStatus}".` });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Failed to update inquiry.";
      toast({ title: "Update Failed", description: msg, variant: "destructive" });
    }
  };

  const updateQuoteStatus = async (id: string, newStatus: QuoteRequest["status"]) => {
    try {
      const { error } = await supabase.from("quote_requests").update({ status: newStatus }).eq("id", id);
      if (error) throw error;
      setQuoteRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status: newStatus } : r)));
      toast({ title: "Updated", description: `Quote status set to "${newStatus}".` });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Failed to update quote request.";
      toast({ title: "Update Failed", description: msg, variant: "destructive" });
    }
  };

  // ── Bulk mutations ─────────────────────────────────────────────────────────
  const bulkUpdateRequestStatus = async (ids: string[], newStatus: "pending" | "completed") => {
    try {
      const { error } = await supabase
        .from("audit_requests").update({ status: newStatus }).in("id", ids);
      if (error) throw error;
      setRequests((prev) => prev.map((r) => (ids.includes(r.id) ? { ...r, status: newStatus } : r)));
      toast({ title: "Done", description: `${ids.length} request${ids.length > 1 ? "s" : ""} marked as ${newStatus}.` });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Bulk update failed.";
      toast({ title: "Error", description: msg, variant: "destructive" });
    }
  };

  const bulkDeleteRequests = async (ids: string[]) => {
    try {
      const { error } = await supabase.from("audit_requests").delete().in("id", ids);
      if (error) throw error;
      setRequests((prev) => prev.filter((r) => !ids.includes(r.id)));
      toast({ title: "Deleted", description: `${ids.length} request${ids.length > 1 ? "s" : ""} deleted.` });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Bulk delete failed.";
      toast({ title: "Error", description: msg, variant: "destructive" });
    }
  };

  const bulkUpdateQuoteStatus = async (ids: string[], newStatus: QuoteRequest["status"]) => {
    try {
      const { error } = await supabase
        .from("quote_requests").update({ status: newStatus }).in("id", ids);
      if (error) throw error;
      setQuoteRequests((prev) => prev.map((r) => (ids.includes(r.id) ? { ...r, status: newStatus } : r)));
      toast({ title: "Done", description: `${ids.length} quote${ids.length > 1 ? "s" : ""} updated.` });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Bulk update failed.";
      toast({ title: "Error", description: msg, variant: "destructive" });
    }
  };

  // ── Delete blog post ───────────────────────────────────────────────────────
  const handleDeleteClick = (id: string) => {
    const post = posts.find((p) => p.id === id);
    setConfirmConfig({
      title: "Delete Blog Post?",
      description: "This will permanently delete the post and cannot be undone.",
      onConfirm: async () => {
        const { data, error } = await supabase
          .from("blog_posts").delete().eq("id", id).select();
        if (error) throw error;
        if (!data || data.length === 0)
          throw new Error("Delete failed — check Supabase RLS policies for 'blog_posts'.");
        setPosts((prev) => prev.filter((p) => p.id !== id));
        toast({ title: "Deleted", description: "Blog post deleted." });
        logActivity("blog_deleted", "blog_post", id, { title: post?.title });
      },
    });
    setConfirmOpen(true);
  };

  // ── Open confirm helper (used by tabs for bulk delete) ─────────────────────
  const openConfirm = (
    title: string,
    description: string,
    onConfirm: () => Promise<void>
  ) => {
    setConfirmConfig({ title, description, onConfirm });
    setConfirmOpen(true);
  };

  // ── Update blog post status ────────────────────────────────────────────────
  const updatePostStatus = async (id: string, newStatus: BlogPost["status"]) => {
    const prev = posts.find((p) => p.id === id);
    try {
      const updates: Partial<BlogPost> & { published_at?: string | null } = {
        status: newStatus,
        updated_at: new Date().toISOString(),
      };
      // Set published_at when first publishing
      if (newStatus === "published" && !prev?.published_at) {
        updates.published_at = new Date().toISOString();
      }
      // Set reviewed_at when moving to review or publishing
      if (newStatus === "review" || newStatus === "published") {
        updates.reviewed_at = new Date().toISOString();
      }
      const { error } = await supabase
        .from("blog_posts")
        .update(updates)
        .eq("id", id);
      if (error) throw error;
      setPosts((prev2) =>
        prev2.map((p) => (p.id === id ? { ...p, ...updates } : p))
      );
      toast({
        title: "Post Updated",
        description: `"${prev?.title}" is now ${newStatus}.`,
      });
      logActivity("post_status_change", "blog_post", id, {
        old_status: prev?.status,
        new_status: newStatus,
        title: prev?.title,
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Failed to update post status.";
      toast({ title: "Update Failed", description: msg, variant: "destructive" });
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/admin");
  };

  // ── Export helpers ─────────────────────────────────────────────────────────
  const handleExportCSV = () => {
    if (requests.length === 0) {
      toast({ title: "No Data", description: "There are no requests to export." });
      return;
    }
    const headers = ["Date", "Name", "Email", "Mobile", "Website", "Status", "Source"];
    const csvRows = [headers.join(",")];
    requests.forEach((req) => {
      const row = [
        format(new Date(req.created_at), "yyyy-MM-dd HH:mm:ss"),
        `"${req.name.replace(/"/g, '""')}"`,
        `"${req.email.replace(/"/g, '""')}"`,
        `"${(req.mobile || "").replace(/"/g, '""')}"`,
        `"${req.website_url.replace(/"/g, '""')}"`,
        req.status,
        req.source ?? "organic",
      ];
      csvRows.push(row.join(","));
    });
    const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.setAttribute("download", `sitenova-leads-${format(new Date(), "yyyy-MM-dd")}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast({ title: "Export started" });
  };

  const handleCopyBlogs = () => {
    if (posts.length === 0) {
      toast({ title: "No Data", description: "No blog posts to copy." });
      return;
    }
    navigator.clipboard
      .writeText(JSON.stringify(posts, null, 2))
      .then(() => toast({ title: "Copied!", description: "All blog data copied as JSON." }))
      .catch(() => toast({ title: "Error", description: "Failed to copy.", variant: "destructive" }));
  };

  // ── Derived ────────────────────────────────────────────────────────────────
  const allAdLeads = requests.filter((r) => r.source === "paid_ad");
  const aiDraftsPending = posts.filter((p) => p.status === "draft" && p.source === "ai").length;
  // Topics in queue: fetched separately by TopicsTab itself; pass 0 as placeholder
  // (OverviewTab shows what it receives — TopicsTab owns the DB query)
  const [topicsInQueue, setTopicsInQueue] = useState(0);
  // Fetch topics count once on mount
  useEffect(() => {
    supabase
      .from("blog_topics")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending")
      .then(({ count }) => { if (count !== null) setTopicsInQueue(count); });
  }, []);

  const badges = {
    payments: paymentHealth.isAdmin&&paymentHealth.health?paymentAlertCount(paymentHealth.health,paymentHealth.clock):0,
    scheduled_calls: upcomingCalls,
    leads:          requests.filter((r) => r.status !== "completed" && r.source !== "paid_ad").length,
    quote_requests: quoteRequests.filter((r) => r.status === "new").length,
    ad_leads:       allAdLeads.filter((r) => r.status !== "completed").length,
    ads_inquiries:  adsInquiries.filter((i) => i.status === "new").length,
    drafts:         posts.filter((p) => p.status === "draft" && p.source === "ai").length,
  };

  // ── Tab content map ────────────────────────────────────────────────────────
  const tabContent: Record<AdminTab, React.ReactNode> = {
    existing_mcps: paymentHealth.isAdmin ? <ExistingMcpsSection /> : <p>Checking administrator access…</p>,
    portfolio: <PortfolioTab />,
    payments: paymentHealth.isAdmin?<PaymentsTab health={paymentHealth.health} refreshHealth={paymentHealth.refresh} now={paymentHealth.clock}/>:<p>Checking admin access…</p>,
    scheduled_calls: <ScheduledCallsTab {...scheduled} />,
    overview: (
      <OverviewTab
        loading={loading}
        quoteRequests={quoteRequests}
        onTabChange={setActiveTab}
        upcomingCalls={scheduled.error ? null : upcomingCalls}
        requests={requests}
        posts={posts}
        allAdLeads={allAdLeads}
        aiDraftsPending={aiDraftsPending}
        topicsInQueue={topicsInQueue}
      />
    ),
    leads: (
      <LeadsTab
        requests={requests}
        loading={loading}
        onUpdateStatus={updateRequestStatus}
        onBulkResolve={(ids) => bulkUpdateRequestStatus(ids, "completed")}
        onBulkDelete={(ids) =>
          openConfirm(
            `Delete ${ids.length} lead${ids.length > 1 ? "s" : ""}?`,
            "This will permanently delete the selected audit requests.",
            () => bulkDeleteRequests(ids)
          )
        }
      />
    ),
    quote_requests: (
      <QuoteRequestsTab
        quoteRequests={quoteRequests}
        loading={loading}
        onUpdateStatus={updateQuoteStatus}
        onBulkResolve={(ids) => bulkUpdateQuoteStatus(ids, "contacted")}
      />
    ),
    ad_leads: (
      <AdLeadsTab
        allAdLeads={allAdLeads}
        loading={loading}
        onUpdateStatus={updateRequestStatus}
        onBulkResolve={(ids) => bulkUpdateRequestStatus(ids, "completed")}
        onBulkDelete={(ids) =>
          openConfirm(
            `Delete ${ids.length} ad lead${ids.length > 1 ? "s" : ""}?`,
            "This will permanently delete the selected ad leads.",
            () => bulkDeleteRequests(ids)
          )
        }
      />
    ),
    ads_inquiries: (
      <AdsInquiriesTab
        adsInquiries={adsInquiries}
        loading={loading}
        onUpdateInquiryStatus={updateInquiryStatus}
      />
    ),
    analytics: (
      <AnalyticsTab pageViews={pageViews} allAdLeads={allAdLeads} loading={loading} />
    ),
    blogs: (
      <BlogsTab
        posts={posts}
        loading={loading}
        onDeletePost={handleDeleteClick}
        onUpdatePostStatus={updatePostStatus}
      />
    ),
    drafts: (
      <DraftsTab
        posts={posts}
        loading={loading}
        onDeletePost={handleDeleteClick}
        onUpdatePostStatus={updatePostStatus}
      />
    ),
    topics: <TopicsTab />,
    settings: <SettingsTab isPaymentAdmin={paymentHealth.isAdmin} />,
    activity_log: <ActivityLogTab />,
  };

  return (
    <SidebarProvider className="admin-workspace">
      <AdminSidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        badges={badges}
        onLogout={handleLogout}
      />

      <SidebarInset className="min-w-0 bg-background">
        <AdminHeader
          activeTab={activeTab}
          loading={loading}
          onRefresh={() => { fetchData(); scheduled.refresh(); void paymentHealth.refresh(); }}
          onExportCSV={handleExportCSV}
          onCopyBlogs={handleCopyBlogs}
          onSearch={() => setCmdOpen(true)}
        />

        <div className="admin-content mx-auto w-full max-w-[1600px] flex-1 p-4 pb-20 sm:p-8 lg:p-10">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[.2em] text-primary">SiteNova workspace</p>
              <h1 className="font-heading text-3xl font-semibold tracking-tight">{TAB_LABELS[activeTab]}</h1>
              <p className="mt-2 max-w-xl text-sm text-muted-foreground">{TAB_DESCRIPTIONS[activeTab]}</p>
            </div>
            <span className="rounded-lg border border-border bg-card px-3 py-2 text-xs text-muted-foreground">{new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" }).format(new Date())}</span>
          </div>
          {activeTab==="payments" ? <details className="mb-4 rounded-lg border border-border px-4 py-3"><summary className="cursor-pointer text-sm font-medium">Payment alerts{paymentHealth.health?` · ${paymentAlertCount(paymentHealth.health,paymentHealth.clock)} review flags`:""}</summary><div className="mt-3"><PaymentAlerts health={paymentHealth.health} isAdmin={paymentHealth.isAdmin} error={paymentHealth.error} now={paymentHealth.clock} onOpen={()=>setActiveTab("payments")}/></div></details> : <PaymentAlerts health={paymentHealth.health} isAdmin={paymentHealth.isAdmin} error={paymentHealth.error} now={paymentHealth.clock} onOpen={()=>setActiveTab("payments")}/>}
          {checkoutOrigin && <aside className="mb-6 rounded-xl border border-primary/30 p-4 text-sm"><p>You’re connected to real SiteNova data. Saved admin changes affect the live site. New payment checkouts open on sitenova.dev.</p><a href={`${checkoutOrigin}/admin/dashboard`} className="mt-3 inline-block font-semibold underline">Open live admin for checkout and payment tracking</a></aside>}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              {tabContent[activeTab]}
            </motion.div>
          </AnimatePresence>
        </div>
      </SidebarInset>

      {/* Centralised confirm dialog — handles blog deletes + bulk deletes */}
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={confirmConfig.title}
        description={confirmConfig.description}
        confirmLabel="Delete"
        onConfirm={confirmConfig.onConfirm}
      />

      {/* Command palette — Cmd+K / Ctrl+K */}
      <CommandPalette
        open={cmdOpen}
        onOpenChange={setCmdOpen}
        onTabChange={setActiveTab}
        requests={requests}
        quoteRequests={quoteRequests}
      />
    </SidebarProvider>
  );
}
