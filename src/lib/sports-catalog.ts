export interface CatalogEntity {
    slug: string;
    name: string;
    sport: "football" | "tennis";
    isChilean: boolean;
    category: "chile_player" | "chile_club" | "world_star" | "world_club";
  }
  
  export const SPORTS_CATALOG: CatalogEntity[] = [
    // 🇨🇱 PRINCIPALES FUTBOLISTAS CHILENOS (Exterior + Campeonato Nacional)
    { slug: "alexis-sanchez", name: "Alexis Sánchez", sport: "football", isChilean: true, category: "chile_player" },
    { slug: "arturo-vidal", name: "Arturo Vidal", sport: "football", isChilean: true, category: "chile_player" },
    { slug: "dario-osorio", name: "Darío Osorio", sport: "football", isChilean: true, category: "chile_player" },
    { slug: "ben-brereton", name: "Ben Brereton Díaz", sport: "football", isChilean: true, category: "chile_player" },
    { slug: "marcelino-nunez", name: "Marcelino Núñez", sport: "football", isChilean: true, category: "chile_player" },
    { slug: "gabriel-suazo", name: "Gabriel Suazo", sport: "football", isChilean: true, category: "chile_player" },
    { slug: "guillermo-maripan", name: "Guillermo Maripán", sport: "football", isChilean: true, category: "chile_player" },
    { slug: "erick-pulgar", name: "Erick Pulgar", sport: "football", isChilean: true, category: "chile_player" },
    { slug: "paulo-diaz", name: "Paulo Díaz", sport: "football", isChilean: true, category: "chile_player" },
    { slug: "carlos-palacios", name: "Carlos Palacios", sport: "football", isChilean: true, category: "chile_player" },
    { slug: "lucas-cepedas", name: "Lucas Cepeda", sport: "football", isChilean: true, category: "chile_player" },
    { slug: "charles-aranguiz", name: "Charles Aránguiz", sport: "football", isChilean: true, category: "chile_player" },
    { slug: "eduardo-vargas", name: "Eduardo Vargas", sport: "football", isChilean: true, category: "chile_player" },
    { slug: "felipe-loyola", name: "Felipe Loyola", sport: "football", isChilean: true, category: "chile_player" },
    { slug: "luciano-cabral", name: "Luciano Cabral", sport: "football", isChilean: true, category: "chile_player" },
    { slug: "vicente-pizarro", name: "Vicente Pizarro", sport: "football", isChilean: true, category: "chile_player" },
    { slug: "alexander-aravena", name: "Alexander Aravena", sport: "football", isChilean: true, category: "chile_player" },
    { slug: "braytan-cortes", name: "Brayan Cortés", sport: "football", isChilean: true, category: "chile_player" },
    { slug: "fernando-zampedri", name: "Fernando Zampedri", sport: "football", isChilean: true, category: "chile_player" },
  
    // 🇨🇱 PRINCIPALES CLUBES CHILENOS
    { slug: "colo-colo", name: "Colo-Colo", sport: "football", isChilean: true, category: "chile_club" },
    { slug: "universidad-de-chile", name: "Universidad de Chile", sport: "football", isChilean: true, category: "chile_club" },
    { slug: "universidad-catolica", name: "Universidad Católica", sport: "football", isChilean: true, category: "chile_club" },
    { slug: "palestino", name: "Palestino", sport: "football", isChilean: true, category: "chile_club" },
    { slug: "coquimbo-unido", name: "Coquimbo Unido", sport: "football", isChilean: true, category: "chile_club" },
    { slug: "huachipato", name: "Huachipato", sport: "football", isChilean: true, category: "chile_club" },
    { slug: "union-espanola", name: "Unión Española", sport: "football", isChilean: true, category: "chile_club" },
    { slug: "everton", name: "Everton de Viña del Mar", sport: "football", isChilean: true, category: "chile_club" },
    { slug: "cobreloa", name: "Cobreloa", sport: "football", isChilean: true, category: "chile_club" },
    { slug: "nublense", name: "Ñublense", sport: "football", isChilean: true, category: "chile_club" },
  
    // 🇨🇱 TOP 10 TENISTAS DE CHILE (ATP / Challenger)
    { slug: "alejandro-tabilo", name: "Alejandro Tabilo", sport: "tennis", isChilean: true, category: "chile_player" },
    { slug: "nicolas-jarry", name: "Nicolás Jarry", sport: "tennis", isChilean: true, category: "chile_player" },
    { slug: "cristian-garin", name: "Cristian Garin", sport: "tennis", isChilean: true, category: "chile_player" },
    { slug: "tomas-barrios", name: "Tomás Barrios", sport: "tennis", isChilean: true, category: "chile_player" },
    { slug: "matias-soto", name: "Matías Soto", sport: "tennis", isChilean: true, category: "chile_player" },
    { slug: "gonzalo-lama", name: "Gonzalo Lama", sport: "tennis", isChilean: true, category: "chile_player" },
    { slug: "diego-fernandez", name: "Diego Fernández", sport: "tennis", isChilean: true, category: "chile_player" },
    { slug: "ignacio-becerra", name: "Ignacio Becerra", sport: "tennis", isChilean: true, category: "chile_player" },
    { slug: "daniel-nunez", name: "Daniel Núñez", sport: "tennis", isChilean: true, category: "chile_player" },
    { slug: "bastian-malla", name: "Bastián Malla", sport: "tennis", isChilean: true, category: "chile_player" },
  
    // 🌍 TOP 10 ESTRELLAS MUNDIALES (Fútbol y Tenis - Alto Tráfico)
    { slug: "lionel-messi", name: "Lionel Messi", sport: "football", isChilean: false, category: "world_star" },
    { slug: "cristiano-ronaldo", name: "Cristiano Ronaldo", sport: "football", isChilean: false, category: "world_star" },
    { slug: "kylian-mbappe", name: "Kylian Mbappé", sport: "football", isChilean: false, category: "world_star" },
    { slug: "vinicius-junior", name: "Vinícius Júnior", sport: "football", isChilean: false, category: "world_star" },
    { slug: "erling-haaland", name: "Erling Haaland", sport: "football", isChilean: false, category: "world_star" },
    { slug: "lamine-yamal", name: "Lamine Yamal", sport: "football", isChilean: false, category: "world_star" },
    { slug: "jude-bellingham", name: "Jude Bellingham", sport: "football", isChilean: false, category: "world_star" },
    { slug: "jannik-sinner", name: "Jannik Sinner", sport: "tennis", isChilean: false, category: "world_star" },
    { slug: "carlos-alcaraz", name: "Carlos Alcaraz", sport: "tennis", isChilean: false, category: "world_star" },
    { slug: "novak-djokovic", name: "Novak Djokovic", sport: "tennis", isChilean: false, category: "world_star" },
    { slug: "alexander-zverev", name: "Alexander Zverev", sport: "tennis", isChilean: false, category: "world_star" },
  
    // 🌍 TOP 10 CLUBES DEL MUNDO Y SUDAMÉRICA (Mayor audiencia en Chile)
    { slug: "real-madrid", name: "Real Madrid", sport: "football", isChilean: false, category: "world_club" },
    { slug: "fc-barcelona", name: "FC Barcelona", sport: "football", isChilean: false, category: "world_club" },
    { slug: "manchester-city", name: "Manchester City", sport: "football", isChilean: false, category: "world_club" },
    { slug: "liverpool", name: "Liverpool", sport: "football", isChilean: false, category: "world_club" },
    { slug: "arsenal", name: "Arsenal", sport: "football", isChilean: false, category: "world_club" },
    { slug: "inter-de-milan", name: "Inter de Milán", sport: "football", isChilean: false, category: "world_club" },
    { slug: "bayern-munich", name: "Bayern Múnich", sport: "football", isChilean: false, category: "world_club" },
    { slug: "river-plate", name: "River Plate", sport: "football", isChilean: false, category: "world_club" },
    { slug: "boca-juniors", name: "Boca Juniors", sport: "football", isChilean: false, category: "world_club" },
    { slug: "flamengo", name: "Flamengo", sport: "football", isChilean: false, category: "world_club" },
    { slug: "palmeiras", name: "Palmeiras", sport: "football", isChilean: false, category: "world_club" },
    { slug: "inter-miami", name: "Inter Miami", sport: "football", isChilean: false, category: "world_club" },
    { slug: "al-nassr", name: "Al-Nassr", sport: "football", isChilean: false, category: "world_club" },
  ];
  