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

// Banco propio local en /public/images/news/ (rutas relativas limpias que empiezan con "/")
const LOCAL_MOCK_BANK: { keywords: string[]; image: string }[] = [
  // ==========================================
  // 🇨🇱 1. FUTBOLISTAS CHILENOS MÁS IMPORTANTES
  // ==========================================
  { keywords: ["alexis sanchez", "alexis"], image: "/images/news/alexis.jpg" },
  { keywords: ["arturo vidal", "vidal"], image: "/images/news/arturo-vidal.jpg" },
  { keywords: ["dario osorio", "osorio"], image: "/images/news/dario-osorio.jpg" },
  { keywords: ["ben brereton", "brereton"], image: "/images/news/ben-brereton.jpg" },
  { keywords: ["marcelino nunez", "marcelino"], image: "/images/news/marcelino-nunez.jpg" },
  { keywords: ["gabriel suazo", "suazo"], image: "/images/news/gabriel-suazo.jpg" },
  { keywords: ["guillermo maripan", "maripan"], image: "/images/news/guillermo-maripan.jpg" },
  { keywords: ["erick pulgar", "pulgar"], image: "/images/news/erick-pulgar.jpg" },
  { keywords: ["paulo diaz"], image: "/images/news/paulo-diaz.jpg" },
  { keywords: ["carlos palacios"], image: "/images/news/carlos-palacios.jpg" },
  { keywords: ["lucas cepeda"], image: "/images/news/lucas-cepeda.jpg" },
  { keywords: ["charles aranguiz", "aranguiz"], image: "/images/news/charles-aranguiz.jpg" },
  { keywords: ["eduardo vargas", "turboman"], image: "/images/news/eduardo-vargas.jpg" },
  { keywords: ["felipe loyola", "loyola"], image: "/images/news/felipe-loyola.jpg" },
  { keywords: ["luciano cabral", "cabral"], image: "/images/news/luciano-cabral.jpg" },
  { keywords: ["vicente pizarro"], image: "/images/news/vicente-pizarro.jpg" },
  { keywords: ["alexander aravena", "monito aravena"], image: "/images/news/alexander-aravena.jpg" },
  { keywords: ["brayan cortes"], image: "/images/news/brayan-cortes.jpg" },
  { keywords: ["fernando zampedri", "zampedri"], image: "/images/news/fernando-zampedri.jpg" },
  { keywords: ["diego valdez", "valdez"], image: "/images/news/diego-valdez.jpg" },

  // ==========================================
  // 🇨🇱 2. CLUBES CHILENOS Y SELECCIÓN
  // ==========================================
  { keywords: ["la roja", "seleccion chilena", "seleccion de futbol de chile"], image: "/images/news/seleccion-chile.jpg" },
  { keywords: ["colo-colo", "colo colo", "cacique", "albos"], image: "/images/news/colo-colo.jpg" },
  { keywords: ["universidad de chile", "u de chile", "u. de chile", "romantico viajero", "azules"], image: "/images/news/u-chile.jpg" },
  { keywords: ["universidad catolica", "u catolica", "u. catolica", "cruzados"], image: "/images/news/u-catolica.jpg" },
  { keywords: ["palestino"], image: "/images/news/palestino.jpg" },
  { keywords: ["coquimbo unido", "coquimbo"], image: "/images/news/coquimbo-unido.jpg" },
  { keywords: ["huachipato"], image: "/images/news/huachipato.jpg" },
  { keywords: ["union espanola"], image: "/images/news/union-espanola.jpg" },
  { keywords: ["everton"], image: "/images/news/everton.jpg" },
  { keywords: ["cobreloa"], image: "/images/news/cobreloa.jpg" },
  { keywords: ["nublense"], image: "/images/news/nublense.jpg" },

  // ==========================================
  // 🇨🇱 3. TOP 10 TENISTAS CHILENOS (ATP / CHALLENGER)
  // ==========================================
  { keywords: ["alejandro tabilo", "tabilo"], image: "/images/news/alejandro-tabilo.jpg" },
  { keywords: ["nicolas jarry", "jarry"], image: "/images/news/nicolas-jarry.jpg" },
  { keywords: ["cristian garin", "garin"], image: "/images/news/cristian-garin.jpg" },
  { keywords: ["tomas barrios", "barrios"], image: "/images/news/tomas-barrios.jpg" },
  { keywords: ["matias soto"], image: "/images/news/matias-soto.jpg" },
  { keywords: ["gonzalo lama"], image: "/images/news/tenis-chile.jpg" },
  { keywords: ["diego fernandez"], image: "/images/news/tenis-chile.jpg" },
  { keywords: ["ignacio becerra"], image: "/images/news/tenis-chile.jpg" },
  { keywords: ["daniel nunez"], image: "/images/news/tenis-chile.jpg" },
  { keywords: ["copa davis"], image: "/images/news/tenis-chile.jpg" },

  // ==========================================
  // 🌍 4. ESTRELLAS MUNDIALES (FÚTBOL Y TENIS)
  // ==========================================
  { keywords: ["lionel messi", "messi"], image: "/images/news/messi.jpg" },
  { keywords: ["cristiano ronaldo", "cristiano", "cr7"], image: "/images/news/cristiano.jpg" },
  { keywords: ["kylian mbappe", "mbappe"], image: "/images/news/mbappe.jpg" },
  { keywords: ["vinicius junior", "vinicius jr", "vinicius"], image: "/images/news/vinicius.jpg" },
  { keywords: ["erling haaland", "haaland"], image: "/images/news/haaland.jpg" },
  { keywords: ["lamine yamal", "yamal"], image: "/images/news/lamine.jpg" },
  { keywords: ["jude bellingham", "bellingham"], image: "/images/news/bellingham.jpg" },
  { keywords: ["jannik sinner", "sinner"], image: "/images/news/sinner.jpg" },
  { keywords: ["carlos alcaraz", "alcaraz"], image: "/images/news/alcaraz.jpg" },
  { keywords: ["novak djokovic", "djokovic"], image: "/images/news/djokovic.jpg" },
  { keywords: ["alexander zverev", "zverev"], image: "/images/news/zverev.jpg" },
  { keywords: ["daniil medvedev", "medvedev"], image: "/images/news/medvedev.jpg" },

  // ==========================================
  // 🌍 5. CLUBES GIGANTES DE SUDAMÉRICA Y EUROPA
  // ==========================================
  { keywords: ["river plate"], image: "/images/news/river-plate.jpg" },
  { keywords: ["boca juniors"], image: "/images/news/boca-juniors.jpg" },
  { keywords: ["flamengo"], image: "/images/news/flamengo.jpg" },
  { keywords: ["palmeiras"], image: "/images/news/palmeiras.jpg" },
  { keywords: ["sao paulo"], image: "/images/news/sao-paulo.jpg" },
  { keywords: ["fluminense"], image: "/images/news/fluminense.jpg" },
  { keywords: ["atletico mineiro"], image: "/images/news/atletico-mineiro.jpg" },
  { keywords: ["botafogo"], image: "/images/news/botafogo.jpg" },
  { keywords: ["penarol"], image: "/images/news/penarol.jpg" },
  { keywords: ["nacional"], image: "/images/news/nacional.jpg" },
  { keywords: ["real madrid"], image: "/images/news/real-madrid.jpg" },
  { keywords: ["fc barcelona", "barcelona", "barca"], image: "/images/news/fc-barcelona.jpg" },
  { keywords: ["atletico madrid", "atletico de madrid"], image: "/images/news/atletico-madrid.jpg" },
  { keywords: ["manchester city"], image: "/images/news/manchester-city.jpg" },
  { keywords: ["liverpool"], image: "/images/news/liverpool.jpg" },
  { keywords: ["arsenal"], image: "/images/news/arsenal.jpg" },
  { keywords: ["chelsea"], image: "/images/news/chelsea.jpg" },
  { keywords: ["manchester united"], image: "/images/news/manchester-united.jpg" },
  { keywords: ["inter de milan", "inter milan"], image: "/images/news/inter-milan.jpg" },
  { keywords: ["ac milan"], image: "/images/news/ac-milan.jpg" },
  { keywords: ["juventus"], image: "/images/news/juventus.jpg" },
  { keywords: ["bayern munich", "bayern"], image: "/images/news/bayern-munich.jpg" },
  { keywords: ["bayer leverkusen", "leverkusen"], image: "/images/news/bayer-leverkusen.jpg" },
  { keywords: ["borussia dortmund", "dortmund"], image: "/images/news/borussia-dortmund.jpg" },
  { keywords: ["paris saint-germain", "psg"], image: "/images/news/psg.jpg" },
  { keywords: ["inter miami"], image: "/images/news/inter-miami.jpg" },
  { keywords: ["al-nassr", "al nassr"], image: "/images/news/al-nassr.jpg" },

  // ==========================================
  // 🏆 6. TORNEOS (RESPALDO TEMÁTICO)
  // ==========================================
  { keywords: ["copa libertadores", "libertadores"], image: "/images/news/copa-libertadores.jpg" },
  { keywords: ["copa sudamericana", "sudamericana"], image: "/images/news/copa-sudamericana.jpg" },
  { keywords: ["champions league"], image: "/images/news/champions-league.jpg" },
];


function normalizeStr(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

const SITE_URL = "https://tribunacentral.vercel.app";

export function getLocalMockImage(title: string): string | null {
  const norm = normalizeStr(title);
  for (const entry of LOCAL_MOCK_BANK) {
    if (entry.keywords.some((kw) => norm.includes(normalizeStr(kw)))) {
      // Devuelve la ruta local limpia empezando por "/" (funciona en localhost y en Vercel)
      return entry.image;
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
    unsplashImg("1579952363873-27f3bade9f55"),
    unsplashImg("1522778119026-d647f0596c20"),
    unsplashImg("1517466787929-bc90951d0974"),
  ],
}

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
    // Elimina tildes y comillas para que Wikimedia encuentre archivos con guiones bajos o sin acentos
    const cleanQuery = normalizeStr(query).replace(/["']/g, "").trim();
    if (!cleanQuery || cleanQuery.length < 3) return null;

    const sportContext = sport === "tennis" ? "tennis" : "football";
    const apiUrl = new URL("https://commons.wikimedia.org");
    apiUrl.pathname = "/w/api.php";
    apiUrl.searchParams.set("action", "query");
    apiUrl.searchParams.set("generator", "search");
    apiUrl.searchParams.set("gsrsearch", `filetype:bitmap ${cleanQuery} ${sportContext}`);
    apiUrl.searchParams.set("gsrnamespace", "6");
    apiUrl.searchParams.set("gsrlimit", "8");
    apiUrl.searchParams.set("prop", "imageinfo");
    apiUrl.searchParams.set("iiprop", "url|size");
    apiUrl.searchParams.set("iiurlwidth", "1200");
    apiUrl.searchParams.set("format", "json");
    apiUrl.searchParams.set("origin", "*");

    const res = await fetch(apiUrl.toString(), {
      headers: {
        "User-Agent": "TribunaCentral/1.0 (https://vercel.app; contacto@tribunacentral.cl)",
        Accept: "application/json",
      },
      cache: "no-store",
    });

    if (!res.ok) return null;
    const data = await res.json();
    const pages = data?.query?.pages;
    if (!pages) return null;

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
        titleLower.includes("kit") ||
        titleLower.endsWith(".svg")
      ) {
        continue;
      }

      const info = page.imageinfo?.[0];
      const imageUrl = info?.thumburl || info?.url;
      if (imageUrl && info?.width >= 400) {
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
  sport: "football" | "tennis",
  protagonist?: string
): Promise<string | null> {
  // 1. Prioridad máxima: Tu banco local curado en /public/images/news/
  const localMock = getLocalMockImage(`${protagonist || ""} ${title}`);
  if (localMock) {
    return localMock;
  }

  // 2. Segunda opción: Buscar primero el protagonista detectado por IA, o por el titular
  const entity =
    (protagonist && protagonist.trim().length >= 3 ? protagonist.trim() : null) ||
    detectEntityFromTitle(title);

  if (entity) {
    const wikiPhoto = await searchWikimediaCommonsPhoto(entity, sport);
    if (wikiPhoto) return wikiPhoto;
  }

  // 3. Si no hay foto en Commons, devuelve null para que el sistema genere la portada OG dinámica (/api/og)
  return null;
}
