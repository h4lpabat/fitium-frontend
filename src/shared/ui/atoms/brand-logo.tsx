import { cn } from "@/shared/utils/utils";

type BrandLogoProps = {
  className?: string;
};

/** Barbell plates that form an «F». */
const MARK_PATHS = [
  "M141.75 220a16.25 16.25 0 0 1 16.25 16.25v51.5a16.25 16.25 0 0 1-32.5 0v-51.5A16.25 16.25 0 0 1 141.75 220Z",
  "M185.25 195.75a17.25 17.25 0 0 1 17.25 17.25v99.25a17.25 17.25 0 0 1-34.5 0V213a17.25 17.25 0 0 1 17.25-17.25Z",
  "M236.75 165h117.5a23.5 23.5 0 0 1 0 47h-117.5a23.5 23.5 0 0 1 0-47Z",
  "M236.75 226.25h97.5a23.4 23.4 0 0 1 0 46.8H257.5v58.7a22.1 22.1 0 0 1-44.2 0v-82A23.5 23.5 0 0 1 236.75 226.25Z",
];

/** «Fitium», one path per letter. */
const WORDMARK_PATHS = [
  "M421 193.5h91.25v26H450v27h56v25.75h-56V320h-29Z",
  "M538.5 188.25a15.5 15.5 0 1 1 0 31a15.5 15.5 0 0 1 0-31ZM525 226.5h27V320h-27Z",
  "M577 202.25h26v24.25h24v23.25h-24v35.5c0 9.5 5 13.25 13 13.25 4 0 7.5-.5 11-1.25V319c-5 1.1-10 1.6-16.5 1.6-21.5 0-33.5-12.6-33.5-34v-37.85h-15V226.5h15Z",
  "M652.75 188.25a15.5 15.5 0 1 1 0 31a15.5 15.5 0 0 1 0-31ZM639.5 226.5h27V320h-27Z",
  "M679 226.5h26.5v52.75c0 12 6.5 18.5 17.25 18.5s17.5-6.5 17.5-18.5V226.5H766.5V320H741v-10.5c-6 7.25-15.5 11.5-27 11.5-21.75 0-35-13.5-35-37Z",
  "M780 226.5h26v8.25c5-6.75 13-10.75 23-10.75 11 0 20.5 5 26.5 13.75 6-8.75 16-13.75 27-13.75 20.75 0 34 13.75 34 36.5V320h-26.5v-56c0-10.5-5.5-17-14-17s-14 6.5-14 17v56h-27v-56c0-10.5-5.5-17-14.5-17s-14.5 6.5-14.5 17v56h-26Z",
];

/** Fitium symbol and name, shared by the app header and the public pages. */
function BrandLogo({ className }: BrandLogoProps) {
  return (
    <svg
      role="img"
      aria-label="Fitium"
      viewBox="125 165 792 189"
      className={cn("h-7 w-auto shrink-0", className)}
    >
      <path className="fill-brand" d={MARK_PATHS.join("")} />
      <path
        data-slot="brand-wordmark"
        fill="currentColor"
        d={WORDMARK_PATHS.join("")}
      />
    </svg>
  );
}

export { BrandLogo, type BrandLogoProps };
