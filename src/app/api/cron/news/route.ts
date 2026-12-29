import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { createClient } from "@supabase/supabase-js";
import { getFreeNewsImage, getLocalMockImage } from "@/lib/freeImageBank";

export const maxDuration = 60;

function normalizeText(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function decodeXmlEntities(text: string) {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

interface RssItem {
  title: string;
  link: string;
  pubDate: string;
  description: string;
  sourceName: string;
}

const BLOCKED_KEYWORDS = [
  // Espectáculos y TV
  "teleserie", "telenovela", "farandula", "reality", "gran hermano",
  "palabras al cierre", "matinal", "espectaculos", "romance", "polola",
  "quiebre amoroso", "infidelidad", "festival de vina", "mega", "chilevision",
  "canal 13", "tvn", "rating", "capitulo", "actor", "actriz", "cantante",
  // Guías de TV, horarios y previas clickbait sin noticia real
  "donde ver", "a que hora", "que canal transmite", "transmision en vivo",
  "ver en vivo", "ver online", "minuto a minuto", "posible formacion",
  "probable formacion", "pronostico", "apuestas", "cuotas",
  "todos los goles", "resumen de la fecha", "resumen de la jornada",
  "asi quedo la tabla", "resultados de la fecha", "resultados de la jornada", "compacto"
];

function isValidFeaturedNews(item: RssItem): boolean {
  const titleNorm = normalizeText(item.title);

  if (BLOCKED_KEYWORDS.some((word) => titleNorm.includes(word))) {
    return false;
  }

  if (
    titleNorm.startsWith("donde ") ||
    titleNorm.startsWith("¿donde ") ||
    titleNorm.startsWith("a que hora") ||
    titleNorm.startsWith("¿a que hora")
  ) {
    return false;
  }

  if (item.title.trim().length < 25) {
    return false;
  }

  return true;
}


function parseGoogleNewsRss(xml: string): RssItem[] {
  const items: RssItem[] = [];
  const itemMatches = xml.match(/<item>([\s\S]*?)<\/item>/g) || [];

  for (const itemXml of itemMatches) {
    const rawTitle = itemXml.match(/<title>([\s\S]*?)<\/title>/)?.[1] || "";
    const link = itemXml.match(/<link>([\s\S]*?)<\/link>/)?.[1]?.trim() || "";
    const pubDate = itemXml.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1]?.trim() || "";
    const rawDesc = itemXml.match(/<description>([\s\S]*?)<\/description>/)?.[1] || "";
    const rawSource = itemXml.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1] || "";

    const cleanTitle = decodeXmlEntities(rawTitle).replace(/\s-\s[^-]+$/, "").trim();
    const sourceName = decodeXmlEntities(rawSource);
    const description = decodeXmlEntities(rawDesc);

    if (cleanTitle && link) {
      items.push({
        title: cleanTitle,
        link,
        pubDate,
        description,
        sourceName,
      });
    }
  }

  return items;
}

function buildGoogleNewsRss(query: string): string {
  const base = ["https://", "news.", "google.com", "/rss/search"].join("");
  const url = new URL(base);
  url.searchParams.set("q", `${query} when:1d`);
  url.searchParams.set("hl", "es-419");
  url.searchParams.set("gl", "CL");
  url.searchParams.set("ceid", "CL:es-419");
  return url.toString();
}

const RSS_FEEDS = [
  {
    name: "Fútbol Chileno y Legión",
    defaultSection: "chilenos",
    url: buildGoogleNewsRss(
      '("Colo Colo" OR "Universidad de Chile" OR "Universidad Catolica" OR "La Roja" OR "Dario Osorio" OR "Alexis Sanchez" OR "Arturo Vidal" OR "Ben Brereton" OR "Marcelino Nunez" OR "Gabriel Suazo") when:1d'
    ),
  },
  {
    name: "Tenis Chileno ATP y Challenger",
    defaultSection: "chilenos",
    url: buildGoogleNewsRss(
      '("Alejandro Tabilo" OR "Nicolas Jarry" OR "Cristian Garin" OR "Tomas Barrios" OR "Matias Soto" OR "Copa Davis") when:2d'
    ),
  },
  {
    name: "Gigantes Sudamérica y Europa",
    defaultSection: "torneos",
    url: buildGoogleNewsRss(
      '("Real Madrid" OR "Barcelona" OR "Manchester City" OR "Liverpool" OR "River Plate" OR "Boca Juniors" OR "Flamengo" OR "Palmeiras") when:1d'
    ),
  },
  {
    name: "Estrellas Mundiales Fútbol y Tenis",
    defaultSection: "superestrellas",
    url: buildGoogleNewsRss(
      '("Lionel Messi" OR "Cristiano Ronaldo" OR "Kylian Mbappe" OR "Lamine Yamal" OR "Erling Haaland" OR "Jannik Sinner" OR "Carlos Alcaraz" OR "Novak Djokovic") when:1d'
    ),
  },
];


const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function generateSafeContent(prompt: string, rawApiKey: string) {
  const apiKey = rawApiKey.replace(/^["']|["']$/g, "").trim();
  const genAI = new GoogleGenerativeAI(apiKey);

  // Modelos vigentes (sin 2.5 que ya dan 404)
  const modelsToTry = [
    "gemini-3.5-flash-lite",
    "gemini-helium",
    "gemini-3.8-flash",
    "gemini-4-hydrogen",
  ];

  const errorMessages: string[] = [];

  for (const modelName of modelsToTry) {
    // Hasta 2 intentos rápidos por modelo ante picos temporales 503
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          generationConfig: { responseMimeType: "application/json" },
        });
        const result = await model.generateContent(prompt);
        const text = result.response.text();
        if (text) return text;
      } catch (err: any) {
        const msg = err?.message || String(err);
        errorMessages.push(`${modelName} (intento ${attempt}): ${msg}`);

        // Si es 429 (cuota agotada) o 404 (no existe), pasar al siguiente modelo de inmediato
        if (msg.includes("429") || msg.includes("404")) {
          break;
        }

        // Si es 503 (alta demanda temporal), esperar 1.2s y reintentar
        if (attempt === 1) {
          await sleep(1200);
        }
      }
    }
  }

  throw new Error(errorMessages.join(" | "));
}


async function fetchWikimediaPlayerImage(playerName: string): Promise<{ url: string; credit: string } | null> {
  if (!playerName || playerName.trim().length < 4) return null;
  try {
    const searchUrl = new URL("https://commons.wikimedia.org/w/api.php");
    searchUrl.searchParams.set("action", "query");
    searchUrl.searchParams.set("generator", "search");
    searchUrl.searchParams.set("gsrsearch", `filetype:bitmap "${playerName.trim()}"`);
    searchUrl.searchParams.set("gsrnamespace", "6");
    searchUrl.searchParams.set("gsrlimit", "5");
    searchUrl.searchParams.set("prop", "imageinfo");
    searchUrl.searchParams.set("iiprop", "url|extmetadata");
    searchUrl.searchParams.set("iiurlwidth", "800");
    searchUrl.searchParams.set("format", "json");
    searchUrl.searchParams.set("origin", "*");

    const res = await fetch(searchUrl.toString(), {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; TribunaCentralBot/1.0; +https://tribunacentral.cl)",
      },
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });


    if (!res.ok) return null;
    const data = await res.json();
    const pages = Object.values(data?.query?.pages || {}) as any[];

    for (const page of pages) {
      const info = page?.imageinfo?.[0];
      const thumbUrl = info?.thumburl || info?.url;
      const license = info?.extmetadata?.LicenseShortName?.value || "";
      const artist = (info?.extmetadata?.Artist?.value || "Wikimedia Commons")
        .replace(/<[^>]+>/g, "")
        .trim();

      // Solo usar licencias libres que permiten uso editorial/derivado
      if (thumbUrl && /cc|public domain|cc0/i.test(license)) {
        return {
          url: thumbUrl,
          credit: `Foto base: ${artist} (${license})`,
        };
      }
    }
    return null;
  } catch {
    return null;
  }
}

async function buildEditorialCover(
  protagonist: string,
  visualScene: string,
  title: string,
  sport: "football" | "tennis",
  apiKey: string,
  supabaseAdmin: any,
  slug: string
): Promise<string> {
  // 1. Prioridad máxima: Tu banco local en /public/images/news/
  const localMock = getLocalMockImage(`${protagonist} ${title}`);
  if (localMock) {
    return localMock;
  }
  
  // 2. Buscar foto base real y legal en Wikimedia Commons
  const wikiImage = await fetchWikimediaPlayerImage(protagonist);

  if (wikiImage) {
    try {
      // Descargar imagen base con timeout corto (2.5s) para no gastar tiempo de Vercel
      const imgRes = await fetch(wikiImage.url, { signal: AbortSignal.timeout(2500) });
      if (imgRes.ok) {
        const arrayBuf = await imgRes.arrayBuffer();
        const base64Data = Buffer.from(arrayBuf).toString("base64");
        const mimeType = imgRes.headers.get("content-type") || "image/jpeg";

        // 2. Generar composición editorial alusiva con límite máximo de 5.5s
        const genAI = new GoogleGenerativeAI(apiKey);
        const imageModel = genAI.getGenerativeModel({ model: "gemini-2.5-flash-image" });

        const editPrompt = `Crea una fotografía estilo fotoperiodismo deportivo profesional manteniendo los rasgos faciales de la persona de la imagen de referencia. Escena: ${visualScene}. Sin texto, sin marcas de agua, sin escudos oficiales ni logotipos comerciales, iluminación dramática de prensa deportiva, formato horizontal 16:9.`;

        const aiPromise = imageModel.generateContent([
          editPrompt,
          { inlineData: { data: base64Data, mimeType } },
        ]);

        const timeoutPromise = new Promise<null>((resolve) =>
          setTimeout(() => resolve(null), 5500)
        );

        const result = (await Promise.race([aiPromise, timeoutPromise])) as any;

        // Si superó los 5.5 segundos, abortar edición IA y usar foto real de Wikimedia
        if (!result) {
          return wikiImage.url;
        }

        const parts = result.response?.candidates?.[0]?.content?.parts || [];
        const generatedPart = parts.find((p: any) => p.inlineData?.data);

        if (generatedPart?.inlineData?.data) {
          const imgBuffer = Buffer.from(generatedPart.inlineData.data, "base64");
          const filePath = `auto/${slug}.png`;

          const { error: uploadErr } = await supabaseAdmin.storage
            .from("news-covers")
            .upload(filePath, imgBuffer, {
              contentType: "image/png",
              upsert: true,
            });

          if (!uploadErr) {
            const { data: publicData } = supabaseAdmin.storage
              .from("news-covers")
              .getPublicUrl(filePath);
            if (publicData?.publicUrl) {
              return publicData.publicUrl;
            }
          }
        }
      }
    } catch {
      // Si falla la edición con IA o se agota cuota, cae al respaldo de foto real Wikimedia
    }

    // Respaldo Nivel 2: Foto real del jugador desde Wikimedia Commons
    return wikiImage.url;
  }

     // Respaldo Nivel 3: Tu banco de imágenes mock locales (rutas que empiezan con "/") o URLs válidas
     const rawCoverImage = await getFreeNewsImage(title, sport, protagonist);

  if (rawCoverImage) {
    const cleanImg = rawCoverImage.trim();
    if (cleanImg.startsWith("/")) {
      return cleanImg;
    }
    if (cleanImg.startsWith("http")) {
      try {
        const parsedUrl = new URL(cleanImg);
        if (parsedUrl.pathname.length > 1) {
          return cleanImg;
        }
      } catch {
        // Ignora URL inválida
      }
    }
  }

  // Respaldo Nivel 4: Generador dinámico OG (nunca devuelve URL rota)
  const ogParams = new URLSearchParams({
    title,
    sport,
    tag: protagonist || (sport === "tennis" ? "Tenis" : "Fútbol"),
  });
  return `/api/og?${ogParams.toString()}`;
}



export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const secret = searchParams.get("secret")?.trim();
  const authHeader = request.headers.get("authorization")?.trim();
  const cronSecret = process.env.CRON_SECRET?.trim();
  

  if (
    cronSecret &&
    secret !== cronSecret &&
    authHeader !== `Bearer ${cronSecret}`
  ) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "Falta GEMINI_API_KEY en variables de entorno" },
      { status: 500 }
    );
  }

  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const offset = new Date().getUTCHours() % RSS_FEEDS.length;
  const rotatedFeeds = [
    ...RSS_FEEDS.slice(offset),
    ...RSS_FEEDS.slice(0, offset),
  ];

  // Bloquea protagonistas que ya salieron en las últimas 6 noticias (últimas 6 horas)
  const { data: recentArticles } = await supabaseAdmin
    .from("articles")
    .select("player_slugs, club_slugs")
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(6);

  const recentSlugs = new Set<string>(
    (recentArticles || []).flatMap((a) => [
      ...(a.player_slugs || []),
      ...(a.club_slugs || []),
    ])
  );


  let createdCount = 0;
  let scannedCount = 0;
  let aiAttempts = 0;
  const MAX_AI_ATTEMPTS = 6;
  const publishedTitles: string[] = [];
  const errors: string[] = [];
  const MAX_AGE_MS = 48 * 60 * 60 * 1000;
  const now = Date.now();
  const TIME_BUDGET_MS = 22000;



  for (const feed of rotatedFeeds) {
    if (createdCount >= 1 || aiAttempts >= MAX_AI_ATTEMPTS) {
      break;
    }
    try {
      const response = await fetch(feed.url, {
        cache: "no-store",
        signal: AbortSignal.timeout(3000),
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; TribunaCentralBot/1.0)",
        },
      });

      if (!response.ok) {
        errors.push(`Error HTTP ${response.status} en ${feed.name}`);
        continue;
      }

      const xmlText = await response.text();
      const rawItems = parseGoogleNewsRss(xmlText);

      const MAX_AGE_MS = 24 * 60 * 60 * 1000; // Estricto: máximo 24 horas de antigüedad

      const todayChile = new Date().toLocaleDateString("es-CL", {
        timeZone: "America/Santiago",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      

      const recentItems = rawItems
        .sort((a, b) => {
          const timeA = a.pubDate ? new Date(a.pubDate).getTime() : 0;
          const timeB = b.pubDate ? new Date(b.pubDate).getTime() : 0;
          return timeB - timeA;
        })
        .filter((item) => {
          if (!item.pubDate) return false; // Si no trae fecha de publicación, se descarta
          const pubTime = new Date(item.pubDate).getTime();
          return !Number.isNaN(pubTime) && now - pubTime <= MAX_AGE_MS;
        });

      for (const item of recentItems.slice(0, 15)) {
        if (createdCount >= 1 || aiAttempts >= MAX_AI_ATTEMPTS) break;

        if (!isValidFeaturedNews(item)) continue;

        scannedCount++;

        const normTitle = normalizeText(item.title);
        const isRepeatedProtagonist = Array.from(recentSlugs).some((slug) => {
          const parts = slug.split("-");
          const keyword = parts[parts.length - 1];
          return keyword && keyword.length >= 4 && normTitle.includes(keyword);
        });

        if (isRepeatedProtagonist) continue;

        const { data: existingByUrl } = await supabaseAdmin
          .from("articles")
          .select("id")
          .eq("source_url", item.link)
          .maybeSingle();

        if (existingByUrl) continue;

        // Bloque individual por artículo para evitar que un fallo detenga el flujo
        try {
          aiAttempts++;

          const prompt = `
          Eres el editor jefe de "Tribuna Central", un portal deportivo chileno 100% sin humo, exclusivo de FÚTBOL y TENIS profesional.

          Evalúa el siguiente despacho y responde ÚNICAMENTE con un JSON válido.
          Si la noticia NO cumple las reglas, responde: {"reject": true}

          REGLA DE ORO (EXCEPCIÓN CHILENA - PRIORITY 1):
          1. FÚTBOL CHILENO: Si involucra a futbolistas chilenos en ligas profesionales del mundo, Primera División, Primera B, Copa Chile, La Roja o clubes chilenos en copas internacionales -> APRUEBA siempre ("is_chilean": true, "priority_score": 1, "section": "chilenos").
          2. TENIS CHILENO (DESDE NIVEL CHALLENGER): Si involucra a tenistas chilenos (ej. Alejandro Tabilo, Nicolás Jarry, Cristian Garin, Tomás Barrios, Matías Soto, etc.) jugando en Copa Davis, circuito ATP (250, 500, Masters 1000, Grand Slams) o ATP Challenger Tour -> APRUEBA siempre ("is_chilean": true, "priority_score": 1, "section": "chilenos").
            - RECHAZA ({"reject": true}) cualquier torneo de iniciación, juvenil, universitario o circuito ITF / Futures (M15, M25), incluso con chilenos.

          CRITERIOS PARA NOTICIAS SIN CHILENOS INVOLUCRADOS ("is_chilean": false):
          1. FIGURAS MUNDIALES (priority_score: 2, section: "superestrellas"): Noticias concretas (goles, lesiones, fichajes, declaraciones, títulos) sobre: Messi, Cristiano Ronaldo, Mbappé, Haaland, Vinicius Jr, Lamine Yamal, Bellingham, o tenistas del Top 10 ATP (Sinner, Alcaraz, Djokovic, Zverev, etc.).
          2. TORNEOS Y CLUBES ÉLITE (priority_score: 3, section: "torneos"): Partidos clave, resultados o instancias decisivas ÚNICAMENTE de:
            - Copa Libertadores y Copa Sudamericana: Solo si participan equipos chilenos, instancias finales (desde cuartos de final) o gigantes sudamericanos (River Plate, Boca Juniors, Flamengo, Palmeiras, São Paulo, Fluminense, Atlético Mineiro, Botafogo, Peñarol, Nacional).
            - Ligas Europeas (Premier League, LaLiga, Serie A, Bundesliga) y Champions/Europa League: Solo si participan clubes grandes (Real Madrid, Barcelona, Atlético Madrid, Manchester City, Liverpool, Arsenal, Chelsea, Manchester United, Inter, Milan, Juventus, Napoli, Bayern Múnich, Bayer Leverkusen, Dortmund, PSG) o instancias finales.
            - Tenis Élite: Grand Slams y Masters 1000 (desde rondas principales / cuartos de final o duelos destacados).

          CONDICIONES DE RECHAZO INMEDIATO ({"reject": true}):
          FECHA ACTUAL: ${todayChile}.
          - RECHAZA ({"reject": true}) cualquier noticia de archivo, efemérides ("un día como hoy"), recuerdos históricos o eventos que ya ocurrieron hace semanas/meses/años aunque el medio los haya republicado hoy. Solo aprueba actualidad deportiva inmediata.

          - Deportes distintos a fútbol o tenis.
          - Partidos de ligas europeas o copas sudamericanas entre equipos menores/media tabla donde NO haya chilenos ni clubes grandes de la lista.
          - Tenis femenino (WTA, salvo participación directa de una chilena en torneos profesionales), torneos ITF/Futures o Challengers sin chilenos.
          - Rumores sin confirmar, farándula, vida privada, guías de TV ("dónde ver") o notas de relleno sin resultados/datos concretos.

          REGLAS DE NORMALIZACIÓN DE SLUGS (CRÍTICO PARA PERFIL DE HINCHAS):
          - "player_slugs": Array de strings en minúsculas, sin tildes ni caracteres especiales, separados por guiones, con los jugadores protagonistas (ej: ["dario-osorio"], ["matias-soto"], ["lionel-messi"]). Si no hay jugador puntual protagonista, usa [].
          - "club_slugs": Array de strings normalizados con los clubes involucrados (ej: ["colo-colo", "river-plate"], ["fc-midtjylland"], ["palmeiras"]). En tenis usa [].
          - "tournament_slug": Slug limpio del torneo (ej: "copa-libertadores", "premier-league", "atp-challenger", "campeonato-nacional").
          - "display_badge": Nombre corto y elegante del protagonista principal para mostrar en la tarjeta de portada (ej: "Darío Osorio", "Colo-Colo", "Matías Soto", "River Plate").
          - Usa SIEMPRE estos slugs exactos cuando aparezcan: "alexis-sanchez", "arturo-vidal", "dario-osorio", "ben-brereton", "marcelino-nunez", "gabriel-suazo", "erick-pulgar", "paulo-diaz", "carlos-palacios", "felipe-loyola", "alejandro-tabilo", "nicolas-jarry", "cristian-garin", "tomas-barrios", "matias-soto", "colo-colo", "universidad-de-chile", "universidad-catolica", "river-plate", "boca-juniors", "flamengo", "palmeiras", "real-madrid", "fc-barcelona", "manchester-city", "liverpool", "inter-miami", "al-nassr".


          DATOS DEL DESPACHO:
          Titular: ${item.title}
          Contexto: ${item.description}
          Fuente: ${feed.name}

          Si APRUEBAS la nota, redacta un artículo original en español de Chile (directo, informativo, sin frases cliché) y responde con esta estructura exacta:
          {
            "reject": false,
            "title": "Titular informativo y directo (máx. 85 caracteres)",
            "content": "Desarrollo en 2 o 3 párrafos cortos con datos duros.",
            "sport": "football" | "tennis",
            "section": "chilenos" | "superestrellas" | "torneos",
            "is_chilean": true | false,
            "priority_score": 1 | 2 | 3,
            "player_slugs": ["slug-jugador"],
            "club_slugs": ["slug-club"],
            "tournament_slug": "slug-torneo",
            "display_badge": "Etiqueta visible",
            "protagonist": "Nombre completo del jugador o club principal para buscar/generar portada",
            "visual_scene": "Descripción breve en inglés de la escena deportiva para portada (ej: 'soccer player celebrating goal in stadium')"
          }
          `;

          const aiRaw = await generateSafeContent(prompt, apiKey);
          const cleanedJson = aiRaw
            .replace(/^```json\s*/i, "")
            .replace(/```\s*$/i, "")
            .trim();

          const parsed = JSON.parse(cleanedJson);

          if (parsed.reject === true || !parsed.title || !parsed.content) {
            continue;
          }

          const cleanSlugItem = (val: string) =>
            normalizeText(val)
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/(^-|-$)+/g, "");

          const finalSport: "football" | "tennis" =
            parsed.sport === "tennis" ? "tennis" : "football";
          const allowedSections = ["chilenos", "superestrellas", "torneos"];
          const finalSection = allowedSections.includes(parsed.section)
            ? parsed.section
            : feed.defaultSection;

          const playerSlugs = Array.isArray(parsed.player_slugs)
            ? parsed.player_slugs.map(cleanSlugItem).filter(Boolean)
            : [];

          const clubSlugs = Array.isArray(parsed.club_slugs)
            ? parsed.club_slugs.map(cleanSlugItem).filter(Boolean)
            : [];

          const tournamentSlug = parsed.tournament_slug
            ? cleanSlugItem(parsed.tournament_slug)
            : null;

          const slugPrefix = cleanSlugItem(parsed.title).slice(0, 60);
          const uniqueSlug = `${slugPrefix}-${Date.now().toString().slice(-4)}`;

          const coverImage = await buildEditorialCover(
            parsed.protagonist || parsed.display_badge || "",
            parsed.visual_scene || "",
            parsed.title,
            finalSport,
            apiKey,
            supabaseAdmin,
            uniqueSlug
          );

          const { error: insertError } = await supabaseAdmin
            .from("articles")
            .insert({
              title: parsed.title.trim(),
              slug: uniqueSlug,
              content: parsed.content.trim(),
              sport: finalSport,
              section: finalSection,
              is_chilean: Boolean(parsed.is_chilean),
              priority_score: Number(parsed.priority_score) || 3,
              player_slugs: playerSlugs,
              club_slugs: clubSlugs,
              tournament_slug: tournamentSlug,
              display_badge:
                parsed.display_badge?.trim() ||
                (finalSport === "tennis" ? "Tenis" : "Fútbol"),
              source_url: item.link,
              cover_image: coverImage,
              status: "published",
              featured: Boolean(parsed.is_chilean) || parsed.priority_score === 1,
            });

          if (insertError) {
            errors.push(`Error insertando en Supabase: ${insertError.message}`);
            continue;
          }

          createdCount++;
          publishedTitles.push(parsed.title.trim());

      } catch (itemErr: any) {
        errors.push(
          `Error procesando "${item.title.slice(0, 40)}...": ${itemErr?.message || "Error IA"}`
        );
      }
    }
  } catch (feedErr: any) {
    errors.push(`Fallo en feed ${feed.name}: ${feedErr?.message || "Error"}`);
  }
}

return NextResponse.json({
  ok: true,
  created: createdCount,
  scanned: scannedCount,
  aiAttempts,
  publishedTitles,
  errors,
});
}
