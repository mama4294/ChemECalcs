import '@fontsource/barlow-condensed/500'
import '@fontsource/barlow-condensed/600'
import '../styles/globals.css'
import type { AppType } from 'next/dist/shared/lib/utils'
import BaseLayout from '../components/Layout/BaseLayout'
import DefaultUnitProvider from '../contexts/defaultUnitContext'

const MyApp: AppType = ({ Component, pageProps }) => {
  return (
    <DefaultUnitProvider>
      <BaseLayout>
        <Component {...pageProps} />
      </BaseLayout>
    </DefaultUnitProvider>
  )
}

export default MyApp
