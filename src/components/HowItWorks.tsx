export default function HowItWorks() {
  const steps = [
    {
      number: '01',
      icon: '📏',
      title: 'Pick Your Size',
      description: 'Choose from XS to 3XL. We make sure it fits perfectly.',
      color: 'pink-500',
    },
    {
      number: '02',
      icon: '💳',
      title: 'Subscribe',
      description: 'Choose how many tees you want each month. Cancel anytime.',
      color: 'purple-500',
    },
    {
      number: '03',
      icon: '📦',
      title: 'Wait for Magic',
      description: 'Your mystery tee ships with free delivery every month.',
      color: 'teal-500',
    },
    {
      number: '04',
      icon: '🎁',
      title: 'Unwrap & Enjoy',
      description: 'Open your package and discover your unique new tee!',
      color: 'pink-500',
    },
  ]

  return (
    <section id="how-it-works" className="py-24 bg-dark-800">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-black text-white mb-4">
            How It <span className="gradient-text">Works</span>
          </h2>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            Getting your monthly surprise is as easy as 1-2-3-4
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((step, index) => (
            <div key={index} className="relative">
              {/* Connector line */}
              {index < steps.length - 1 && (
                <div className="hidden lg:block absolute top-12 left-1/2 w-full h-0.5 bg-gray-800" />
              )}
              
              <div className="bg-dark-900 rounded-2xl p-8 border border-gray-800 hover:border-pink-500/50 transition relative z-10">
                <div className="text-6xl mb-6">{step.icon}</div>
                <div className="text-gray-600 text-sm font-mono mb-2">{step.number}</div>
                <h3 className="text-xl font-bold text-white mb-3">{step.title}</h3>
                <p className="text-gray-500">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
