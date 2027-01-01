import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering issue occurred.',
    };
  }

  componentDidCatch(error: Error) {
    // Keep console telemetry for debugging without crashing silently to a black screen
    console.error('[Noor-e-Tilawat ErrorBoundary]', error);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleSafeResetUi = () => {
    try {
      localStorage.removeItem('noor_e_tilawat_v1_preferences');
    } catch {
      // ignore
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            background: 'radial-gradient(circle at 50% 35%, #0a4235 0%, #04241d 65%, #021410 100%)',
            color: '#faf6ec',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              maxWidth: 420,
              width: '100%',
              padding: 24,
              borderRadius: 20,
              background: 'rgba(4, 30, 24, 0.88)',
              border: '1px solid rgba(226, 194, 115, 0.42)',
            }}
          >
            <img
              src="/assets/icon-192.png"
              alt="Noor-e-Tilawat"
              style={{ width: 72, height: 72, borderRadius: 18, marginBottom: 12 }}
            />
            <h1 style={{ margin: '0 0 8px', fontSize: '1.2rem', color: '#f3d782' }}>
              Noor-e-Tilawat Recovery
            </h1>
            <p style={{ margin: '0 0 16px', fontSize: '0.86rem', opacity: 0.85, lineHeight: 1.55 }}>
              The screen encountered a temporary issue. Your Quran reading progress and bookmarks remain safely saved.
            </p>
            <p style={{ margin: '0 0 18px', fontSize: '0.74rem', opacity: 0.65 }}>
              {this.state.message}
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                onClick={this.handleReload}
                style={{
                  padding: '10px 18px',
                  borderRadius: 12,
                  border: 'none',
                  background: 'linear-gradient(135deg, #d4af37, #f0d784)',
                  color: '#05221a',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Reload App
              </button>
              <button
                onClick={this.handleSafeResetUi}
                style={{
                  padding: '10px 16px',
                  borderRadius: 12,
                  border: '1px solid rgba(226,194,115,0.4)',
                  background: 'transparent',
                  color: '#faf6ec',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Reset Display Only
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
