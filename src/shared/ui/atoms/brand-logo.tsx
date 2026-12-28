import { cn } from "@/shared/utils/utils";

type BrandLogoProps = {
  className?: string;
};

/** Barbell plates that form an «F». */
const MARK_PATHS = [
  "M18.5 34a18.5 18.5 0 0 1 18.5 18.5v60a18.5 18.5 0 0 1-37 0v-60a18.5 18.5 0 0 1 18.5-18.5Z",
  "M69 0a19 19 0 0 1 19 19v123a19 19 0 0 1-38 0v-123a19 19 0 0 1 19-19Z",
  "M115 0h86a20 20 0 0 1 0 40h-86a13 13 0 0 1-13-13v-14a13 13 0 0 1 13-13Z",
  "M115 59h63a20 20 0 0 1 0 40h-63a13 13 0 0 1-13-13v-14a13 13 0 0 1 13-13Z",
];

/** «Fierki», one path per letter. */
const WORDMARK_PATHS = [
  "M160 103H393a34 34 0 0 1 34 34V181a34 34 0 0 1-34 34H240a8 8 0 0 0-8 8V292a8 8 0 0 0 8 8H365a36 36 0 0 1 36 36V371a36 36 0 0 1-36 36H240a8 8 0 0 0-8 8V549a36 36 0 0 1-36 36H148a36 36 0 0 1-36-36V151a48 48 0 0 1 48-48Z",
  "M506 218h46a36 36 0 0 1 36 36v295a36 36 0 0 1-36 36h-46a36 36 0 0 1-36-36v-295a36 36 0 0 1 36-36ZM529 63a62 62 0 1 1 0 124a62 62 0 0 1 0-124Z",
  "M741 437H958a35 35 0 0 0 35-35C993 295 912 210 809 210C705 210 624 296 624 402C624 508 706 594 818 594C878 594 930 570 958 535C975 513 965 490 945 479C925 468 903 468 886 479C866 491 845 497 822 497C780 497 748 472 741 437ZM741 360C748 325 777 301 812 301C848 301 877 325 884 360Z",
  "M1066 218H1107a33 33 0 0 1 33 33V262C1160 232 1190 211 1232 211C1265 211 1281 228 1281 252V270C1281 300 1263 320 1235 320H1218C1172 320 1145 352 1145 402V549a36 36 0 0 1-36 36H1066a36 36 0 0 1-36-36V254a36 36 0 0 1 36-36Z",
  "M1350 100H1393a35 35 0 0 1 35 35V346L1517 236Q1531 219 1553 219H1612C1636 219 1644 238 1630 256L1530 388L1640 535C1655 556 1644 585 1618 585H1555Q1534 585 1521 568L1443 462Q1436 452 1428 456V549a36 36 0 0 1-36 36H1346a36 36 0 0 1-36-36V140a40 40 0 0 1 40-40Z",
  "M1719 218h46a36 36 0 0 1 36 36v295a36 36 0 0 1-36 36h-46a36 36 0 0 1-36-36v-295a36 36 0 0 1 36-36ZM1742 63a62 62 0 1 1 0 124a62 62 0 0 1 0-124Z",
];

/** Fierki symbol and name, shared by the app header and the public pages. */
function BrandLogo({ className }: BrandLogoProps) {
  return (
    <svg
      role="img"
      aria-label="Fierki"
      viewBox="0 0 647 161"
      className={cn("h-7 w-auto shrink-0", className)}
    >
      <path className="fill-brand" d={MARK_PATHS.join("")} />
      <path
        data-slot="brand-wordmark"
        fill="currentColor"
        fillRule="evenodd"
        transform="translate(229.7 7.1) scale(.23)"
        d={WORDMARK_PATHS.join("")}
      />
    </svg>
  );
}

export { BrandLogo, type BrandLogoProps };
