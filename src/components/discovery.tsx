import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  Search,
  MapPin,
  ArrowRight,
  ArrowUpRight,
  GraduationCap,
  ShieldCheck,
  BookOpen,
  MessageSquare,
  SlidersHorizontal,
  X,
  Globe2,
} from "lucide-react";
import { directoryQuery } from "@/lib/queries";
import { Button } from "./ui/button";
import kuPhoto from "@/assets/kenyatta-campus.webp.asset.json";
import uonPhoto from "@/assets/nairobi-students.jpeg.asset.json";

export function universityPhoto(slug: string) {
  return slug === "kenyatta-university"
    ? kuPhoto.url
    : slug === "university-of-nairobi"
      ? uonPhoto.url
      : null;
}

export function Discovery({ full = false }: { full?: boolean }) {
  const { data } = useSuspenseQuery(directoryQuery);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("All types");
  const [country, setCountry] = useState("All countries");
  const [filters, setFilters] = useState(false);
  const universities = data.universities.filter(
    (u) =>
      `${u.name} ${u.city} ${u.country} ${u.description}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (type === "All types" || u.institution_type === type) &&
      (country === "All countries" || u.country === country),
  );
  return (
    <>
      <section className="discovery-intro">
        <img
          src={kuPhoto.url}
          alt="Kenyatta University's Mombasa campus"
          className="discovery-photo"
        />
        <div className="discovery-shade" />
        <div className="intro-content">
          <div className="mb-4 flex items-center gap-2 text-[11px] font-medium tracking-widest text-primary">
            <span className="status-dot" /> YOUR FUTURE, IN FOCUS
          </div>
          <h1 className="text-3xl font-bold leading-tight md:text-[42px]">
            {full ? (
              "Find your university."
            ) : (
              <>
                Your guide to
                <br />
                university life<span className="text-primary">.</span>
              </>
            )}
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-6 text-muted-foreground">
            Explore universities. Ask better questions. Find reliable answers.
            <br className="hidden md:block" /> Everything you need for your next chapter, in one
            place.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild>
              <Link to="/chat">
                <MessageSquare size={16} /> Ask Uni-Guide <ArrowUpRight size={16} />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/compare">Compare universities</Link>
            </Button>
          </div>
          <div className="stat-strip mt-8 max-w-md">
            {[
              [data.universities.length, "Universities"],
              [new Set(data.universities.map((u) => u.country)).size, "Countries"],
              [data.records.length, "Official records"],
            ].map(([n, l]) => (
              <div key={String(l)}>
                <div className="font-heading text-2xl font-bold">{n}</div>
                <div className="text-[10px] tracking-wider text-muted-foreground">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <div className="content-wrap">
        {!full && (
          <div className="mb-9 grid grid-cols-1 gap-5 border-b border-border pb-8 sm:grid-cols-3">
            {[
              [BuildingIcon, "Explore universities", "Find a place that feels like you."],
              [BookOpen, "Know your options", "From admissions to campus life."],
              [ShieldCheck, "Answers with sources", "Clarity, not guesswork."],
            ].map(([Icon, title, subtitle], i) => {
              const I = Icon as typeof BookOpen;
              return (
                <div key={i} className="flex items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-border bg-card text-primary">
                    <I size={19} />
                  </div>
                  <div>
                    <div className="text-xs font-semibold">{String(title)}</div>
                    <div className="mt-1 text-[11px] text-muted-foreground">{String(subtitle)}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <div className="mb-5 flex items-end justify-between gap-3">
          <div>
            <div className="mb-2 text-[10px] font-semibold tracking-widest text-primary">
              FIND YOUR PLACE
            </div>
            <h2 className="text-2xl font-bold">Explore universities</h2>
            <p className="mt-2 text-xs text-muted-foreground">
              Different paths. Endless possibilities. Start exploring.
            </p>
          </div>
          {!full && (
            <Link
              to="/universities"
              className="hidden items-center gap-2 text-xs text-primary sm:flex"
            >
              View all universities <ArrowRight size={15} />
            </Link>
          )}
        </div>
        <div className="mb-5 flex flex-wrap gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3 rounded-md border border-border bg-card px-4">
            <Search size={17} className="shrink-0 text-muted-foreground" />
            <input
              aria-label="Search universities"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search universities, cities, or interests..."
              className="h-11 w-full min-w-0 bg-transparent text-xs outline-none"
            />
            {search && (
              <Button
                variant="ghost"
                size="icon-sm"
                title="Clear search"
                onClick={() => setSearch("")}
              >
                <X />
              </Button>
            )}
          </div>
          <select
            aria-label="Country"
            className="filter-select text-xs"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
          >
            <option>All countries</option>
            {[...new Set(data.universities.map((u) => u.country))].sort().map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <Button variant="outline" className="h-11" onClick={() => setFilters(!filters)}>
            <SlidersHorizontal />
            Filters
          </Button>
        </div>
        {filters && (
          <div className="mb-5 flex items-center gap-3">
            <label className="text-xs text-muted-foreground">University type</label>
            <select
              aria-label="University type"
              className="filter-select text-xs"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option>All types</option>
              <option>Public</option>
              <option>Private</option>
            </select>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setType("All types");
                setCountry("All countries");
                setSearch("");
              }}
            >
              Reset
            </Button>
          </div>
        )}
        <div className="mb-4 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>
            <span className="font-medium text-foreground">{universities.length}</span> universities
            to explore
          </span>
          <span>Official university sources</span>
        </div>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-3">
          {universities.map((u) => (
            <article className="university-card" key={u.id}>
              <div className="relative">
                {universityPhoto(u.slug) ? (
                  <img
                    className="university-photo"
                    src={universityPhoto(u.slug) || ""}
                    alt={
                      u.slug === "kenyatta-university"
                        ? "Kenyatta University Mombasa campus"
                        : "University of Nairobi students"
                    }
                  />
                ) : (
                  <div className="flex h-[170px] items-center justify-center bg-secondary text-primary">
                    <GraduationCap size={50} />
                  </div>
                )}
                <span className="absolute left-3 top-3 rounded-sm border border-border bg-background px-2 py-1 text-[9px]">
                  {u.institution_type} university
                </span>
              </div>
              <div className="p-5">
                <div className="mb-3 flex items-center gap-2 text-[10px] text-muted-foreground">
                  <MapPin size={12} />
                  {u.city}, {u.country}
                </div>
                <Link
                  to="/universities/$slug"
                  params={{ slug: u.slug }}
                  className="font-heading text-lg font-bold"
                >
                  {u.name}
                </Link>
                <p className="mt-3 min-h-[54px] text-[12px] leading-[18px] text-muted-foreground">
                  {u.description}
                </p>
                <div className="mt-3 text-[10px] text-muted-foreground">
                  {data.records.filter((r) => r.university_id === u.id).length} published records
                </div>
                <div className="mt-4 flex items-center gap-2 text-[10px] text-primary">
                  <Globe2 size={12} /> Official source available
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                  <Link
                    to="/universities/$slug"
                    params={{ slug: u.slug }}
                    className="flex items-center gap-2 text-xs font-medium"
                  >
                    Explore university <ArrowRight size={14} />
                  </Link>
                  <Button asChild variant="ghost" size="sm">
                    <Link to="/chat" search={{ university: u.id }}>
                      <MessageSquare size={13} /> Ask AI
                    </Link>
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
        {!universities.length && (
          <div className="py-16 text-center">
            <GraduationCap className="mx-auto mb-4 text-muted-foreground" size={35} />
            <h3 className="font-semibold">
              {data.universities.length
                ? "No universities match your search"
                : "Your university directory starts here"}
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              {data.universities.length
                ? "Try a different university name or reset your filters."
                : "A platform administrator can add and publish university profiles."}
            </p>
          </div>
        )}
        {!full && (
          <section className="mt-9 flex flex-wrap items-center justify-between gap-6 border-y border-border py-7">
            <div className="flex items-center gap-4">
              <div className="text-primary">
                <MessageSquare size={28} />
              </div>
              <div>
                <h3 className="text-base font-semibold">Big questions. Clear answers.</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Ask about admissions, programs, or your next chapter.
                </p>
              </div>
            </div>
            <Button variant="outline" asChild>
              <Link to="/chat">
                Let’s talk <ArrowUpRight size={15} />
              </Link>
            </Button>
          </section>
        )}
        <footer className="mt-7 flex flex-wrap justify-between gap-3 text-[10px] text-muted-foreground">
          <span>© {new Date().getFullYear()} Uni-Guide. One Guide. Every University.</span>
          <span className="flex items-center gap-1.5">
            <ShieldCheck size={12} /> Built around reliable information.
          </span>
        </footer>
      </div>
    </>
  );
}

const BuildingIcon = GraduationCap;
