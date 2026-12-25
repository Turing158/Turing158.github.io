<template>
  <div class="releases-view">
    <div class="page-heading">
      <PageTitle icon="dispenser">{{ $t('releases.title') }}</PageTitle>
      <AfdianSupportLink compact />
    </div>

    <Transition name="loader-pop" mode="out-in" appear>
      <div v-if="loading" class="loading-container cube-anim">
        <CubeLoader :text="$t('common.loading')" />
      </div>

      <div v-else-if="error" class="error-container">
        <span class="error-icon">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </span>
        <p class="error-text">{{ $t('releases.loadFailed') }}</p>
      </div>

      <div v-else class="releases-grid">
        <TransitionGroup name="release-card" tag="div" class="releases-grid-inner" appear>
          <div
            v-for="(release, index) in displayedReleases"
            :key="release.repo"
            class="release-card"
            :style="{ '--delay': index * 80 + 'ms' }"
          >
            <!-- 第一行：标题 + 版本标签 -->
            <div class="card-header">
              <span class="repo-name">{{ release.repo }}</span>
              <div class="header-tags">
                <span class="tag tag-version">{{ release.tag_name }}</span>
                <span v-if="release.prerelease" class="tag tag-prerelease">
                  {{ $t('releases.prerelease') }}
                </span>
              </div>
            </div>
  
            <!-- 第二行：作者 + 发行于 + 时间 + 按钮 -->
            <div class="card-footer">
              <a
                :href="release.author.html_url"
                target="_blank"
                rel="noopener noreferrer"
                class="author-link"
              >
                <img
                  :src="release.author.avatar_url"
                  :alt="release.author.login"
                  class="author-avatar"
                />
                <span class="author-name">{{ release.author.login }}</span>
              </a>
              <span class="release-time-wrap">
                <span class="release-prefix">{{ $t('releases.publishedAt') }}</span>
                <time
                  class="release-time"
                  :title="formatFullTime(release.published_at)"
                >
                  {{ formatRelativeTime(release.published_at) }}
                </time>
              </span>
              <div class="card-actions">
                <Button
                  v-if="release.assets.length > 0"
                  size="small"
                  @click="open(release.assets[0].browser_download_url)"
                >
                  {{ $t('releases.download') }}
                  <ExternalLinkIcon />
                </Button>
                <!-- 暂无独立页面的仓库保留按钮但禁用 -->
                <Button
                  size="small"
                  :disabled="!getStandalonePage(release.repo)"
                  @click="goToStandalone(release.repo)"
                >
                  {{ $t('releases.page') }}
                </Button>
                <Button
                  size="small"
                  @click="goToDetail(release.repo)"
                >
                  {{ $t('releases.more') }}
                </Button>
              </div>
            </div>
          </div>
        </TransitionGroup>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { Button } from 'animal-island-vue'
import { formatRelativeTime, formatFullTime } from '@/composables/useTime'
import { useReleases } from '@/composables/useReleases'
import { registerContextProvider } from '@/composables/contextMenuRegistry'
import { useI18n } from 'vue-i18n'
import BlogTip from '@/plugins/blog-tip'
import ExternalLinkIcon from '@/components/common/ExternalLinkIcon.vue'
import CubeLoader from '@/components/common/CubeLoader.vue'
import PageTitle from '@/components/common/PageTitle.vue'
import { usePageSeo } from '@/composables/useSeo'
import AfdianSupportLink from '@/components/common/AfdianSupportLink.vue'

const router = useRouter()

const { t } = useI18n()

// SEO
usePageSeo(
  computed(() => t('pageTitle.releases')),
  computed(() => t('seo.releases')),
  '/releases',
)

const { loading, error, releases, fetchReleases } = useReleases()

const displayedReleases = computed(() =>
  releases.value
    .filter(r => r.tag_name)
    .sort((a, b) => (Date.parse(b.published_at) || 0) - (Date.parse(a.published_at) || 0))
)

function open(url: string) {
  window.open(url, '_blank')
}

function goToDetail(repo: string) {
  router.push(`/release/${repo}`)
}

function getStandalonePage(repo: string): string | null {
  const map: Record<string, string> = {
    'SFMCL-Transformed': 'https://sfmcl.cc.cd/',
    'StarFall-Minecraft-Launcher': '/sfmc',
    'SFMC': '/sfmc-jar',
    'StarFall-Vue': '/starfall-forum',
    'StarFall-SpringBoot': '/starfall-forum',
    'CodeCraft': 'https://codecraft.cc.cd/',
    'MemeMomo': 'https://mememomo.cc.cd/',
    'dsh-desktop': 'https://github.com/Turing158/dsh-desktop',
  }
  return map[repo] ?? null
}

function goToStandalone(repo: string) {
  // 无独立页面的仓库按钮为禁用态，点击不生效
  const path = getStandalonePage(repo)
  if (!path) return
  // 外部站点（如 CodeCraft 官网）新标签页打开，站内路由走 router
  if (/^https?:\/\//.test(path)) {
    open(path)
  } else {
    router.push(path)
  }
}

onMounted(() => {
  fetchReleases()
})

// ── 右键菜单上下文提供者 ──
const GITHUB_OWNER = 'Turing158'

const unregisterContextMenu = registerContextProvider((target) => {
  // 仅在发行卡片上右键时提供
  const card = target.closest('.release-card') as HTMLElement | null
  if (!card) return []

  // 从卡片中提取仓库名
  const repoName = card.querySelector('.repo-name')?.textContent || ''
  if (!repoName) return []

  const githubUrl = `https://github.com/${GITHUB_OWNER}/${repoName}`
  const items = []

  // 前往项目
  items.push({
    id: 'visit-project',
    label: t('contextMenu.visitProject'),
    icon: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
    action: () => {
      window.open(githubUrl, '_blank')
    },
  })

  // 项目提交
  items.push({
    id: 'project-commits',
    label: t('contextMenu.projectCommits'),
    icon: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>',
    action: () => {
      router.push({ name: 'commits', params: { repo: repoName } })
    },
  })

  // 复制项目链接
  items.push({
    id: 'copy-project-link',
    label: t('contextMenu.copyProjectLink'),
    icon: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    action: () => {
      navigator.clipboard.writeText(githubUrl).then(() => {
        BlogTip.show(t('tools.copied'), { type: 'success', duration: 2000 })
      }).catch(() => {
        BlogTip.show(t('contextMenu.copyFailed'), { type: 'error', duration: 2000 })
      })
    },
  })

  return items
})

onUnmounted(() => {
  unregisterContextMenu()
})
</script>

<style lang="less" scoped>
.releases-view {
  max-width: 960px;
  margin: 0 auto;
  padding: 32px 24px;
}

.page-title {
  font-size: 1.8rem;
  margin-bottom: 0;
  color: var(--text-primary);
}

.page-heading {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 32px;
}

// 加载状态
.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 64px 0;
}

// 错误状态
.error-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 64px 0;
}

.error-icon {
  color: var(--text-secondary);
}

.error-text {
  color: var(--text-secondary);
  font-size: 0.95rem;
}

// 卡片网格 — 一行两个，自适应
.releases-grid-inner {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

// 卡片
.release-card {
  background: var(--bg-card);
  --pxs: 3px; clip-path: var(--pxc);
  padding: 20px;
  border: 1px solid transparent; border-image: var(--px-frame) 6 / calc(2 * var(--pxs)) stretch;
  box-shadow: 0 2px 8px var(--shadow);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 14px;
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 16px var(--shadow);
  }
}

// 第一行：标题 + 标签
.card-header {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.repo-name {
  font-size: 1.05rem;
  font-weight: 600;
  color: var(--text-primary);
  flex-shrink: 0;
}

.header-tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 10px;
  --pxs: 3px; clip-path: var(--pxc);
  font-size: 0.75rem;
  font-weight: 500;
  white-space: nowrap;
}

.tag-version {
  background: var(--accent);
  color: #fff;
}

.tag-prerelease {
  background: rgba(245, 158, 11, 0.15);
  color: #d97706;
  border: 1px solid rgba(245, 158, 11, 0.3);
}

// 第二行：作者 + 发行于 + 时间 + 按钮 — 置底对齐
.card-footer {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  flex-wrap: wrap;
}

.author-link {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  text-decoration: none;
  color: var(--text-secondary);
  transition: color 0.2s ease;
  flex-shrink: 0;

  &:hover {
    color: var(--accent);

    .author-avatar {
      box-shadow: 0 0 0 2px var(--accent);
    }

    .author-name {
      text-decoration: underline;
    }
  }
}

.author-avatar {
  width: 24px;
  height: 24px;
  clip-path: var(--pxc-circle);
  flex-shrink: 0;
  transition: box-shadow 0.2s ease;
  position: relative;
  z-index: 1;
}

.author-name {
  font-size: 0.85rem;
  white-space: nowrap;
  line-height: 24px;
}

.release-time-wrap {
  display: flex;
  align-items: flex-end;
  gap: 4px;
  flex-shrink: 0;
}

.release-prefix {
  font-size: 0.8rem;
  color: var(--text-secondary);
  white-space: nowrap;
  line-height: 24px;
}

.release-time {
  font-size: 0.8rem;
  color: var(--text-secondary);
  white-space: nowrap;
  line-height: 24px;
  cursor: default;
}

// 右侧按钮组
.card-actions {
  display: flex;
  align-items: flex-end;
  gap: 6px;
  margin-left: auto;
  flex-shrink: 0;
}

// 入场动画
.release-card-enter-active {
  transition: opacity 0.35s cubic-bezier(0.34, 1.56, 0.64, 1),
    transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
  transition-delay: var(--delay, 0ms);
}

.release-card-enter-from {
  opacity: 0;
  transform: translateY(-16px);
}

// 响应式：小屏一列
@media (max-width: 640px) {
  .releases-grid-inner {
    grid-template-columns: 1fr;
  }
}
</style>
