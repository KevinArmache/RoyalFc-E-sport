import { ExampleBadge } from "@/components/team/example-badge";
import { SponsorMark } from "@/components/team/sponsor-mark";
import { isWebUrl } from "@/cms/links";

// Assez de logos pour couvrir un très grand écran, même avec un seul sponsor.
const WIDE = 10;

// Sponsors en bandeau sans fin, dont la vitesse suit le défilement (data-marquee, d'après « Scroll
// Velocity », 21st.dev, Edil-ozi). Seule la première série compte pour les lecteurs d'écran.
export function SponsorBand({ sponsors }) {
  const lap = Array.from({ length: Math.ceil(WIDE / sponsors.length) }, () => sponsors).flat();

  return (
    <div className="flex flex-col gap-6">
      <div data-marquee="70" className="overflow-hidden border-y border-border py-8 sm:py-12">
        <div data-marquee-track="" className="flex w-max will-change-transform motion-reduce:w-full">
          {[0, 1].map((copy) => (
            <ul
              key={copy}
              aria-hidden={copy > 0 || undefined}
              className={copy > 0 ? "flex shrink-0 items-center motion-reduce:hidden" : "flex shrink-0 items-center motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-8"}
            >
              {lap.map((sponsor, index) => {
                const repeat = copy > 0 || index >= sponsors.length;
                const mark = <SponsorMark sponsor={sponsor} />;
                return (
                  <li key={index} aria-hidden={repeat || undefined} className={repeat ? "px-8 motion-reduce:hidden sm:px-14" : "px-8 sm:px-14"}>
                    {isWebUrl(sponsor.url ?? "") ? (
                      <a
                        href={sponsor.url}
                        target="_blank"
                        rel="noopener noreferrer sponsored"
                        tabIndex={repeat ? -1 : undefined}
                        className="block opacity-70 grayscale transition duration-300 hover:opacity-100 hover:grayscale-0 focus-visible:opacity-100"
                      >
                        {mark}
                      </a>
                    ) : (
                      <span className="block opacity-70">{mark}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          ))}
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-wide justify-end px-5 sm:px-8 lg:px-10">
        <ExampleBadge show={sponsors.some(({ isExample }) => isExample)} />
      </div>
    </div>
  );
}
