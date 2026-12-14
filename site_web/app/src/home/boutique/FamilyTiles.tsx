import { Link } from 'react-router'
import { ArrowRightIcon } from '../../components/icons'
import { familyTone } from '../../components/illustrations/family-tone'
import { Photo } from '../../components/Photo'
import { families, familyIllustration, familyPhoto } from '../../data/catalogue'
import { formatCount, formatPrice } from '../../lib/format'
import { familyCount, familyMinPrice } from '../boutique-data'

// « Achetez par rayon » : une tuile pastel par famille, avec une photo ronde, le nombre
// d'articles et le plus petit prix réel du rayon.

export function FamilyTiles() {
  const shown = families.filter((family) => familyCount(family.code) > 0)
  if (shown.length === 0) {
    return null
  }
  return (
    <section className="bq-section" aria-labelledby="rayons-titre">
      <div className="bq-w">
        <div className="bq-hd">
          <div>
            <h2 id="rayons-titre" className="bq-h2">
              Achetez par rayon
            </h2>
            <p className="bq-lead">Tout pour équiper la maison, rangé par rayon.</p>
          </div>
          <Link className="bq-more" to="/catalogue">
            Tout le catalogue
            <ArrowRightIcon className="size-[1.125rem]" />
          </Link>
        </div>
        <ul className="bq-fams">
          {shown.map((family) => {
            const count = familyCount(family.code)
            const min = familyMinPrice(family.code)
            const image = familyPhoto(family.code) ?? familyIllustration(family.code)
            const tone = familyTone(family.code)
            return (
              <li key={family.code} className="contents">
                <Link
                  to={`/catalogue?famille=${encodeURIComponent(family.code)}`}
                  className={`bq-fam ${tone.background}`}
                >
                  {image === null ? null : <Photo image={image} alt="" sizes="family" />}
                  <div className="bq-fam-text">
                    <h3>{family.name}</h3>
                    <p>
                      {formatCount(count, 'article', 'articles')}
                      {min === null ? '' : `, dès ${formatPrice(min)}`}
                    </p>
                  </div>
                  <span className="bq-go" aria-hidden="true">
                    <ArrowRightIcon />
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
