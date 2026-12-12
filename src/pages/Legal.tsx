import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

type LegalPage = 'disclaimer' | 'privacy' | 'terms'

const CONTENT: Record<LegalPage, { title: string; sections: { heading: string; body: string }[] }> = {
  disclaimer: {
    title: 'Disclaimer',
    sections: [
      {
        heading: 'Not Affiliated with the Department of Defense',
        body: 'NextStep ASVAB is an independent educational practice tool. It is not affiliated with, endorsed by, or sponsored by the United States Department of Defense, any branch of the U.S. Armed Forces, or the official ASVAB Program.',
      },
      {
        heading: 'Scores Are Estimates',
        body: 'All scores, skill levels, and AFQT percentile estimates produced by this tool are approximations based on adaptive practice questions. They are intended to help you focus your studying and may differ — sometimes significantly — from your official ASVAB results. Do not treat any estimate here as a prediction of your actual enlistment eligibility.',
      },
      {
        heading: 'No Guarantee',
        body: 'Practicing with this tool does not guarantee any particular ASVAB score or qualification for any military occupation. Official scores are determined only by taking the real ASVAB through an authorized testing site.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    sections: [
      {
        heading: 'What We Collect',
        body: 'We store your practice responses, test results, and study progress so you can review them. If you enter a tracking code from a recruiter, your results are linked to that code so the recruiter can help you prepare. Providing a name, email, or phone number is optional.',
      },
      {
        heading: 'How It Is Used',
        body: 'Your data is used only to show you your progress and, if you used a tracking code, to share your practice results with the recruiter who gave you that code. We do not sell your personal information.',
      },
      {
        heading: 'Your Choices',
        body: 'You can use the practice tests without entering any personal information. If you would like your data removed, contact the recruiter who provided your tracking code.',
      },
    ],
  },
  terms: {
    title: 'Terms of Service',
    sections: [
      {
        heading: 'Educational Use',
        body: 'NextStep ASVAB is provided for personal, educational practice only. By using it you agree to use it lawfully and not to attempt to disrupt, scrape, or misuse the service.',
      },
      {
        heading: 'No Warranty',
        body: 'The tool is provided "as is" without warranties of any kind. Content and estimates may contain errors. We are not liable for any decisions made based on information from this tool.',
      },
      {
        heading: 'Changes',
        body: 'We may update these terms or the tool at any time. Continued use after changes constitutes acceptance of the updated terms.',
      },
    ],
  },
}

export default function Legal({ page }: { page: LegalPage }) {
  const { title, sections } = CONTENT[page]
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 animate-fade-in">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-steel hover:text-navy mb-8">
        <ArrowLeft size={14} /> Back to Home
      </Link>
      <h1 className="font-heading font-bold text-3xl text-navy mb-6">{title}</h1>
      <div className="space-y-6">
        {sections.map((s) => (
          <div key={s.heading}>
            <h2 className="font-heading font-semibold text-navy text-lg mb-2">{s.heading}</h2>
            <p className="text-sm text-text-primary leading-relaxed">{s.body}</p>
          </div>
        ))}
      </div>
      <p className="text-xs text-text-secondary mt-10">Last updated {new Date().getFullYear()}.</p>
    </div>
  )
}
