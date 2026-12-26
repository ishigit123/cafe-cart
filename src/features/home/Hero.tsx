import { ArrowDown, ArrowUpRight } from 'lucide-react'
import { m, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { useBakery } from '../../hooks/useBakery'
import { BakerySeal, HandHeart, HandUnderline } from '../../components/decorations/Ornaments/Ornaments'
import { ResponsiveImage } from '../../components/ui/ResponsiveImage/ResponsiveImage'
import s from './Hero.module.css'
import { Steam } from '../../components/decorations/Steam/Steam'

const step = (i: number) => ({ '--i': i }) as CSSProperties

export function Hero() {
  const { bakery, features } = useBakery()
  const { hero } = bakery
  const copy = bakery.copy.hero
  const reduceMotion = useReducedMotion()
  const sectionRef = useRef<HTMLElement>(null)
  const [onScreen, setOnScreen] = useState(true)
  const sealId = `seal-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  // Restrained depth: as the hero scrolls away the illustration lags slightly and
  // the text lifts a little. No pinning or scroll-jacking; off for reduced motion.
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end start'] })
  const artY = useTransform(scrollYProgress, [0, 1], [0, 44])
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -20])

  // Pause the ambient loops while the hero is off-screen.
  useEffect(() => {
    const el = sectionRef.current
    if (!el || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(([entry]) => setOnScreen(!!entry?.isIntersecting), { threshold: 0 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const lines = copy.headline
  const ambience = features.heroAmbience
  const last = lines.length - 1

  return (
    <section ref={sectionRef} className={s.hero} aria-labelledby="hero-title" data-ambient={onScreen ? 'on' : 'off'}>
      <div className={`container ${s.grid}`}>
        <m.div className={s.copy} style={reduceMotion ? undefined : { y: copyY }}>
          <p className={`${s.eyebrow} ${s.enter}`} style={step(0)}>
            {copy.eyebrow}
          </p>

          <h1 id="hero-title" className={s.title}>
            {lines.map((line, i) => (
              <span key={i}>
                {i > 0 && ' '}
                <span
                  className={`${s.line} ${s.enter} ${i === last && last > 0 ? s.lineAccent : ''}`}
                  style={step(i + 1)}
                >
                  {line}
                  {i === last && last > 0 && <HandUnderline className={s.underline} />}
                </span>
              </span>
            ))}
          </h1>

          {copy.description && (
            <p className={`${s.description} ${s.enter}`} style={step(lines.length + 1.6)}>
              {copy.description}
            </p>
          )}

          <div className={`${s.actions} ${s.enter}`} style={step(lines.length + 2.4)}>
            {features.menu && (
              <a className={s.cta} href="#menu">
                <span>{copy.cta}</span>
                <span className={s.ctaArrow} aria-hidden>
                  <ArrowDown size={19} strokeWidth={1.8} />
                </span>
              </a>
            )}
            {copy.secondaryCta && features.customCakes && (
              <a className={s.secondary} href="#custom-cakes">
                <span className={s.secondaryLabel}>{copy.secondaryCta}</span>
                <span className={s.secondaryArrow} aria-hidden>
                  <ArrowUpRight size={18} strokeWidth={1.7} />
                </span>
              </a>
            )}
          </div>

          {copy.signature && (
            <p className={s.signature} style={step(lines.length + 3.4)}>
              <span className={s.signatureText}>{copy.signature}</span>
              <HandHeart className={s.heart} />
            </p>
          )}
        </m.div>

        <div className={s.artCell}>
          {/* Afternoon light. Multiplied over page and artwork alike, so the
              illustration's paper never shows a rectangular edge. */}
          <span className={s.sunlight} aria-hidden />
          <m.figure className={s.art} style={reduceMotion ? undefined : { y: artY }}>
            {/* The frame has the illustration's exact aspect ratio, so overlay
                percentages stay pinned to the artwork at every viewport size. */}
            <div className={s.frame} style={{ aspectRatio: `${hero.image.width} / ${hero.image.height}` }}>
              <ResponsiveImage
                className={s.image}
                image={hero.image}
                sizes="(min-width: 900px) 56vw, 112vw"
                priority
              />
              {ambience && hero.ovenGlow && (
                <span
                  className={s.glow}
                  aria-hidden
                  style={{
                    left: `${hero.ovenGlow.x}%`,
                    top: `${hero.ovenGlow.y}%`,
                    width: `${hero.ovenGlow.w}%`,
                    height: `${hero.ovenGlow.h}%`,
                  }}
                />
              )}
              {ambience && hero.steam.map((wisp, i) => <Steam key={i} {...wisp} />)}
              {copy.seal && hero.sealAt && (
                <span className={s.seal} style={{ left: `${hero.sealAt.x}%`, top: `${hero.sealAt.y}%` }}>
                  <BakerySeal ring={copy.seal.ring} id={sealId} className={s.sealSvg} />
                </span>
              )}
            </div>
          </m.figure>
        </div>
      </div>
    </section>
  )
}
