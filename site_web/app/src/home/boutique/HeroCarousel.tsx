import { useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useCart } from '../../cart/cart-context'
import { ArrowRightIcon, ChevronLeftIcon, PlusIcon } from '../../components/icons'
import { Photo } from '../../components/Photo'
import { shop } from '../../data/catalogue'
import { formatPrice } from '../../lib/format'
import { availabilityKicker, heroSlides } from '../boutique-data'

// Héros : carrousel des articles phares, sur le gris très clair des bandes.
// - avance seul toutes les 6 s, avec une barre de progression par article ;
// - s'arrête au survol et quand le focus est dedans ; flèches du clavier ;
// - se fait glisser au doigt (scroll-snap) ;
// - avec « réduire les animations », il n'avance plus seul.

const SLIDE_DURATION_MS = 6000
const SCROLL_SETTLE_MS = 90

const SLIDES = heroSlides()

const HEADING = `${shop.name === '' ? 'DLEC' : shop.name} : articles neufs pour toute la maison${
  shop.city === '' ? '' : ` à ${shop.city}`
}`

export function HeroCarousel() {
  const { addItem } = useCart()
  const reduceMotion = useReducedMotion() === true
  const listRef = useRef<HTMLDivElement>(null)
  const sectionRef = useRef<HTMLElement>(null)
  const goToRef = useRef<(index: number) => void>(() => undefined)
  const [current, setCurrent] = useState(0)
  const [cycle, setCycle] = useState(0)
  const [paused, setPaused] = useState(false)
  const count = SLIDES.length
  const currentRef = useRef(0)

  useEffect(() => {
    currentRef.current = current
  }, [current])

  function goTo(index: number) {
    const next = (index + count) % count
    setCurrent(next)
    setCycle((value) => value + 1)
    const list = listRef.current
    if (list !== null) {
      list.scrollTo({ left: list.clientWidth * next, behavior: reduceMotion ? 'auto' : 'smooth' })
    }
  }

  useEffect(() => {
    goToRef.current = goTo
  })

  // Pause au survol et quand le focus est dans le carrousel ; flèches gauche et droite.
  useEffect(() => {
    const section = sectionRef.current
    if (section === null) {
      return
    }
    const pause = () => setPaused(true)
    const resume = () => setPaused(false)
    const onFocusOut = (event: FocusEvent) => {
      if (!(event.relatedTarget instanceof Node) || !section.contains(event.relatedTarget)) {
        setPaused(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') {
        goToRef.current(currentRef.current + 1)
      }
      if (event.key === 'ArrowLeft') {
        goToRef.current(currentRef.current - 1)
      }
    }
    section.addEventListener('mouseenter', pause)
    section.addEventListener('mouseleave', resume)
    section.addEventListener('focusin', pause)
    section.addEventListener('focusout', onFocusOut)
    section.addEventListener('keydown', onKeyDown)
    return () => {
      section.removeEventListener('mouseenter', pause)
      section.removeEventListener('mouseleave', resume)
      section.removeEventListener('focusin', pause)
      section.removeEventListener('focusout', onFocusOut)
      section.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  // Avance automatique : relancée à chaque changement d'article ; rien en pause.
  useEffect(() => {
    if (reduceMotion || paused || count < 2) {
      return
    }
    const timer = window.setTimeout(() => {
      const next = (current + 1) % count
      setCurrent(next)
      setCycle((value) => value + 1)
      const list = listRef.current
      if (list !== null) {
        list.scrollTo({ left: list.clientWidth * next, behavior: 'smooth' })
      }
    }, SLIDE_DURATION_MS)
    return () => window.clearTimeout(timer)
  }, [current, cycle, paused, reduceMotion, count])

  // Glissé au doigt : l'article visible devient l'article courant une fois le défilement posé.
  useEffect(() => {
    const list = listRef.current
    if (list === null) {
      return
    }
    let settle = 0
    const onScroll = () => {
      window.clearTimeout(settle)
      settle = window.setTimeout(() => {
        const index = Math.round(list.scrollLeft / Math.max(1, list.clientWidth))
        if (index !== currentRef.current) {
          setCurrent(index)
          setCycle((value) => value + 1)
        }
      }, SCROLL_SETTLE_MS)
    }
    list.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.clearTimeout(settle)
      list.removeEventListener('scroll', onScroll)
    }
  }, [])

  if (count === 0) {
    return null
  }

  return (
    <section
      className="bq-hero"
      aria-roledescription="carrousel"
      aria-label="Articles à la une"
      data-paused={paused}
      ref={sectionRef}
    >
      <h1 className="sr-only">{HEADING}</h1>
      <div ref={listRef} className="bq-slides">
        {SLIDES.map((slide, index) => {
          const isCurrent = index === current
          const href = `/article/${slide.product.slug}`
          return (
            <div
              key={slide.product.code}
              className="bq-slide"
              role="group"
              aria-roledescription="article"
              aria-label={`${index + 1} sur ${count}`}
              aria-hidden={!isCurrent}
              inert={!isCurrent}
              data-current={isCurrent}
            >
              <div className="bq-w bq-slide-in">
                <div className="bq-slide-text">
                  <span className="bq-kick">
                    <i aria-hidden="true" />
                    {availabilityKicker(slide.product)}
                  </span>
                  <h2 className="bq-slide-title">{slide.title}</h2>
                  <p className="bq-slide-sub">{slide.sub}</p>
                  <span className="bq-price bq-slide-price">{formatPrice(slide.product.price)}</span>
                  <div className="bq-acts">
                    <button
                      type="button"
                      className="bq-btn bq-btn-accent"
                      onClick={() => addItem(slide.product, 1)}
                      aria-label={`Ajouter ${slide.product.name} au panier`}
                    >
                      <PlusIcon />
                      Ajouter au panier
                    </button>
                    <Link className="bq-btn bq-btn-line" to={href}>
                      Voir l’article
                    </Link>
                  </div>
                </div>
                <Link className="bq-pane" to={href} tabIndex={-1} aria-hidden="true">
                  <Photo image={slide.image.image} alt="" sizes="hero" load={index === 0 ? 'priority' : 'lazy'} />
                  {slide.image.isIllustrative ? <span className="bq-il">Photo d’illustration</span> : null}
                </Link>
              </div>
            </div>
          )
        })}
      </div>
      {count > 1 ? (
        <div className="bq-dots">
          <div className="bq-w bq-dots-in">
            {SLIDES.map((slide, index) => {
              let state = 'next'
              if (index < current) {
                state = 'done'
              } else if (index === current) {
                state = 'current'
              }
              return (
                <button
                  key={slide.product.code}
                  type="button"
                  className="bq-dot"
                  data-state={state}
                  aria-label={`Voir ${slide.product.name}`}
                  aria-current={index === current ? 'true' : undefined}
                  onClick={() => goTo(index)}
                >
                  <i key={index === current ? `c${cycle}` : 'idle'} />
                </button>
              )
            })}
            <div className="bq-arrows">
              <button type="button" className="bq-round" aria-label="Article précédent" onClick={() => goTo(current - 1)}>
                <ChevronLeftIcon />
              </button>
              <button type="button" className="bq-round" aria-label="Article suivant" onClick={() => goTo(current + 1)}>
                <ArrowRightIcon />
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}
