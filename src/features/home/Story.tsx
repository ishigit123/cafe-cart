import { GeneralEnquiry } from '../whatsapp/GeneralEnquiry'
import { useBakery } from '../../hooks/useBakery'
import s from './Story.module.css'

export function Story() {
  const { bakery, features } = useBakery()
  if (!features.story || !bakery.story) return null
  return (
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
  )
}
