export default function Hero() {
  return (
    <section className="min-h-screen flex items-center justify-center bg-dark-900 pt-20">
      <div className="max-w-7xl mx-auto px-6 py-20 text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 bg-dark-800 border border-gray-800 rounded-full px-4 py-2 mb-8">
          <span className="text-pink-500">✨</span>
          <span className="text-gray-400 text-sm">Mystery tees. Monthly drops.</span>
        </div>

        {/* Main heading */}
        <h1 className="text-5xl md:text-7xl font-black mb-6">
          <span className="text-white">SURPRISE</span>
          <span className="gradient-text">tee</span>
        </h1>

        <p className="text-xl md:text-2xl text-gray-400 max-w-2xl mx-auto mb-12">
          Get unique, cool t-shirt designs delivered to your door every month.
          <span className="text-white"> You pick the size, we pick the awesome.</span>
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
          <a href="https://play.google.com/store" target="_blank" className="btn-primary flex items-center justify-center gap-2">
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
              <path d="M3,20.5V3.5C3,2.91 3.34,2.39 3.84,2.15L13.69,12L3.84,21.85C3.34,21.6 3,21.09 3,20.5M16.81,15.12L6.05,21.34L14.54,12.85L16.81,15.12M20.16,10.81C20.5,11.08 20.75,11.5 20.75,12C20.75,12.5 20.5,12.92 20.16,13.19L17.89,14.5L15.39,12L17.89,9.5L20.16,10.81M6.05,2.66L16.81,8.88L14.54,11.15L6.05,2.66Z"/>
            </svg>
            Download on Play Store
          </a>
          <a href="#pricing" className="btn-secondary">
            View Plans
          </a>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-8 max-w-md mx-auto">
          <div>
            <div className="text-3xl font-black text-white">1-3</div>
            <div className="text-gray-500 text-sm">Tees/Month</div>
          </div>
          <div>
            <div className="text-3xl font-black text-white">XS-3XL</div>
            <div className="text-gray-500 text-sm">All Sizes</div>
          </div>
          <div>
            <div className="text-3xl font-black text-white">100%</div>
            <div className="text-gray-500 text-sm">Surprise</div>
          </div>
        </div>
      </div>
    </section>
  )
}
