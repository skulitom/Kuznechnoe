import { english } from './language.js'

const ru = new Intl.NumberFormat('ru-RU', { useGrouping: 'always' })
const en = new Intl.NumberFormat('en-US')
export const money = amount => (english ? en : ru).format(amount) + ' ₽'
