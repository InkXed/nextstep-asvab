import { Link } from 'react-router-dom'
import { Target, BarChart3, ArrowRight } from 'lucide-react'

export default function Home() {
  return (
    <div className="animate-fade-in">
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 lg:py-24">
        <span className="badge bg-white/5 text-text-secondary border border-steel-50">
          <span className="w-1.5 h-1.5 rounded-full bg-gold mr-2" />
          Free Adaptive Practice — No Account Required
        </span>

        <h1 className="mt-6 font-heading font-extrabold text-5xl sm:text-6xl leading-[1.05] text-navy">
          Know where you stand.
          <br />
          <span className="text-gold">Know where to start.</span>
        </h1>

        <p className="mt-6 max-w-xl text-lg text-text-secondary">
          NextStep ASVAB uses adaptive testing to find your exact skill level and build a
          personalized study plan — so every minute of prep actually counts.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/test/floor-finder/intro" className="btn-primary bg-gold text-navy hover:bg-gold-700 hover:text-white">
            <Target size={16} /> Math Floor Finder
          </Link>
          <Link to="/test/afqt/intro" className="btn-outline">
            <BarChart3 size={16} /> AFQT Estimator <ArrowRight size={16} />
          </Link>
        </div>

        <div className="mt-8 pt-6 border-t border-steel-50 text-sm text-text-secondary">
          Have a tracking code?{' '}
          <Link to="/my-progress" className="text-gold font-semibold hover:underline">
            View your progress →
          </Link>
        </div>
      </section>
    </div>
  )
}
