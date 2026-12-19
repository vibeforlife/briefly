import { useId } from "react";
import type { Article } from "../../shared/news";

// Original topic illustrations. No publisher photography or article text.
export function Cover({ article: a }: { article: Article }) {
  const id = useId().replace(/:/g, "");
  const hash = Array.from(a.url).reduce(
    (n, c) => (31 * n + c.charCodeAt(0)) >>> 0,
    0,
  );
  const space = a.source === "NASA";
  const type = space
    ? 1
    : a.source === "Global Voices"
      ? 0
      : a.topics.includes("environment")
        ? 2
        : (hash % 3) + 2;
  const palette = [
    ["#322690", "#7654f4", "#efbeff", "#ff785f"],
    ["#111d52", "#3052b6", "#95e7fc", "#ff986d"],
    ["#073f51", "#038780", "#b6f4b8", "#ffd070"],
    ["#482568", "#c03766", "#ffdfab", "#ff8547"],
    ["#122865", "#0877d2", "#ade8ff", "#ffea77"],
  ][type < 2 ? [type, 3, 4, 2][hash % 4] : type];
  const [deep, mid, light, pop] = palette;
  const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
  return (
    <svg
      className="cover"
      viewBox="0 0 600 360"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id + "sky"} x2="1" y2=".75">
          <stop stopColor={deep} />
          <stop offset="1" stopColor={mid} />
        </linearGradient>
        <linearGradient id={id + "body"} x2=".7" y2=".9">
          <stop stopColor={light} />
          <stop offset=".55" stopColor={mid} />
          <stop offset="1" stopColor={deep} />
        </linearGradient>
        <clipPath id={id + "disc"}>
          <circle cx="314" cy="198" r="143" />
        </clipPath>
        <pattern
          id={id + "dots"}
          patternUnits="userSpaceOnUse"
          width="7"
          height="7"
        >
          <circle cx="3" cy="3" r="1" fill={light} opacity=".34" />
        </pattern>
      </defs>
      <rect width="600" height="360" fill={"url(#" + id + "sky)"} />
      <path
        fill={"url(#" + id + "dots)"}
        d="M0 0H250L0 285ZM600 360V85L340 360Z"
      />
      {seq(55).map((i) => (
        <circle
          key={i}
          cx={(i * 257 + hash) % 600}
          cy={(i * i * 17 + hash) % 350}
          r={i % 7 === 0 ? 2 : 0.8}
          fill={light}
          opacity=".75"
        />
      ))}
      {type < 2 ? (
        <g transform={"rotate(" + ((hash % 70) - 35) + " 314 198)"}>
          <circle cx="314" cy="198" r="143" fill={"url(#" + id + "body)"} />
          {space ? (
            <g clipPath={"url(#" + id + "disc)"}>
              {seq(17).map((i) => (
                <path
                  key={i}
                  d={"M130 " + i * 24 + "q140 35 350 -42"}
                  stroke={i % 3 ? light : pop}
                  opacity=".27"
                  strokeWidth={i % 3 ? 2 : 12}
                  fill="none"
                />
              ))}
            </g>
          ) : (
            <g fill="none" stroke={light} strokeWidth="1.3" opacity=".76">
              {seq(6).map((i) => (
                <ellipse key={i} cx="314" cy="198" rx={15 + i * 25} ry="143" />
              ))}
              {seq(9).map((i) => (
                <ellipse
                  key={i}
                  cx="314"
                  cy={198 + (i - 4) * 32}
                  rx={Math.sqrt(143 ** 2 - ((i - 4) * 32) ** 2)}
                  ry={19 - Math.abs(i - 4) * 3}
                />
              ))}
            </g>
          )}
          <g transform="rotate(-20 314 198)" fill="none">
            <path
              d="M176 173C-95 155 66 286 330 261S690 161 447 173"
              stroke={pop}
              strokeWidth={space ? 19 : 6}
            />
            <path
              d="M172 164C-180 159 25 307 330 278S752 154 450 166"
              stroke={light}
              strokeWidth="2"
            />
            <circle cx="112" cy="231" r="10" fill={light} />
          </g>
          <circle cx="477" cy="68" r={space ? 24 : 15} fill={pop} />
          {!space && (
            <path
              d="M80 30Q330 350 529 294Q609 271 449 155"
              fill="none"
              stroke={light}
              strokeWidth="3"
            />
          )}
        </g>
      ) : (
        <>
          <circle cx={type === 2 ? 375 : 277} cy="139" r="88" fill={pop} />
          {type === 2 ? (
            <>
              <path
                d="M0 180L172 64L320 199L493 129L600 208V360H0"
                fill={mid}
              />
              <path d="M0 264Q210 135 347 244T600 208V360H0" fill={light} />
              <path d="M0 257Q130 214 302 264T600 160V360H0" fill={deep} />
              <path
                d="M333 250Q140 300 453 360H231Q88 295 333 250"
                fill={mid}
              />
            </>
          ) : (
            <g>
              {seq(17).map((i) => (
                <rect
                  key={i}
                  x={i * 40 - 27}
                  y={130 + ((hash + i * i * 17) % 140)}
                  width="39"
                  height="250"
                  fill={i % 3 === 0 ? light : deep}
                  opacity={i % 3 === 0 ? 0.55 : 1}
                />
              ))}
              <path d="M-10 310Q130 195 319 298T620 235V380H-10Z" fill={mid} />
              {seq(14).map((i) => (
                <path
                  key={i}
                  d={
                    "M-12 " +
                    (250 + i * 9) +
                    "Q190 " +
                    (346 + i * 6) +
                    " 614 " +
                    (94 + i * 15)
                  }
                  stroke={light}
                  opacity=".75"
                  fill="none"
                />
              ))}
            </g>
          )}
        </>
      )}
    </svg>
  );
}
