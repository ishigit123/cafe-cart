import { GeneralEnquiry } from '../ui/GeneralEnquiry'
import { useBakery } from '../../state/bakeryContext'
import { CakeSection } from '../cakes/CakeSection'
import s from './HomeSections.module.css'

export function HomeSections() {
  const { bakery, features } = useBakery()


  return (
    <>
      {features.customCakes && <CakeSection />}

      {features.story && bakery.story && (
        <section id="story" className={`container ${s.story}`} aria-labelledby="story-title">
          <h2 id="story-title" className={s.storyTitle}>
            {bakery.story.heading}
          </h2>
          {bakery.story.paragraphs.map((p, i) => (
            <p key={i} className={s.storyText}>
              {p}
            </p>
          ))}
          {bakery.copy.hero.signature && <p className={s.storySignature}>{bakery.copy.hero.signature}</p>}
          <GeneralEnquiry/>
        </section>
      )}
    </>
  )
}
