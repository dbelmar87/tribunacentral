import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { createClient } from "@supabase/supabase-js";
import { getFreeNewsImage } from "@/lib/freeImageBank";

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

function buildGoogleNewsUrl(query: string) {
  const url = new URL("https://news.google.com");
  url.pathname = "/rss/search";
  const cleanQuery = `${query} -farandula -teleserie -reality -espectaculos -"donde ver" -"a que hora" -pronostico when:3d`;
  url.searchParams.set("q", cleanQuery);
  url.searchParams.set("hl", "es-419");
  url.searchParams.set("gl", "CL");
  url.searchParams.set("ceid", "CL:es-419");
  return url.toString();
}

const RSS_FEEDS = [
  {
    name: "Fútbol Chileno",
    url: buildGoogleNewsUrl("futbol chileno"),
    sport: "football" as const,
    defaultSection: "chilenos",
  },
  {
    name: "Tenis ATP",
    url: buildGoogleNewsUrl("tenis ATP"),
    sport: "tennis" as const,
    defaultSection: "chilenos",
  },
  {
    name: "Fútbol Internacional",
    url: buildGoogleNewsUrl("champions league"),
    sport: "football" as const,
    defaultSection: "superestrellas",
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
      headers: { "User-Agent": "TribunaCentralBot/1.0 (contacto@tribunacentral.cl)" },
      signal: AbortSignal.timeout(4000),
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
  // 1. Buscar foto base real y legal en Wikimedia Commons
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

     // Respaldo Nivel 3: Tu banco libre actual
  const rawCoverImage = await getFreeNewsImage(title, sport);
  if (rawCoverImage && rawCoverImage.startsWith("http") && rawCoverImage !== "https://unsplash.com") {
    return rawCoverImage;
  }

  return sport === "tennis"
    ? "https://unsplash.com"
    : "https://unsplash.com";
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

  let createdCount = 0;
  let scannedCount = 0;
  let aiAttempts = 0;
  const MAX_AI_ATTEMPTS = 1;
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

      const recentItems = rawItems
        .sort((a, b) => {
          const timeA = a.pubDate ? new Date(a.pubDate).getTime() : 0;
          const timeB = b.pubDate ? new Date(b.pubDate).getTime() : 0;
          return timeB - timeA;
        })
        .filter((item) => {
          if (!item.pubDate) return true;
          const pubTime = new Date(item.pubDate).getTime();
          return !Number.isNaN(pubTime) && now - pubTime <= MAX_AGE_MS;
        });

      for (const item of recentItems.slice(0, 10)) {
        if (createdCount >= 1 || aiAttempts >= MAX_AI_ATTEMPTS) break;

        if (!isValidFeaturedNews(item)) continue;

        scannedCount++;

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
          Eres el editor jefe del portal deportivo chileno "Tribuna Central" (exclusivo de FÚTBOL y TENIS).
          Evalúa el siguiente despacho informativo y recházalo respondiendo ÚNICAMENTE {"reject": true} si cumple CUALQUIERA de estas condiciones:
          - Trata de farándula, TV, teleseries o vida privada/amorosa.
          - Es una guía de TV, horarios o "dónde ver el partido".
          - Es un titular clickbait vacío o pregunta sin respuesta (ej. "¿Qué pasará con...?", "Así quedó la tabla", "Todos los goles").

          Si SÍ informa un hecho deportivo concreto (resultado, gol, lesión, convocatoria, fichaje, declaración o triunfo), redacta una nota periodística directa y 100% original en español de Chile basándote ÚNICAMENTE en los hechos entregados, sin inventar detalles.

          Titular de referencia: ${item.title}
          Contexto adicional: ${item.description}
          Medio de origen: ${item.sourceName || "Prensa deportiva"}

          Responde ÚNICAMENTE con un objeto JSON válido con esta estructura exacta:
          {
            "reject": false,
            "title": "Titular directo con el hecho o resultado concreto en español de Chile (máximo 150 caracteres)",
            "sport": "${feed.sport}",
            "section": "${feed.defaultSection}",
            "protagonist": "Nombre y apellido del futbolista o tenista principal (ej. Alexis Sánchez, Alejandro Tabilo) o vacío si es sobre un club/torneo",
            "visual_scene": "Escena editorial alusiva al contexto y colores del club SIN escudos ni marcas (ej. 'vestido con camiseta deportiva rojiblanca sin logos, rostro serio, fondo desenfocado de estadio nocturno')",
            "content": "Desarrollo periodístico directo en 2 o 3 párrafos cortos, cargados de datos concretos y sin relleno."
          }

          Reglas de clasificación:
          - "sport": usa exactamente "football" (fútbol) o "tennis" (tenis).
          - "section": usa "chilenos" ÚNICAMENTE si el protagonista principal de la noticia es un deportista, club o selección de Chile (NO uses "chilenos" solo porque el medio de origen sea chileno, como ESPN Chile o RedGol). Si el protagonista es extranjero (ej. Rybakina, Alcaraz, Mbappé, Real Madrid), usa "superestrellas" o "torneos".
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


        const finalSport: "football" | "tennis" =
          parsed.sport === "tennis" ? "tennis" : "football";
        const allowedSections = ["chilenos", "superestrellas", "torneos"];
        const finalSection = allowedSections.includes(parsed.section)
          ? parsed.section
          : feed.defaultSection;

        const slugPrefix = normalizeText(parsed.title)
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)+/g, "")
          .slice(0, 60);

        const uniqueSlug = `${slugPrefix}-${Date.now().toString().slice(-4)}`;

        const coverImage = await buildEditorialCover(
          parsed.protagonist || "",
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
            source_url: item.link,
            cover_image: coverImage,
            status: "published",
            featured: true,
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
