// Diccionario de nombres clave para detectar protagonistas en el titular
const KNOWN_ENTITIES = [
  // Tenistas chilenos y Top ATP/WTA
  "Alejandro Tabilo",
  "Nicolás Jarry",
  "Cristian Garin",
  "Tomás Barrios",
  "Matías Soto",
  "Carlos Alcaraz",
  "Jannik Sinner",
  "Alexander Zverev",
  "Novak Djokovic",
  "Daniil Medvedev",
  "Aryna Sabalenka",
  "Iga Swiatek",
  "Coco Gauff",
  // Futbolistas y clubes chilenos
  "Alexis Sánchez",
  "Ben Brereton",
  "Darío Osorio",
  "Arturo Vidal",
  "Guillermo Maripán",
  "Gabriel Suazo",
  "Erick Pulgar",
  "Colo-Colo",
  "Universidad de Chile",
  "Universidad Católica",
  "Selección de fútbol de Chile",
  // Superestrellas y clubes europeos/internacionales
  "Real Madrid",
  "FC Barcelona",
  "Lamine Yamal",
  "Kylian Mbappé",
  "Vinícius Júnior",
  "Jude Bellingham",
  "Erling Haaland",
  "Lionel Messi",
  "Cristiano Ronaldo",
  "Inter Miami",
  "Al-Nassr",
  "Manchester City",
  "Liverpool FC",
  "Arsenal FC",
  "Bayern Munich",
  "Inter Milan",
  "Juventus",
  "Paris Saint-Germain",
];

// Banco propio local en /public/images/news/ (evita ambigüedades como estaciones de metro)
const LOCAL_MOCK_BANK: { keywords: string[]; image: string }[] = [
  { keywords: ["colo-colo", "colo colo", "cacique"], image: "/images/news/colo-colo.jpg" },
  { keywords: ["universidad de chile", "u de chile", "romantico viajero"], image: "/images/news/u-chile.jpg" },
  { keywords: ["universidad catolica", "u catolica", "cruzados"], image: "/images/news/u-catolica.jpg" },
  { keywords: ["la roja", "seleccion chilena"], image: "/images/news/seleccion-chile.jpg" },
  { keywords: ["inter miami", "messi"], image: "/images/news/inter-miami.jpg" },
  { keywords: ["al nassr", "al-nassr", "cristiano ronaldo"], image: "/images/news/al-nassr.jpg" },
  { keywords: ["champions league"], image: "/images/news/champions-league.jpg" },
  { keywords: ["tabilo", "jarry", "garin", "barrios"], image: "/images/news/tenis-chile.jpg" },
];

function normalizeStr(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

const SITE_URL = "tribunacentral.vercel.app";

export function getLocalMockImage(title: string): string | null {
  const norm = normalizeStr(title);
  for (const entry of LOCAL_MOCK_BANK) {
    if (entry.keywords.some((kw) => norm.includes(normalizeStr(kw)))) {
      return `${SITE_URL}${entry.image}`;
    }
  }
  return null;
}

const unsplashImg = (photoId: string) =>
  `https://images.unsplash.com/photo-${photoId.replace(/^\/+/, "")}?auto=format&fit=crop&w=1200&q=80`;

// Fotos deportivas libres de derechos (Unsplash) como respaldo temático final
const FALLBACK_SPORTS_PHOTOS = {
  tennis: [
    unsplashImg("1595435934249-5df7ed86e1c0"),
    unsplashImg("1622279457486-62dcc4a431d6"),
    unsplashImg("1554068865-24cecd4e34b8"),
  ],
  football: [
    unsplashImg("1508098682722-e99c43a406b2"),
    unsplashImg("1579952363873-27f3bade9f55"),
    unsplashImg("1522778119026-d647f0596c20"),
  ],
};

function detectEntityFromTitle(title: string): string | null {
  const normTitle = normalizeStr(title);

  // Alias comunes en titulares chilenos
  if (normTitle.includes("la roja") || normTitle.includes("seleccion chilena")) {
    return "Selección de fútbol de Chile";
  }
  if (normTitle.includes("alcaraz")) return "Carlos Alcaraz";
  if (normTitle.includes("sinner")) return "Jannik Sinner";
  if (normTitle.includes("zverev")) return "Alexander Zverev";
  if (normTitle.includes("djokovic")) return "Novak Djokovic";
  if (normTitle.includes("tabilo")) return "Alejandro Tabilo";
  if (normTitle.includes("jarry")) return "Nicolás Jarry";
  if (normTitle.includes("garin")) return "Cristian Garin";
  if (normTitle.includes("barrios")) return "Tomás Barrios";
  if (normTitle.includes("alexis")) return "Alexis Sánchez";
  if (normTitle.includes("brereton")) return "Ben Brereton";
  if (normTitle.includes("osorio")) return "Darío Osorio";
  if (normTitle.includes("vidal")) return "Arturo Vidal";
  if (normTitle.includes("mbappe")) return "Kylian Mbappé";
  if (normTitle.includes("vinicius")) return "Vinícius Júnior";
  if (normTitle.includes("barcelona")) return "FC Barcelona";

  for (const entity of KNOWN_ENTITIES) {
    if (normTitle.includes(normalizeStr(entity))) {
      return entity;
    }
  }

  return null;
}

async function searchWikimediaCommonsPhoto(
  query: string,
  sport: "football" | "tennis"
): Promise<string | null> {
  try {
    const sportContext = sport === "tennis" ? "tennis" : "football";
    const apiUrl = new URL("https://commons.wikimedia.org/w/api.php");
    apiUrl.searchParams.set("action", "query");
    apiUrl.searchParams.set("generator", "search");
    apiUrl.searchParams.set("gsrsearch", `filetype:bitmap "${query}" ${sportContext}`);
    apiUrl.searchParams.set("gsrnamespace", "6");
    apiUrl.searchParams.set("gsrlimit", "5");
    apiUrl.searchParams.set("prop", "imageinfo");
    apiUrl.searchParams.set("iiprop", "url|size|extmetadata");
    apiUrl.searchParams.set("iiurlwidth", "1000");
    apiUrl.searchParams.set("format", "json");
    apiUrl.searchParams.set("origin", "*");

    const res = await fetch(apiUrl.toString(), {
      headers: {
        "User-Agent": "TribunaCentralBot/1.0 (contacto@tribunacentral.cl)",
      },
      cache: "no-store",
    });

    if (!res.ok) return null;
    const data = await res.json();
    const pages = data?.query?.pages;
    if (!pages) return null;

    // Filtrar imágenes reales (evitar estaciones de metro, edificios, logos SVG, mapas o gráficos)
    for (const page of Object.values(pages) as any[]) {
      const titleLower = (page.title || "").toLowerCase();
      if (
        titleLower.includes("metro") ||
        titleLower.includes("station") ||
        titleLower.includes("estacion") ||
        titleLower.includes("building") ||
        titleLower.includes("street") ||
        titleLower.includes("evolution") ||
        titleLower.includes("chart") ||
        titleLower.includes("logo") ||
        titleLower.includes("flag") ||
        titleLower.includes("map") ||
        titleLower.endsWith(".svg") ||
        titleLower.endsWith(".png")
      ) {
        continue;
      }

      const info = page.imageinfo?.[0];
      const imageUrl = info?.thumburl || info?.url;
      if (imageUrl && info?.width >= 500) {
        return imageUrl;
      }
    }

    return null;
  } catch {
    return null;
  }
}

export async function getFreeNewsImage(
  title: string,
  sport: "football" | "tennis"
): Promise<string> {
  // 1. Prioridad: Tu banco local curado en /public/images/news/ (cero riesgo legal y 100% alusivo)
  const localMock = getLocalMockImage(title);
  if (localMock) {
    return localMock;
  }

  // 2. Segunda opción: Buscar deportista en Wikimedia Commons con contexto deportivo
  const entity = detectEntityFromTitle(title);
  if (entity) {
    const wikiPhoto = await searchWikimediaCommonsPhoto(entity, sport);
    if (wikiPhoto) return wikiPhoto;
  }

  // 3. Respaldo final: Foto deportiva libre aleatoria de Unsplash
  const pool =
    sport === "tennis"
      ? FALLBACK_SPORTS_PHOTOS.tennis
      : FALLBACK_SPORTS_PHOTOS.football;

  const randomIndex = Math.floor(Math.random() * pool.length);
  return pool[randomIndex];
}
