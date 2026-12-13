export const SITE = {
  name: "bswitchQrb",
  role: "Engineer Lv.3",
  location: "Tokyo, Japan",
  hometown: "Osaka, Japan",
  company: "Project Management SaaS Company",
  interests: ["Web Development", "Cloud / AWS", "AI / Claude", "Docker"],
  hobbies: ["Ramen", "Onsen", "Sauna"],
  github: "https://github.com/bswitchQrb",
  zenn: "https://zenn.dev/b2",
  avatarUrl: "https://avatars.githubusercontent.com/u/77537912?v=4",
} as const;

export const EXPERIENCE = [
  {
    period: "2024.04 — Present",
    company: "Project Management SaaS Company",
    roles: ["Product Engineer", "Group Leader"],
    stack: ["Java", "Spring Boot", "TypeScript", "React", "MySQL", "AWS", "Docker", "Terraform", "Playwright", "Rsbuild", "Claude Code"],
  },
] as const;

export const CERTIFICATIONS = [
  { date: "2026.09", name: "AWS Certified AI Practitioner" },
] as const;

/** Onpu Quiz の関連作品（Onpu Quiz のカードの中に並べる） */
export const ONPU_RELATED = [
  {
    name: "Onpu Quiz Bot",
    tagline: "毎朝 1 問、五線譜の音符を当てる Discord bot",
    tech: ["TypeScript", "Cloudflare Workers", "D1", "Discord API", "VexFlow"],
    links: [{ label: "GitHub", href: "https://github.com/bswitchQrb/onpu-quiz-bot" }],
    // Discord での実際の画面（public/ からのパス）。招待リンクは公開しない方針
    screenshot: { src: "/images/projects/onpu-quiz-bot.png", alt: "Discord に投稿された五線譜の問題と、ド〜シの回答ボタン、回答結果" },
  },
] as const;

/** 個人開発の小さめの作品（Projects の下段に並べる） */
export const SIDE_PROJECTS = [
  {
    name: "SwitchBot Panel",
    tagline: "SwitchBot の家電を PC のブラウザから操作する、セルフホストの操作パネル",
    tech: ["JavaScript", "Node.js", "SwitchBot API", "Tailscale"],
    links: [{ label: "GitHub", href: "https://github.com/bswitchQrb/switchbot-panel" }],
    // デモモード（ダミーデータ）で撮影した画面（public/ からのパス）。自宅のデバイスは写さない
    screenshot: { src: "/images/projects/switchbot-panel.png", alt: "照明・エアコン・扇風機のタイルと、室温・湿度・施錠状態を並べた操作パネル" },
  },
  {
    name: "Tokyo Photo Map",
    tagline: "写真を選ぶだけで、行った区や市にスタンプが押される東京のぬりつぶしマップ",
    tech: ["TypeScript", "React", "d3-geo", "IndexedDB", "Vitest", "GitHub Pages"],
    links: [
      { label: "Live Demo", href: "https://bswitchqrb.github.io/tokyo-photo-map/" },
      { label: "GitHub", href: "https://github.com/bswitchQrb/tokyo-photo-map" },
    ],
    // サンプルデータで撮影した画面（public/ からのパス）
    screenshot: { src: "/images/projects/tokyo-photo-map.png", alt: "塗られた東京の地図と、23区・多摩の市のスタンプ帳" },
  },
] as const;
