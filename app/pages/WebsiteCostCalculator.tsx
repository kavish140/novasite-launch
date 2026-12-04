import { useState } from "react";
import { Link } from "react-router";
import { CheckCircle2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { JsonLd } from "@/components/JsonLd";
import PageTransition from "@/components/PageTransition";
import { usePackagePricing } from "@/lib/package-pricing";

const TYPES = [
  { id: "landing", label: "Landing Page", description: "One page for a campaign, service or simple portfolio." },
  { id: "business", label: "Business Website", description: "Up to 5 pages with CMS integration for easy updates." },
  { id: "large", label: "Large Website", description: "More than 5 pages, multiple services or complex content." },
  { id: "ecom", label: "E-commerce Store", description: "Products, checkout, payment and order workflows." },
  { id: "webapp", label: "Custom Web App", description: "Accounts, dashboards, booking or custom integrations." },
] as const;
const FEATURES = [
  { id: "cms", label: "CMS / Blog", description: "Edit content or publish articles. CMS integration is included in Business; blog scope is agreed in the proposal." },
  { id: "seo", label: "Local SEO campaign", description: "Additional local content and search work beyond the package setup." },
  { id: "multilang", label: "Multiple languages", description: "Additional language versions, translated content and navigation." },
  { id: "maintenance", label: "Ongoing maintenance", description: "Agree updates, hosting support and minor changes separately." },
] as const;
const TIMELINES = ["Urgent (< 2 weeks)", "Normal (2-4 weeks)", "Flexible (1+ months)"] as const;

export default function WebsiteCostCalculator() {
  const { packages, available, starterPrice, businessPrice } = usePackagePricing();
  const [type, setType] = useState<string>("business");
  const [features, setFeatures] = useState<string[]>([]);
  const [timeline, setTimeline] = useState<string>(TIMELINES[1]);
  const selected = TYPES.find((item) => item.id === type)!;
  const amount = available && (type === "landing" || type === "business")
    ? packages[type === "landing" ? "starter" : "business"].startingPrice / 100 : undefined;
  const price = type === "landing" ? starterPrice : businessPrice;
  const selectedFeatures = FEATURES.filter((feature) => features.includes(feature.id));
  const estimate = amount === undefined ? "Custom quote" : `From ${price}`;
  const requirements = [
    "Website cost calculator request (Mumbai)",
    `Website type: ${selected.label}. Scope: ${selected.description}`,
    `Starting estimate: ${estimate}. Final scope and price require a fixed quote.`,
    "Included foundation: custom design, mobile-first development and basic technical SEO.",
    ...(type === "business" ? ["Business package includes CMS integration; detailed blog requirements to be agreed."] : []),
    `Selected features: ${selectedFeatures.map((feature) => feature.label).join(", ") || "None"}. Additional scope is quoted separately.`,
    `Requested timeline: ${timeline}. Delivery and any priority fee require confirmation.`,
    "Domain, hosting, platform subscriptions and ongoing support are agreed separately.",
  ].join("\n");
  const quoteState = {
    projectType: type === "large" ? "Business Website" : selected.label,
    packageName: type === "landing" ? "Starter" : type === "business" ? "Business" : "Premium",
    estimateTotal: amount, requirements, timeline,
  };
  const faqs = [
    { q: "How much does a website cost in Mumbai?", a: available ? `SiteNova landing pages start from ${starterPrice}; business websites with up to 5 pages and CMS integration start from ${businessPrice}. Larger websites, ecommerce and web apps need a custom quote. These are starting prices, not guaranteed final totals.` : "Current package pricing is unavailable. You can still select your requirements and request a fixed quote. Larger websites, ecommerce and web apps are scoped individually." },
    { q: "Why are landing pages and business websites priced differently?", a: "Starter covers a single page. Business covers up to 5 pages and includes CMS integration. Both include custom design, mobile-first development and basic technical SEO. Extra pages, content workflows and integrations change the scope." },
    { q: "Does CMS cost extra?", a: "CMS integration is included in the Business package. A CMS for Starter, or extra blog features, content migration and custom publishing workflows, are scoped in your quote. Mobile-first development is included in both packages." },
    { q: "What ongoing costs should I budget for?", a: "Domain registration, hosting, ecommerce platform subscriptions, paid services and optional maintenance can add ongoing costs. Their provider, amount and renewal terms are agreed separately; this calculator does not include them." },
    { q: "Is the estimate a fixed quote?", a: "The calculator shows the current package starting price and records your requested features and timing. It does not invent prices for additional scope or apply automatic discounts or rush fees. Request a fixed quote to confirm deliverables, exclusions, ongoing costs and schedule before proceeding." },
  ];
  const choiceClass = (active: boolean) => `min-w-0 rounded-xl border p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${active ? "border-primary bg-primary/5" : "border-border bg-card hover:border-primary/50"}`;

  return (
    <PageTransition>
      <JsonLd data={[
        { "@context": "https://schema.org", "@type": "WebApplication", name: "SiteNova Website Cost Calculator", url: "https://sitenova.dev/website-cost-calculator", description: "Plan a Mumbai business website using current package starting prices, then request a fixed quote for your selections.", applicationCategory: "BusinessApplication", operatingSystem: "All", offers: { "@type": "Offer", price: "0", priceCurrency: "INR", description: "Free calculator" } },
        { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
        { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: "https://sitenova.dev/" }, { "@type": "ListItem", position: 2, name: "Website Cost Calculator", item: "https://sitenova.dev/website-cost-calculator" }] },
      ]} />
      <div className="studio-page studio-website-cost-calculator min-h-screen bg-background text-foreground">
        <Navbar />
        <main className="pb-20">
          <section className="studio-service-hero px-6 pb-10 pt-32">
            <div className="mx-auto max-w-4xl text-center">
              <p className="mb-4 text-sm font-semibold text-primary">Free planning tool · No login required</p>
              <h1 className="font-heading text-4xl font-extrabold tracking-tight sm:text-6xl">Website cost calculator for Mumbai businesses</h1>
              <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground">Choose your website, features and timing. See the package starting price and send your selections to SiteNova for a fixed quote.</p>
              <p className="mt-4 text-sm text-muted-foreground">{available ? `Landing pages from ${starterPrice} · Business websites from ${businessPrice}, including CMS integration.` : "Current package prices are unavailable. You can still plan your project and request a quote."}</p>
              <Link to="/pricing" className="mt-4 inline-block text-sm underline underline-offset-4">Compare package inclusions</Link>
            </div>
          </section>
          <section aria-label="Website cost calculator" className="mx-auto grid max-w-7xl items-start gap-8 px-6 py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
            <div className="min-w-0 space-y-6">
              <fieldset className="rounded-2xl border border-border p-5 sm:p-7">
                <legend className="px-2 text-lg font-bold">1. Choose your website type</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {TYPES.map((item) => <button key={item.id} id={`tier-${item.id}`} type="button" aria-pressed={type === item.id} onClick={() => setType(item.id)} className={choiceClass(type === item.id)}>
                    <span className="block font-semibold">{item.label}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">{item.description}</span>
                    <span className="mt-3 block text-sm font-semibold text-primary">{available && (item.id === "landing" || item.id === "business") ? `From ${item.id === "landing" ? starterPrice : businessPrice}` : "Custom quote"}</span>
                  </button>)}
                </div>
              </fieldset>
              <fieldset className="rounded-2xl border border-border p-5 sm:p-7">
                <legend className="px-2 text-lg font-bold">2. Tell us about extra requirements</legend>
                <p className="mb-4 text-sm text-muted-foreground">Mobile-first design and basic technical SEO are included. Features below record your needs; additional scope requires a quote.</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {FEATURES.map((feature) => <button key={feature.id} id={`addon-${feature.id}`} type="button" aria-pressed={features.includes(feature.id)} onClick={() => setFeatures((previous) => previous.includes(feature.id) ? previous.filter((id) => id !== feature.id) : [...previous, feature.id])} className={choiceClass(features.includes(feature.id))}>
                    <span className="block font-semibold">{feature.label}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">{feature.description}</span>
                    <span className="mt-3 block text-sm font-semibold text-primary">{feature.id === "cms" && type === "business" ? "CMS integration included" : "Scope and price by quote"}</span>
                  </button>)}
                </div>
              </fieldset>
              <fieldset className="rounded-2xl border border-border p-5 sm:p-7">
                <legend className="px-2 text-lg font-bold">3. Choose your preferred timing</legend>
                <p className="mb-4 text-sm text-muted-foreground">Timing depends on content readiness and scope. We confirm the schedule and any priority fee in your proposal.</p>
                <div className="grid gap-3 sm:grid-cols-3">{TIMELINES.map((item) => <button type="button" key={item} aria-pressed={timeline === item} onClick={() => setTimeline(item)} className={choiceClass(timeline === item)}>{item}</button>)}</div>
              </fieldset>
            </div>
            <aside className="min-w-0 rounded-2xl border border-primary/30 bg-card p-5 sm:p-7 lg:sticky lg:top-28" aria-label="Your estimate">
              <p className="text-sm font-semibold text-primary">Your starting estimate</p>
              <p className="mt-2 break-words text-3xl font-extrabold" aria-live="polite" aria-atomic="true">{estimate}</p>
              <p className="mt-3 text-sm text-muted-foreground">{amount === undefined ? "We need your scope before pricing this project." : "Package starting price, subject to agreed scope. Extra requirements are quoted separately."}</p>
              <dl className="mt-6 space-y-3 text-sm">
                <div><dt className="font-semibold">Website</dt><dd>{selected.label}</dd></div>
                <div><dt className="font-semibold">Features requested</dt><dd>{selectedFeatures.map((feature) => feature.label).join(", ") || "No extra requirements selected"}</dd></div>
                <div><dt className="font-semibold">Preferred timing</dt><dd>{timeline}</dd></div>
              </dl>
              <ul className="mt-5 space-y-2 text-sm text-muted-foreground">{["Custom design", "Mobile-first development", "Basic technical SEO", ...(type === "business" ? ["CMS integration included"] : [])].map((item) => <li key={item} className="flex gap-2"><CheckCircle2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />{item}</li>)}</ul>
              <p className="mt-5 text-sm text-muted-foreground">Domain, hosting, platform subscriptions and ongoing support are agreed separately.</p>
              <Link to="/quote" state={quoteState} className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-primary px-4 py-3 text-center font-semibold text-primary-foreground">Request a fixed quote</Link>
              <p className="mt-3 text-sm text-muted-foreground">Your estimate and selections carry into the enquiry. No payment required.</p>
            </aside>
          </section>
          <section className="mx-auto max-w-7xl px-6 py-10" aria-labelledby="examples-title">
            <h2 id="examples-title" className="text-3xl font-bold">Two Mumbai website budget examples</h2>
            <p className="mt-3 text-muted-foreground">Illustrative scopes, not completed client projects. These use the same current package prices as the calculator.</p>
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              <article className="rounded-2xl border border-border bg-card p-6"><h3 className="text-xl font-bold">A Mulund tutor’s campaign landing page</h3><p className="mt-3">One page with course details, tutor introduction and an enquiry form. Choose Landing Page, no extra requirements and normal timing.</p><p className="mt-3 font-semibold">{available ? `Starter ${starterPrice} + no additional scope = starting estimate ${starterPrice}.` : "Starter pricing is unavailable; request a current quote."}</p><p className="mt-3 text-sm text-muted-foreground">Mobile-first design and basic technical SEO are included. Domain and hosting are separate; enrolment payments or a CMS require additional scoping.</p></article>
              <article className="rounded-2xl border border-border bg-card p-6"><h3 className="text-xl font-bold">A Dadar consultant’s business website</h3><p className="mt-3">Five pages: Home, About, Services, Articles and Contact. Choose Business Website, CMS / Blog and normal timing. Agree the article workflow in the proposal.</p><p className="mt-3 font-semibold">{available ? `Business ${businessPrice} + included CMS integration ₹0 extra = starting estimate ${businessPrice}.` : "Business pricing is unavailable; request a current quote."}</p><p className="mt-3 text-sm text-muted-foreground">Content migration, extra languages or booking integrations need a custom quote. Domain, hosting and ongoing maintenance are separate.</p></article>
            </div>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm underline underline-offset-4"><Link to="/services/business-websites">Business website scope</Link><Link to="/services/ecommerce">Plan an ecommerce store</Link><Link to="/services/web-applications">Plan a custom web app</Link><Link to="/free-audit">Already have a website? Request an audit</Link></div>
          </section>
          <section className="mx-auto max-w-3xl px-6 py-10" aria-labelledby="faq-title">
            <h2 id="faq-title" className="mb-6 text-3xl font-bold">Website cost questions</h2>
            <div className="space-y-3">{faqs.map(({ q, a }) => <details key={q} className="rounded-xl border border-border bg-card p-5"><summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-3 text-muted-foreground">{a}</p></details>)}</div>
            <Link to="/quote" state={quoteState} className="mt-7 inline-flex min-h-12 items-center justify-center rounded-xl bg-primary px-6 py-3 font-semibold text-primary-foreground">Request a fixed quote</Link>
          </section>
        </main>
        <Footer />
      </div>
    </PageTransition>
  );
}
