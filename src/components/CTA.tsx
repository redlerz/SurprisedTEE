export default function CTA() {
  return (
    <section className="py-24 bg-dark-900">
      <div className="max-w-4xl mx-auto px-6 text-center">
        <div className="bg-gradient-to-r from-pink-500/20 to-purple-500/20 rounded-3xl p-12 border border-pink-500/30">
          <h2 className="text-4xl md:text-5xl font-black text-white mb-6">
            Ready for Your First <span className="gradient-text">Surprise?</span>
          </h2>
          <p className="text-xl text-gray-400 mb-8 max-w-2xl mx-auto">
            Join thousands of happy subscribers who've ditched boring wardrobes for monthly surprises.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a href="https://play.google.com/store" target="_blank" className="btn-primary flex items-center justify-center gap-2">
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                <path d="M3,20.5V3.5C3,2.91 3.34,2.39 3.84,2.15L13.69,12L3.84,21.85C3.34,21.6 3,21.09 3,20.5M16.81,15.12L6.05,21.34L14.54,12.85L16.81,15.12M20.16,10.81C20.5,11.08 20.75,11.5 20.75,12C20.75,12.5 20.5,12.92 20.16,13.19L17.89,14.5L15.39,12L17.89,9.5L20.16,10.81M6.05,2.66L16.81,8.88L14.54,11.15L6.05,2.66Z"/>
              </svg>
              Download Now - It's Free
            </a>
            <a href="mailto:support@surprisetee.com" className="btn-secondary">
              Contact Us
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
