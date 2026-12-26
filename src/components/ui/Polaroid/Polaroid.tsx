import type { ComponentProps } from 'react'
import { ResponsiveImage } from '../ResponsiveImage/ResponsiveImage'

type Props = ComponentProps<'button'> & {
  photo: ComponentProps<typeof ResponsiveImage>
}

export function Polaroid({ photo, children, ...props }: Props) {
  return <button type="button" {...props}>
    <ResponsiveImage {...photo}/>
    {children}
  </button>
}
