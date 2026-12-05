import { useId } from "react";

/** Vector artwork stays crisp at every zoom and needs no image download. */
export function CoffeeCup({ className = "" }: { className?: string }) {
  const id = useId().replaceAll(":", "");
  return (
    <svg
      className={`coffee-cup ${className}`}
      viewBox="0 0 400 400"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={`${id}-ceramic`}
          x1="106"
          y1="140"
          x2="291"
          y2="301"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#FFFFFF" />
          <stop offset=".44" stopColor="#F3F0E5" />
          <stop offset="1" stopColor="#B7C9B7" />
        </linearGradient>
        <linearGradient
          id={`${id}-coffee`}
          x1="180"
          y1="150"
          x2="180"
          y2="292"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#DFA46A" />
          <stop offset=".3" stopColor="#965231" />
          <stop offset="1" stopColor="#3F261D" />
        </linearGradient>
        <radialGradient id={`${id}-foam`}>
          <stop stopColor="#FCE9CC" />
          <stop offset="1" stopColor="#BB7947" />
        </radialGradient>
        <clipPath id={`${id}-inside`}>
          <path d="M113 164H283L267 253C264 281 242 299 201 299C160 299 135 279 130 253Z" />
        </clipPath>
      </defs>
      <ellipse
        cx="207"
        cy="328"
        rx="116"
        ry="19"
        fill="#102E2626"
        className="cup-shadow"
      />
      <ellipse cx="200" cy="314" rx="119" ry="24" fill="#DDE4D5" />
      <ellipse cx="200" cy="308" rx="119" ry="23" fill="#FCF9EE" />
      <ellipse
        cx="200"
        cy="306"
        rx="84"
        ry="12"
        stroke="#C7D1BE"
        strokeWidth="2"
      />
      <path
        d="M279 179C351 154 350 258 277 264"
        stroke="#B3C3AF"
        strokeWidth="21"
      />
      <path
        d="M280 173C349 155 344 249 279 256"
        stroke="#F6F4E9"
        strokeWidth="14"
      />
      <path
        d="M105 163H291L274 254C270 286 243 309 201 309C158 309 129 287 123 254Z"
        fill={`url(#${id}-ceramic)`}
      />
      <g clipPath={`url(#${id}-inside)`}>
        <rect
          className="coffee-liquid"
          x="107"
          y="156"
          width="186"
          height="151"
          fill={`url(#${id}-coffee)`}
        />
      </g>
      <ellipse cx="198" cy="164" rx="93" ry="29" fill="#FFFEF4" />
      <ellipse
        cx="198"
        cy="164"
        rx="80"
        ry="23"
        fill={`url(#${id}-foam)`}
        className="coffee-surface"
      />
      <g
        className="latte-art"
        stroke="#FFF0D5"
        strokeWidth="4"
        strokeLinecap="round"
      >
        <path
          d="M174 166C156 158 171 148 184 162C173 145 194 146 198 160C204 146 225 147 212 164C224 152 240 161 219 170C208 175 198 179 198 179C198 179 181 172 174 166Z"
          fill="#FFF0D5"
          stroke="none"
        />
        <path d="M198 165L204 181" />
      </g>
      <path
        d="M139 199C139 252 146 269 166 279"
        stroke="white"
        strokeOpacity=".6"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <g className="cup-mark" stroke="#225746" strokeWidth="2.5">
        <path d="M190 227C204 209 221 213 221 213C221 213 220 238 202 239C191 239 189 231 190 227Z" />
        <path d="M185 245L211 223" />
      </g>
      <g
        stroke="#FFFFFF"
        strokeOpacity=".75"
        strokeWidth="3"
        strokeLinecap="round"
        className="coffee-steam"
      >
        <path d="M176 126C161 111 189 101 175 83" />
        <path d="M201 120C186 103 215 87 199 69" />
        <path d="M227 125C212 112 238 100 225 85" />
      </g>
    </svg>
  );
}

function RibbonLoadingMark() {
  const id = useId().replaceAll(":", "");
  return (
    <div className="ribbon-loading-stage" aria-hidden="true">
      <div className="ribbon-loading-halo" />
      <svg className="ribbon-loading-logo" viewBox="0 0 320 320" fill="none">
        <defs>
          <linearGradient
            id={`${id}-silk`}
            x1="70"
            y1="70"
            x2="255"
            y2="260"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#fffefa" />
            <stop offset=".4" stopColor="#fbe9d4" />
            <stop offset=".7" stopColor="#e4ad82" />
            <stop offset="1" stopColor="#fff2df" />
          </linearGradient>
          <linearGradient
            id={`${id}-fold`}
            x1="140"
            y1="170"
            x2="240"
            y2="265"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#a95b35" />
            <stop offset=".35" stopColor="#f9ddbd" />
            <stop offset="1" stopColor="#eb9b65" />
          </linearGradient>
          <linearGradient id={`${id}-tile`} x2=".6" y2="1">
            <stop stopColor="#ffad7a" />
            <stop offset=".5" stopColor="#ff6235" />
            <stop offset="1" stopColor="#d92815" />
          </linearGradient>
        </defs>
        <rect
          className="ribbon-loading-tile"
          x="26"
          y="26"
          width="268"
          height="268"
          rx="62"
          fill={`url(#${id}-tile)`}
        />
        <g className="ribbon-loading-weave">
          <path
            className="ribbon-piece ribbon-piece--stem"
            d="M82 97Q82 78 101 78H122Q138 78 138 94V246Q138 263 121 263H101Q82 263 82 244Z"
            fill={`url(#${id}-silk)`}
          />
          <path
            className="ribbon-piece ribbon-piece--back"
            d="M133 148L249 248Q261 263 245 263H199Q185 263 173 251L117 193Z"
            fill={`url(#${id}-fold)`}
          />
          <path
            className="ribbon-piece ribbon-piece--upper"
            d="M116 143L198 81Q204 76 216 76H260Q275 76 264 90L157 184L119 170Q105 162 116 143Z"
            fill={`url(#${id}-silk)`}
          />
          <path
            className="ribbon-piece ribbon-piece--front"
            d="M117 144Q109 157 126 167L240 239Q255 250 255 257Q255 263 244 263H199Q185 263 176 258L121 223Q108 215 106 200L104 168Q104 155 117 144Z"
            fill={`url(#${id}-silk)`}
          />
          <path
            className="ribbon-loading-seam"
            d="M117 144L201 81Q207 77 218 77H258M117 144Q109 157 126 167L240 239Q253 248 255 257"
            stroke="#fff9ed"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            className="ribbon-loading-glint"
            pathLength="1"
            d="M82 244V97Q82 78 101 78H122M117 144L201 81Q207 77 218 77H258M117 144Q109 157 126 167L240 239Q253 248 255 257"
            stroke="#fffdf4"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>
        <rect
          className="ribbon-loading-border"
          x="27"
          y="27"
          width="266"
          height="266"
          rx="61"
          stroke="#ffe4c2"
          strokeWidth="1"
          pathLength="1"
        />
      </svg>
    </div>
  );
}

export function CoffeeLoading({ full = false }: { full?: boolean }) {
  return (
    <div
      className={`coffee-loading ${full ? "full" : ""}`}
      role="status"
      aria-live="polite"
    >
      <div className="loading-ribbon-stage-wrap">
        <RibbonLoadingMark />
      </div>
      <div>
        <strong>
          {full ? "Một ngày mới đang mở ra." : "Đang chuẩn bị không gian…"}
        </strong>
        <span>Đang tải dữ liệu của bạn</span>
      </div>
      <div className="coffee-loading-track" aria-hidden="true">
        <i />
      </div>
    </div>
  );
}

export function WelcomeTransition() {
  return (
    <div className="welcome-transition" aria-hidden="true">
      <div className="welcome-wash" />
      <div className="welcome-portal" />
      <div className="welcome-mark loading-ribbon-stage-wrap">
        <RibbonLoadingMark />
      </div>
      <p>Một nhịp làm việc mới.</p>
    </div>
  );
}
