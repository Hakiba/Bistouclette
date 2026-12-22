import Head from 'next/head'
import '@/styles/globals.css'
import type { AppProps } from 'next/app'

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <title key='title'>Bistouclette</title>
        <meta name='viewport' content='width=device-width, initial-scale=1, viewport-fit=cover' />
        <meta key='theme-color' name='theme-color' content='#ffffff' />
      </Head>
      <Component {...pageProps} />
    </>
  )
}
