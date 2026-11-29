import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import SpendSignalLogo from '../components/SpendSignalLogo';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const [previewTab, setPreviewTab] = useState('cardholder'); // 'cardholder' | 'company'

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-12 sm:space-y-16">
      {/* =====================================================================
          TOP EDITORIAL HEADER
      ===================================================================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-end border-b border-[#1A2540] pb-10 sm:pb-12">
        <div className="lg:col-span-8 space-y-4">
          <div className="text-xs font-mono uppercase tracking-widest text-[#96A4FA]">
            Credit Card Spend &amp; Portfolio Analytics
          </div>
          <h1 className="text-3xl sm:text-4xl xl:text-5xl font-bold tracking-tight text-white leading-[1.15]">
            Card reward optimization for consumers.
            <br />
            <span className="text-slate-300 font-semibold">
              Portfolio &amp; spend intelligence for credit card companies.
            </span>
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed pt-1">
            SpendSignal connects everyday credit card users with the credit card companies that issue
            their cards. Cardholders track balances, log transactions, and uncover missed category
            rewards, while credit card companies analyze daily, weekly, and monthly spend trends and
            reward maximization across their card products.
          </p>
        </div>

        <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-end gap-3">
          {isAuthenticated ? (
            <Link to="/dashboard" className="btn-primary px-6 py-2.5">
              Open Workspace (@{user.username}) →
            </Link>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <Link to="/login" className="btn-primary px-6 py-2.5">
                Sign in to account
              </Link>
              <Link to="/login?mode=register" className="btn-secondary px-5 py-2.5">
                Register
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* =====================================================================
          INTERACTIVE WORKSPACE PREVIEW (2 Portals)
      ===================================================================== */}
      <section className="space-y-4" aria-label="Workspace Preview">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Portal previews"
            className="flex flex-wrap items-center gap-1 border-b border-[#1E2B48]"
          >
            {[
              {
                id: 'cardholder',
                label: 'Cardholder Workspace',
                tag: 'Consumers',
              },
              {
                id: 'company',
                label: 'Credit Card Company Portal',
                tag: 'Card Issuers',
              },
            ].map((tab) => {
              const active = previewTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`tab-${tab.id}`}
                  role="tab"
                  aria-selected={active}
                  aria-controls={`panel-${tab.id}`}
                  type="button"
                  onClick={() => setPreviewTab(tab.id)}
                  className={`px-4 sm:px-5 py-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2.5 ${
                    active
                      ? 'border-[#7E8EF7] text-white bg-[#11192E]/60'
                      : 'border-transparent text-slate-300 hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-[#16213B] text-slate-200 font-normal">
                    {tab.tag}
                  </span>
                </button>
              );
            })}
          </div>

          <Link to="/login" className="text-xs font-medium text-[#96A4FA] hover:underline py-1">
            Sign in to use live workspace →
          </Link>
        </div>

        {/* APPLICATION FRAME */}
        <div className="panel overflow-hidden">
          {/* Frame Top Bar */}
          <div className="px-4 sm:px-6 py-3.5 bg-[#0D1426] border-b border-[#1E2B48] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <SpendSignalLogo
              size="sm"
              portalBadge={
                previewTab === 'cardholder'
                  ? 'Cardholder Workspace'
                  : 'Credit Card Company Portal'
              }
            />
            <div className="text-xs text-slate-300">
              {previewTab === 'cardholder' &&
                'Connected Cards, Category Spend Breakdown & Reward Analysis'}
              {previewTab === 'company' &&
                'Daily, Weekly & Monthly Customer Spend & Reward Maximization'}
            </div>
          </div>

          {/* =================================================================
              TAB 1: CARDHOLDER WORKSPACE PREVIEW
          ================================================================= */}
          {previewTab === 'cardholder' && (
            <div
              id="panel-cardholder"
              role="tabpanel"
              aria-labelledby="tab-cardholder"
              className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-5"
            >
              {/* Col 1: Total Balance & Connected Cards */}
              <div className="panel-inset p-5 flex flex-col justify-between space-y-5">
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-[#1A2540] pb-2.5">
                    <span className="text-sm font-bold text-white">Wallet &amp; Balance</span>
                    <span className="text-xs font-mono text-emerald-300 border border-emerald-400/50 px-2 py-0.5 rounded">
                      Active
                    </span>
                  </div>

                  <div className="p-3.5 rounded-md bg-[#16213B] border border-[#293B63] space-y-3">
                    <div className="text-xs text-slate-200">Connected Card Overview</div>
                    <div className="h-28 rounded bg-[#090E1A] border border-[#F85C70] p-3.5 flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono text-[#96A4FA]">Mastercard</span>
                        <span className="text-xs font-mono text-slate-300">•••• 9034</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white">Travel Rewards</span>
                        <span className="text-xs font-mono text-emerald-300">
                          4% Travel · 3% Dining
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    Track current balances, available credit limits, and earned cash back across all
                    of your connected credit cards.
                  </p>
                </div>

                <div className="p-2.5 rounded bg-[#11192E] border border-[#1E2B48] flex items-center justify-between text-xs">
                  <span className="text-slate-300">Total Balance Spent</span>
                  <span className="font-mono font-bold text-white">$1,570.85</span>
                </div>
              </div>

              {/* Col 2: Category Spending Breakdown Circle */}
              <div className="panel-inset p-5 flex flex-col justify-between space-y-5">
                <div className="space-y-4">
                  <div className="border-b border-[#1A2540] pb-2.5">
                    <div className="text-sm font-bold text-white">Category Breakdown</div>
                    <div className="text-xs text-[#96A4FA]">
                      Spending circle across 8 categories
                    </div>
                  </div>

                  <div className="flex items-center justify-center py-1">
                    <div className="relative w-28 h-28">
                      <svg
                        viewBox="0 0 100 100"
                        className="w-full h-full -rotate-90"
                        aria-hidden="true"
                      >
                        <circle
                          cx="50"
                          cy="50"
                          r="38"
                          fill="none"
                          stroke="#1E2B48"
                          strokeWidth="12"
                        />
                        <circle
                          cx="50"
                          cy="50"
                          r="38"
                          fill="none"
                          stroke="#7E8EF7"
                          strokeWidth="12"
                          strokeDasharray="110 239"
                          strokeDashoffset="0"
                        />
                        <circle
                          cx="50"
                          cy="50"
                          r="38"
                          fill="none"
                          stroke="#F85C70"
                          strokeWidth="12"
                          strokeDasharray="70 239"
                          strokeDashoffset="-110"
                        />
                        <circle
                          cx="50"
                          cy="50"
                          r="38"
                          fill="none"
                          stroke="#34D399"
                          strokeWidth="12"
                          strokeDasharray="59 239"
                          strokeDashoffset="-180"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-xs text-slate-300">Tracked</span>
                        <span className="text-xs font-bold text-white tabular-nums">$1,683</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-200">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#7E8EF7]" aria-hidden="true" />{' '}
                      Travel
                    </span>
                    <span className="font-mono">$799.00 (47%)</span>
                  </div>
                  <div className="flex justify-between text-slate-200">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#F85C70]" aria-hidden="true" />{' '}
                      Groceries
                    </span>
                    <span className="font-mono">$435.02 (26%)</span>
                  </div>
                  <div className="flex justify-between text-slate-200">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true" />{' '}
                      Dining &amp; Gas
                    </span>
                    <span className="font-mono">$254.25 (15%)</span>
                  </div>
                </div>
              </div>

              {/* Col 3: Right-Card Analysis */}
              <div className="panel-inset p-5 flex flex-col justify-between space-y-5">
                <div className="space-y-4">
                  <div className="border-b border-[#1A2540] pb-2.5">
                    <div className="text-sm font-bold text-white">Right-Card Analysis</div>
                    <div className="text-xs text-slate-300">
                      Did you use the highest-earning card in your wallet?
                    </div>
                  </div>

                  <div className="p-3.5 rounded bg-[#11192E] border border-[#1E2B48] space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white">Olive Garden (Dining)</span>
                      <span className="text-[#FF7A8A] font-mono font-semibold">1% vs 3%</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Used <strong className="text-white">Everyday Cash</strong> (1% back) when{' '}
                      <strong className="text-emerald-300">Travel Rewards</strong> earns 3% on
                      Dining.
                    </p>
                  </div>

                  <div className="p-3.5 rounded bg-[#11192E] border border-[#1E2B48] space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white">Whole Foods (Groceries)</span>
                      <span className="text-[#FF7A8A] font-mono font-semibold">1.5% vs 3%</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Used <strong className="text-white">Travel Rewards</strong> (1.5% back) when{' '}
                      <strong className="text-emerald-300">Everyday Cash</strong> earns 3% on
                      Groceries.
                    </p>
                  </div>
                </div>

                <div className="px-3 py-2 rounded bg-[#182442] border border-[#2C3E6B] flex items-center justify-between text-xs text-slate-100">
                  <span>Reward Optimization</span>
                  <span className="font-mono font-semibold text-[#FF7A8A]">Real-Time Check</span>
                </div>
              </div>
            </div>
          )}

          {/* =================================================================
              TAB 2: CREDIT CARD COMPANY PORTAL PREVIEW
          ================================================================= */}
          {previewTab === 'company' && (
            <div
              id="panel-company"
              role="tabpanel"
              aria-labelledby="tab-company"
              className="p-4 sm:p-6 space-y-6"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="panel-inset p-4 space-y-1">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    DAILY CUSTOMER SPEND
                  </div>
                  <div className="text-2xl font-bold text-white tabular-nums">$14,820</div>
                  <div className="text-xs text-slate-300">Across active cardholder accounts</div>
                </div>

                <div className="panel-inset p-4 space-y-1">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    WEEKLY CUSTOMER SPEND
                  </div>
                  <div className="text-2xl font-bold text-[#96A4FA] tabular-nums">$108,450</div>
                  <div className="text-xs text-slate-300">7-day posted &amp; pending volume</div>
                </div>

                <div className="panel-inset p-4 space-y-1">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    MONTHLY CUSTOMER SPEND
                  </div>
                  <div className="text-2xl font-bold text-emerald-300 tabular-nums">$462,900</div>
                  <div className="text-xs text-slate-300">30-day portfolio spend volume</div>
                </div>

                <div className="panel-inset p-4 space-y-1">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    REWARD MAXIMIZATION RATE
                  </div>
                  <div className="text-2xl font-bold text-[#FF7A8A] tabular-nums">68.4%</div>
                  <div className="text-xs text-slate-300">
                    31.6% of spend placed on suboptimal cards
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-6 panel-inset p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#1A2540] pb-2.5 gap-2">
                    <span className="text-sm font-bold text-white">
                      Issued Card Product Catalog &amp; Multiplier Structure
                    </span>
                    <span className="text-xs font-mono text-[#96A4FA] shrink-0">
                      6 Active Products
                    </span>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    {[
                      {
                        name: 'Everyday Cash',
                        network: 'Visa',
                        fee: '$0',
                        rates: '3% Groceries, 3% Gas · 1% Base',
                      },
                      {
                        name: 'Travel Rewards',
                        network: 'Mastercard',
                        fee: '$95',
                        rates: '4% Travel, 3% Dining · 1.5% Base',
                      },
                      {
                        name: 'Student Starter',
                        network: 'Visa',
                        fee: '$0',
                        rates: '2% Dining, 2% Shopping · 1% Base',
                      },
                      {
                        name: 'Platinum',
                        network: 'Amex',
                        fee: '$695',
                        rates: '5% Travel, 2% Dining · 1% Base',
                      },
                      {
                        name: 'Dining Plus',
                        network: 'Visa',
                        fee: '$0',
                        rates: '5% Dining, 3% Entertainment · 1% Base',
                      },
                      {
                        name: 'Flat 2% Cash',
                        network: 'Mastercard',
                        fee: '$0',
                        rates: '2% Flat Rate on All Categories',
                      },
                    ].map((prod) => (
                      <div
                        key={prod.name}
                        className="p-2.5 rounded bg-[#11192E] border border-[#1E2B48] flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <span className="font-semibold text-white">{prod.name}</span>{' '}
                          <span className="text-slate-300 font-mono">({prod.network})</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-slate-200">{prod.rates}</span>
                          <span className="font-mono text-emerald-300">{prod.fee}/yr</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-6 panel-inset p-5 flex flex-col justify-between space-y-4">
                  <div className="flex items-center justify-between border-b border-[#1A2540] pb-2.5 gap-2">
                    <span className="text-sm font-bold text-white">
                      Customer Spend &amp; Reward Optimization Analysis
                    </span>
                    <span className="text-xs font-mono text-emerald-300 shrink-0">
                      Avg Effective Yield: 2.41%
                    </span>
                  </div>

                  <div className="space-y-3 text-xs">
                    {[
                      {
                        cat: 'Travel',
                        spend: '$1,759.00',
                        optimalPct: 92,
                        note: 'High utilization on Platinum (5%) & Travel Rewards (4%)',
                      },
                      {
                        cat: 'Groceries',
                        spend: '$553.69',
                        optimalPct: 74,
                        note: '26% of grocery spend placed on 1%–1.5% cards instead of 3%',
                      },
                      {
                        cat: 'Dining',
                        spend: '$339.45',
                        optimalPct: 61,
                        note: 'Strong utilization opportunity for 3%–5% dining tiers',
                      },
                      {
                        cat: 'Gas & Utilities',
                        spend: '$323.60',
                        optimalPct: 68,
                        note: 'Everyday Cash (3% Gas) & Flat 2% Cash adoption target',
                      },
                    ].map((row) => (
                      <div
                        key={row.cat}
                        className="p-3 rounded bg-[#11192E] border border-[#1E2B48] space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-white">{row.cat}</span>
                          <span className="font-mono text-slate-200">
                            {row.spend} ·{' '}
                            <span className="text-[#96A4FA]">{row.optimalPct}% optimal</span>
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-[#090E1A] rounded overflow-hidden">
                          <div
                            style={{ width: `${row.optimalPct}%` }}
                            className="h-full bg-[#7E8EF7]"
                          />
                        </div>
                        <div className="text-xs text-slate-300">{row.note}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* =====================================================================
          STRUCTURED ROLE SPECIFICATION MATRIX (2 Core Portals)
      ===================================================================== */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold text-white">Platform Capabilities</h2>
          <span className="text-xs text-slate-300">
            Dedicated portals for cardholders and credit card companies
          </span>
        </div>

        <div className="panel grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#1E2B48]">
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-[#96A4FA]">
                Portal 01
              </span>
              <span className="text-xs text-slate-300">Cardholders</span>
            </div>
            <h3 className="text-base font-bold text-white">Cardholder Workspace</h3>
            <ul className="space-y-2.5 text-xs text-slate-200">
              <li className="flex justify-between gap-4 py-1.5 border-b border-[#1A2540]">
                <span className="text-slate-300">Connected Credit Cards</span>
                <span className="text-white text-right">Balance, limit &amp; APR tracking</span>
              </li>
              <li className="flex justify-between gap-4 py-1.5 border-b border-[#1A2540]">
                <span className="text-slate-300">Purchase Activity &amp; Cash Back</span>
                <span className="text-white text-right">Automatic category reward calculation</span>
              </li>
              <li className="flex justify-between gap-4 py-1.5 border-b border-[#1A2540]">
                <span className="text-slate-300">Spending Breakdown Circle</span>
                <span className="text-emerald-300 text-right">Visual category distribution</span>
              </li>
              <li className="flex justify-between gap-4 py-1.5">
                <span className="text-slate-300">Right-Card Spend Analysis</span>
                <span className="text-[#FF7A8A] text-right">Missed wallet reward detection</span>
              </li>
            </ul>
          </div>

          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-[#FF7A8A]">
                Portal 02
              </span>
              <span className="text-xs text-slate-300">Credit Card Companies</span>
            </div>
            <h3 className="text-base font-bold text-white">Credit Card Company Portal</h3>
            <ul className="space-y-2.5 text-xs text-slate-200">
              <li className="flex justify-between gap-4 py-1.5 border-b border-[#1A2540]">
                <span className="text-slate-300">Customer Spend Horizon</span>
                <span className="text-white text-right">Day, Week &amp; Month spend totals</span>
              </li>
              <li className="flex justify-between gap-4 py-1.5 border-b border-[#1A2540]">
                <span className="text-slate-300">Reward Maximization Analysis</span>
                <span className="text-[#96A4FA] text-right">Optimal vs suboptimal card usage</span>
              </li>
              <li className="flex justify-between gap-4 py-1.5 border-b border-[#1A2540]">
                <span className="text-slate-300">Card Product Catalog</span>
                <span className="text-emerald-300 text-right">
                  Base rates, category rates &amp; fees
                </span>
              </li>
              <li className="flex justify-between gap-4 py-1.5">
                <span className="text-slate-300">Category Volume Intelligence</span>
                <span className="text-white text-right">8-category portfolio breakdown</span>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
