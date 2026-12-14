import React from 'react';

interface TechIconProps {
  name: string;
  size?: number;
}

type FallbackKind =
  | 'aws'
  | 'code'
  | 'pdf'
  | 'shield'
  | 'db'
  | 'api'
  | 'ai'
  | 'chart'
  | 'ledger'
  | 'speed'
  | 'a11y'
  | 'print'
  | 'globe';

const BRAND_SLUG_RULES: Array<[RegExp, string]> = [
  [/typescript/i, 'typescript'],
  [/javascript/i, 'javascript'],
  [/react/i, 'react'],
  [/next\.?js/i, 'nextdotjs'],
  [/vue.*router|vuerouter/i, 'vuedotjs'],
  [/vue/i, 'vuedotjs'],
  [/pinia/i, 'pinia'],
  [/python/i, 'python'],
  [/fastapi/i, 'fastapi'],
  [/scipy/i, 'scipy'],
  [/echarts/i, 'apacheecharts'],
  [/plotly/i, 'plotly'],
  [/rust/i, 'rust'],
  [/^c11$/i, 'c'],
  [/llvm|clang/i, 'llvm'],
  [/wasm|webassembly/i, 'webassembly'],
  [/postgres/i, 'postgresql'],
  [/sqlite/i, 'sqlite'],
  [/supabase/i, 'supabase'],
  [/cloudflare/i, 'cloudflare'],
  [/docker/i, 'docker'],
  [/tailwind/i, 'tailwindcss'],
  [/three\.?js|draco/i, 'threedotjs'],
  [/blender/i, 'blender'],
  [/godot|gdscript/i, 'godotengine'],
  [/tauri/i, 'tauri'],
  [/vitest/i, 'vitest'],
  [/vite/i, 'vite'],
  [/playwright/i, 'playwright'],
  [/storyblok/i, 'storyblok'],
  [/storybook/i, 'storybook'],
  [/hono/i, 'hono'],
  [/nestjs/i, 'nestjs'],
  [/laravel/i, 'laravel'],
  [/node/i, 'nodedotjs'],
  [/html5/i, 'html5'],
  [/css3/i, 'css'],
  [/glsl|opengl/i, 'opengl'],
  [/onnx/i, 'onnx'],
  [/ollama/i, 'ollama'],
  [/cuda|nvidia/i, 'nvidia'],
  [/pyside|qt/i, 'qt'],
  [/capacitor/i, 'capacitor'],
  [/android/i, 'android'],
  [/stripe/i, 'stripe'],
  [/paypal/i, 'paypal'],
  [/whatsapp/i, 'whatsapp'],
  [/n8n/i, 'n8n'],
  [/hubspot/i, 'hubspot'],
  [/brevo/i, 'brevo'],
  [/vercel/i, 'vercel'],
  [/railway/i, 'railway'],
  [/auth0/i, 'auth0'],
  [/prometheus/i, 'prometheus'],
  [/grafana/i, 'grafana'],
  [/github/i, 'github'],
  [/gitlab/i, 'gitlab'],
  [/git$/i, 'git'],
  [/openapi/i, 'openapiinitiative'],
  [/zod/i, 'zod'],
  [/lucide/i, 'lucide'],
  [/anki/i, 'anki'],
  [/maplibre/i, 'maplibre'],
  [/birefnet|huggingface/i, 'huggingface'],
  [/rabbitmq/i, 'rabbitmq'],
  [/pytest/i, 'pytest'],
  [/nginx/i, 'nginx'],
  [/linux/i, 'linux'],
  [/whisper/i, 'nvidia'],
];

const FALLBACK_RULES: Array<[RegExp, FallbackKind]> = [
  [/aws|s3|sqs/i, 'aws'],
  [/pdf|xrechnung|datev/i, 'pdf'],
  [/wcag|bitv/i, 'a11y'],
  [/rbac|hmac|sha|security/i, 'shield'],
  [/sql|wal|arena|edge|database/i, 'db'],
  [/rest|websocket|wsapoll|enet|http|reactor|aria2|torrent|libmpv|ical/i, 'api'],
  [/ai|llm|rag|bm25|ocr|tesseract|nllb|whisper/i, 'ai'],
  [/ledger|sepa|cents|qris|xendit|midtrans|billing/i, 'ledger'],
  [/telemetry|svg|chart/i, 'chart'],
  [/print|thermal/i, 'print'],
  [/seo|locale|design|ux|sm-2|arbzg|methodology|dsr/i, 'globe'],
  [/cranelift|div/i, 'code'],
];

function resolveBrandSlug(name: string): string | null {
  for (const [pattern, slug] of BRAND_SLUG_RULES) {
    if (pattern.test(name)) return slug;
  }
  return null;
}

function resolveFallback(name: string): FallbackKind {
  for (const [pattern, kind] of FALLBACK_RULES) {
    if (pattern.test(name)) return kind;
  }
  return 'code';
}

const FallbackSvg: React.FC<{ kind: FallbackKind; size: number }> = ({ kind, size }) => {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className: 'tech-logo-svg',
    'aria-hidden': true as const,
  };

  switch (kind) {
    case 'aws':
      return (
        <svg {...common}>
          <path d="M5 14c4.5 3.2 9.5 3.2 14 0" stroke="#FF9900" />
          <path d="M16.5 12.5 19.5 13.8 17.8 16.5" stroke="#FF9900" />
          <path d="M6.5 10.5c.8-2.8 3.6-4.5 6.4-4 2.2.4 3.9 2 4.4 4" stroke="#E2E8F0" />
        </svg>
      );
    case 'pdf':
      return (
        <svg {...common}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="#FB7185" />
          <polyline points="14 2 14 8 20 8" stroke="#FB7185" />
          <line x1="8" y1="13" x2="16" y2="13" stroke="#FCA5A5" />
          <line x1="8" y1="17" x2="13" y2="17" stroke="#FCA5A5" />
        </svg>
      );
    case 'a11y':
      return (
        <svg {...common}>
          <circle cx="12" cy="5" r="2" stroke="#38BDF8" />
          <path d="M5 9h14M12 9v6m0 0-3 6m3-6 3 6" stroke="#38BDF8" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...common}>
          <path d="M12 3 4 6.5v5.5c0 4.5 3.4 8.2 8 9 4.6-.8 8-4.5 8-9V6.5L12 3Z" stroke="#2DD4BF" />
          <path d="m9 12 2 2 4-4" stroke="#2DD4BF" />
        </svg>
      );
    case 'db':
      return (
        <svg {...common}>
          <ellipse cx="12" cy="6" rx="7" ry="2.5" stroke="#60A5FA" />
          <path d="M5 6v6c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6" stroke="#60A5FA" />
          <path d="M5 12v6c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-6" stroke="#60A5FA" />
        </svg>
      );
    case 'api':
      return (
        <svg {...common}>
          <path d="M13 2 4 14h7l-1 8 10-12h-7l0-8Z" stroke="#38BDF8" />
        </svg>
      );
    case 'ai':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" stroke="#C084FC" />
          <path d="M12 2v4m0 12v4M2 12h4m12 0h4M4.9 4.9l2.8 2.8m8.6 8.6 2.8 2.8m0-14.2-2.8 2.8M7.7 16.3l-2.8 2.8" stroke="#C084FC" />
        </svg>
      );
    case 'ledger':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" stroke="#FACC15" />
          <path d="M15 9.5a3.2 3.2 0 0 0-5.8-1A4 4 0 0 0 9 14.5a3.2 3.2 0 0 0 6-1M7 11h5M7 13.5h5" stroke="#FACC15" />
        </svg>
      );
    case 'chart':
      return (
        <svg {...common}>
          <path d="M3 17l5-5 4 4 8-9" stroke="#2DD4BF" />
          <path d="M16 7h4v4" stroke="#2DD4BF" />
        </svg>
      );
    case 'print':
      return (
        <svg {...common}>
          <polyline points="6 9 6 2 18 2 18 9" stroke="#CBD5E1" />
          <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" stroke="#CBD5E1" />
          <rect x="6" y="14" width="12" height="8" stroke="#CBD5E1" />
        </svg>
      );
    case 'globe':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" stroke="#38BDF8" />
          <ellipse cx="12" cy="12" rx="4" ry="9" stroke="#38BDF8" />
          <line x1="3" y1="12" x2="21" y2="12" stroke="#38BDF8" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <polyline points="8 7 3 12 8 17" stroke="#FB923C" />
          <polyline points="16 7 21 12 16 17" stroke="#FB923C" />
          <line x1="13.5" y1="5" x2="10.5" y2="19" stroke="#FDBA74" />
        </svg>
      );
  }
};

export const TechIcon: React.FC<TechIconProps> = ({ name, size = 15 }) => {
  const slug = resolveBrandSlug(name);
  if (slug) {
    return (
      <img
        className="tech-logo-img"
        src={`./tech/${slug}.svg`}
        alt=""
        aria-hidden="true"
        width={size}
        height={size}
        decoding="async"
      />
    );
  }
  return <FallbackSvg kind={resolveFallback(name)} size={size} />;
};
