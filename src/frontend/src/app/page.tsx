import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <nav>
        <div className="container">
          <div className="nav-inner">
            <Link href="/" className="logo">
              <div className="logo-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                  <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                  <path d="M2 17l10 5 10-5"/>
                  <path d="M2 12l10 5 10-5"/>
                </svg>
              </div>
              NEXUS
            </Link>
            
            <ul className="nav-links">
              <li><a href="#features">Features</a></li>
              <li><a href="#how-it-works">How it Works</a></li>
              <li><a href="#pricing">Pricing</a></li>
              <li><a href="#about">About</a></li>
            </ul>
            
            <div className="nav-cta">
              <Link href="/login" className="btn-secondary">
                Log in
              </Link>
              <Link href="/dashboard" className="btn-primary">
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero">
        <div className="container">
          <div className="hero-content">
            <div className="badge animate-in">
              <span className="badge-dot"></span>
              Now in Early Access
            </div>
            
            <h1 className="animate-in delay-1">
              Your Data,<br />
              <span className="highlight">Answered.</span>
            </h1>
            
            <p className="hero-subtitle animate-in delay-2">
              Stop wrestling with spreadsheets and dashboards. Just ask Nexus 
              questions in plain English and get instant insights from all your 
              business data.
            </p>
            
            <div className="hero-cta animate-in delay-3">
              <Link href="/dashboard" className="btn-primary">
                Start Free Trial
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{marginLeft: '8px'}}>
                  <path d="M5 12h14M12 5l7 7-7 7"/>
                </svg>
              </Link>
              <Link href="#demo" className="btn-secondary">
                See it in Action
              </Link>
            </div>
            
            <div className="hero-stats animate-in delay-4">
              <div className="stat-item">
                <span className="stat-value">10x</span>
                <span className="stat-label">Faster Insights</span>
              </div>
              <div className="stat-item">
                <span className="stat-value">50+</span>
                <span className="stat-label">Data Sources</span>
              </div>
              <div className="stat-item">
                <span className="stat-value">99.9%</span>
                <span className="stat-label">Accuracy</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features" id="features">
        <div className="container">
          <div className="section-header">
            <p className="section-label">Capabilities</p>
            <h2 className="section-title">Intelligence built into every conversation</h2>
            <p className="section-subtitle">
              Nexus understands your business context and connects the dots across all your data sources.
            </p>
          </div>
          
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M12 16v-4"/>
                  <path d="M12 8h.01"/>
                </svg>
              </div>
              <h3>Smart Context</h3>
              <p>Nexus learns from your previous questions and builds a knowledge graph of your business, delivering increasingly relevant answers over time.</p>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
                  <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
                  <line x1="12" y1="22.08" x2="12" y2="12"/>
                </svg>
              </div>
              <h3>Universal Connect</h3>
              <p>Connect to databases, APIs, spreadsheets, and SaaS tools. Nexus normalizes all your data into a unified queryable interface.</p>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                  <line x1="16" y1="13" x2="8" y2="13"/>
                  <line x1="16" y1="17" x2="8" y2="17"/>
                  <polyline points="10 9 9 9 8 9"/>
                </svg>
              </div>
              <h3>Auto-Reports</h3>
              <p>Request a report and Nexus gathers data from multiple sources, analyzes trends, and generates a polished document in seconds.</p>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
                </svg>
              </div>
              <h3>Trend Detection</h3>
              <p>Nexus proactively identifies patterns and anomalies in your data, alerting you to opportunities and risks before they become problems.</p>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                </svg>
              </div>
              <h3>Natural对话</h3>
              <p>No query languages or complex filters. Ask questions like you would ask a colleague: &quot;How did sales perform last quarter compared to plan?&quot;</p>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
              </div>
              <h3>Enterprise Security</h3>
              <p>SOC 2 Type II compliant with end-to-end encryption. Your data never trains our models and stays within your control.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Demo Section */}
      <section className="demo" id="demo">
        <div className="container">
          <div className="demo-container">
            <div className="demo-content">
              <h2>See Nexus in action</h2>
              <p>Watch how Nexus transforms raw data into actionable insights through natural conversation. No setup required—just connect and ask.</p>
              
              <ul className="demo-list">
                <li>Connect in seconds via API or upload</li>
                <li>Ask questions in plain English</li>
                <li>Get visualizations and insights instantly</li>
                <li>Export reports or schedule automated delivery</li>
              </ul>
            </div>
            
            <div className="demo-preview">
              <div className="demo-header">
                <span className="demo-dot red"></span>
                <span className="demo-dot yellow"></span>
                <span className="demo-dot green"></span>
              </div>
              <div className="demo-body">
                <div className="chat-message">
                  <div className="chat-avatar"></div>
                  <div className="chat-bubble">
                    Hi! I&apos;m analyzing your sales data. What would you like to know?
                  </div>
                </div>
                
                <div className="chat-message" style={{flexDirection: 'row-reverse'}}>
                  <div className="chat-avatar" style={{background: 'linear-gradient(135deg, #8b5cf6 0%, #f472b6 100%)'}}></div>
                  <div className="chat-bubble user">
                    How did our revenue trend look last quarter compared to the same period last year?
                  </div>
                </div>
                
                <div className="chat-message">
                  <div className="chat-avatar"></div>
                  <div className="chat-bubble">
                    <strong>📊 Q4 2025 vs Q4 2024 Analysis</strong><br/><br/>
                    Revenue grew by <strong>34%</strong> year-over-year:<br/>
                    • Q4 2025: $2.4M<br/>
                    • Q4 2024: $1.79M<br/><br/>
                    Key drivers:<br/>
                    → 22% new customer acquisition<br/>
                    → 12% expansion revenue<br/>
                    → Strongest growth in Enterprise segment (+47%)
                  </div>
                </div>
                
                <div className="chat-input">
                  <input type="text" placeholder="Ask anything about your data..." />
                  <button>Send</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="pricing" id="pricing">
        <div className="container">
          <div className="section-header">
            <p className="section-label">Pricing</p>
            <h2 className="section-title">Simple, transparent pricing</h2>
            <p className="section-subtitle">
              Start free, scale as you grow. No hidden fees, cancel anytime.
            </p>
          </div>
          
          <div className="pricing-grid">
            <div className="pricing-card">
              <p className="pricing-name">Starter</p>
              <p className="pricing-price">$0<span>/month</span></p>
              <p className="pricing-desc">Perfect for exploring Nexus</p>
              
              <ul className="pricing-features">
                <li>1,000 queries/month</li>
                <li>3 data sources</li>
                <li>Basic reports</li>
                <li>Email support</li>
                <li>7-day history</li>
              </ul>
              
              <Link href="/dashboard" className="btn-secondary">Get Started</Link>
            </div>
            
            <div className="pricing-card featured">
              <p className="pricing-name">Pro</p>
              <p className="pricing-price">$49<span>/month</span></p>
              <p className="pricing-desc">For growing businesses</p>
              
              <ul className="pricing-features">
                <li>Unlimited queries</li>
                <li>15 data sources</li>
                <li>Advanced reports & exports</li>
                <li>Priority support</li>
                <li>Unlimited history</li>
                <li>Custom visualizations</li>
              </ul>
              
              <Link href="/dashboard" className="btn-primary">Start Free Trial</Link>
            </div>
            
            <div className="pricing-card">
              <p className="pricing-name">Business</p>
              <p className="pricing-price">$149<span>/month</span></p>
              <p className="pricing-desc">For teams and enterprises</p>
              
              <ul className="pricing-features">
                <li>Everything in Pro</li>
                <li>Unlimited data sources</li>
                <li>Team collaboration</li>
                <li>API access</li>
                <li>SSO & advanced security</li>
                <li>Dedicated success manager</li>
              </ul>
              
              <Link href="/dashboard" className="btn-secondary">Contact Sales</Link>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta">
        <div className="container">
          <h2>Ready to unlock your data?</h2>
          <p>Join thousands of businesses already using Nexus to get answers from their data.</p>
          <Link href="/dashboard" className="btn-primary">
            Start Your Free Trial
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{marginLeft: '8px'}}>
              <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer>
        <div className="container">
          <div className="footer-inner">
            <div className="logo" style={{fontSize: '18px'}}>
              <div className="logo-icon" style={{width: '32px', height: '32px'}}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                  <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                  <path d="M2 17l10 5 10-5"/>
                  <path d="M2 12l10 5 10-5"/>
                </svg>
              </div>
              NEXUS
            </div>
            
            <ul className="footer-links">
              <li><a href="#">Privacy</a></li>
              <li><a href="#">Terms</a></li>
              <li><a href="#">Docs</a></li>
              <li><a href="#">Status</a></li>
            </ul>
            
            <p className="footer-copy">© 2026 Nexus AI. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
