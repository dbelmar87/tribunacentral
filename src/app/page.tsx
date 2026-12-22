import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import WeeklyPoll from "@/components/WeeklyPoll";
import Navbar from "@/components/Navbar/Navbar";
import TodayMatchesWidget from "@/components/TodayMatchesWidget";
import AtpRankingWidget from "@/components/AtpRankingWidget";
import StandingsWidget from "@/components/StandingsWidget";
import { Suspense } from "react";

interface Article {
  id: string;
  title: string;
  slug: string;
  content: string;
  sport: string;
  section: string;
  display_badge?: string | null;
  is_chilean?: boolean;
  priority_score?: number;
  cover_image: string;
  created_at: string;
}

// Sin "use cache" ni cacheLife: consulta directa y fresca en cada visita
async function getPublishedArticles(): Promise<Article[]> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return [];
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  const { data } = await supabase
    .from("articles")
    .select("*")
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(15);

  if (!data || data.length === 0) return [];

  // Promueve como nota principal la noticia chilena más reciente de las últimas 24h (si existe)
  const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
  const recentChileanIndex = data.findIndex(
    (art) =>
      (art.is_chilean || art.section === "chilenos") &&
      new Date(art.created_at).getTime() >= oneDayAgo
  );

  if (recentChileanIndex > 0) {
    const [topChilean] = data.splice(recentChileanIndex, 1);
    data.unshift(topChilean);
  }

  return data.slice(0, 7);
}

function getArticleCoverUrl(article: Article): string {
  const img = (article.cover_image || "").trim();
  const isBrokenRootUrl =
    img === "https://unsplash.com" ||
    img === "://unsplash.com" ||
    img === "https://wikimedia.org";

  if (img && img.startsWith("http") && !isBrokenRootUrl) {
    return img;
  }

  const params = new URLSearchParams({
    title: article.title,
    sport: article.sport || "football",
    tag: article.display_badge || article.section || "noticias",
  });
  return `/api/og?${params.toString()}`;
}

// Subcomponente asíncrono envuelto en <Suspense>
async function NewsFeed() {
  const articles = await getPublishedArticles();
  const featuredArticle = articles[0] || null;
  const restArticles = articles.slice(1);

  return (
    <div className="space-y-8 lg:col-span-8">
      {featuredArticle ? (
        <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
          <Link href={`/noticia/${featuredArticle.slug}`}>
            <div className="relative aspect-[1200/630] w-full bg-slate-900">
              <img
                src={getArticleCoverUrl(featuredArticle)}
                alt={featuredArticle.title}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-6 sm:p-8">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-red-600 px-3 py-1 text-xs font-bold uppercase text-white">
                  {featuredArticle.is_chilean ? "🇨🇱 Destacada" : "Destacada"}
                </span>
                <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-extrabold uppercase text-slate-800">
                  {featuredArticle.display_badge || featuredArticle.section}
                </span>
                <span className="text-xs font-bold uppercase text-slate-500">
                  {featuredArticle.sport === "tennis" ? "Tenis" : "Fútbol"}
                </span>
              </div>
              <h1 className="mb-3 text-2xl font-extrabold leading-tight text-slate-900 sm:text-3xl">
                {featuredArticle.title}
              </h1>
              <p className="line-clamp-3 text-base text-slate-600">
                {featuredArticle.content}
              </p>
            </div>
          </Link>
        </article>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-slate-500">
            Aún no hay noticias publicadas. Entra a <strong>/admin</strong> y publica tu primera noticia.
          </p>
        </div>
      )}

      {restArticles.length > 0 && (
        <section>
          <h2 className="mb-4 text-xl font-bold text-slate-900">
            Últimas Noticias
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {restArticles.map((article: Article) => (
              <article
                key={article.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
              >
                <Link href={`/noticia/${article.slug}`} className="flex flex-1 flex-col">
                  <div className="aspect-[1200/630] w-full bg-slate-900">
                    <img
                      src={getArticleCoverUrl(article)}
                      alt={article.title}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="mb-2 flex items-center gap-2">
                        <span className="rounded bg-red-50 px-2 py-0.5 text-[11px] font-extrabold uppercase text-red-600">
                          {article.display_badge || article.section}
                        </span>
                        <span className="text-[11px] font-bold uppercase text-slate-400">
                          {article.sport === "tennis" ? "Tenis" : "Fútbol"}
                        </span>
                      </div>
                      <h3 className="mb-2 text-lg font-bold leading-snug text-slate-900">
                        {article.title}
                      </h3>
                    </div>
                    <p className="line-clamp-2 text-sm text-slate-600">
                      {article.content}
                    </p>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8">
        <TodayMatchesWidget
          title="Partidos Destacados del Día"
          maxItems={30}
        />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <Suspense
            fallback={
              <div className="space-y-4 lg:col-span-8">
                <div className="h-96 animate-pulse rounded-3xl bg-slate-200" />
              </div>
            }
          >
            <NewsFeed />
          </Suspense>

          <aside className="space-y-6 lg:col-span-4">
            <StandingsWidget />
            <AtpRankingWidget />
            <WeeklyPoll />
          </aside>
        </div>
      </main>
    </div>
  );
}
