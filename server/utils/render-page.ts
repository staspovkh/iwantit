import type { H3Event } from 'h3'

// Headless-browser fallback for pages whose product data only appears after
// JavaScript runs. Uses Cloudflare Browser Rendering in one of two ways:
//  1. On Cloudflare Workers: the `BROWSER` binding from wrangler.jsonc.
//  2. Anywhere else (Docker, local dev): the Browser Rendering REST API, if
//     NUXT_CLOUDFLARE_ACCOUNT_ID and NUXT_CLOUDFLARE_API_TOKEN are set.
// If neither is available it returns undefined and the caller gives up.

const RENDER_TIMEOUT_MS = 20_000

const renderWithBinding = async (binding: unknown, url: string) => {
  const { default: puppeteer } = await import('@cloudflare/puppeteer')
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const browser = await puppeteer.launch(binding as any)
  try {
    const page = await browser.newPage()
    await page.goto(url, {
      waitUntil: 'domcontentloaded',
      timeout: RENDER_TIMEOUT_MS,
    })
    return await page.content()
  } finally {
    await browser.close()
  }
}

const renderWithRestApi = async (
  accountId: string,
  apiToken: string,
  url: string,
) => {
  const response = await $fetch<string | { result?: string }>(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/browser-run/content`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiToken}` },
      body: {
        url,
        gotoOptions: { waitUntil: 'domcontentloaded' },
        rejectResourceTypes: ['image', 'media', 'font', 'stylesheet'],
      },
      timeout: RENDER_TIMEOUT_MS,
    },
  )
  return typeof response === 'string' ? response : response?.result
}

export const renderPageHTML = async (event: H3Event, url: string) => {
  try {
    const binding = event.context.cloudflare?.env?.BROWSER
    if (binding) {
      return await renderWithBinding(binding, url)
    }

    const { cloudflareAccountId, cloudflareApiToken } = useRuntimeConfig(event)
    if (cloudflareAccountId && cloudflareApiToken) {
      return await renderWithRestApi(
        cloudflareAccountId,
        cloudflareApiToken,
        url,
      )
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Browser rendering failed', err)
  }

  return undefined
}
