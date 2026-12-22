import Head from 'next/head'
import '@/styles/globals.css'
import type { AppProps } from 'next/app'

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <title key='title'>Bistouclette</title>
        <meta name='viewport' content='width=device-width, initial-scale=1, viewport-fit=cover' />
        {/* `key` : le site public remplace cette couleur par la sienne (SiteLayout). */}
        <meta key='theme-color' name='theme-color' content='#edf5ff' />
      </Head>
      <Component {...pageProps} />
    </>
  )
}
