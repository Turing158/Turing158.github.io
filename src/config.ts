/**
 * 博客配置文件
 *
 * 优先从 .env 读取环境变量（import.meta.env.VITE_*），
 * 若未配置则使用下方 JSON 默认值。
 * 保留 .env 是为了在部署平台（如 GitHub Pages / Vercel）上可以注入环境变量。
 */

// --- 统一后端基址 ---
// 原本分散在 5 个域名下的独立 Cloudflare Worker 已合并为 1 个
// （合并方案与源码：D:\EducationalData\cf\merged），全部路由统一挂在单域名下，
// 因此前端只需记一个基址，各服务按路径前缀区分：
//   <BASE>/article/*            浏览量（原 api.turing158.dpdns.org）
//   <BASE>/gitee/contribution   Gitee 动态（原 api.turing158.dpdns.org）
//   <BASE>/github/api/*         GitHub REST 代理（原 turing158.github-proxy.de5.net，
//                               新增 /github/api 前缀；owner 由 Worker 注入）
//   <BASE>/github/user/<login>  GitHub 用户信息（原 tool-proxy.turing158.de5.net）
//   <BASE>/github/access_token  Gitalk OAuth token（原 tool-proxy；
//                               旧路径 /github_access_token 已随合并废弃）
//   <BASE>/cline/model/*        Cline 模型目录（原 tool-proxy.turing158.de5.net）
//   <BASE>/coding/data          Vibe Coding 请求数据（首页活动卡）
//   <BASE>/friend-link/find/all 友链读取（原 blog.friendlink.de5.net）
//   <BASE>/friend-link/apply    友链申请（原 blog.add-friendlink.de5.net）
// 可用环境变量 VITE_BACKEND_BASE 覆盖；换域名时需同步 .env，vite.config.ts 与
// src/utils/apiEndpoint.ts 会自动跟随该变量，无需再改代码。
const BACKEND_BASE = (
  import.meta.env.VITE_BACKEND_BASE || 'https://api2.turing158.dpdns.org'
).replace(/\/+$/, '')

// --- 后端域名池 ---
// 暂时停用域名轮转，默认只请求 BACKEND_BASE；实现文件保留，后续可显式开启。
const BACKEND_POOL_ENABLED = import.meta.env.VITE_BACKEND_POOL_ENABLED === 'true'

// 下列域名各自部署了同一个合并版 Worker，但分属不同 Cloudflare 账号
// （免费额度按【账号】计：10 万次/天，00:00 UTC 重置）。
// 开启轮转后，任一域名额度耗尽（Error 1027）、被墙或宕机时，由 src/utils/backendPool.ts
// 自动切到下一个域名继续服务 —— 数组顺序即优先级。
//
// 开启后可用 VITE_BACKEND_POOL 覆盖（逗号分隔）；未配置时 = BACKEND_BASE + 下列备用域名。
// ⚠️ 池内每个域名都必须部署了同一个合并版 Worker，否则切过去会大面积 404。
const BUILTIN_BACKUP_BASES = [
  'https://api.turing158.de5.net',
  'https://api.friendlink.de5.net',
  'https://api.github-proxy.de5.net',
  'https://api.add-friendlink.de5.net',
]

const BACKEND_POOL: readonly string[] = (() => {
  if (!BACKEND_POOL_ENABLED) return [BACKEND_BASE]
  const raw = import.meta.env.VITE_BACKEND_POOL
  const list = raw
    ? raw.split(',').map((s) => s.trim()).filter(Boolean)
    : [BACKEND_BASE, ...BUILTIN_BACKUP_BASES]
  // 去重（按去掉尾斜杠后的值），保持声明顺序
  const seen = new Set<string>()
  const out: string[] = []
  for (const item of list) {
    const normalized = item.replace(/\/+$/, '')
    if (!normalized || seen.has(normalized)) continue
    seen.add(normalized)
    out.push(normalized)
  }
  return out.length > 0 ? out : [BACKEND_BASE]
})()

// --- GitHub 配置 ---
const GITHUB_OWNER = import.meta.env.VITE_GITHUB_OWNER || 'Turing158'
const GITHUB_REPO = import.meta.env.VITE_GITHUB_REPO || 'Turing158.github.io'

// --- GitHub REST 代理基址 ---
// 浏览器直连 api.github.com 是匿名调用（60 次/小时，按访客出口 IP 计），
// 站点上多处调用很容易打满，因此统一走合并后的 Worker：
//   GET <BASE>/github/api/repos/<repo>/...  → api.github.com/repos/Turing158/<repo>/...
//   GET <BASE>/github/api/users/events      → api.github.com/users/Turing158/events
// owner 由 Worker 写死注入，调用方**不要**写在路径里；Worker 侧注入 PAT 把额度提到
// 5000 次/小时并在边缘缓存。CORS 白名单由 Worker 的 NORMAL_OPERATE_ALLOW_ORIGIN 控制
// （只放行线上域名与 localhost:3000），因此本地开发统一走 Vite 同源代理，
// 调用一律经 src/utils/githubApi.ts。可用环境变量 VITE_GITHUB_API_BASE 覆盖。
const GITHUB_API_BASE = (
  import.meta.env.VITE_GITHUB_API_BASE ?? `${BACKEND_BASE}/github/api`
).replace(/\/+$/, '')

// --- GitHub 用户信息 API ---
// 合并后与 github/api 同域，仅路径前缀不同（Worker 侧 /github/user/<login>）
// 可用环境变量 VITE_GITHUB_USER_API 覆盖
const GITHUB_USER_API = (
  import.meta.env.VITE_GITHUB_USER_API ?? `${BACKEND_BASE}/github/user`
).replace(/\/+$/, '')

// --- Gitee 配置 ---
const GITEE_OWNER = import.meta.env.VITE_GITEE_OWNER || 'turing-ice'

// --- 站点域名 ---
// canonical / og:url / sitemap.xml 的**唯一**来源。
// ⚠️ 必须与 CNAME 文件里的 GitHub Pages 自定义域一致：GH Pages 会把
// `*.github.io` 301 到自定义域，若这里写 turing158.github.io，canonical 就指向
// 一个 301 地址，Google 会自行另选规范 URL。
// 构建时（prerender-plugin / articles-plugin）走 process.env.VITE_SITE_URL，
// 运行时走 import.meta.env，两侧取值保持一致。
const SITE_URL = (
  import.meta.env.VITE_SITE_URL || 'https://blog.turing158.cc.cd'
).replace(/\/+$/, '')

// --- 博客元信息 ---
const BLOG_TITLE = 'Turing_ICE'
const BLOG_AUTHOR = 'Turing158'

// --- 支持链接 ---
// 可用环境变量 VITE_AFDIAN_URL 覆盖，便于更换爱发电主页而无需改组件。
const AFDIAN_URL = import.meta.env.VITE_AFDIAN_URL || 'https://ifdian.net/a/turing-ice'

// --- 浏览器标题模板 ---
// 可用变量: {current_page} — 当前页面名称
const TITLE_TEMPLATE = '{current_page} | Blog - {blog_title}'

// --- 开发中项目仓库列表（用于获取最近提交） ---
const DEVELOPING_REPOS = [
  'SFMCL-Transformed',
  'Turing158.github.io',
]

// --- 评论代理 ---
// Gitalk OAuth 换 token 由合并后的 Worker（/github/access_token）转发到 GitHub；
// 注意旧路径 /github_access_token 在合并后已 404，勿改回
const GITALK_PROXY = `${BACKEND_BASE}/github/access_token`
const GITALK_CLIENT_ID = import.meta.env.VITE_GITALK_CLIENT_ID || '0275b8f48f2a7e0ac1b0'

// --- 节假日 API ---
// 第三方公开接口，CORS 自身放行，保持直连不经代理
const HOLIDAY_API_BASE = 'https://date.nager.at/api/v3/publicholidays'
const HOLIDAY_COUNTRY = 'CN'

// --- Cline 推荐/免费模型 API ---
// 经合并后的 Worker（/cline/model/recommended）转发 Cline 接口，规避浏览器 CORS
// 可用环境变量 VITE_CLINE_API_BASE 覆盖
const CLINE_MODELS_API = import.meta.env.VITE_CLINE_API_BASE
  ?? `${BACKEND_BASE}/cline/model/recommended`

// --- Cline 全量模型目录 API ---
// Worker 的 /cline/model/all 返回 OpenRouter 全量目录（{ data: ClineModel[] }），
// 搜索 Tab 以此为基础做本地过滤；可用环境变量 VITE_CLINE_ALL_API 覆盖
const CLINE_MODELS_ALL_API = import.meta.env.VITE_CLINE_ALL_API
  ?? `${BACKEND_BASE}/cline/model/all`

// --- Vibe Coding 活动 API ---
// 首页 VibeCodingWidget 用：GET {BASE}/coding/data 返回
// { online, request_data[], time }，request_data 为 date × model 逐条请求记录
// （含 token / 延迟明细），字段见组件头注释。前端自行按 date / model 聚合；
// Worker 侧建议边缘缓存 30min。可用环境变量 VITE_CODING_DATA_API 覆盖
const VIBE_API = import.meta.env.VITE_CODING_DATA_API ?? `${BACKEND_BASE}/coding/data`

// --- 缓存 TTL（毫秒） ---
const ARTICLES_CACHE_TTL = 5 * 60 * 1000 // 5 分钟

export const config = {
  /** 站点域名：canonical / og:url / sitemap 的唯一来源（见上方 SITE_URL 注释） */
  site: {
    url: SITE_URL,
  },
  /** 统一后端基址：默认使用 api2 单 API（见文件头注释的路径分工） */
  backendBase: BACKEND_BASE,
  /** 是否启用域名轮转；默认关闭，保留实现以便后续恢复 */
  backendPoolEnabled: BACKEND_POOL_ENABLED,
  /**
   * 关闭轮转时只包含 backendBase；开启后按顺序切换备用域名。
   */
  backendPool: BACKEND_POOL,
  github: {
    owner: GITHUB_OWNER,
    repo: GITHUB_REPO,
    /** GitHub REST 代理基址：GET <apiBase>/repos/<repo>/... 与 /users/<login>/... */
    apiBase: GITHUB_API_BASE,
    userApi: GITHUB_USER_API,
  },
  gitee: {
    owner: GITEE_OWNER,
  },
  gitalk: {
    clientID: GITALK_CLIENT_ID,
    proxy: GITALK_PROXY,
  },
  blog: {
    title: BLOG_TITLE,
    author: BLOG_AUTHOR,
    titleTemplate: TITLE_TEMPLATE,
  },
  afdian: {
    url: AFDIAN_URL,
  },
  developingRepos: DEVELOPING_REPOS,
  holiday: {
    apiBase: HOLIDAY_API_BASE,
    country: HOLIDAY_COUNTRY,
  },
  cline: {
    apiBase: CLINE_MODELS_API,
    allApi: CLINE_MODELS_ALL_API,
  },
  vibe: {
    api: VIBE_API,
  },
  cache: {
    articlesTTL: ARTICLES_CACHE_TTL,
  },
} as const

export type Config = typeof config
