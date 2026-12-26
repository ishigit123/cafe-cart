import { CakeSection } from '../features/custom-cakes/CakeSection'
import { CakeEnquiry } from '../features/custom-cakes/CakeEnquiry'
import { LazyMotion, MotionConfig } from 'motion/react'
import { Footer } from '../components/layout/Footer/Footer'
import { Header } from '../components/layout/Header/Header'
import { MenuSection } from '../features/menu/MenuSection'
import { Story } from '../features/home/Story'
import { Marquee } from '../features/home/Marquee'
import { Hero } from '../features/home/Hero'
import { useBakery } from '../hooks/useBakery'

const loadMotionFeatures = () => import('./motionFeatures').then((m) => m.default)

export default function App() {
  const { bakery, features } = useBakery()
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
          <CakeEnquiry>
            <MenuSection />
            {features.customCakes && <CakeSection />}
            <Story />
          </CakeEnquiry>
        </main>
        <Footer />
      </MotionConfig>
    </LazyMotion>
  )
}
