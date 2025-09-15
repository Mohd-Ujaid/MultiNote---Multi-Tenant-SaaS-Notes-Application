import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import useAuthStore from '../stores/authStore';
import { tenantAPI } from '../services/api';
import PlanLimitationBanner from '../components/PlanLimitationBanner';

const UpgradeToPro = () => {
  const { isAdmin } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [tenantInfo, setTenantInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [upgrading, setUpgrading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [showBanner, setShowBanner] = useState(true);

  // Check if user came here due to a limitation
  const limitationMessage = location.state?.limitationMessage;
  const fromLimitation = location.state?.fromLimitation;

  useEffect(() => {
    fetchTenantInfo();
  }, []);

  const fetchTenantInfo = async () => {
    try {
      setLoading(true);
      const data = await tenantAPI.getTenantInfo();
      setTenantInfo(data);

      // If already PRO, redirect to dashboard
      if (data.plan === 'PRO') {
        navigate('/dashboard');
      }
    } catch (error) {
      console.error('Error fetching tenant info:', error);
      setMessage({ type: 'error', text: 'Failed to load organization information' });
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async () => {
    if (!isAdmin) {
      setMessage({ type: 'error', text: 'Only administrators can upgrade the plan' });
      return;
    }

    try {
      setUpgrading(true);
      await tenantAPI.upgradePlan('PRO');
      setMessage({ type: 'success', text: 'Successfully upgraded to PRO plan!' });

      // Refresh tenant info
      setTimeout(() => {
        fetchTenantInfo();
      }, 2000);
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Failed to upgrade plan'
      });
    } finally {
      setUpgrading(false);
    }
  };

  const pricingPlans = [
    {
      name: 'FREE',
      price: 0,
      period: 'forever',
      description: 'Perfect for trying out MultiNote',
      features: [
        { name: 'Up to 5 notes', included: true },
        { name: 'Basic text editor', included: true },
        { name: 'Up to 10 team members', included: true },
        { name: 'Basic support', included: true },
        { name: 'Data encryption', included: true },
        { name: 'Unlimited notes', included: false },
        { name: 'Advanced editor features', included: false },
        { name: 'Unlimited team members', included: false },
        { name: 'Priority support', included: false },
        { name: 'Advanced analytics', included: false },
        { name: 'API access', included: false },
        { name: 'Custom integrations', included: false }
      ],
      current: tenantInfo?.plan === 'FREE',
      buttonText: 'Current Plan',
      buttonDisabled: true
    },
    {
      name: 'PRO',
      price: 29,
      period: 'month',
      description: 'For teams that need unlimited access',
      popular: true,
      features: [
        { name: 'Unlimited notes', included: true },
        { name: 'Advanced rich text editor', included: true },
        { name: 'Unlimited team members', included: true },
        { name: 'Priority support', included: true },
        { name: 'Advanced security', included: true },
        { name: 'Team analytics', included: true },
        { name: 'Full API access', included: true },
        { name: 'Custom integrations', included: true },
        { name: 'Audit trails', included: true },
        { name: 'Compliance features', included: true },
        { name: 'SLA guarantee (99.9%)', included: true },
        { name: 'Export options', included: true }
      ],
      current: tenantInfo?.plan === 'PRO',
      buttonText: tenantInfo?.plan === 'PRO' ? 'Current Plan' : 'Upgrade to PRO',
      buttonDisabled: tenantInfo?.plan === 'PRO'
    }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading pricing information...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h1 className="text-4xl font-bold text-gray-900">
              {fromLimitation ? 'Upgrade Required' : 'Choose Your Plan'}
            </h1>
            <p className="mt-4 text-xl text-gray-600 max-w-3xl mx-auto">
              {fromLimitation
                ? 'You\'ve reached the limits of your current plan. Upgrade to continue using all features.'
                : 'Select the perfect plan for your team\'s needs. Upgrade or downgrade at any time.'
              }
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Limitation Banner */}
        {(fromLimitation || (tenantInfo?.plan === 'FREE' && showBanner)) && (
          <PlanLimitationBanner
            message={limitationMessage || "You're currently on the FREE plan with limited features. Upgrade to PRO for unlimited access."}
            onDismiss={() => setShowBanner(false)}
            variant={fromLimitation ? 'error' : 'warning'}
          />
        )}

        {/* Current Plan Status */}
        {tenantInfo && (
          <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">Current Plan</h2>
                <p className="text-gray-600">Organization: {tenantInfo.name}</p>
              </div>
              <div className="text-right">
                <span className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${
                  tenantInfo.plan === 'PRO' 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-gray-100 text-gray-800'
                }`}>
                  {tenantInfo.plan} Plan
                </span>
                <p className="text-sm text-gray-500 mt-1">
                  {tenantInfo.userCount} users • {tenantInfo.noteCount || 0} notes
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Messages */}
        {message.text && (
          <div className={`mb-6 p-4 rounded-lg ${
            message.type === 'error' 
              ? 'bg-red-50 text-red-700 border border-red-200' 
              : 'bg-green-50 text-green-700 border border-green-200'
          }`}>
            {message.text}
          </div>
        )}

        {/* Pricing Cards */}
        <div className="grid lg:grid-cols-2 gap-8 mb-12">
          {pricingPlans.map((plan) => (
            <div
              key={plan.name}
              className={`relative bg-white rounded-2xl shadow-lg ${
                plan.popular ? 'ring-2 ring-blue-500' : 'ring-1 ring-gray-200'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <span className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-4 py-1 rounded-full text-sm font-medium">
                    Most Popular
                  </span>
                </div>
              )}

              <div className="p-8">
                <div className="text-center">
                  <h3 className="text-2xl font-bold text-gray-900">{plan.name}</h3>
                  <div className="mt-4 flex items-baseline justify-center">
                    <span className="text-5xl font-bold text-gray-900">${plan.price}</span>
                    <span className="ml-1 text-xl text-gray-500">/{plan.period}</span>
                  </div>
                  <p className="mt-4 text-gray-600">{plan.description}</p>
                </div>

                <div className="mt-8">
                  <button
                    onClick={plan.name === 'PRO' ? handleUpgrade : undefined}
                    disabled={plan.buttonDisabled || upgrading || (plan.name === 'PRO' && !isAdmin)}
                    className={`w-full py-3 px-6 rounded-lg font-medium transition-colors ${
                      plan.buttonDisabled || (plan.name === 'PRO' && !isAdmin)
                        ? 'bg-gray-100 text-gray-500 cursor-not-allowed'
                        : plan.popular
                        ? 'bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white'
                        : 'bg-gray-900 hover:bg-gray-800 text-white'
                    }`}
                  >
                    {upgrading && plan.name === 'PRO' ? 'Upgrading...' : plan.buttonText}
                  </button>

                  {plan.name === 'PRO' && !isAdmin && (
                    <p className="text-sm text-red-600 mt-2 text-center">
                      Only administrators can upgrade the plan
                    </p>
                  )}
                </div>

                <ul className="mt-8 space-y-3">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="flex items-center">
                      {feature.included ? (
                        <svg className="h-5 w-5 text-green-500 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                        </svg>
                      ) : (
                        <svg className="h-5 w-5 text-gray-300 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      )}
                      <span className={feature.included ? 'text-gray-900' : 'text-gray-500'}>
                        {feature.name}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>

        {/* FAQ Section */}
        <div className="bg-white rounded-lg shadow-sm p-8">
          <h3 className="text-2xl font-bold text-gray-900 mb-6 text-center">
            Frequently Asked Questions
          </h3>
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">Can I upgrade anytime?</h4>
              <p className="text-gray-600">Yes, you can upgrade from FREE to PRO at any time. The upgrade takes effect immediately.</p>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">What happens to my data?</h4>
              <p className="text-gray-600">All your existing data remains intact when you upgrade. You simply get access to more features.</p>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">Is there a setup fee?</h4>
              <p className="text-gray-600">No, there are no setup fees or hidden charges. You only pay the monthly subscription fee.</p>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">Can I cancel anytime?</h4>
              <p className="text-gray-600">Yes, you can cancel your PRO subscription at any time. You'll continue to have access until the end of your billing period.</p>
            </div>
          </div>
        </div>

        {/* Back Button */}
        <div className="mt-8 text-center">
          <button
            onClick={() => navigate('/dashboard')}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};

export default UpgradeToPro;
