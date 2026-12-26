export const SITE_TITLE = 'Turing_ICE'

/** 首页不传页面名，浏览器和预渲染共用同一格式。 */
export function buildTitle(pageTitle?: string): string {
  return pageTitle ? `${pageTitle} | ${SITE_TITLE}` : SITE_TITLE
}
