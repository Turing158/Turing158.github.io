<template>
  <a
    class="afdian-support-link"
    :class="{ 'afdian-support-link--compact': compact }"
    :href="config.afdian.url"
    target="_blank"
    rel="noopener noreferrer"
    :aria-label="$t('common.afdianAria')"
    :title="compact ? $t('common.afdianTitle') : undefined"
  >
    <span class="afdian-icon-frame" aria-hidden="true">
      <img
        class="afdian-icon"
        src="https://ifdian.net/favicon.ico"
        alt=""
        width="24"
        height="24"
      />
    </span>
    <span class="afdian-copy">
      <strong>{{ $t('common.afdianTitle') }}</strong>
      <small>{{ $t('common.afdianNote') }}</small>
    </span>
    <ExternalLinkIcon :size="16" />
  </a>
</template>

<script setup lang="ts">
import ExternalLinkIcon from '@/components/common/ExternalLinkIcon.vue'
import { config } from '@/config'
import { useI18n } from 'vue-i18n'

withDefaults(defineProps<{
  compact?: boolean
}>(), {
  compact: false,
})

useI18n()
</script>

<style scoped lang="less">
.afdian-support-link {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: -16px 0 28px;
  padding: 10px 14px;
  --pxs: 3px;
  clip-path: var(--pxc);
  border: 1px solid transparent;
  border-image: var(--px-frame) 6 / calc(2 * var(--pxs)) stretch;
  background: color-mix(in srgb, #f28c28 9%, var(--bg-card));
  color: var(--text-primary);
  text-decoration: none;
  transition: transform 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;

  &:hover,
  &:focus-visible {
    transform: translateY(-2px);
    background: color-mix(in srgb, #f28c28 15%, var(--bg-card));
    box-shadow: 0 4px 14px color-mix(in srgb, #f28c28 18%, transparent);
  }

  &:focus-visible {
    outline: 2px solid #f28c28;
    outline-offset: 3px;
  }
}

.afdian-icon-frame {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  flex: 0 0 auto;
  background: #fff;
  --pxs: 2px;
  clip-path: var(--pxc);
  box-shadow: 0 0 0 1px color-mix(in srgb, #f28c28 40%, transparent);
}

.afdian-icon {
  display: block;
  width: 24px;
  height: 24px;
  object-fit: contain;
}

.afdian-copy {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
  gap: 2px;
}

.afdian-copy strong {
  color: #d96d1f;
  font-size: 0.92rem;
  line-height: 1.3;
}

.afdian-copy small {
  overflow: hidden;
  color: var(--text-secondary);
  font-size: 0.78rem;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.afdian-support-link :deep(.external-link-icon) {
  margin-left: 0;
  color: #d96d1f;
  opacity: 1;
}

.afdian-support-link--compact {
  width: 44px;
  height: 44px;
  flex: 0 0 auto;
  justify-content: center;
  gap: 0;
  margin: 0 0 0 auto;
  padding: 5px;

  .afdian-icon-frame {
    width: 32px;
    height: 32px;
  }

  .afdian-copy,
  :deep(.external-link-icon) {
    display: none;
  }
}
</style>
