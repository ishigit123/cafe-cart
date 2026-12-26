import { CakeProvider } from './components/cakes/CakeProvider'
import { LazyMotion, MotionConfig } from 'motion/react'
import { Footer } from './components/layout/Footer'
import { Header } from './components/layout/Header'
import { CounterSection } from './components/counter/CounterSection'
import { HomeSections } from './components/layout/HomeSections'
import { Marquee } from './components/marquee/Marquee'
import { Hero } from './components/hero/Hero'
import { useBakery } from './state/bakeryContext'

const loadMotionFeatures = () => import('./motionFeatures').then((m) => m.default)

export default function App() {
  const { bakery } = useBakery()
  return (
    <LazyMotion features={loadMotionFeatures} strict>
      <MotionConfig reducedMotion="user">
        <a className="skip-link" href="#main">
          {bakery.copy.skipToContent}
        </a>
        <div id="top" />
        <Header />
        <main id="main" tabIndex={-1}>
          <Hero />
          <Marquee />
          <CakeProvider>
            <CounterSection />
            <HomeSections />
          </CakeProvider>
        </main>
        <Footer />
      </MotionConfig>
    </LazyMotion>
  )
}
