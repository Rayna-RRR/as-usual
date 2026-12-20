import copy from '../../copy.json'
export type Language = keyof typeof copy
export type Key = keyof typeof copy.zh
export function translate(container: Element, lang: Language) {
  document.documentElement.lang = lang
  document.title = copy[lang].title
  document.querySelector('meta[name="description"]')?.setAttribute('content', copy[lang].description)
  container.querySelectorAll('[data-word]').forEach(el => {
    el.textContent = copy[lang][el.getAttribute('data-word') as Key]
  })
  container.querySelectorAll('[data-name]').forEach(el => {
    const name = copy[lang][el.getAttribute('data-name') as Key]
    el.setAttribute('aria-label', name)
    el.setAttribute('title', name + (el.hasAttribute('disabled') ? ' · ' + copy[lang].locked : ''))
  })
}
export const word = (key: Key) => copy[document.documentElement.lang as Language][key]

export function format(key:Key,values:Record<string,string|number>){
  return word(key).replace(/\{(\w+)\}/g,(_,name)=>String(values[name]))
}
