import type { Bakery } from '../../types/index.ts'

export const whatsapp: Pick<Bakery['contact'], 'whatsappEnabled' | 'whatsappDigits'> = {
  whatsappEnabled: true,
  whatsappDigits: '917300924185',
}
