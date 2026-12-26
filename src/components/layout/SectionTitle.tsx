import s from './SectionTitle.module.css'

/** Centred italic heading flanked by hairlines (reference/desktop.png "At the counter"). */
export function SectionTitle({ id, children }: { id: string; children: string }) {
  return (
    <div className={s.wrap}>
      <span className={s.rule} aria-hidden />
      <h2 id={id} className={s.title}>
        {children}
      </h2>
      <span className={s.rule} aria-hidden />
    </div>
  )
}
