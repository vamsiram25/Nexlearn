import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { CreditCard, Check, Sparkles, Shield, Zap, Building } from 'lucide-react';

export const BillingView: React.FC = () => {
  const { currentWorkspace, refreshWorkspace } = useAuth();
  const [billing, setBilling] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadBilling();
  }, []);

  const loadBilling = async () => {
    try {
      const res = await api.getBillingInfo();
      setBilling(res);
    } catch (err) {
      console.error('Failed to load billing:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async (targetPlan: 'PRO' | 'ENTERPRISE') => {
    setUpgrading(true);
    setMessage('');
    try {
      const res = await api.createCheckout(targetPlan);
      if (res.url) {
        window.location.href = res.url;
      } else {
        setMessage(res.message || `Upgraded to ${targetPlan}!`);
        await refreshWorkspace();
        await loadBilling();
      }
    } catch (err: any) {
      setMessage(`Upgrade failed: ${err.message}`);
    } finally {
      setUpgrading(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-xs text-gray-500">Loading subscription details...</div>;
  }

  const { plan, usage } = billing || {};

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
          <CreditCard className="w-5 h-5 text-blue-600" />
          <span>Subscription Plans & Usage Limits</span>
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Manage your organization tier, seat quotas, and Stripe billing integration.
        </p>
      </div>

      {message && (
        <div className="p-3 text-xs rounded-lg bg-green-50 text-green-700 border border-green-200 font-semibold">
          {message}
        </div>
      )}

      {/* Usage Meter Card */}
      <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs space-y-4">
        <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
          Current Quota Consumption ({plan} Plan)
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
          {/* Projects Meter */}
          <div>
            <div className="flex justify-between font-semibold mb-1">
              <span>Active Projects</span>
              <span>
                {usage?.projects.current} / {usage?.projects.unlimited ? '∞' : usage?.projects.max}
              </span>
            </div>
            <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
              <div
                className="bg-blue-600 h-full"
                style={{
                  width: usage?.projects.unlimited
                    ? '20%'
                    : `${Math.min(100, (usage?.projects.current / usage?.projects.max) * 100)}%`,
                }}
              ></div>
            </div>
          </div>

          {/* Members Meter */}
          <div>
            <div className="flex justify-between font-semibold mb-1">
              <span>Team Seats</span>
              <span>
                {usage?.members.current} / {usage?.members.unlimited ? '∞' : usage?.members.max}
              </span>
            </div>
            <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
              <div
                className="bg-emerald-600 h-full"
                style={{
                  width: usage?.members.unlimited
                    ? '20%'
                    : `${Math.min(100, (usage?.members.current / usage?.members.max) * 100)}%`,
                }}
              ></div>
            </div>
          </div>
        </div>
      </div>

      {/* Pricing Tier Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* FREE */}
        <div
          className={`bg-white rounded-xl p-5 border shadow-xs flex flex-col justify-between ${
            plan === 'FREE' ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-gray-200'
          }`}
        >
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Free Tier</h3>
              <p className="text-xs text-gray-500">For small teams getting started</p>
            </div>
            <div className="text-2xl font-extrabold text-slate-900">
              $0 <span className="text-xs font-normal text-gray-400">/mo</span>
            </div>
            <ul className="text-xs space-y-2 text-slate-600">
              <li className="flex items-center space-x-2">
                <Check className="w-3.5 h-3.5 text-green-600" />
                <span>Up to 3 Projects</span>
              </li>
              <li className="flex items-center space-x-2">
                <Check className="w-3.5 h-3.5 text-green-600" />
                <span>Up to 5 Team Members</span>
              </li>
              <li className="flex items-center space-x-2">
                <Check className="w-3.5 h-3.5 text-green-600" />
                <span>Kanban Boards & Issues</span>
              </li>
            </ul>
          </div>

          <div className="pt-6">
            <button
              disabled={plan === 'FREE'}
              className="w-full text-xs font-semibold py-2 rounded-lg border border-gray-300 text-slate-600 disabled:bg-gray-50 disabled:opacity-60"
            >
              {plan === 'FREE' ? 'Current Plan' : 'Downgrade'}
            </button>
          </div>
        </div>

        {/* PRO */}
        <div
          className={`bg-white rounded-xl p-5 border shadow-md flex flex-col justify-between relative ${
            plan === 'PRO' ? 'border-blue-600 ring-2 ring-blue-500/20' : 'border-blue-200'
          }`}
        >
          <div className="absolute -top-2.5 right-4 bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
            Popular
          </div>

          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-bold text-blue-900">Pro Plan</h3>
              <p className="text-xs text-gray-500">For growing engineering organizations</p>
            </div>
            <div className="text-2xl font-extrabold text-slate-900">
              $29 <span className="text-xs font-normal text-gray-400">/mo</span>
            </div>
            <ul className="text-xs space-y-2 text-slate-600">
              <li className="flex items-center space-x-2">
                <Check className="w-3.5 h-3.5 text-green-600" />
                <span>Up to 20 Projects</span>
              </li>
              <li className="flex items-center space-x-2">
                <Check className="w-3.5 h-3.5 text-green-600" />
                <span>Up to 50 Team Members</span>
              </li>
              <li className="flex items-center space-x-2">
                <Check className="w-3.5 h-3.5 text-green-600" />
                <span>Sprint Planning & Velocity</span>
              </li>
              <li className="flex items-center space-x-2">
                <Check className="w-3.5 h-3.5 text-green-600" />
                <span>Webhooks & Integrations</span>
              </li>
            </ul>
          </div>

          <div className="pt-6">
            <button
              onClick={() => handleUpgrade('PRO')}
              disabled={plan === 'PRO' || upgrading}
              className="w-full text-xs font-semibold py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:bg-gray-100 disabled:text-gray-500 transition shadow-xs"
            >
              {plan === 'PRO' ? 'Current Plan' : upgrading ? 'Processing...' : 'Upgrade to Pro'}
            </button>
          </div>
        </div>

        {/* ENTERPRISE */}
        <div
          className={`bg-white rounded-xl p-5 border shadow-xs flex flex-col justify-between ${
            plan === 'ENTERPRISE' ? 'border-purple-600 ring-2 ring-purple-500/20' : 'border-gray-200'
          }`}
        >
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-bold text-purple-900">Enterprise</h3>
              <p className="text-xs text-gray-500">Unlimited scale and enterprise governance</p>
            </div>
            <div className="text-2xl font-extrabold text-slate-900">
              $99 <span className="text-xs font-normal text-gray-400">/mo</span>
            </div>
            <ul className="text-xs space-y-2 text-slate-600">
              <li className="flex items-center space-x-2">
                <Check className="w-3.5 h-3.5 text-green-600" />
                <span>Unlimited Projects</span>
              </li>
              <li className="flex items-center space-x-2">
                <Check className="w-3.5 h-3.5 text-green-600" />
                <span>Unlimited Team Seats</span>
              </li>
              <li className="flex items-center space-x-2">
                <Check className="w-3.5 h-3.5 text-green-600" />
                <span>Complete Audit Logging</span>
              </li>
              <li className="flex items-center space-x-2">
                <Check className="w-3.5 h-3.5 text-green-600" />
                <span>Dedicated SLA & Priority Worker</span>
              </li>
            </ul>
          </div>

          <div className="pt-6">
            <button
              onClick={() => handleUpgrade('ENTERPRISE')}
              disabled={plan === 'ENTERPRISE' || upgrading}
              className="w-full text-xs font-semibold py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white disabled:bg-gray-100 disabled:text-gray-500 transition shadow-xs"
            >
              {plan === 'ENTERPRISE' ? 'Current Plan' : upgrading ? 'Processing...' : 'Upgrade to Enterprise'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
