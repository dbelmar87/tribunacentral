import Image from "next/image";

export interface CupBannerItem {
  id: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  href?: string;
}

const DEFAULT_BANNERS: CupBannerItem[] = [
  {
    id: "libertadores-2027",
    src: "/images/banners/fase-libertadores.jpg",
    alt: "Chilenos en la Copa Libertadores 2027 - Fases previas ida y vuelta",
    width: 400,
    height: 980,
  },
  {
    id: "sudamericana-2027",
    src: "/images/banners/fase-sudamericana.jpg",
    alt: "Chilenos en la Copa Sudamericana 2027 - Ida y vuelta marzo",
    width: 400,
    height: 980,
  },
];

interface CupBannersWidgetProps {
  banners?: CupBannerItem[];
  className?: string;
}

export default function CupBannersWidget({
  banners = DEFAULT_BANNERS,
  className = "",
}: CupBannersWidgetProps) {
  return (
    <aside
      aria-label="Programación copas internacionales"
      className={`flex w-full max-w-[400px] flex-col gap-4 ${className}`}
    >
      {banners.map((banner) => {
        const imageNode = (
          <Image
            src={banner.src}
            alt={banner.alt}
            width={banner.width}
            height={banner.height}
            sizes="(max-width: 400px) 100vw, 400px"
            className="h-auto w-full object-contain"
          />
        );

        return (
          <div
            key={banner.id}
            className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950 shadow-sm"
          >
            {banner.href ? (
              <a
                href={banner.href}
                target="_blank"
                rel="noopener noreferrer"
                className="block"
              >
                {imageNode}
              </a>
            ) : (
              imageNode
            )}
          </div>
        );
      })}
    </aside>
  );
}