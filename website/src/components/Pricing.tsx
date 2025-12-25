export default function Pricing() {
  const plans = [
    {
      name: 'Starter',
      tees: 1,
      price: 29.99,
      description: 'Perfect for trying us out',
      features: ['1 mystery tee per month', 'Free shipping', 'Cancel anytime'],
      popular: false,
      color: 'gray',
    },
    {
      name: 'Regular',
      tees: 2,
      price: 44.99,
      description: 'Most popular choice',
      features: ['2 mystery tees per month', 'Free shipping', 'Cancel anytime', 'Priority support'],
      popular: true,
      color: 'pink',
    },
    {
      name: 'Super',
      tees: 3,
      price: 69.99,
      description: 'For the ultimate fan',
      features: ['3 mystery tees per month', 'Free shipping', 'Cancel anytime', 'Priority support', 'Early access to drops'],
      popular: false,
      color: 'purple',
    },
  ]

  return (
    <section id="pricing" className="py-24 bg-dark-900">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-black text-white mb-4">
            Simple <span className="gradient-text">Pricing</span>
          </h2>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            No hidden fees. No commitments. Just awesome tees.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {plans.map((plan, index) => (
            <div 
              key={index} 
              className={`relative rounded-3xl p-8 ${
                plan.popular 
                  ? 'bg-dark-700 border-2 border-pink-500 scale-105' 
                  : 'bg-dark-800 border border-gray-800'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-pink-500 text-white text-sm font-bold px-4 py-1 rounded-full">
                  POPULAR
                </div>
              )}

              <div className="text-center mb-8">
                <h3 className="text-2xl font-bold text-white mb-2">{plan.name}</h3>
                <p className="text-gray-500 text-sm mb-4">{plan.description}</p>
                <div className="flex items-baseline justify-center gap-1">
                  <span className="text-5xl font-black text-white">{plan.tees}</span>
                  <span className="text-gray-500">tee{plan.tees > 1 ? 's' : ''}/mo</span>
                </div>
                <div className="mt-2">
                  <span className="text-3xl font-bold text-teal-500">${plan.price}</span>
                  <span className="text-gray-500">/month</span>
                </div>
              </div>

              <ul className="space-y-3 mb-8">
                {plan.features.map((feature, i) => (
                  <li key={i} className="flex items-center gap-3 text-gray-400">
                    <svg className="w-5 h-5 text-teal-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    {feature}
                  </li>
                ))}
              </ul>

              <a 
                href="https://play.google.com/store" 
                target="_blank"
                className={`block text-center py-4 rounded-full font-bold transition ${
                  plan.popular
                    ? 'bg-pink-500 text-white hover:bg-pink-600'
                    : 'bg-dark-900 text-white border border-gray-700 hover:border-pink-500'
                }`}
              >
                Get Started
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
