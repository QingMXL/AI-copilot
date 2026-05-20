// Next.js instrumentation hook — runs once at server startup.
// Used here to route outbound fetch through HTTPS_PROXY so the
// OpenAI API call works behind proxies (e.g. Clash / V2Ray in China).
//
// Set HTTPS_PROXY in .env.local, e.g.:
//   HTTPS_PROXY=http://127.0.0.1:7890

export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== 'nodejs') {
    return
  }

  const proxyUrl = process.env.HTTPS_PROXY ?? process.env.https_proxy
  if (!proxyUrl) {
    return
  }

  const { ProxyAgent, setGlobalDispatcher } = await import('undici')
  setGlobalDispatcher(new ProxyAgent(proxyUrl))
  // eslint-disable-next-line no-console
  console.info(`[instrumentation] HTTPS_PROXY active: ${proxyUrl}`)
}
